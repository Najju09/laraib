import { useState, useEffect, useRef, useMemo } from "react";
import { Play, Image as ImageIcon, Loader2 } from "lucide-react";
import { MediaLightbox, type LightboxItem } from "./media-lightbox";

export interface GalleryMedia {
  id: string;
  type: string;
  url: string;
  title?: string | null;
  sortOrder?: number | null;
}

interface MediaGalleryProps {
  items: GalleryMedia[];
  /**
   * Controls the layout preset:
   * - "auto" (default): picks a tasteful layout based on item count
   * - "gallery": dense, aspect-preserving masonry — great for photo-heavy sections
   * - "showcase": large featured item(s), refined for projects
   * - "compact": smaller uniform grid, for inline context
   */
  variant?: "auto" | "gallery" | "showcase" | "compact";
  className?: string;
  testIdPrefix?: string;
}

/**
 * Smart image with:
 * - Skeleton shimmer while loading
 * - Blur-up reveal
 * - Graceful error state
 * - Natural aspect ratio detection
 */
function SmartImage({
  src,
  alt,
  className,
  onClick,
  onAspectReady,
  "data-testid": testId,
}: {
  src: string;
  alt: string;
  className?: string;
  onClick?: () => void;
  onAspectReady?: (ratio: number) => void;
  "data-testid"?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-muted ${className || ""}`}>
      {!loaded && !errored && (
        <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-muted via-muted/70 to-muted" />
      )}
      {errored && (
        <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
          <ImageIcon className="w-8 h-8" />
        </div>
      )}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={(e) => {
          setLoaded(true);
          const el = e.currentTarget;
          if (onAspectReady && el.naturalWidth && el.naturalHeight) {
            onAspectReady(el.naturalWidth / el.naturalHeight);
          }
        }}
        onError={() => setErrored(true)}
        onClick={onClick}
        className={`w-full h-full object-cover transition-all duration-700 ease-out ${
          loaded ? "opacity-100 blur-0 scale-100" : "opacity-0 blur-md scale-105"
        } ${onClick ? "cursor-zoom-in" : ""}`}
        data-testid={testId}
      />
    </div>
  );
}

/**
 * Video thumbnail that captures a frame for preview, with a prominent play affordance.
 */
function VideoThumb({
  src,
  title,
  className,
  onClick,
  "data-testid": testId,
}: {
  src: string;
  title?: string | null;
  className?: string;
  onClick?: () => void;
  "data-testid"?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-black group/video ${className || ""} ${
        onClick ? "cursor-pointer" : ""
      }`}
      onClick={onClick}
      data-testid={testId}
    >
      {!loaded && (
        <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-neutral-800 via-neutral-900 to-black" />
      )}
      <video
        ref={videoRef}
        src={src}
        className={`w-full h-full object-cover transition-opacity duration-500 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
        preload="metadata"
        muted
        playsInline
        onLoadedData={() => setLoaded(true)}
        // Attempt to seek to a visually useful frame
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (v.duration && isFinite(v.duration)) {
            try {
              v.currentTime = Math.min(0.5, v.duration / 10);
            } catch {}
          }
        }}
      />
      {/* Vignette for contrast */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10 pointer-events-none" />
      {/* Play button */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white/95 backdrop-blur-sm flex items-center justify-center shadow-2xl transform transition-transform duration-300 group-hover/video:scale-110">
          <Play
            className="w-5 h-5 sm:w-6 sm:h-6 text-neutral-900 ml-0.5"
            fill="currentColor"
          />
        </div>
      </div>
      {/* Video badge */}
      <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-sm text-white text-[10px] font-medium tracking-wider uppercase pointer-events-none">
        Video
      </div>
      {title && title !== src && (
        <div className="absolute bottom-0 left-0 right-0 p-3 pointer-events-none">
          <p className="text-white text-xs font-medium truncate drop-shadow">
            {title}
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * A single media tile (image or video), themed for any layout.
 */
function MediaTile({
  item,
  className,
  aspect,
  onOpen,
  testIdPrefix,
  showTitle = true,
}: {
  item: GalleryMedia;
  className?: string;
  aspect?: string; // e.g. 'aspect-[4/3]' | 'aspect-square' | undefined (use natural)
  onOpen: () => void;
  testIdPrefix?: string;
  showTitle?: boolean;
}) {
  const isVideo = item.type === "video";
  const baseClass = `relative group overflow-hidden rounded-xl border border-border/50 bg-card transition-all duration-300 hover:shadow-xl hover:shadow-black/10 dark:hover:shadow-black/40 hover:border-border hover:-translate-y-0.5 ${
    aspect || ""
  } ${className || ""}`;

  if (isVideo) {
    return (
      <div
        className={baseClass}
        data-testid={testIdPrefix ? `${testIdPrefix}-${item.id}` : undefined}
      >
        <VideoThumb
          src={item.url}
          title={showTitle ? item.title : null}
          className="w-full h-full"
          onClick={onOpen}
          data-testid={testIdPrefix ? `${testIdPrefix}-video-${item.id}` : undefined}
        />
      </div>
    );
  }

  return (
    <div
      className={baseClass}
      data-testid={testIdPrefix ? `${testIdPrefix}-${item.id}` : undefined}
    >
      <SmartImage
        src={item.url}
        alt={item.title || "Portfolio media"}
        className="w-full h-full"
        onClick={onOpen}
        data-testid={testIdPrefix ? `${testIdPrefix}-image-${item.id}` : undefined}
      />
      {/* Hover overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
      {showTitle && item.title && item.title !== item.url && (
        <div className="absolute bottom-0 left-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
          <p className="text-white text-xs font-medium truncate drop-shadow">
            {item.title}
          </p>
        </div>
      )}
    </div>
  );
}

export function MediaGallery({
  items,
  variant = "auto",
  className,
  testIdPrefix = "gallery",
}: MediaGalleryProps) {
  const sorted = useMemo(
    () => [...items].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)),
    [items]
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (sorted.length === 0) return null;

  const lightboxItems: LightboxItem[] = sorted.map((m) => ({
    id: m.id,
    type: m.type,
    url: m.url,
    title: m.title,
  }));

  const open = (i: number) => setLightboxIndex(i);

  // Effective variant
  const resolved = variant === "auto"
    ? sorted.length === 1
      ? "showcase"
      : "gallery"
    : variant;

  // ---- Layout: Single featured item (showcase) ----
  if (resolved === "showcase" || sorted.length === 1) {
    const [first, ...rest] = sorted;
    return (
      <>
        <div className={`space-y-3 ${className || ""}`} data-testid={testIdPrefix}>
          <MediaTile
            item={first}
            aspect="aspect-[16/10]"
            onOpen={() => open(0)}
            testIdPrefix={testIdPrefix}
          />
          {rest.length > 0 && (
            <div
              className={`grid gap-3 ${
                rest.length === 2
                  ? "grid-cols-2"
                  : rest.length === 3
                  ? "grid-cols-3"
                  : "grid-cols-2 sm:grid-cols-4"
              }`}
            >
              {rest.slice(0, 4).map((item, i) => (
                <MediaTile
                  key={item.id}
                  item={item}
                  aspect="aspect-square"
                  onOpen={() => open(i + 1)}
                  testIdPrefix={testIdPrefix}
                  showTitle={false}
                />
              ))}
            </div>
          )}
          {rest.length > 4 && (
            <button
              onClick={() => open(5)}
              className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors py-1"
              data-testid={`${testIdPrefix}-view-all`}
            >
              View all {sorted.length} items →
            </button>
          )}
        </div>
        <MediaLightbox
          items={lightboxItems}
          index={lightboxIndex ?? 0}
          open={lightboxIndex !== null}
          onClose={() => setLightboxIndex(null)}
          onIndexChange={setLightboxIndex}
        />
      </>
    );
  }

  // ---- Layout: Compact (small inline grid) ----
  if (resolved === "compact") {
    return (
      <>
        <div
          className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 ${className || ""}`}
          data-testid={testIdPrefix}
        >
          {sorted.map((item, i) => (
            <MediaTile
              key={item.id}
              item={item}
              aspect="aspect-square"
              onOpen={() => open(i)}
              testIdPrefix={testIdPrefix}
              showTitle={false}
            />
          ))}
        </div>
        <MediaLightbox
          items={lightboxItems}
          index={lightboxIndex ?? 0}
          open={lightboxIndex !== null}
          onClose={() => setLightboxIndex(null)}
          onIndexChange={setLightboxIndex}
        />
      </>
    );
  }

  // ---- Layout: Gallery (CSS columns masonry — preserves natural aspect) ----
  // 2 items = split, 3 = mosaic, 4+ = masonry
  if (sorted.length === 2) {
    return (
      <>
        <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${className || ""}`} data-testid={testIdPrefix}>
          {sorted.map((item, i) => (
            <MediaTile
              key={item.id}
              item={item}
              aspect="aspect-[4/3]"
              onOpen={() => open(i)}
              testIdPrefix={testIdPrefix}
            />
          ))}
        </div>
        <MediaLightbox
          items={lightboxItems}
          index={lightboxIndex ?? 0}
          open={lightboxIndex !== null}
          onClose={() => setLightboxIndex(null)}
          onIndexChange={setLightboxIndex}
        />
      </>
    );
  }

  if (sorted.length === 3) {
    // Mosaic: big + 2 stacked
    return (
      <>
        <div
          className={`grid grid-cols-1 sm:grid-cols-3 gap-3 ${className || ""}`}
          data-testid={testIdPrefix}
        >
          <MediaTile
            item={sorted[0]}
            aspect="aspect-[4/3] sm:aspect-auto"
            className="sm:col-span-2 sm:row-span-2"
            onOpen={() => open(0)}
            testIdPrefix={testIdPrefix}
          />
          <MediaTile
            item={sorted[1]}
            aspect="aspect-[4/3] sm:aspect-auto"
            onOpen={() => open(1)}
            testIdPrefix={testIdPrefix}
          />
          <MediaTile
            item={sorted[2]}
            aspect="aspect-[4/3] sm:aspect-auto"
            onOpen={() => open(2)}
            testIdPrefix={testIdPrefix}
          />
        </div>
        <MediaLightbox
          items={lightboxItems}
          index={lightboxIndex ?? 0}
          open={lightboxIndex !== null}
          onClose={() => setLightboxIndex(null)}
          onIndexChange={setLightboxIndex}
        />
      </>
    );
  }

  // 4+ items → masonry via CSS columns, preserving natural aspect
  return (
    <>
      <div
        className={`columns-2 md:columns-3 gap-3 [column-fill:_balance] ${className || ""}`}
        data-testid={testIdPrefix}
      >
        {sorted.map((item, i) => (
          <div key={item.id} className="mb-3 break-inside-avoid">
            {item.type === "video" ? (
              <div className="relative group overflow-hidden rounded-xl border border-border/50 bg-card transition-all duration-300 hover:shadow-xl hover:shadow-black/10 dark:hover:shadow-black/40 hover:border-border hover:-translate-y-0.5 aspect-video">
                <VideoThumb
                  src={item.url}
                  title={item.title}
                  className="w-full h-full"
                  onClick={() => open(i)}
                  data-testid={`${testIdPrefix}-video-${item.id}`}
                />
              </div>
            ) : (
              <div className="relative group overflow-hidden rounded-xl border border-border/50 bg-card transition-all duration-300 hover:shadow-xl hover:shadow-black/10 dark:hover:shadow-black/40 hover:border-border hover:-translate-y-0.5">
                <NaturalAspectImage
                  src={item.url}
                  alt={item.title || "Portfolio media"}
                  onClick={() => open(i)}
                  data-testid={`${testIdPrefix}-image-${item.id}`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                {item.title && item.title !== item.url && (
                  <div className="absolute bottom-0 left-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                    <p className="text-white text-xs font-medium truncate drop-shadow">
                      {item.title}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      <MediaLightbox
        items={lightboxItems}
        index={lightboxIndex ?? 0}
        open={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
      />
    </>
  );
}

/**
 * Image that respects its natural aspect ratio — for masonry layouts.
 */
function NaturalAspectImage({
  src,
  alt,
  onClick,
  "data-testid": testId,
}: {
  src: string;
  alt: string;
  onClick?: () => void;
  "data-testid"?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);

  return (
    <div
      className="relative w-full bg-muted overflow-hidden"
      style={{
        aspectRatio: aspectRatio ?? undefined,
        minHeight: aspectRatio ? undefined : "120px",
      }}
    >
      {!loaded && !errored && (
        <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-muted via-muted/70 to-muted" />
      )}
      {errored && (
        <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
          <ImageIcon className="w-8 h-8" />
        </div>
      )}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={(e) => {
          const el = e.currentTarget;
          if (el.naturalWidth && el.naturalHeight) {
            setAspectRatio(el.naturalWidth / el.naturalHeight);
          }
          setLoaded(true);
        }}
        onError={() => setErrored(true)}
        onClick={onClick}
        className={`w-full h-full object-cover transition-all duration-700 ease-out ${
          loaded ? "opacity-100 blur-0 scale-100" : "opacity-0 blur-md scale-105"
        } ${onClick ? "cursor-zoom-in" : ""}`}
        data-testid={testId}
      />
    </div>
  );
}
