import { useState, useRef, useEffect } from 'react';
import { Play, Pause, Plus, Trash2, Image as ImageIcon, Film, Upload, Type, Music } from 'lucide-react';

export type MediaFile = {
  id: string;
  file?: File;
  type: 'image' | 'video' | 'text' | 'audio';
  url: string; // Object URL for preview
  duration: number; // in seconds
  textContent?: string;
  backgroundColor?: string;
  textColor?: string;
};

export type TimelineItem = {
  id: string;
  mediaId: string;
  duration: number;
};

interface VideoEditorProps {
  initialPrompt: string;
  onSubmit: (timeline: TimelineItem[], mediaFiles: MediaFile[]) => void;
  forceSubmit?: number;
}

export default function VideoEditor({ initialPrompt, onSubmit, forceSubmit }: VideoEditorProps) {
  const [mediaBin, setMediaBin] = useState<MediaFile[]>([]);

  useEffect(() => {
    if (forceSubmit && forceSubmit > 0) {
      onSubmit(timeline, mediaBin);
    }
  }, [forceSubmit]);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const totalDuration = timeline.reduce((acc, item) => {
    const media = mediaBin.find(m => m.id === item.mediaId);
    return acc + (media ? item.duration : 0);
  }, 0);

  // File import
  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newMedia: MediaFile[] = [];
    
    files.forEach(file => {
      // Check size limit (e.g., 10MB)
      if (file.size > 10 * 1024 * 1024) {
        alert(`Arquivo ${file.name} é muito grande! Limite de 10MB.`);
        return;
      }
      
      const isVideo = file.type.startsWith('video/');
      const isAudio = file.type.startsWith('audio/');
      const url = URL.createObjectURL(file);
      
      if (isVideo || isAudio) {
        const media = document.createElement(isVideo ? 'video' : 'audio');
        media.preload = 'metadata';
        media.onloadedmetadata = () => {
          setMediaBin(prev => [...prev, {
            id: Math.random().toString(36).substring(7),
            file,
            type: isVideo ? 'video' : 'audio',
            url,
            duration: media.duration || 5 // fallback
          }]);
        };
        media.src = url;
      } else {
        newMedia.push({
          id: Math.random().toString(36).substring(7),
          file,
          type: 'image',
          url,
          duration: 3 // Default 3 seconds for images
        });
      }
    });
    
    if (newMedia.length > 0) {
      setMediaBin(prev => [...prev, ...newMedia]);
    }
  };

  const addToTimeline = (media: MediaFile) => {
    setTimeline(prev => [...prev, {
      id: Math.random().toString(36).substring(7),
      mediaId: media.id,
      duration: media.duration
    }]);
  };

  const removeFromTimeline = (id: string) => {
    setTimeline(prev => prev.filter(item => item.id !== id));
  };

  // Playback logic
  useEffect(() => {
    let interval: number;
    if (isPlaying) {
      interval = window.setInterval(() => {
        setCurrentTime(prev => {
          if (prev >= totalDuration) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 0.1;
        });
      }, 100);
    }
    return () => clearInterval(interval);
  }, [isPlaying, totalDuration]);

  // Determine current media to show
  let accumulatedTime = 0;
  let currentMedia: MediaFile | undefined;
  let timeInCurrentMedia = 0;

  for (const item of timeline) {
    const media = mediaBin.find(m => m.id === item.mediaId);
    if (!media) continue;
    
    if (currentTime >= accumulatedTime && currentTime < accumulatedTime + item.duration) {
      currentMedia = media;
      timeInCurrentMedia = currentTime - accumulatedTime;
      break;
    }
    accumulatedTime += item.duration;
  }

  // Handle video playback syncing
  useEffect(() => {
    if (currentMedia?.type === 'video' && videoRef.current) {
      if (isPlaying) {
        // Sync time if it drifts too much
        if (Math.abs(videoRef.current.currentTime - timeInCurrentMedia) > 0.5) {
          videoRef.current.currentTime = timeInCurrentMedia;
        }
        if (videoRef.current.paused) {
          videoRef.current.play().catch(() => {});
        }
      } else {
        videoRef.current.pause();
        videoRef.current.currentTime = timeInCurrentMedia;
      }
    }
  }, [currentMedia, isPlaying, timeInCurrentMedia]);

  return (
    <div className="flex flex-col h-full bg-slate-900 text-white rounded-lg overflow-hidden border border-slate-700 shadow-xl">
      <div className="bg-slate-800 p-4 border-b border-slate-700 flex justify-between items-center">
        <div>
          <h2 className="text-sm text-slate-400 uppercase tracking-wider font-semibold">TEMA ATUAL</h2>
          <p className="text-xl font-bold text-blue-400">"{initialPrompt}"</p>
        </div>
        <button 
          onClick={() => onSubmit(timeline, mediaBin)}
          disabled={timeline.length === 0}
          className="bg-green-600 hover:bg-green-500 disabled:bg-slate-600 disabled:cursor-not-allowed px-6 py-2 rounded font-bold transition-colors"
        >
          Finalizar Vídeo
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Media Bin */}
        <div className="w-1/3 bg-slate-800/50 border-r border-slate-700 flex flex-col">
          <div className="p-3 border-b border-slate-700 flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold flex items-center gap-2">
                <Film size={18} />
                Mídias
              </h3>
              <div className="flex gap-1">
                <button 
                  onClick={() => {
                    const text = prompt("Digite o texto:");
                    if (text) {
                      setMediaBin(prev => [...prev, {
                        id: Math.random().toString(36).substring(7),
                        type: 'text',
                        url: '',
                        duration: 3,
                        textContent: text,
                        backgroundColor: '#1e293b',
                        textColor: '#ffffff'
                      }]);
                    }
                  }}
                  className="bg-slate-700 hover:bg-slate-600 p-1.5 rounded text-white transition-colors flex items-center gap-1 text-sm"
                  title="Adicionar Texto"
                >
                  <Type size={16} />
                </button>
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-blue-600 hover:bg-blue-500 p-1.5 rounded text-white transition-colors flex items-center gap-1 text-sm"
                  title="Importar Mídia"
                >
                  <Upload size={16} />
                </button>
              </div>
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              multiple 
              accept="image/*,video/*,audio/*" 
              onChange={handleFileImport}
            />
          </div>
          
          <div className="flex-1 overflow-y-auto p-3 grid grid-cols-2 gap-3 content-start">
            {mediaBin.length === 0 && (
              <div className="col-span-2 text-center text-slate-500 py-8 text-sm">
                Nenhuma mídia. Clique em Importar para adicionar imagens ou vídeos.
              </div>
            )}
            {mediaBin.map(media => (
              <div key={media.id} className="group relative aspect-video bg-black rounded overflow-hidden border border-slate-600 hover:border-blue-400 transition-colors">
                {media.type === 'image' ? (
                  <img src={media.url} alt="media" className="w-full h-full object-cover" />
                ) : media.type === 'video' ? (
                  <video src={media.url} className="w-full h-full object-cover" />
                ) : media.type === 'text' ? (
                  <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs" style={{ backgroundColor: media.backgroundColor, color: media.textColor }}>
                    <span className="line-clamp-3">{media.textContent}</span>
                  </div>
                ) : media.type === 'audio' ? (
                  <div className="w-full h-full flex items-center justify-center bg-slate-800">
                    <Music size={24} className="text-slate-400" />
                  </div>
                ) : null}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button 
                    onClick={() => addToTimeline(media)}
                    className="bg-blue-600 hover:bg-blue-500 p-2 rounded-full"
                  >
                    <Plus size={20} />
                  </button>
                </div>
                <div className="absolute bottom-1 right-1 bg-black/70 px-1 rounded text-[10px] flex items-center gap-1">
                  {media.type === 'image' ? <ImageIcon size={10} /> : media.type === 'video' ? <Film size={10} /> : media.type === 'audio' ? <Music size={10} /> : <Type size={10} />}
                  {media.duration.toFixed(1)}s
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Preview Player */}
        <div className="flex-1 bg-black flex flex-col items-center justify-center relative p-4">
          <div className="w-full max-w-2xl aspect-video bg-slate-900 border border-slate-800 rounded shadow-2xl relative overflow-hidden flex items-center justify-center" style={{ backgroundColor: currentMedia?.backgroundColor || '#0f172a' }}>
            {timeline.length === 0 ? (
              <div className="text-slate-600 text-lg">Adicione mídias à timeline para visualizar</div>
            ) : currentMedia ? (
              currentMedia.type === 'image' ? (
                <img src={currentMedia.url} className="w-full h-full object-contain" alt="preview" />
              ) : currentMedia.type === 'video' ? (
                <video 
                  ref={videoRef} 
                  src={currentMedia.url} 
                  className="w-full h-full object-contain" 
                  muted={false}
                  playsInline
                />
              ) : currentMedia.type === 'text' ? (
                <div className="w-full h-full flex items-center justify-center p-8 text-center" style={{ color: currentMedia.textColor }}>
                  <p className="text-2xl md:text-4xl font-black whitespace-pre-wrap">{currentMedia.textContent}</p>
                </div>
              ) : currentMedia.type === 'audio' ? (
                <div className="flex flex-col items-center justify-center">
                  <Music size={48} className="text-slate-500 mb-4 animate-pulse" />
                  <audio ref={videoRef as any} src={currentMedia.url} />
                </div>
              ) : null
            ) : (
              <div className="text-slate-600 text-lg">Fim do vídeo</div>
            )}
          </div>
          
          {/* Player Controls */}
          <div className="mt-6 flex items-center gap-4 w-full max-w-2xl">
            <button 
              onClick={() => setIsPlaying(!isPlaying)}
              className="bg-white text-black p-3 rounded-full hover:bg-slate-200 transition-colors"
            >
              {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
            </button>
            <div className="flex-1">
              <div className="text-xs text-slate-400 mb-1 flex justify-between">
                <span>{currentTime.toFixed(1)}s</span>
                <span>{totalDuration.toFixed(1)}s</span>
              </div>
              <div className="h-2 bg-slate-800 rounded-full overflow-hidden relative">
                <div 
                  className="absolute top-0 left-0 h-full bg-blue-500 transition-all duration-100 ease-linear"
                  style={{ width: `${totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="h-48 bg-slate-800 border-t border-slate-700 p-4 flex flex-col">
        <h3 className="text-sm font-semibold mb-3 text-slate-300 uppercase tracking-wider">Timeline</h3>
        <div className="flex-1 bg-slate-900 rounded border border-slate-700 overflow-x-auto flex items-center px-4 gap-2">
          {timeline.length === 0 && (
            <div className="text-slate-500 text-sm w-full text-center">
              A timeline está vazia. Importe e adicione mídias.
            </div>
          )}
          {timeline.map((item, index) => {
            const media = mediaBin.find(m => m.id === item.mediaId);
            if (!media) return null;
            
            return (
              <div key={item.id} className="relative group shrink-0 h-24 border border-slate-600 rounded bg-black overflow-hidden" style={{ width: `${Math.max(80, media.duration * 20)}px`, backgroundColor: media.backgroundColor }}>
                {media.type === 'image' ? (
                  <img src={media.url} className="w-full h-full object-cover opacity-70" alt="timeline" />
                ) : media.type === 'video' ? (
                  <video src={media.url} className="w-full h-full object-cover opacity-70" />
                ) : media.type === 'text' ? (
                  <div className="w-full h-full flex items-center justify-center p-2 text-[8px] leading-tight text-center" style={{ color: media.textColor }}>
                    <span className="line-clamp-4">{media.textContent}</span>
                  </div>
                ) : media.type === 'audio' ? (
                  <div className="w-full h-full flex items-center justify-center bg-slate-800">
                    <Music size={16} className="text-slate-400" />
                  </div>
                ) : null}
                
                <div className="absolute top-1 left-1 bg-black/80 text-white text-[10px] px-1.5 rounded font-mono">
                  {index + 1}
                </div>
                
                <button 
                  onClick={() => removeFromTimeline(item.id)}
                  className="absolute inset-0 bg-red-500/80 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
