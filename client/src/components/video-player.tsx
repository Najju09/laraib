import { useState, useRef, useEffect, useCallback } from "react";
import { Play, Pause, Maximize, Volume2, VolumeX, Loader2 } from "lucide-react";

interface VideoPlayerProps {
  src: string;
  compact?: boolean;
  dataTestId?: string;
  /** When true, clicking the video body opens an external handler instead of toggling play */
  onExpand?: () => void;
  /** Cover vs contain for the video element */
  objectFit?: "cover" | "contain";
  /** Aspect ratio class, defaults to 16/9 */
  aspectClass?: string;
}

export function VideoPlayer({
  src,
  compact,
  dataTestId,
  onExpand,
  objectFit = "contain",
  aspectClass = "aspect-video",
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [duration, setDuration] = useState("0:00");
  const [currentTime, setCurrentTime] = useState("0:00");
  const [progress, setProgress] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [showControls, setShowControls] = useState(false);
  const [loading, setLoading] = useState(true);
  const [metaReady, setMetaReady] = useState(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout>>();

  const formatTime = (seconds: number) => {
    if (!isFinite(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Reset visible state when src changes
    setPlaying(false);
    setProgress(0);
    setBuffered(0);
    setCurrentTime("0:00");
    setMetaReady(false);
    setLoading(true);

    const onLoadedMetadata = () => {
      setDuration(formatTime(video.duration));
      setMetaReady(true);
    };
    const onCanPlay = () => setLoading(false);
    const onWaiting = () => setLoading(true);
    const onTimeUpdate = () => {
      setCurrentTime(formatTime(video.currentTime));
      setProgress(video.duration ? (video.currentTime / video.duration) * 100 : 0);
    };
    const onProgress = () => {
      if (video.buffered.length > 0 && video.duration) {
        const end = video.buffered.end(video.buffered.length - 1);
        setBuffered((end / video.duration) * 100);
      }
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnded = () => {
      setPlaying(false);
      setProgress(0);
      setCurrentTime("0:00");
    };
    const onVolumeChange = () => setMuted(video.muted);

    video.addEventListener("loadedmetadata", onLoadedMetadata);
    video.addEventListener("canplay", onCanPlay);
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("timeupdate", onTimeUpdate);
    video.addEventListener("progress", onProgress);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("ended", onEnded);
    video.addEventListener("volumechange", onVolumeChange);

    return () => {
      video.removeEventListener("loadedmetadata", onLoadedMetadata);
      video.removeEventListener("canplay", onCanPlay);
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("timeupdate", onTimeUpdate);
      video.removeEventListener("progress", onProgress);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("volumechange", onVolumeChange);
    };
  }, [src]);

  const togglePlay = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (onExpand) {
      onExpand();
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [onExpand]);

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  };

  const goFullscreen = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (video?.requestFullscreen) {
      video.requestFullscreen();
    }
  };

  const handleSeek = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    const bar = progressRef.current;
    if (!video || !bar || !video.duration) return;
    const rect = bar.getBoundingClientRect();
    const fraction = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    video.currentTime = fraction * video.duration;
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (playing) setShowControls(false);
    }, 2500);
  };

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  const controlsVisible = showControls || !playing;

  return (
    <div
      className={`${aspectClass} relative rounded-md overflow-hidden bg-black cursor-pointer group/player`}
      onClick={togglePlay}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        if (playing) setShowControls(false);
      }}
      data-testid={dataTestId}
    >
      <video
        ref={videoRef}
        src={src}
        className={`w-full h-full ${objectFit === "cover" ? "object-cover" : "object-contain"}`}
        preload="metadata"
        playsInline
        muted={muted}
        controls={false}
      />

      {/* Loading spinner */}
      {loading && metaReady && playing && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 pointer-events-none">
          <Loader2 className="w-6 h-6 text-white animate-spin" />
        </div>
      )}

      {/* Play overlay */}
      {!playing && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 transition-all duration-300 group-hover/player:bg-black/30">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/95 backdrop-blur-sm flex items-center justify-center shadow-xl transform transition-transform duration-300 group-hover/player:scale-110">
            <Play className="w-5 h-5 text-neutral-900 ml-0.5" fill="currentColor" />
          </div>
        </div>
      )}

      {/* Controls bar */}
      <div
        className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent transition-opacity duration-300 ${
          controlsVisible ? "opacity-100" : "opacity-0"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Progress bar */}
        <div
          ref={progressRef}
          className="w-full h-1 cursor-pointer group/progress hover:h-1.5 transition-all"
          onClick={handleSeek}
          data-testid={dataTestId ? `${dataTestId}-progress` : undefined}
        >
          <div className="w-full h-full bg-white/20 relative">
            {/* Buffered */}
            <div
              className="absolute inset-y-0 left-0 bg-white/30"
              style={{ width: `${buffered}%` }}
            />
            {/* Played */}
            <div
              className="h-full bg-primary relative transition-[width] duration-100"
              style={{ width: `${progress}%` }}
            >
              <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-2.5 h-2.5 rounded-full bg-primary shadow-md opacity-0 group-hover/progress:opacity-100 transition-opacity" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 px-2.5 py-2">
          <button
            onClick={togglePlay}
            className="text-white shrink-0 hover:text-white/80 transition"
            data-testid={dataTestId ? `${dataTestId}-toggle` : undefined}
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" fill="currentColor" />}
          </button>
          <button
            onClick={toggleMute}
            className="text-white shrink-0 hover:text-white/80 transition"
            data-testid={dataTestId ? `${dataTestId}-mute` : undefined}
            aria-label={muted ? "Unmute" : "Mute"}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <span className="text-white text-[10px] sm:text-xs tabular-nums shrink-0 font-medium">
            {currentTime} <span className="opacity-60">/</span> {duration}
          </span>
          <div className="flex-1" />
          {!compact && (
            <button
              onClick={goFullscreen}
              className="text-white shrink-0 hover:text-white/80 transition"
              data-testid={dataTestId ? `${dataTestId}-fullscreen` : undefined}
              aria-label="Fullscreen"
            >
              <Maximize className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
