import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, RotateCcw, Settings } from 'lucide-react';

const formatTime = (seconds) => {
  if (isNaN(seconds)) return '00:00';
  const date = new Date(seconds * 1000);
  const hh = date.getUTCHours();
  const mm = date.getUTCMinutes();
  const ss = date.getUTCSeconds().toString().padStart(2, '0');
  if (hh) return `${hh}:${mm.toString().padStart(2, '0')}:${ss}`;
  return `${mm}:${ss}`;
};

const QUALITY_LABELS = {
  highres: 'Highest',
  hd2160: '4K',
  hd1440: '1440p',
  hd1080: '1080p',
  hd720: '720p',
  large: '480p',
  medium: '360p',
  small: '240p',
  tiny: '144p',
  auto: 'Auto'
};

export default function CustomVideoPlayer({ ytId, title, maxDuration = 60, topOffset = -60, startAt = 0 }) {
  const MAX_DURATION = maxDuration;
  const containerRef = useRef(null);
  const iframeRef = useRef(null);
  const playerRef = useRef(null);

  const [playing, setPlaying] = useState(false);
  const [isEnded, setIsEnded] = useState(false);

  // === AUTOPLAY MUTED TOGGLE (1/4) ===
  // To revert to "Autoplay Muted": change useState(false) to useState(true)
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(0.8);
  const [played, setPlayed] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showControls, setShowControls] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [qualities, setQualities] = useState([]);
  const [currentQuality, setCurrentQuality] = useState('auto');


  let controlsTimeout = useRef(null);

  // Load YouTube Iframe API
  useEffect(() => {
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = "https://www.youtube.com/iframe_api";
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
    }

    const initPlayer = () => {
      playerRef.current = new window.YT.Player(iframeRef.current, {
        events: {
          'onReady': (event) => {
            setDuration(Math.min(event.target.getDuration(), MAX_DURATION));

            // Forcefully turn off captions for users who have it on globally
            try {
              event.target.unloadModule("captions");
              event.target.unloadModule("cc");
            } catch (err) {
              console.log("Could not unload captions module", err);
            }
            // === AUTOPLAY MUTED TOGGLE (2/4) ===
            // To revert to "Autoplay Muted": 
            // 1. Uncomment: event.target.mute();
            // 2. Uncomment: event.target.playVideo();
            // 3. Uncomment: setPlaying(true);
            // 4. Comment out: event.target.unMute(); and event.target.setVolume(80);

            // --- Current Behavior: Click-to-play with sound ON ---
            // event.target.unMute();
            // event.target.setVolume(80);

            // --- Previous Behavior: Autoplay Muted ---
            event.target.mute();
            event.target.playVideo();
            setPlaying(true);
          },
          'onStateChange': (event) => {
            if (event.data === window.YT.PlayerState.PLAYING) {
              setPlaying(true);
              setIsEnded(false);
              setDuration(Math.min(event.target.getDuration(), MAX_DURATION));

              // Forcefully turn off captions immediately when video starts playing
              try {
                event.target.unloadModule("captions");
                event.target.unloadModule("cc");
                event.target.setOption("captions", "track", {});
              } catch (err) { }

              // Get available qualities
              const available = event.target.getAvailableQualityLevels();
              if (available && available.length > 0) {
                setQualities(available);
              }
              setCurrentQuality(event.target.getPlaybackQuality());

            } else if (event.data === window.YT.PlayerState.PAUSED) {
              setPlaying(false);
            } else if (event.data === window.YT.PlayerState.ENDED) {
              setPlaying(false);
              setIsEnded(true);
            }
          }
        }
      });
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      window.onYouTubeIframeAPIReady = initPlayer;
    }

    return () => {
      if (playerRef.current && playerRef.current.destroy) {
        playerRef.current.destroy();
      }
    };
  }, [ytId]);

  // Update progress bar
  useEffect(() => {
    let interval;
    if (playing) {
      interval = setInterval(() => {
        if (playerRef.current && playerRef.current.getCurrentTime) {
          const currentTime = playerRef.current.getCurrentTime();
          const trueDur = playerRef.current.getDuration();
          const effectiveMax = startAt + MAX_DURATION;
          const dur = Math.min(trueDur, effectiveMax) - startAt;

          if (currentTime >= effectiveMax) {
            playerRef.current.pauseVideo();
            playerRef.current.seekTo(startAt);
            setPlaying(false);
            setIsEnded(true);
            setPlayed(1);
          } else if (dur > 0) {
            setPlayed((currentTime - startAt) / dur);
            if (isEnded && currentTime < effectiveMax) setIsEnded(false);
          }
        }
      }, 500);
    }
    return () => clearInterval(interval);
  }, [playing]);

  const handleMouseMove = () => {
    setShowControls(true);
    setIsHovering(true);
    clearTimeout(controlsTimeout.current);
    controlsTimeout.current = setTimeout(() => {
      if (playing) {
        setShowControls(false);
        setIsHovering(false);
      }
    }, 2500);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    if (playing) {
      setShowControls(false);
      setShowSettingsMenu(false);
    }
  };

  const togglePlay = (e) => {
    e.stopPropagation();
    if (isEnded) {
      playerRef.current?.seekTo(startAt, true);
      playerRef.current?.playVideo();
      setIsEnded(false);
      setPlaying(true);
    } else if (playing) {
      playerRef.current?.pauseVideo();
    } else {
      // We still try programmatic play for the bottom controls, 
      // but the main video area will handle native clicks if this is blocked.
      playerRef.current?.playVideo();
    }
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    const player = playerRef.current;
    if (!player) return;

    if (muted) {
      player.unMute();
      player.setVolume(Math.round(volume * 100));
      
      const state = player.getPlayerState();
      if (state === window.YT.PlayerState.PAUSED || state === window.YT.PlayerState.UNSTARTED) {
        player.playVideo();
      }
      
      setMuted(false);
      setPlaying(true);
    } else {
      player.mute();
      setMuted(true);
    }
  };

  const handleVolumeChange = (e) => {
    e.stopPropagation();
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    const player = playerRef.current;
    if (!player) return;
    if (newVolume === 0) {
      player.mute();
      setMuted(true);
    } else {
      player.unMute();
      player.setVolume(newVolume * 100);
      
      const state = player.getPlayerState();
      if (state === window.YT.PlayerState.PAUSED || state === window.YT.PlayerState.UNSTARTED) {
        player.playVideo();
      }
      
      setMuted(false);
      setPlaying(true);
    }
  };

  const handleSeekChange = (e) => {
    const fraction = parseFloat(e.target.value);
    setPlayed(fraction);
    if (playerRef.current && playerRef.current.seekTo) {
      playerRef.current.seekTo(startAt + (MAX_DURATION * fraction), true);
    }
  };

  const toggleFullscreen = (e) => {
    e.stopPropagation();
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable full-screen mode: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  const handleQualityChange = (quality, e) => {
    e.stopPropagation();
    if (playerRef.current && playerRef.current.setPlaybackQuality) {
      playerRef.current.setPlaybackQuality(quality);
    }
    setCurrentQuality(quality);
    setShowSettingsMenu(false);
  };

  return (
    <div
      ref={containerRef}
      className="w-full aspect-video bg-black rounded-xl overflow-hidden relative z-20 group"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={togglePlay}
    >
      {/* 
        The native iframe.
        When playing, we set pointer-events-none so our custom UI controls the clicks.
        When PAUSED/FROZEN (playing === false), we remove pointer-events-none so the user can 
        click the YouTube iframe directly. This is the ONLY way to bypass the browser's 
        cross-origin audio block in strict nested iframes.
      */}
      <div
        className={`absolute left-0 w-full h-[calc(100%+110px)] ${playing ? 'pointer-events-none' : ''}`}
        style={{ top: `${topOffset}px` }}
      >
        <iframe
          ref={iframeRef}
          width="100%"
          height="100%"
          // === AUTOPLAY MUTED TOGGLE (3/4) ===
          // To revert to "Autoplay Muted": change 'autoplay=0&mute=0' to 'autoplay=1&mute=1'
          src={`https://www.youtube.com/embed/${ytId}?start=${startAt}&enablejsapi=1&autoplay=1&mute=1&controls=0&disablekb=1&fs=0&modestbranding=1&rel=0&cc_load_policy=0&iv_load_policy=3`}
          title={title}
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        ></iframe>
      </div>

      {/* Center Replay Overlay when video ends */}
      {isEnded && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 pointer-events-none"
        >
          <div className="flex flex-col items-center gap-3">
            <div className="bg-black/50 p-4 rounded-full backdrop-blur-sm border border-white/10">
              <RotateCcw size={40} className="text-white" strokeWidth={2.5} />
            </div>
          </div>
        </div>
      )}

      {/* Center Play Overlay when paused/frozen */}
      {!playing && !isEnded && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-black/40 pointer-events-none transition-all duration-300"
        >
          <div className="flex flex-col items-center gap-3 -translate-y-1.5">
            <div className="bg-black/50 p-2.5 rounded-full backdrop-blur-sm border border-white/10 flex items-center justify-center w-14 h-14">
              <Play size={32} className="text-white ml-1" strokeWidth={2.5} fill="currentColor" />
            </div>
          </div>
        </div>
      )}

      {/* Center Play Overlay for initial start */}
      {/* === AUTOPLAY MUTED TOGGLE (4/4) === */}
      {/* To revert to "Autoplay Muted": you can safely delete this entire Center Play Overlay block, or just leave it (it won't show if playing is true) */}

      {/* Custom Controls Overlay */}
      <div
        className={`absolute bottom-0 left-0 right-0 p-4 pt-12 bg-gradient-to-t from-black/80 to-transparent transition-opacity duration-300 flex flex-col gap-2 ${showControls ? 'opacity-100' : 'opacity-0'}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Progress Bar */}
        <div className="w-full flex items-center h-4 cursor-pointer group/scrub">
          <input
            type="range"
            min={0}
            max={0.999999}
            step="any"
            value={played}
            onChange={handleSeekChange}
            className="w-full h-1 bg-white/30 rounded-full appearance-none cursor-pointer hover:h-2 hover:bg-white/40 transition-all [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-red-600 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:opacity-0 group-hover/scrub:[&::-webkit-slider-thumb]:opacity-100"
            style={{
              background: `linear-gradient(to right, #ff0000 0%, #ff0000 ${played * 100}%, rgba(255,255,255,0.3) ${played * 100}%, rgba(255,255,255,0.3) 100%)`
            }}
          />
        </div>

        {/* Controls Row */}
        <div className="flex items-center justify-between text-white">
          <div className="flex items-center gap-4">
            <button type="button" onClick={togglePlay} className="hover:opacity-80 transition-opacity">
              {isEnded ? <RotateCcw size={24} /> : playing ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
            </button>

            <div className="flex items-center gap-2 group/vol">
              <button type="button" onClick={toggleMute} className="hover:opacity-80 transition-opacity">
                {muted || volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-0 overflow-hidden group-hover/vol:w-16 h-1 bg-white/30 rounded-full appearance-none transition-all duration-300 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2 [&::-webkit-slider-thumb]:h-2 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full"
                style={{
                  background: `linear-gradient(to right, white 0%, white ${(muted ? 0 : volume) * 100}%, rgba(255,255,255,0.3) ${(muted ? 0 : volume) * 100}%, rgba(255,255,255,0.3) 100%)`
                }}
              />
            </div>

            <span className="text-xs font-medium opacity-90 tracking-wide">
              {formatTime(played * duration)} / {formatTime(duration)}
            </span>
          </div>

          <div className="flex items-center gap-4 relative">
            <button
              type="button"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowSettingsMenu(!showSettingsMenu); }}
              className={`hover:opacity-80 transition-opacity ${showSettingsMenu ? 'opacity-100 rotate-90' : 'opacity-80'} transition-transform duration-300`}
            >
              <Settings size={20} />
            </button>

            {/* Quality Settings Menu */}
            {showSettingsMenu && (
              <div
                className="absolute bottom-10 right-0 bg-black/90 backdrop-blur-md rounded-lg p-2 min-w-[120px] flex flex-col gap-1 border border-white/10 z-50 shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-xs font-semibold text-white/50 px-3 py-1 uppercase tracking-wider">Quality</div>
                {qualities.length > 0 ? (
                  qualities.map(q => (
                    <button
                      type="button"
                      key={q}
                      onClick={(e) => handleQualityChange(q, e)}
                      className={`text-left px-3 py-1.5 text-sm rounded hover:bg-white/10 transition-colors flex items-center justify-between ${currentQuality === q ? 'text-white font-bold bg-white/5' : 'text-white/80'}`}
                    >
                      {QUALITY_LABELS[q] || q}
                      {currentQuality === q && <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>}
                    </button>
                  ))
                ) : (
                  <button
                    type="button"
                    onClick={(e) => handleQualityChange('auto', e)}
                    className="text-left px-3 py-1.5 text-sm rounded hover:bg-white/10 transition-colors text-white font-bold bg-white/5 flex items-center justify-between"
                  >
                    Auto
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
                  </button>
                )}
              </div>
            )}

            <button type="button" onClick={toggleFullscreen} className="hover:opacity-80 transition-opacity">
              <Maximize size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
