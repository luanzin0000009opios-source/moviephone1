import React, { useRef, useEffect, useState } from 'react';
import { ContentTimeline, MediaItem } from '../useMultiplayer';
import { Play, Pause } from 'lucide-react';

interface VideoPlayerProps {
  videoData: ContentTimeline;
  className?: string;
  autoPlay?: boolean;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({ videoData, className = '', autoPlay = false }) => {
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [currentTime, setCurrentTime] = useState(0);
  const [mediaUrls, setMediaUrls] = useState<Record<string, string>>({});
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { media = [], timeline = [] } = videoData;

  useEffect(() => {
    const newUrls: Record<string, string> = {};
    media.forEach((m: MediaItem) => {
      if (m.type === 'text') {
        newUrls[m.id] = m.textContent || '';
      } else if (m.fileData && m.mimeType) {
        try {
          const blob = new Blob([m.fileData], { type: m.mimeType });
          newUrls[m.id] = URL.createObjectURL(blob);
        } catch (e) {
          console.error("Error creating blob url for", m.id, e);
        }
      }
    });
    setMediaUrls(newUrls);

    return () => {
      Object.values(newUrls).forEach(url => {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
    };
  }, [media]);

  const totalDuration = timeline.reduce((acc, item) => {
    const m = media.find(m => m.id === item.mediaId);
    return acc + (m ? item.duration : 0);
  }, 0);

  useEffect(() => {
    let interval: number;
    if (isPlaying && totalDuration > 0) {
      interval = window.setInterval(() => {
        setCurrentTime(prev => {
          if (prev >= totalDuration) {
            setIsPlaying(false);
            return 0; // Or loop? Let's just stop at end
          }
          return prev + 0.1;
        });
      }, 100);
    }
    return () => clearInterval(interval);
  }, [isPlaying, totalDuration]);

  let accumulatedTime = 0;
  let currentMedia: MediaItem | undefined;
  let timeInCurrentMedia = 0;

  for (const item of timeline) {
    const m = media.find(m => m.id === item.mediaId);
    if (!m) continue;
    
    if (currentTime >= accumulatedTime && currentTime < accumulatedTime + item.duration) {
      currentMedia = m;
      timeInCurrentMedia = currentTime - accumulatedTime;
      break;
    }
    accumulatedTime += item.duration;
  }

  // Handle video playback syncing
  useEffect(() => {
    if (currentMedia?.type === 'video' && videoRef.current) {
      if (isPlaying) {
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

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
    if (!isPlaying && currentTime >= totalDuration) {
      setCurrentTime(0);
    }
  };

  if (!mediaUrls || Object.keys(mediaUrls).length === 0 || timeline.length === 0) {
    return (
      <div className={`flex items-center justify-center bg-black text-white ${className}`}>
        Vídeo vazio
      </div>
    );
  }

  return (
    <div 
      className={`relative flex flex-col overflow-hidden rounded-lg bg-black group aspect-video ${className}`} 
      ref={containerRef}
      onClick={togglePlay}
    >
      <div className="w-full h-full relative flex items-center justify-center" style={{ backgroundColor: currentMedia?.backgroundColor || 'black' }}>
        {currentMedia ? (
          currentMedia.type === 'image' ? (
            <img src={mediaUrls[currentMedia.id]} className="w-full h-full object-contain" alt="frame" />
          ) : currentMedia.type === 'video' ? (
            <video 
              ref={videoRef} 
              src={mediaUrls[currentMedia.id]} 
              className="w-full h-full object-contain" 
              playsInline
            />
          ) : currentMedia.type === 'text' ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center" style={{ color: currentMedia.textColor || 'white' }}>
              <p className="text-3xl md:text-5xl font-black whitespace-pre-wrap leading-tight drop-shadow-lg">
                {currentMedia.textContent}
              </p>
            </div>
          ) : currentMedia.type === 'audio' ? (
            <div className="flex flex-col items-center justify-center opacity-70">
              <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-4 shadow-lg animate-pulse">
                <span className="text-3xl">🎵</span>
              </div>
              <audio 
                ref={videoRef as any} 
                src={mediaUrls[currentMedia.id]} 
              />
            </div>
          ) : null
        ) : (
           <div className="w-full h-full bg-black flex items-center justify-center text-white/50 text-xl font-bold">
              FIM
           </div>
        )}
      </div>

      {/* Controls Overlay */}
      <div 
        className={`absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity duration-300 ${isPlaying ? 'opacity-0' : 'opacity-100'}`}
      >
        <button className="bg-white/20 hover:bg-white/40 p-4 rounded-full backdrop-blur-sm transition-all transform hover:scale-110">
          {isPlaying ? <Pause size={48} className="text-white" fill="white" /> : <Play size={48} className="text-white ml-2" fill="white" />}
        </button>
      </div>

      {/* Progress Bar */}
      <div className="absolute bottom-0 left-0 right-0 h-2 bg-black/50 overflow-hidden">
        <div 
          className="h-full bg-red-600 transition-all duration-100 ease-linear"
          style={{ width: `${totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0}%` }}
        />
      </div>
    </div>
  );
};

export default VideoPlayer;