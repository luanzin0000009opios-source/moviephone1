import React, { useState } from 'react';
import { useMultiplayer } from '../useMultiplayer';
import VideoPlayer from './VideoPlayer';
import { ChevronRight, Clapperboard, Home } from 'lucide-react';

interface ResultsProps {
  multiplayer: ReturnType<typeof useMultiplayer>;
}

const Results: React.FC<ResultsProps> = ({ multiplayer }) => {
  const { gameState } = multiplayer;
  const chains = Object.values(gameState.chains);
  
  const [currentChainIndex, setCurrentChainIndex] = useState(0);
  const [visibleItems, setVisibleItems] = useState(1);

  const currentChain = chains[currentChainIndex];
  
  const handleNext = () => {
    if (visibleItems < currentChain.length) {
      setVisibleItems(prev => prev + 1);
    } else if (currentChainIndex < chains.length - 1) {
      setCurrentChainIndex(prev => prev + 1);
      setVisibleItems(1);
    }
  };

  const getAuthor = (id: string) => gameState.players.find(p => p.id === id);

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center p-4 py-8">
      <div className="w-full max-w-5xl bg-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[90vh]">
        
        <div className="bg-gray-700/50 p-6 border-b border-gray-600 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Clapperboard className="text-indigo-400 w-8 h-8" />
            <h1 className="text-3xl font-bold text-white">Resultados!</h1>
          </div>
          <span className="text-gray-400 font-bold uppercase tracking-wider">
            História {currentChainIndex + 1} de {chains.length}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-12">
          {currentChain.slice(0, visibleItems).map((item, idx) => {
            const author = getAuthor(item.authorId);
            return (
              <div key={idx} className="animate-fade-in-up flex flex-col md:flex-row gap-6 items-start bg-gray-700/20 p-6 rounded-2xl border border-gray-700">
                <div className="flex flex-col items-center gap-2 shrink-0 w-24">
                  <img src={author?.avatar} alt={author?.name} className="w-16 h-16 rounded-full object-cover border-2 border-indigo-400 shadow-lg" />
                  <span className="text-gray-300 font-bold text-sm text-center break-all">{author?.name}</span>
                </div>
                
                <div className="flex-1 w-full flex justify-center bg-gray-900/50 rounded-xl p-6 shadow-inner border border-gray-800 relative">
                  <div className="absolute top-0 left-0 bg-gray-800 text-gray-500 text-xs font-black uppercase px-3 py-1 rounded-br-lg rounded-tl-xl border-b border-r border-gray-700">
                    {item.type === 'text' ? 'Escreveu' : 'Editou o Vídeo'}
                  </div>
                  {item.type === 'text' ? (
                    <div className="text-4xl font-black text-white text-center break-words leading-tight py-8 px-4 w-full">
                      "{item.content as string}"
                    </div>
                  ) : (
                    <VideoPlayer videoData={item.content as any} autoPlay className="w-full max-w-2xl border-4 border-gray-800 shadow-2xl" />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-6 bg-gray-800 border-t border-gray-700 flex justify-end">
          {currentChainIndex === chains.length - 1 && visibleItems === currentChain.length ? (
            <button 
              onClick={() => window.location.reload()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 px-8 rounded-xl text-lg transition shadow-lg flex items-center gap-2"
            >
              <Home className="w-6 h-6" />
              Jogar Novamente
            </button>
          ) : (
            <button 
              onClick={handleNext}
              className="bg-green-500 hover:bg-green-600 text-white font-bold py-4 px-8 rounded-xl text-lg transition shadow-lg flex items-center gap-2"
            >
              Próximo
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>

      </div>
    </div>
  );
};

export default Results;