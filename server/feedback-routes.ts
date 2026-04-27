import type { Express } from "express";
import { isAuthenticated } from "./replit_integrations/auth";
import { storage } from "./storage";
import { feedbackPins } from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import crypto from "crypto";

const createPinSchema = z.object({
  xPercent: z.string().min(1),
  yPercent: z.string().min(1),
  comment: z.string().min(1),
  authorName: z.string().min(1),
});

export function registerFeedbackRoutes(app: Express): void {
  app.post("/api/portfolios/:id/review-token", isAuthenticated, async (req: any, res) => {
    try {
      const portfolio = await storage.getPortfolioById(req.params.id);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });

      const token = crypto.randomBytes(16).toString("hex");
      res.json({ token, url: `/review/${portfolio.slug}/${token}` });
    } catch (error) {
      console.error("Error generating review token:", error);
      res.status(500).json({ message: "Failed to generate review token" });
    }
  });

  app.get("/api/public/review/:slug/:token", async (req, res) => {
    try {
      const portfolio = await storage.getPortfolioBySlug(req.params.slug);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      if (portfolio.visibility === "private") return res.status(404).json({ message: "Not found" });
      res.json({
        id: portfolio.id,
        title: portfolio.title,
        slug: portfolio.slug,
        coverImageUrl: portfolio.coverImageUrl,
      });
    } catch (error) {
      console.error("Error fetching review portfolio:", error);
      res.status(500).json({ message: "Failed to fetch portfolio" });
    }
  });

  app.post("/api/public/review/:slug/:token/pins", async (req, res) => {
    try {
      const parsed = createPinSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid data" });
      }
      const portfolio = await storage.getPortfolioBySlug(req.params.slug);
      if (!portfolio) return res.status(404).json({ message: "Not found" });

      const [pin] = await db.insert(feedbackPins).values({
        portfolioId: portfolio.id,
        reviewToken: req.params.token,
        ...parsed.data,
      }).returning();

      res.status(201).json(pin);
    } catch (error) {
      console.error("Error creating feedback pin:", error);
      res.status(500).json({ message: "Failed to create pin" });
    }
  });

  app.get("/api/public/review/:slug/:token/pins", async (req, res) => {
    try {
      const portfolio = await storage.getPortfolioBySlug(req.params.slug);
      if (!portfolio) return res.status(404).json({ message: "Not found" });

      const pins = await db.select().from(feedbackPins)
        .where(and(
          eq(feedbackPins.portfolioId, portfolio.id),
          eq(feedbackPins.reviewToken, req.params.token),
        ));

      res.json(pins);
    } catch (error) {
      console.error("Error fetching feedback pins:", error);
      res.status(500).json({ message: "Failed to fetch pins" });
    }
  });

  app.get("/api/portfolios/:id/feedback-pins", isAuthenticated, async (req: any, res) => {
    try {
      const portfolio = await storage.getPortfolioById(req.params.id);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });

      const pins = await db.select().from(feedbackPins)
        .where(eq(feedbackPins.portfolioId, req.params.id));

      res.json(pins);
    } catch (error) {
      console.error("Error fetching feedback pins:", error);
      res.status(500).json({ message: "Failed to fetch pins" });
    }
  });

  app.delete("/api/feedback-pins/:id", isAuthenticated, async (req: any, res) => {
    try {
      const [pin] = await db.select().from(feedbackPins).where(eq(feedbackPins.id, req.params.id));
      if (!pin) return res.status(404).json({ message: "Not found" });

      const portfolio = await storage.getPortfolioById(pin.portfolioId);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      const userId = (req.session as any).userId;
      if (portfolio.userId !== userId) return res.status(403).json({ message: "Forbidden" });

      await db.delete(feedbackPins).where(eq(feedbackPins.id, req.params.id));
      res.json({ message: "Deleted" });
    } catch (error) {
      console.error("Error deleting feedback pin:", error);
      res.status(500).json({ message: "Failed to delete pin" });
    }
  });
}
