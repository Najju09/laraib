# Media Experience Overhaul

Top-class photo & video display for LaRaib. This document summarizes every change.

## Summary of the problem

Before this change, media in LaRaib was displayed via a single **horizontal auto-scrolling marquee** in every portfolio section — images, videos, galleries, projects, all identical. There was no way to click an image to view it full-size. Every image was forced into `aspect-video` (16:9), so portrait photos got cropped awkwardly. The `VideoPlayer` had a real bug where event listeners never re-bound when the video source changed. The store showed one tiny thumbnail per product. The editor had no drag-to-reorder, no multi-upload, and no progress indicator.

## New components

### `client/src/components/media-lightbox.tsx` (new)
A polished, accessible, full-screen media viewer that renders through a React portal.
- **Keyboard**: ← / → to navigate, `Esc` to close, `Space` play/pause (video), `M` mute, `+` / `-` zoom, `0` reset zoom.
- **Mouse**: double-click to zoom to 2×, click-drag to pan when zoomed, wheel to zoom in/out.
- **Touch**: pinch-to-zoom, single-finger drag to pan while zoomed.
- Thumbnail strip below the main view for jumping between items.
- Download, fullscreen, counter, and title in a gradient top bar.
- Proper body-scroll lock, ARIA attributes, and focus handling.

### `client/src/components/media-gallery.tsx` (new)
A smart layout engine. Picks the right arrangement based on item count and section type:
| Count | Layout |
| --- | --- |
| 1 | `showcase` — single wide 16:10 hero tile |
| 2 | split into two 4:3 tiles |
| 3 | mosaic: one large left + two stacked right |
| 4+ gallery sections | CSS-columns masonry that preserves **natural aspect ratios** |
| 4+ other sections | showcase (1 large + 4 square tiles + "view all") |

Every tile has: skeleton shimmer while loading, blur-up reveal, hover overlay with title, rounded corners with subtle border, and smooth scale-on-hover. Videos get a prominent play button, a "Video" badge, and auto-seek to a non-black first frame for the thumbnail.

### `client/src/components/video-player.tsx` (rewritten)
- **Fixed stale-effect bug**: event listeners now correctly re-bind when `src` changes (dependency was `[]` before, now `[src]`, with full state reset).
- Added buffered-bar indicator behind the played-bar.
- Added `canplay` / `waiting` loading spinner.
- Progress-bar grows on hover (1px → 1.5px) with a scrubber handle.
- Proper ARIA labels, cleanup of hide-controls timer on unmount.
- New `aspectClass` / `objectFit` / `onExpand` props for flexible reuse.

## Updated pages

### `client/src/pages/public-portfolio.tsx`
- Replaced the `SectionMedia` marquee with `<MediaGallery>`, variant chosen from `section.type`:
  - `gallery` → masonry
  - `projects` / `portfolio` / `works` → showcase
  - others → auto
- Rewrote `StoreSection` with larger 4:3 product images, price chips overlaid on photos, graceful empty state with `ShoppingBag` icon, click-to-open lightbox for product images, `line-clamp-3` descriptions.
- Hero cover/video: bumped to `h-64 sm:h-80`, clamped the scroll-blur to a sane max (was infinite), added a subtle Ken Burns `animate-hero-zoom` to cover images for quiet motion.
- Removed unused imports (`Image`, `Video`, `VideoPlayer`).

### `client/src/pages/editor.tsx` — `MediaUploader`
- **Multi-file upload** (`<input type="file" multiple>`).
- **External drag-and-drop** — drop images/videos on the grid or empty dropzone.
- **Drag-to-reorder** tiles inside the grid with optimistic cache update.
- **Per-file upload progress** via XHR, showing `47%` in the button.
- **Click tile to preview** in the new lightbox.
- **Empty state redesigned** as a dashed dropzone with upload icon, instructions, and size limits.
- Type badges ("Video" / "Image") overlaid on thumbnails.
- Video thumbnails use a proper muted `<video>` element with a play chip instead of the full VideoPlayer, for a calmer editor grid.

### `client/src/pages/discover.tsx`
- Portfolio-card cover images now zoom on hover (`group-hover:scale-105`).
- Added a soft bottom gradient so the overlapping avatar sits cleanly.
- Template badge now has `backdrop-blur-sm` for legibility over any cover.

## Backend additions

### `server/storage.ts`
- Added `updateMedia(id, data)` to `IStorage` interface and `DatabaseStorage`.

### `server/routes.ts`
Two new ownership-checked endpoints:
- `PATCH /api/media/:id` — update media title, description, or sortOrder.
- `POST /api/sections/:id/media/reorder` — atomic reorder via `{ order: string[] }`. Validates that every ID belongs to that section, then updates sortOrder for all in one pass.

## CSS additions (`client/src/index.css`)

- `.scrollbar-none` — hides the native scrollbar cross-browser (used by the lightbox thumbnail strip).
- `@keyframes hero-zoom` + `.animate-hero-zoom` — 20-second subtle Ken Burns zoom on hero cover images.
- `@media (prefers-reduced-motion: reduce)` — disables the hero zoom, marquee, and caps all transitions to 0.01ms for users who prefer reduced motion.

## What was NOT changed

- Landing page marquee (`landing.tsx`) — still uses `.animate-marquee` for its branding showcase. Intentionally kept.
- Database schema — no migration needed. The new routes use existing columns (`sortOrder`, `title`, `description`).
- Auth, routing, i18n, themes, QR, analytics, community, admin — all untouched.
- Existing test IDs were kept where possible; new tiles have new `data-testid` patterns (`public-gallery-*`, `lightbox-*`, `media-item-*`).

## Verification

TypeScript strict: `npx tsc --noEmit` — **0 errors**.
Vite production build: `npm run build` — **succeeds**, 2,462 modules transformed.
Server esbuild bundle: **succeeds**.
All new Tailwind arbitrary classes (`aspect-[4/3]`, `columns-2`, `break-inside-avoid`, named groups like `group/player`, etc.) are present in the compiled CSS.

## To run

```bash
npm install
npm run db:push
npm run build   # or: npm run dev
```

No new environment variables, no new dependencies.
