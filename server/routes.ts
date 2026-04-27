import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { registerObjectStorageRoutes } from "./storage_s3";
import { registerAdminRoutes } from "./admin-routes";
import { registerCommunityRoutes } from "./community-routes";
import { registerProfileRoutes } from "./profile-routes";
import { registerSocialRoutes } from "./social-routes";
import { registerAIRoutes } from "./ai-routes";
import { registerFeedbackRoutes } from "./feedback-routes";
import bcrypt from "bcryptjs";
import { insertPortfolioSchema, insertSectionSchema, insertMediaSchema, insertEndorsementSchema } from "@shared/schema";
import { checkAndAwardBadges } from "./badge-awards";
import { z } from "zod";

const createPortfolioSchema = insertPortfolioSchema.pick({
  title: true,
  slug: true,
  tagline: true,
  bio: true,
  theme: true,
  primaryColor: true,
  fontFamily: true,
  visibility: true,
  template: true,
  locationName: true,
  locationLat: true,
  locationLng: true,
  contactEmail: true,
  contactPhone: true,
  websiteUrl: true,
  linkedinUrl: true,
  githubUrl: true,
  twitterUrl: true,
  avatarUrl: true,
  coverImageUrl: true,
  heroVideoUrl: true,
  cursorStyle: true,
}).extend({
  title: z.string().min(1, "Title is required"),
  slug: z.string().min(1, "Slug is required").regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens"),
});

const updatePortfolioSchema = createPortfolioSchema.partial();

const createSectionSchema = insertSectionSchema.pick({
  type: true,
  title: true,
  content: true,
  metadata: true,
  sortOrder: true,
  visibility: true,
}).extend({
  type: z.string().min(1),
  title: z.string().min(1),
});

const updateSectionSchema = createSectionSchema.partial();

const createMediaSchema = z.object({
  type: z.enum(["image", "video"]),
  url: z.string().min(1),
  title: z.string().optional(),
  description: z.string().optional(),
  sortOrder: z.number().optional(),
});

const createEndorsementSchema = z.object({
  name: z.string().min(1, "Name is required"),
  role: z.string().optional(),
  company: z.string().optional(),
  quote: z.string().min(1, "Quote is required"),
  avatarUrl: z.string().optional(),
  platform: z.string().optional(),
  rating: z.number().min(1).max(5).optional(),
  sortOrder: z.number().optional(),
});

