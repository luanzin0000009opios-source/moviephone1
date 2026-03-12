import React from 'react';
import { Player } from '../useMultiplayer';
import { Users, Play, Copy, CheckCircle } from 'lucide-react';
import { useState } from 'react';

interface LobbyProps {
  players: Player[];
  roomCode: string;
  isHost: boolean;
  onStart: () => void;
}

const Lobby: React.FC<LobbyProps> = ({ players, roomCode, isHost, onStart }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center p-4">
      <div className="bg-gray-800 p-8 rounded-xl shadow-2xl w-full max-w-2xl">
        <div className="flex justify-between items-center mb-8 border-b border-gray-700 pb-6">
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Users className="text-indigo-500 w-8 h-8" /> 
            Lobby
          </h1>
          <div className="bg-gray-900 px-6 py-3 rounded-lg border border-gray-700 flex items-center gap-4 group">
            <div className="flex flex-col">
              <span className="text-gray-400 text-xs uppercase font-bold tracking-wider">Código da Sala</span>
              <span className="text-2xl font-mono text-white tracking-widest font-bold">{roomCode}</span>
            </div>
            <button 
              onClick={handleCopy}
              className="p-2 hover:bg-gray-800 rounded-md transition text-gray-400 hover:text-white"
              title="Copiar Código"
            >
              {copied ? <CheckCircle className="w-6 h-6 text-green-500" /> : <Copy className="w-6 h-6" />}
            </button>
          </div>
        </div>

        <div className="mb-8">
          <h2 className="text-gray-400 text-sm uppercase font-bold tracking-wider mb-4">
            Jogadores ({players.length})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {players.map(p => (
              <div key={p.id} className="bg-gray-700 rounded-xl p-4 flex flex-col items-center gap-3 relative overflow-hidden group">
                {p.isHost && (
                  <span className="absolute top-0 right-0 bg-indigo-500 text-white text-[10px] font-bold px-2 py-1 rounded-bl-lg">
                    HOST
                  </span>
                )}
                <img src={p.avatar} alt={p.name} className="w-16 h-16 rounded-full object-cover border-2 border-indigo-400" />
                <span className="text-white font-medium truncate w-full text-center">{p.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-center mt-10">
          {isHost ? (
            <button 
              onClick={onStart}
              disabled={players.length < 2}
              className={`flex items-center gap-2 px-8 py-4 rounded-lg text-lg font-bold transition shadow-lg w-full md:w-auto justify-center
                ${players.length >= 2 
                  ? 'bg-green-500 hover:bg-green-600 text-white cursor-pointer' 
                  : 'bg-gray-700 text-gray-400 cursor-not-allowed'}`}
            >
              <Play className="w-6 h-6" />
              {players.length >= 2 ? 'Iniciar Jogo' : 'Esperando mais jogadores...'}
            </button>
          ) : (
            <div className="flex items-center gap-3 text-gray-400 text-lg animate-pulse">
              <Users className="w-6 h-6" />
              Esperando o host iniciar...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Lobby;