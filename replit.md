# LaRaib - Professional Portfolio Platform

## Overview
LaRaib is a professional portfolio platform where users can create, manage, and share dynamic multimedia portfolios. Features include image/video uploads, QR code generation, interactive maps, analytics dashboard, endorsements/testimonials, multi-role templates, PDF export, shareable public links, AI-powered tools, monetization features, client feedback mode, and a full admin panel for platform management.

## Domain
- Custom domain: laraibah.com

## Tech Stack
- **Frontend**: React + Vite, Tailwind CSS, shadcn/ui components, wouter routing, recharts
- **Backend**: Express.js, Node.js
- **Database**: PostgreSQL with Drizzle ORM
- **Auth**: Custom email/password authentication with bcryptjs, email verification via Resend (cashclip.net domain)
- **File Storage**: Replit Object Storage (GCS-backed presigned URL uploads)
- **AI**: OpenAI via Replit AI Integrations (bio writer, case study generator)
- **Maps**: Leaflet + react-leaflet (OpenStreetMap)
- **QR Codes**: qrcode.react
- **Charts**: recharts (analytics dashboard)
- **i18n**: i18next + react-i18next with i18next-browser-languagedetector (English, Urdu, Arabic with RTL support)

## Project Structure
- `client/src/pages/` - Page components (landing, dashboard, editor, public-portfolio, qr-code, analytics, admin, portfolio-review, discover)
- `client/src/components/` - Shared UI components (theme-provider, theme-toggle, language-switcher, ObjectUploader, shadcn/ui)
- `client/src/locales/` - Translation files (en, ur, ar)
- `client/src/i18n.ts` - i18next configuration with RTL detection
- `client/src/hooks/` - Custom hooks (use-auth, use-toast, use-upload)
- `server/` - Express server, routes, storage, db, admin-routes, ai-routes, feedback-routes
- `server/ai-routes.ts` - AI-powered features (bio writer, case study generator)
- `server/feedback-routes.ts` - Client feedback/review pin system
- `server/replit_integrations/auth/` - Replit Auth integration
- `server/replit_integrations/object_storage/` - Object storage integration (presigned URLs, file serving)
- `shared/schema.ts` - Drizzle ORM schemas
- `shared/models/auth.ts` - Auth-specific schemas (users with role/status/verification/referral fields)

## Key Routes
- `/` - Landing (unauthenticated) or Dashboard (authenticated)
- `/editor/:id` - Portfolio editor (authenticated)
- `/qr/:id` - QR code page (authenticated)
- `/analytics/:id` - Analytics dashboard (authenticated)
- `/admin` - Admin panel (admin role required)
- `/community` - Community feed (public, sign-in prompted for posting)
- `/community/post/:id` - Community post detail (public, sign-in required for interactions)
- `/p/:slug` - Public portfolio view (public)
- `/review/:slug/:token` - Client feedback review page (public)
- `/discover` - Portfolio discovery feed (public)

## API Endpoints
### Portfolios
- `GET /api/portfolios` - List user's portfolios
- `POST /api/portfolios` - Create portfolio (supports template, heroVideoUrl, cursorStyle)
- `PATCH /api/portfolios/:id` - Update portfolio
- `DELETE /api/portfolios/:id` - Delete portfolio

### Sections
- `GET/POST /api/portfolios/:id/sections` - Section CRUD
- `PATCH/DELETE /api/sections/:id` - Section update/delete (includes visibility field)
- `POST /api/sections/:id/set-pin` - Set/remove password protection PIN (auth)

### Media
- `GET /api/sections/:id/media` - List media for section (auth)
- `POST /api/sections/:id/media` - Add media to section (auth)
- `DELETE /api/media/:id` - Delete media (auth)
- `POST /api/uploads/request-url` - Get presigned upload URL (auth)
- `GET /objects/*` - Serve uploaded files from object storage

### Endorsements
- `GET/POST /api/portfolios/:id/endorsements` - Endorsement CRUD (auth, supports platform and rating)
- `PATCH/DELETE /api/endorsements/:id` - Update/delete endorsement (auth)

### AI Features
- `POST /api/ai/generate-bio` - Generate AI bio variants (role, skills, tone)
- `POST /api/ai/generate-case-study` - Generate structured case study (brief, projectTitle)

### Client Feedback
- `POST /api/portfolios/:id/review-token` - Generate review link token (auth)
- `GET /api/public/review/:slug/:token` - Get portfolio info for review
- `POST /api/public/review/:slug/:token/pins` - Create feedback pin (public)
- `GET /api/public/review/:slug/:token/pins` - List feedback pins for review
- `GET /api/portfolios/:id/feedback-pins` - List all feedback pins (auth, owner)
- `DELETE /api/feedback-pins/:id` - Delete feedback pin (auth, owner)

### Referral System
- `GET /api/referral` - Get referral code, count, and URL (auth)

### Section PIN Verification
- `POST /api/public/sections/:id/verify-pin` - Verify section PIN (public)

### Analytics
- `GET /api/portfolios/:id/analytics?days=30` - Portfolio analytics with daily view counts
- `GET /api/analytics/summary` - Aggregated analytics across all user portfolios