const updateEndorsementSchema = createEndorsementSchema.partial();

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);
  registerObjectStorageRoutes(app);
  registerAdminRoutes(app);
  registerCommunityRoutes(app);
  registerProfileRoutes(app);
  registerSocialRoutes(app);
  registerAIRoutes(app);
  registerFeedbackRoutes(app);

  app.get("/robots.txt", (_req, res) => {
    const domain = "https://laraibah.com";
    res.type("text/plain").send(
      `User-agent: *\nAllow: /\nAllow: /community\nDisallow: /p/\nDisallow: /api/\nDisallow: /admin\nDisallow: /editor/\nDisallow: /settings\nDisallow: /bookmarks\nDisallow: /notifications\n\nSitemap: ${domain}/sitemap.xml`
    );
  });

  app.get("/sitemap.xml", async (_req, res) => {
    const domain = "https://laraibah.com";
    try {
      const allUrls = [
        { url: "/", priority: "1.0", changefreq: "daily" },
        { url: "/community", priority: "0.8", changefreq: "daily" },
        { url: "/signin", priority: "0.5", changefreq: "monthly" },
        { url: "/signup", priority: "0.5", changefreq: "monthly" },
      ];

      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls.map(u => `  <url>
    <loc>${domain}${u.url}</loc>
    <priority>${u.priority}</priority>
    <changefreq>${u.changefreq}</changefreq>${(u as any).lastmod ? `\n    <lastmod>${(u as any).lastmod}</lastmod>` : ""}
  </url>`).join("\n")}
</urlset>`;

      res.type("application/xml").send(xml);
    } catch (error) {
      console.error("Error generating sitemap:", error);
      res.status(500).send("Error generating sitemap");
    }
  });

  app.get("/api/portfolios", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const portfolios = await storage.getPortfoliosByUserId(userId);
      res.json(portfolios);
    } catch (error) {
      console.error("Error fetching portfolios:", error);
      res.status(500).json({ message: "Failed to fetch portfolios" });
    }
  });

  app.get("/api/portfolios/:id", isAuthenticated, async (req: any, res) => {
    try {
      const portfolio = await storage.getPortfolioById(req.params.id);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });
      res.json(portfolio);
    } catch (error) {
      console.error("Error fetching portfolio:", error);
      res.status(500).json({ message: "Failed to fetch portfolio" });
    }
  });

  app.get("/api/portfolios/:id/sections", isAuthenticated, async (req: any, res) => {
    try {
      const portfolio = await storage.getPortfolioById(req.params.id);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });
      const secs = await storage.getSectionsByPortfolioId(req.params.id);
      res.json(secs);
    } catch (error) {
      console.error("Error fetching sections:", error);
      res.status(500).json({ message: "Failed to fetch sections" });
    }
  });

  app.post("/api/portfolios", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = createPortfolioSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid data" });
      }
      const userId = (req.session as any).userId;
      const portfolio = await storage.createPortfolio({ ...parsed.data, userId });
      checkAndAwardBadges(userId);
      res.status(201).json(portfolio);
    } catch (error: any) {
      console.error("Error creating portfolio:", error);
      if (error.code === "23505") {
        return res.status(400).json({ message: "A portfolio with this slug already exists" });
      }
      res.status(500).json({ message: "Failed to create portfolio" });
    }
  });

  app.patch("/api/portfolios/:id", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = updatePortfolioSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid data" });
      }
      const portfolio = await storage.getPortfolioById(req.params.id);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });
      const updated = await storage.updatePortfolio(req.params.id, parsed.data);
      res.json(updated);
    } catch (error: any) {
      console.error("Error updating portfolio:", error);
      if (error.code === "23505") {
        return res.status(400).json({ message: "A portfolio with this slug already exists" });
      }
      res.status(500).json({ message: "Failed to update portfolio" });
    }
  });

  app.delete("/api/portfolios/:id", isAuthenticated, async (req: any, res) => {
    try {
      const portfolio = await storage.getPortfolioById(req.params.id);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });
      await storage.deletePortfolio(req.params.id);
      res.json({ message: "Deleted" });
    } catch (error) {
      console.error("Error deleting portfolio:", error);
      res.status(500).json({ message: "Failed to delete portfolio" });
    }
  });

  app.post("/api/portfolios/:id/sections", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = createSectionSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid data" });
      }
      const portfolio = await storage.getPortfolioById(req.params.id);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });
      const section = await storage.createSection({ ...parsed.data, portfolioId: req.params.id });
      res.status(201).json(section);
    } catch (error) {
      console.error("Error creating section:", error);
      res.status(500).json({ message: "Failed to create section" });
    }
  });

  app.patch("/api/sections/:id", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = updateSectionSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid data" });
      }
      const section = await storage.getSectionById(req.params.id);
      if (!section) return res.status(404).json({ message: "Not found" });
      const portfolio = await storage.getPortfolioById(section.portfolioId);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });
      const updated = await storage.updateSection(req.params.id, parsed.data);
      res.json(updated);
    } catch (error) {
      console.error("Error updating section:", error);
      res.status(500).json({ message: "Failed to update section" });
    }
  });

  app.delete("/api/sections/:id", isAuthenticated, async (req: any, res) => {
    try {
      const section = await storage.getSectionById(req.params.id);
      if (!section) return res.status(404).json({ message: "Not found" });
      const portfolio = await storage.getPortfolioById(section.portfolioId);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });
      await storage.deleteSection(req.params.id);
      res.json({ message: "Deleted" });
    } catch (error) {
      console.error("Error deleting section:", error);
      res.status(500).json({ message: "Failed to delete section" });
    }
  });

  app.get("/api/sections/:id/media", isAuthenticated, async (req: any, res) => {
    try {
      const section = await storage.getSectionById(req.params.id);
      if (!section) return res.status(404).json({ message: "Not found" });
      const portfolio = await storage.getPortfolioById(section.portfolioId);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });
      const mediaItems = await storage.getMediaBySectionId(req.params.id);
      res.json(mediaItems);
    } catch (error) {
      console.error("Error fetching media:", error);
      res.status(500).json({ message: "Failed to fetch media" });
    }
  });

  app.post("/api/sections/:id/media", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = createMediaSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid data" });
      }
      const section = await storage.getSectionById(req.params.id);
      if (!section) return res.status(404).json({ message: "Not found" });
      const portfolio = await storage.getPortfolioById(section.portfolioId);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });
      const mediaItem = await storage.createMedia({ ...parsed.data, sectionId: req.params.id });
      res.status(201).json(mediaItem);
    } catch (error) {
      console.error("Error creating media:", error);
      res.status(500).json({ message: "Failed to create media" });
    }
  });

  app.patch("/api/media/:id", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = z.object({
        title: z.string().optional(),
        description: z.string().optional(),
        sortOrder: z.number().optional(),
      }).safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid data" });
      }
      const mediaItem = await storage.getMediaById(req.params.id);
      if (!mediaItem) return res.status(404).json({ message: "Not found" });
      const section = await storage.getSectionById(mediaItem.sectionId);
      if (!section) return res.status(404).json({ message: "Not found" });
      const portfolio = await storage.getPortfolioById(section.portfolioId);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });
      const updated = await storage.updateMedia(req.params.id, parsed.data);
      res.json(updated);
    } catch (error) {
      console.error("Error updating media:", error);
      res.status(500).json({ message: "Failed to update media" });
    }
  });

  app.post("/api/sections/:id/media/reorder", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = z.object({
        order: z.array(z.string()).min(1),
      }).safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid data" });
      }
      const section = await storage.getSectionById(req.params.id);
      if (!section) return res.status(404).json({ message: "Not found" });
      const portfolio = await storage.getPortfolioById(section.portfolioId);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });
      // Validate that all ids belong to this section
      const items = await storage.getMediaBySectionId(req.params.id);
      const idSet = new Set(items.map((m) => m.id));
      for (const id of parsed.data.order) {
        if (!idSet.has(id)) {
          return res.status(400).json({ message: "Invalid media id" });
        }
      }
      // Update in order
      await Promise.all(
        parsed.data.order.map((id, i) => storage.updateMedia(id, { sortOrder: i }))
      );
      res.json({ message: "Reordered" });
    } catch (error) {
      console.error("Error reordering media:", error);
      res.status(500).json({ message: "Failed to reorder media" });
    }
  });

  app.delete("/api/media/:id", isAuthenticated, async (req: any, res) => {
    try {
      const mediaItem = await storage.getMediaById(req.params.id);
      if (!mediaItem) return res.status(404).json({ message: "Not found" });
      const section = await storage.getSectionById(mediaItem.sectionId);
      if (!section) return res.status(404).json({ message: "Not found" });
      const portfolio = await storage.getPortfolioById(section.portfolioId);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });
      await storage.deleteMedia(req.params.id);
      res.json({ message: "Deleted" });
    } catch (error) {
      console.error("Error deleting media:", error);
      res.status(500).json({ message: "Failed to delete media" });
    }
  });

  // Endorsements CRUD
  app.get("/api/portfolios/:id/endorsements", isAuthenticated, async (req: any, res) => {
    try {
      const portfolio = await storage.getPortfolioById(req.params.id);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });
      const items = await storage.getEndorsementsByPortfolioId(req.params.id);
      res.json(items);
    } catch (error) {
      console.error("Error fetching endorsements:", error);
      res.status(500).json({ message: "Failed to fetch endorsements" });
    }
  });

  app.post("/api/portfolios/:id/endorsements", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = createEndorsementSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid data" });
      }
      const portfolio = await storage.getPortfolioById(req.params.id);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });
      const endorsement = await storage.createEndorsement({ ...parsed.data, portfolioId: req.params.id });
      res.status(201).json(endorsement);
    } catch (error) {
      console.error("Error creating endorsement:", error);
      res.status(500).json({ message: "Failed to create endorsement" });
    }
  });

  app.patch("/api/endorsements/:id", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = updateEndorsementSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid data" });
      }
      const endorsement = await storage.getEndorsementById(req.params.id);
      if (!endorsement) return res.status(404).json({ message: "Not found" });
      const portfolio = await storage.getPortfolioById(endorsement.portfolioId);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });
      const updated = await storage.updateEndorsement(req.params.id, parsed.data);
      res.json(updated);
    } catch (error) {
      console.error("Error updating endorsement:", error);
      res.status(500).json({ message: "Failed to update endorsement" });
    }
  });

  app.delete("/api/endorsements/:id", isAuthenticated, async (req: any, res) => {
    try {
      const endorsement = await storage.getEndorsementById(req.params.id);
      if (!endorsement) return res.status(404).json({ message: "Not found" });
      const portfolio = await storage.getPortfolioById(endorsement.portfolioId);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });
      await storage.deleteEndorsement(req.params.id);
      res.json({ message: "Deleted" });
    } catch (error) {
      console.error("Error deleting endorsement:", error);
      res.status(500).json({ message: "Failed to delete endorsement" });
    }
  });

  // Analytics endpoints
  app.get("/api/portfolios/:id/analytics", isAuthenticated, async (req: any, res) => {
    try {
      const portfolio = await storage.getPortfolioById(req.params.id);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });

      const days = parseInt(req.query.days as string) || 30;
      const dailyViews = await storage.getDailyViewCounts(req.params.id, days);
      const totalViews = portfolio.viewCount || 0;
      const last7 = await storage.getViewCountByPortfolioId(req.params.id, new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
      const last30 = await storage.getViewCountByPortfolioId(req.params.id, new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));

      res.json({
        totalViews,
        last7Days: last7,
        last30Days: last30,
        dailyViews,
      });
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  app.get("/api/analytics/summary", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const portfolios = await storage.getPortfoliosByUserId(userId);
      let totalViews = 0;
      let last7Total = 0;
      const portfolioStats = [];

      for (const p of portfolios) {
        const last7 = await storage.getViewCountByPortfolioId(p.id, new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
        totalViews += p.viewCount || 0;
        last7Total += last7;
        portfolioStats.push({
          id: p.id,
          title: p.title,
          slug: p.slug,
          totalViews: p.viewCount || 0,
          last7Days: last7,
        });
      }

      res.json({
        totalViews,
        last7Days: last7Total,
        portfolioCount: portfolios.length,
        portfolios: portfolioStats,
      });
    } catch (error) {
      console.error("Error fetching analytics summary:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  app.post("/api/sections/:id/set-pin", isAuthenticated, async (req: any, res) => {
    try {
      const { pin } = req.body;
      const section = await storage.getSectionById(req.params.id);
      if (!section) return res.status(404).json({ message: "Not found" });
      const portfolio = await storage.getPortfolioById(section.portfolioId);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });

      if (pin) {
        const pinHash = await bcrypt.hash(pin, 10);
        const updated = await storage.updateSection(req.params.id, { pinHash } as any);
        res.json({ protected: true });
      } else {
        const updated = await storage.updateSection(req.params.id, { pinHash: null } as any);
        res.json({ protected: false });
      }
    } catch (error) {
      console.error("Error setting section pin:", error);
      res.status(500).json({ message: "Failed to set pin" });
    }
  });

  app.post("/api/public/sections/:id/verify-pin", async (req, res) => {
    try {
      const { pin } = req.body;
      if (!pin) return res.status(400).json({ message: "PIN required" });
      const section = await storage.getSectionById(req.params.id);
      if (!section) return res.status(404).json({ message: "Not found" });
      if (!section.pinHash) return res.json({ valid: true });
      const valid = await bcrypt.compare(pin, section.pinHash);
      res.json({ valid });
    } catch (error) {
      console.error("Error verifying pin:", error);
      res.status(500).json({ message: "Failed to verify pin" });
    }
  });

  app.get("/api/referral", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUserById(userId);
      if (!user) return res.status(404).json({ message: "Not found" });

      let referralCode = (user as any).referralCode;
      if (!referralCode) {
        referralCode = userId.substring(0, 8);
        const { db } = await import("./db");
        const { users } = await import("@shared/schema");
        const { eq } = await import("drizzle-orm");
        await db.update(users).set({ referralCode }).where(eq(users.id, userId));
      }

      const { db } = await import("./db");
      const { users } = await import("@shared/schema");
      const { eq } = await import("drizzle-orm");
      const referred = await db.select().from(users).where(eq(users.referredBy, referralCode));

      res.json({
        referralCode,
        referralCount: referred.length,
        referralUrl: `https://laraibah.com/signup?ref=${referralCode}`,
      });
    } catch (error) {
      console.error("Error fetching referral info:", error);
      res.status(500).json({ message: "Failed to fetch referral info" });
    }
  });

  // Public routes
  app.get("/api/public/portfolios/:slug", async (req, res) => {
    try {
      const portfolio = await storage.getPortfolioBySlug(req.params.slug);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      if (portfolio.visibility === "private") return res.status(404).json({ message: "Not found" });
      await storage.incrementViewCount(portfolio.id);
      await storage.recordView({
        portfolioId: portfolio.id,
        referrer: req.headers.referer || null,
        country: null,
      });
      checkAndAwardBadges(portfolio.userId);
      res.json(portfolio);
    } catch (error) {
      console.error("Error fetching public portfolio:", error);
      res.status(500).json({ message: "Failed to fetch portfolio" });
    }
  });

  app.get("/api/public/portfolios/:slug/sections", async (req, res) => {
    try {
      const portfolio = await storage.getPortfolioBySlug(req.params.slug);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      if (portfolio.visibility === "private") return res.status(404).json({ message: "Not found" });
      const secs = await storage.getSectionsByPortfolioId(portfolio.id);
      const publicSections = secs.filter((s) => s.visibility !== "private").map(s => {
        const isProtected = !!s.pinHash;
        return {
          ...s,
          isProtected,
          pinHash: undefined,
          content: isProtected ? null : s.content,
          metadata: isProtected ? null : s.metadata,
        };
      });
      res.json(publicSections);
    } catch (error) {
      console.error("Error fetching public sections:", error);
      res.status(500).json({ message: "Failed to fetch sections" });
    }
  });

  app.get("/api/public/sections/:id/media", async (req, res) => {
    try {
      const section = await storage.getSectionById(req.params.id);
      if (!section) return res.status(404).json({ message: "Not found" });
      if (section.visibility === "private") return res.status(404).json({ message: "Not found" });
      if (section.pinHash) return res.status(403).json({ message: "Section is protected" });
      const portfolio = await storage.getPortfolioById(section.portfolioId);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      if (portfolio.visibility === "private") return res.status(404).json({ message: "Not found" });
      const mediaItems = await storage.getMediaBySectionId(req.params.id);
      res.json(mediaItems);
    } catch (error) {
      console.error("Error fetching public media:", error);
      res.status(500).json({ message: "Failed to fetch media" });
    }
  });

  app.get("/api/public/portfolios/:slug/endorsements", async (req, res) => {
    try {
      const portfolio = await storage.getPortfolioBySlug(req.params.slug);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      if (portfolio.visibility === "private") return res.status(404).json({ message: "Not found" });
      const items = await storage.getEndorsementsByPortfolioId(portfolio.id);
      res.json(items);
    } catch (error) {
      console.error("Error fetching public endorsements:", error);
      res.status(500).json({ message: "Failed to fetch endorsements" });
    }
  });

  return httpServer;
}
