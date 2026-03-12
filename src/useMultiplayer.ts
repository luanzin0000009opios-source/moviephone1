import { useState, useEffect, useRef, useCallback } from 'react';
import Peer, { DataConnection } from 'peerjs';

export type Player = { id: string; name: string; avatar: string; isHost: boolean };
export type MediaItem = {
  id: string;
  type: 'image' | 'video' | 'audio' | 'text';
  fileData?: ArrayBuffer;
  mimeType?: string;
  duration: number;
  textContent?: string;
  backgroundColor?: string;
  textColor?: string;
};

export type TimelineItem = {
  id: string;
  mediaId: string;
  duration: number;
};

export type ContentTimeline = {
  media: MediaItem[];
  timeline: TimelineItem[];
};

export type Item = { 
  type: 'text' | 'video'; 
  content: string | ContentTimeline; 
  authorId: string; 
};
export type Chain = Item[];

export type Task = { chainId: string; taskType: 'text' | 'video'; previousItem?: Item };

export type GameState = {
  phase: 'lobby' | 'playing' | 'results';
  players: Player[];
  chains: Record<string, Chain>;
  currentRound: number;
  totalRounds: number;
  tasks: Record<string, Task>;
  pendingItems: Record<string, { chainId: string; item: Item }>;
  roundEndTime?: number;
};

type Action = 
  | { type: 'JOIN'; payload: Player }
  | { type: 'SUBMIT_TURN'; payload: { playerId: string; item: Item } };