### Community
- `GET /api/community/categories` - List community categories
- `GET /api/community/posts?categoryId=&sort=new|top` - List posts
- `GET /api/community/posts/:id` - Get single post detail
- `POST /api/community/posts` - Create post (auth)
- `DELETE /api/community/posts/:id` - Delete post (auth, owner or admin)
- `GET /api/community/posts/:id/comments` - List comments
- `POST /api/community/posts/:id/comments` - Create comment (auth)
- `DELETE /api/community/comments/:id` - Delete comment (auth)
- `POST /api/community/vote` - Vote (auth)

### Public Routes
- `GET /api/public/portfolios/:slug` - Public portfolio view (records view)
- `GET /api/public/portfolios/:slug/sections` - Public sections (filtered, with isProtected flag)
- `GET /api/public/sections/:id/media` - Public media for section
- `GET /api/public/portfolios/:slug/endorsements` - Public endorsements

### Admin Routes (require admin role)
- Full admin panel with user management, verification, moderation, feature toggles, support tickets, feedback, audit log

### User-facing Support Routes
- `POST /api/verifications` - Submit verification request
- `POST /api/flags` - Report content
- `GET/POST /api/tickets` - User support tickets
- `POST /api/feedback` - Submit feedback

## New Feature Details

### AI-Powered Tools
- **AI Bio Writer**: Modal in editor General tab with role, skills, tone inputs. Generates 3 bio variants (short/medium/long) via OpenAI.
- **AI Case Study Generator**: Button on project sections. Generates structured case study (Problem/Approach/Solution/Outcome) from a brief.
- **SEO Score Panel**: Real-time SEO score (0-100) in editor Settings tab with actionable checklist.
- **Smart Layout Suggestions**: Recommends section ordering based on portfolio template type.

### Visual Experience
- **Video Hero Backgrounds**: MP4 video upload for portfolio hero with blur-on-scroll effect. Fallback to cover image.
- **3D Tilt Effects**: CSS perspective-based tilt on hover for section cards in public portfolio.
- **Custom Cursor System**: Spotlight (glowing circle) and trail cursor styles, configurable per portfolio.

### Engagement & Growth
- **Password-Protected Sections**: Per-section 4-digit PIN protection with hashed storage.
- **Enhanced Endorsements**: Platform badges (LinkedIn/Fiverr/Twitter/etc.) and star ratings (1-5).
- **Referral System**: Auto-generated referral codes, tracked signups, dashboard display.

### Monetization
- **Services Section**: Pricing cards with title, description, price, deliverables, payment links.
- **Store Section**: Product grid with title, description, price, and buy buttons.

### Collaboration
- **Client Feedback Mode**: Shareable review links with pin-drop comments at x/y positions.
- **Collab Credits**: Co-creator fields on project sections with avatar strip display.

## Database
- Uses PostgreSQL via Drizzle ORM
- Schema push: `npm run db:push`
- Tables: users, sessions, portfolios, sections, media, endorsements, portfolio_views, verification_requests, moderation_flags, audit_log, feature_toggles, support_tickets, feedback, community_categories, community_posts, community_comments, community_votes, notifications, bookmarks, follows, portfolio_likes, portfolio_comments, portfolio_ctas, badges, user_badges, feedback_pins

## Media Upload Flow
1. Client requests presigned URL via POST /api/uploads/request-url (JSON: name, size, contentType)
2. Client uploads file directly to presigned URL (PUT to GCS)
3. Client creates media record via POST /api/sections/:id/media (type, url=objectPath, title)
4. Media served via GET /objects/* middleware

## Section Types
- about, experience, projects, skills, education, testimonials, gallery, contact, services, store

## Multi-Role Templates
- **Blank**: Empty portfolio
- **Job Seeker**: About, Experience, Skills, Education, Projects
- **Influencer/Creator**: About, Gallery, Collaborations, Testimonials
- **Business**: Story, Services, Gallery, Reviews, Contact
- **Teacher/Coach**: About, Experience, Courses, Certifications, Resources
- **Creative/Designer**: About, Portfolio, Works, Skills, Feedback

## Features
- Portfolio creation with multi-role templates
- Section management (about, experience, projects, skills, education, testimonials, gallery, contact, services, store)
- Section-level visibility controls (public/private per section)
- Password-protected sections with PIN
- Image/video uploads via object storage
- Video hero backgrounds with blur-on-scroll
- 3D tilt effects on portfolio cards
- Custom cursor styles (spotlight, trail)
- AI bio writer (3 variants)
- AI case study generator
- SEO score panel with checklist
- Smart layout suggestions
- Services pricing cards
- Digital product store
- Client feedback review mode with pin-drop comments
- Collaborator credits on projects
- Referral system with tracking
- Enhanced endorsements with platform badges and ratings
- Analytics dashboard with view tracking charts
- QR code generation
- Interactive location maps
- PDF export (browser print)
- Cover image and avatar customization
- Font family selection (default, serif, sans, mono)
- Theme selection (default, minimal, bold, elegant, modern, creative)
- Dark/light mode
- Privacy controls (public, private, link-only)
- Community forum with categories, voting, comments
- Social features (follow, like, comment on portfolios)
- Full admin panel with RBAC
- Multi-language support (English, Urdu, Arabic with RTL)
