import React, { useState } from 'react';
import { Camera } from 'lucide-react';

interface LoginProps {
  onLogin: (name: string, avatar: string, roomCode?: string) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setAvatar(ev.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !avatar) {
      alert("Coloque um nome e uma foto de perfil!");
      return;
    }
    if (isJoining && !roomCode) {
      alert("Coloque o código da sala!");
      return;
    }
    onLogin(name, avatar, isJoining ? roomCode : undefined);
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="bg-gray-800 p-8 rounded-xl shadow-2xl w-full max-w-md">
        <h1 className="text-4xl font-bold text-center text-white mb-8">Video Phone</h1>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex flex-col items-center">
            <div className="relative group">
              <div className={`w-32 h-32 rounded-full overflow-hidden border-4 border-indigo-500 bg-gray-700 flex items-center justify-center cursor-pointer hover:bg-gray-600 transition ${avatar ? '' : 'border-dashed'}`}>
                {avatar ? (
                  <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <Camera className="w-12 h-12 text-gray-400" />
                )}
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleAvatarChange} 
                  className="absolute inset-0 opacity-0 cursor-pointer" 
                  required={!avatar}
                />
              </div>
              <p className="text-gray-400 mt-2 text-sm text-center">Foto de Perfil</p>
            </div>
          </div>

          <div>
            <label className="block text-gray-300 text-sm font-bold mb-2">Nickname</label>
            <input 
              type="text" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600 focus:border-indigo-500 focus:outline-none"
              placeholder="Seu nome"
              maxLength={15}
            />
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4">
            <button
              type="button"
              onClick={() => setIsJoining(false)}
              className={`py-3 rounded-lg font-bold transition ${!isJoining ? 'bg-indigo-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
            >
              Criar Sala
            </button>
            <button
              type="button"
              onClick={() => setIsJoining(true)}
              className={`py-3 rounded-lg font-bold transition ${isJoining ? 'bg-indigo-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
            >
              Entrar em Sala
            </button>
          </div>

          {isJoining && (
            <div className="animate-fade-in">
              <label className="block text-gray-300 text-sm font-bold mb-2">Código da Sala</label>
              <input 
                type="text" 
                value={roomCode} 
                onChange={e => setRoomCode(e.target.value.toUpperCase())} 
                className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600 focus:border-indigo-500 focus:outline-none uppercase text-center tracking-widest font-mono text-xl"
                placeholder="EXEMPLO"
                maxLength={6}
              />
            </div>
          )}

          <button 
            type="submit" 
            className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-lg text-lg transition shadow-lg mt-4"
          >
            {isJoining ? 'Entrar' : 'Criar Sala'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;