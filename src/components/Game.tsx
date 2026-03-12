import React, { useState, useEffect } from 'react';
import { useMultiplayer, Item } from '../useMultiplayer';
import VideoEditor from './VideoEditor';
import { PenTool, Film, CheckCircle2, Clock } from 'lucide-react';
import VideoPlayer from './VideoPlayer';

interface GameProps {
  multiplayer: ReturnType<typeof useMultiplayer>;
}

const Game: React.FC<GameProps> = ({ multiplayer }) => {
  const { gameState, me, submitTurn } = multiplayer;
  const [submitted, setSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [forceSubmit, setForceSubmit] = useState(0);
  
  const myTask = gameState.tasks[me!.id];
  const previousItem = myTask?.previousItem;

  useEffect(() => {
    setSubmitted(false);
    setForceSubmit(0);
  }, [gameState.currentRound]);

  useEffect(() => {
    if (!gameState.roundEndTime || submitted) return;
    
    const interval = window.setInterval(() => {
      const remaining = Math.max(0, Math.floor((gameState.roundEndTime! - Date.now()) / 1000));
      setTimeLeft(remaining);
      
      if (remaining === 0) {
        clearInterval(interval);
        setForceSubmit(prev => prev + 1);
      }
    }, 1000);
    
    return () => clearInterval(interval);
  }, [gameState.roundEndTime, submitted]);

  const handleSubmit = (item: Item) => {
    if (submitted) return;
    submitTurn(item);
    setSubmitted(true);
  };

  if (!myTask) return <div>Carregando tarefa...</div>;

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center p-4 py-12">
      <div className="w-full max-w-4xl bg-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[85vh]">
        
        {/* Header */}
        <div className="bg-gray-700/50 p-6 border-b border-gray-600 flex justify-between items-center">
          <div className="flex flex-col">
            <span className="text-gray-400 text-sm font-bold uppercase tracking-wider mb-1">Rodada {gameState.currentRound} de {gameState.totalRounds}</span>
            <div className="flex items-center gap-3">
              {myTask.taskType === 'text' ? (
                <PenTool className="text-yellow-400 w-6 h-6" />
              ) : (
                <Film className="text-blue-400 w-6 h-6" />
              )}
              <h1 className="text-2xl font-bold text-white">
                {myTask.taskType === 'text' ? (
                  previousItem ? "O que está acontecendo no vídeo?" : "Escreva uma situação engraçada"
                ) : (
                  "Edite um vídeo para esta frase"
                )}
              </h1>
            </div>
          </div>
          {!submitted && gameState.roundEndTime && (
            <div className={`flex items-center gap-2 text-2xl font-black ${timeLeft <= 10 ? 'text-red-500 animate-pulse' : 'text-indigo-400'}`}>
              <Clock size={28} />
              {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col">
          {submitted ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-6">
              <CheckCircle2 className="w-24 h-24 text-green-500 animate-bounce" />
              <h2 className="text-3xl font-bold text-white">Pronto!</h2>
              <p className="text-gray-400 text-lg max-w-md">Esperando os outros jogadores terminarem...</p>
              
              <div className="w-full max-w-sm mt-8">
                <div className="flex justify-between text-sm text-gray-500 mb-2">
                  <span>Jogadores Prontos</span>
                  <span>{Object.keys(gameState.pendingItems).length} / {gameState.players.length}</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
                  <div 
                    className="bg-green-500 h-full transition-all duration-500"
                    style={{ width: `${(Object.keys(gameState.pendingItems).length / gameState.players.length) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col">
              {/* Previous item context */}
              {previousItem && (
                <div className="mb-8 p-6 bg-gray-700/30 rounded-xl border border-gray-600/50">
                  <span className="text-gray-400 text-sm font-bold uppercase tracking-widest mb-3 block text-center">Referência</span>
                  {previousItem.type === 'text' ? (
                    <div className="text-3xl font-black text-white text-center break-words py-4">
                      "{previousItem.content as string}"
                    </div>
                  ) : (
                    <div className="flex justify-center w-full max-h-64">
                      <VideoPlayer videoData={previousItem.content as any} className="shadow-xl border-4 border-gray-600 w-full object-contain" />
                    </div>
                  )}
                </div>
              )}

              {/* Current task input */}
              <div className={`flex-1 flex flex-col ${myTask.taskType === 'text' ? 'justify-center' : 'min-h-0'}`}>
                {myTask.taskType === 'text' ? (
                  <TextInput forceSubmit={forceSubmit} onSubmit={(text) => handleSubmit({ type: 'text', content: text, authorId: me!.id })} />
                ) : (
                  <VideoEditor 
                    initialPrompt={previousItem?.content as string}
                    forceSubmit={forceSubmit}
                    onSubmit={async (timeline, mediaFiles) => {
                      // Convert MediaFiles to MediaItems (with ArrayBuffer)
                      const media = await Promise.all(mediaFiles.map(async mf => {
                        let buffer: ArrayBuffer | undefined = undefined;
                        if (mf.file) {
                          buffer = await mf.file.arrayBuffer();
                        }
                        return {
                          id: mf.id,
                          type: mf.type,
                          fileData: buffer,
                          mimeType: mf.file?.type,
                          duration: mf.duration,
                          textContent: mf.textContent,
                          backgroundColor: mf.backgroundColor,
                          textColor: mf.textColor
                        };
                      }));
                      
                      const videoData = { media, timeline };
                      handleSubmit({ type: 'video', content: videoData, authorId: me!.id });
                    }} 
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const TextInput: React.FC<{ forceSubmit?: number; onSubmit: (text: string) => void }> = ({ forceSubmit, onSubmit }) => {
  const [text, setText] = useState('');
  
  useEffect(() => {
    if (forceSubmit && forceSubmit > 0) {
      onSubmit(text.trim() || 'Sem tempo irmão');
    }
  }, [forceSubmit]);

  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto w-full">
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        className="w-full p-6 text-2xl bg-gray-700 text-white rounded-xl border-2 border-gray-600 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 transition resize-none h-40 shadow-inner placeholder-gray-500"
        placeholder="Digite algo criativo..."
        maxLength={100}
      />
      <div className="flex justify-between items-center">
        <span className="text-gray-500 font-mono text-sm">{text.length}/100</span>
        <button 
          onClick={() => { if(text.trim()) onSubmit(text.trim()); }}
          disabled={!text.trim()}
          className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-700 disabled:text-gray-500 text-white font-bold py-4 px-12 rounded-xl text-lg transition shadow-lg flex items-center gap-2"
        >
          <CheckCircle2 className="w-6 h-6" />
          Enviar
        </button>
      </div>
    </div>
  );
};

export default Game;