export const useMultiplayer = () => {
  const [, setPeerId] = useState<string>('');
  const [roomCode, setRoomCode] = useState<string>('');
  const [isHost, setIsHost] = useState(false);
  const [me, setMe] = useState<Player | null>(null);
  
  const [gameState, setGameState] = useState<GameState>({
    phase: 'lobby',
    players: [],
    chains: {},
    currentRound: 0,
    totalRounds: 0,
    tasks: {},
    pendingItems: {},
  });

  const peerRef = useRef<Peer | null>(null);
  const connectionsRef = useRef<Record<string, DataConnection>>({});
  const hostConnectionRef = useRef<DataConnection | null>(null);
  const gameStateRef = useRef<GameState>(gameState);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  const broadcastState = useCallback((state: GameState) => {
    Object.values(connectionsRef.current).forEach(conn => {
      if (conn.open) conn.send({ type: 'SYNC_STATE', payload: state });
    });
  }, []);

  const updateStateAsHost = useCallback((newState: Partial<GameState>) => {
    setGameState(prev => {
      const next = { ...prev, ...newState };
      broadcastState(next);
      return next;
    });
  }, [broadcastState]);

  const advanceRound = useCallback(() => {
    const state = gameStateRef.current;
    const newChains = { ...state.chains };
    
    // Append pending items
    Object.values(state.pendingItems).forEach(pending => {
      if (!newChains[pending.chainId]) newChains[pending.chainId] = [];
      newChains[pending.chainId].push(pending.item);
    });

    const nextRound = state.currentRound + 1;
    const numPlayers = state.players.length;

    if (nextRound > numPlayers) {
      updateStateAsHost({ chains: newChains, phase: 'results', currentRound: nextRound, pendingItems: {} });
      return;
    }

    // Assign tasks for next round
    const newTasks: Record<string, Task> = {};
    let hasVideoTask = false;

    state.players.forEach((player, i) => {
      // Rotate backwards so chain gets passed forwards
      const chainIndex = (i - (nextRound - 1) + numPlayers) % numPlayers;
      const chainId = state.players[chainIndex].id;
      const chain = newChains[chainId];
      const previousItem = chain[chain.length - 1];
      const taskType = previousItem.type === 'text' ? 'video' : 'text';
      if (taskType === 'video') hasVideoTask = true;

      newTasks[player.id] = {
        chainId,
        taskType,
        previousItem
      };
    });

    const roundDuration = hasVideoTask ? 120 * 1000 : 60 * 1000;
    const roundEndTime = Date.now() + roundDuration;

    updateStateAsHost({ chains: newChains, currentRound: nextRound, tasks: newTasks, pendingItems: {}, roundEndTime });
  }, [updateStateAsHost]);

  const handleActionAsHost = useCallback((action: Action) => {
    const state = gameStateRef.current;
    if (action.type === 'JOIN') {
      const exists = state.players.some(p => p.id === action.payload.id);
      if (!exists) {
        updateStateAsHost({ players: [...state.players, action.payload] });
      }
    } else if (action.type === 'SUBMIT_TURN') {
      const { playerId, item } = action.payload;
      const taskId = state.tasks[playerId];
      if (!taskId) return;
      
      const newPending = { ...state.pendingItems, [playerId]: { chainId: taskId.chainId, item } };
      
      if (Object.keys(newPending).length === state.players.length) {
        // all submitted! Need to advance round.
        updateStateAsHost({ pendingItems: newPending });
        setTimeout(advanceRound, 100);
      } else {
        updateStateAsHost({ pendingItems: newPending });
      }
    }
  }, [updateStateAsHost, advanceRound]);

  const createRoom = (player: Player) => {
    return new Promise<string>((resolve) => {
      const id = Math.random().toString(36).substr(2, 6).toUpperCase();
      const peer = new Peer(id);
      peer.on('open', (pid) => {
        setRoomCode(pid);
        setPeerId(pid);
        setIsHost(true);
        setMe(player);
        setGameState(prev => ({ ...prev, players: [player] }));
        resolve(pid);
      });

      peer.on('connection', (conn) => {
        conn.on('data', (data: any) => {
          if (data.type === 'ACTION') {
            handleActionAsHost(data.payload);
          }
        });
        conn.on('open', () => {
          connectionsRef.current[conn.peer] = conn;
          // Send current state to newly joined player immediately
          conn.send({ type: 'SYNC_STATE', payload: gameStateRef.current });
        });
        conn.on('close', () => {
          delete connectionsRef.current[conn.peer];
        });
      });
      peerRef.current = peer;
    });
  };

  const joinRoom = (code: string, player: Player) => {
    return new Promise<void>((resolve, reject) => {
      const peer = new Peer();
      peer.on('open', (pid) => {
        setPeerId(pid);
        setMe(player);
        setRoomCode(code);
        
        const conn = peer.connect(code, { reliable: true });
        hostConnectionRef.current = conn;

        conn.on('open', () => {
          conn.send({ type: 'ACTION', payload: { type: 'JOIN', payload: player } });
          resolve();
        });

        conn.on('data', (data: any) => {
          if (data.type === 'SYNC_STATE') {
            setGameState(data.payload);
          }
        });
        
        conn.on('error', reject);
      });
      peer.on('error', reject);
      peerRef.current = peer;
    });
  };

  const startGame = () => {
    if (!isHost) return;
    const state = gameStateRef.current;
    const numPlayers = state.players.length;
    
    const newTasks: Record<string, Task> = {};
    const newChains: Record<string, Chain> = {};
    
    state.players.forEach((p) => {
      newChains[p.id] = [];
      newTasks[p.id] = { chainId: p.id, taskType: 'text' };
    });

    const roundEndTime = Date.now() + 60 * 1000;

    updateStateAsHost({
      phase: 'playing',
      currentRound: 1,
      totalRounds: numPlayers,
      chains: newChains,
      tasks: newTasks,
      pendingItems: {},
      roundEndTime
    });
  };

  const submitTurn = (item: Item) => {
    if (!me) return;
    if (isHost) {
      handleActionAsHost({ type: 'SUBMIT_TURN', payload: { playerId: me.id, item } });
    } else {
      hostConnectionRef.current?.send({ type: 'ACTION', payload: { type: 'SUBMIT_TURN', payload: { playerId: me.id, item } } });
    }
  };

  return {
    isHost, roomCode, me, gameState, createRoom, joinRoom, startGame, submitTurn
  };
};