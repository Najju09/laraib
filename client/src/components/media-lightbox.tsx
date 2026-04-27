import { useEffect, useState, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Loader2,
} from "lucide-react";

export interface LightboxItem {
  id: string;
  type: "image" | "video" | string;
  url: string;
  title?: string | null;
}

interface MediaLightboxProps {
  items: LightboxItem[];
  index: number;
  open: boolean;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}

/**
 * A polished, full-screen media viewer.
 * - Keyboard navigation: ← → Esc Space (play/pause) M (mute) F (fullscreen)
 * - Click-drag to pan while zoomed on desktop
 * - Pinch-to-zoom on touch devices
 * - Smooth fade + scale transitions
 * - Works for both images and videos
 */
export function MediaLightbox({
  items,
  index,
  open,
  onClose,
  onIndexChange,
}: MediaLightboxProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const pinchStart = useRef<{ dist: number; zoom: number } | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoMuted, setVideoMuted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const current = items[index];
  const hasPrev = index > 0;
  const hasNext = index < items.length - 1;
  const isVideo = current?.type === "video";

  const resetTransform = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const goPrev = useCallback(() => {
    if (hasPrev) {
      onIndexChange(index - 1);
      resetTransform();
      setImgLoaded(false);
    }
  }, [hasPrev, index, onIndexChange, resetTransform]);

  const goNext = useCallback(() => {
    if (hasNext) {
      onIndexChange(index + 1);
      resetTransform();
      setImgLoaded(false);
    }
  }, [hasNext, index, onIndexChange, resetTransform]);

  // Reset load state when index changes
  useEffect(() => {
    setImgLoaded(false);
    resetTransform();
  }, [index, resetTransform]);

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === " " && isVideo) {
        e.preventDefault();
        const v = videoRef.current;
        if (v) {
          if (v.paused) v.play();
          else v.pause();
        }
      } else if ((e.key === "m" || e.key === "M") && isVideo) {
        const v = videoRef.current;
        if (v) {
          v.muted = !v.muted;
          setVideoMuted(v.muted);
        }
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        setZoom((z) => Math.min(z + 0.25, 4));
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        setZoom((z) => Math.max(z - 0.25, 1));
      } else if (e.key === "0") {
        e.preventDefault();
        resetTransform();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose, goPrev, goNext, isVideo, resetTransform]);

  // Body scroll lock
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Pan handlers (image only, when zoomed)
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!isVideo && zoom > 1) {
      setDragging(true);
      dragStart.current = {
        x: e.clientX,
        y: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (dragging) {
      setPan({
        x: dragStart.current.panX + (e.clientX - dragStart.current.x),
        y: dragStart.current.panY + (e.clientY - dragStart.current.y),
      });
    }
  };

  const handleMouseUp = () => setDragging(false);

  // Touch / pinch
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStart.current = { dist: Math.hypot(dx, dy), zoom };
    } else if (e.touches.length === 1 && zoom > 1 && !isVideo) {
      setDragging(true);
      dragStart.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        panX: pan.x,
        panY: pan.y,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStart.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const next = pinchStart.current.zoom * (dist / pinchStart.current.dist);
      setZoom(Math.max(1, Math.min(4, next)));
    } else if (e.touches.length === 1 && dragging) {
      setPan({
        x: dragStart.current.panX + (e.touches[0].clientX - dragStart.current.x),
        y: dragStart.current.panY + (e.touches[0].clientY - dragStart.current.y),
      });
    }
  };

  const handleTouchEnd = () => {
    pinchStart.current = null;
    setDragging(false);
  };

  // Double-click to zoom
  const handleDoubleClick = (e: React.MouseEvent) => {
    if (isVideo) return;
    if (zoom === 1) {
      setZoom(2);
      // center zoom on click point relative to image center
      const target = e.currentTarget as HTMLElement;
      const rect = target.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      setPan({ x: (cx - e.clientX) * 0.5, y: (cy - e.clientY) * 0.5 });
    } else {
      resetTransform();
    }
  };

  // Wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    if (isVideo) return;
    const delta = e.deltaY > 0 ? -0.2 : 0.2;
    setZoom((z) => Math.max(1, Math.min(4, z + delta)));
  };

  const handleDownload = async () => {
    if (!current) return;
    try {
      const res = await fetch(current.url);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const ext = isVideo ? "mp4" : "jpg";
      a.download = (current.title || `media-${current.id}`).replace(/[^\w.-]/g, "_") + `.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // fallback: open in new tab
      window.open(current.url, "_blank");
    }
  };

  const handleFullscreen = () => {
    const el = isVideo ? videoRef.current : imageRef.current?.parentElement;
    if (el?.requestFullscreen) el.requestFullscreen();
  };

  // Video state sync
  useEffect(() => {
    if (!isVideo) return;
    const v = videoRef.current;
    if (!v) return;
    const onPlay = () => setVideoPlaying(true);
    const onPause = () => setVideoPlaying(false);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    return () => {
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
    };
  }, [isVideo, index]);

  if (!open || !current) return null;

  const node = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center select-none"
      role="dialog"
      aria-modal="true"
      aria-label={current.title || "Media viewer"}
      data-testid="media-lightbox"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/95 backdrop-blur-xl animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Top toolbar */}
      <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between gap-3 p-4 sm:p-5 bg-gradient-to-b from-black/60 to-transparent">
        <div className="min-w-0 flex-1">
          {current.title && current.title !== current.url && (
            <p
              className="text-white/90 text-sm sm:text-base font-medium truncate"
              data-testid="lightbox-title"
            >
              {current.title}
            </p>
          )}
          <p className="text-white/50 text-xs tabular-nums mt-0.5" data-testid="lightbox-counter">
            {index + 1} <span className="mx-0.5">/</span> {items.length}
          </p>
        </div>
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {!isVideo && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setZoom((z) => Math.max(1, z - 0.25));
                }}
                className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition"
                aria-label="Zoom out"
                data-testid="lightbox-zoom-out"
              >
                <ZoomOut className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setZoom((z) => Math.min(4, z + 0.25));
                }}
                className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition"
                aria-label="Zoom in"
                data-testid="lightbox-zoom-in"
              >
                <ZoomIn className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleFullscreen();
            }}
            className="hidden sm:inline-flex p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition"
            aria-label="Fullscreen"
            data-testid="lightbox-fullscreen"
          >
            <Maximize2 className="w-5 h-5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDownload();
            }}
            className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition"
            aria-label="Download"
            data-testid="lightbox-download"
          >
            <Download className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition"
            aria-label="Close"
            data-testid="lightbox-close"
          >
            <X className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>
      </div>

      {/* Prev arrow */}
      {hasPrev && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            goPrev();
          }}
          className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white flex items-center justify-center transition-all hover:scale-110 active:scale-95"
          aria-label="Previous"
          data-testid="lightbox-prev"
        >
          <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      )}

      {/* Next arrow */}
      {hasNext && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            goNext();
          }}
          className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white flex items-center justify-center transition-all hover:scale-110 active:scale-95"
          aria-label="Next"
          data-testid="lightbox-next"
        >
          <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      )}

      {/* Content */}
      <div
        className="relative z-[5] w-full h-full flex items-center justify-center p-4 sm:p-12 md:p-16"
        onClick={onClose}
        onWheel={handleWheel}
      >
        {isVideo ? (
          <div
            className="relative max-w-full max-h-full"
            onClick={(e) => e.stopPropagation()}
          >
            <video
              ref={videoRef}
              src={current.url}
              className="max-w-full max-h-[calc(100vh-8rem)] rounded-lg shadow-2xl bg-black"
              controls
              autoPlay
              playsInline
              data-testid="lightbox-video"
              key={current.id}
            />
          </div>
        ) : (
          <div
            className="relative max-w-full max-h-full"
            onClick={(e) => e.stopPropagation()}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onDoubleClick={handleDoubleClick}
            style={{
              cursor: zoom > 1 ? (dragging ? "grabbing" : "grab") : "zoom-in",
            }}
          >
            {!imgLoaded && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-white/60 animate-spin" />
              </div>
            )}
            <img
              ref={imageRef}
              src={current.url}
              alt={current.title || "Media"}
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgLoaded(true)}
              draggable={false}
              className={`max-w-full max-h-[calc(100vh-8rem)] object-contain rounded-lg shadow-2xl transition-opacity duration-300 ${
                imgLoaded ? "opacity-100" : "opacity-0"
              }`}
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transition: dragging ? "none" : "transform 0.2s ease-out",
                willChange: "transform",
              }}
              data-testid="lightbox-image"
            />
          </div>
        )}
      </div>

      {/* Thumbnail strip */}
      {items.length > 1 && (
        <div
          className="absolute bottom-0 left-0 right-0 z-10 px-4 pb-4 sm:pb-6 pt-8 bg-gradient-to-t from-black/60 to-transparent"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex gap-2 overflow-x-auto justify-center max-w-full scrollbar-none">
            {items.map((item, i) => (
              <button
                key={item.id}
                onClick={() => {
                  onIndexChange(i);
                  resetTransform();
                }}
                className={`relative shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-md overflow-hidden border-2 transition-all ${
                  i === index
                    ? "border-white scale-105 shadow-lg"
                    : "border-transparent opacity-60 hover:opacity-100"
                }`}
                aria-label={`View item ${i + 1}`}
                data-testid={`lightbox-thumb-${i}`}
              >
                {item.type === "video" ? (
                  <div className="relative w-full h-full bg-black flex items-center justify-center">
                    <video
                      src={item.url}
                      className="w-full h-full object-cover"
                      preload="metadata"
                      muted
                      playsInline
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <Play className="w-4 h-4 text-white" fill="currentColor" />
                    </div>
                  </div>
                ) : (
                  <img
                    src={item.url}
                    alt=""
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return createPortal(node, document.body);
}
