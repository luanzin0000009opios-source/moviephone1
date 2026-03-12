import { useMultiplayer, Player } from './useMultiplayer';
import Login from './components/Login';
import Lobby from './components/Lobby';
import Game from './components/Game';
import Results from './components/Results';

function App() {
  const multiplayer = useMultiplayer();
  const { gameState, isHost, roomCode, me } = multiplayer;

  if (!me) {
    return <Login onLogin={(name, avatar, code) => {
      const player: Player = { id: Math.random().toString(36).substr(2, 9), name, avatar, isHost: !code };
      if (code) {
        multiplayer.joinRoom(code, player).catch(() => alert("Room not found!"));
      } else {
        multiplayer.createRoom(player);
      }
    }} />;
  }

  if (gameState.phase === 'lobby') {
    return <Lobby 
      players={gameState.players} 
      roomCode={roomCode} 
      isHost={isHost} 
      onStart={multiplayer.startGame} 
    />;
  }

  if (gameState.phase === 'playing') {
    return <Game multiplayer={multiplayer} />;
  }

  if (gameState.phase === 'results') {
    return <Results multiplayer={multiplayer} />;
  }

  return <div>Loading...</div>;
}

export default App;