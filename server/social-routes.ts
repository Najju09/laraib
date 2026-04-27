import type { Express } from "express";
import { storage } from "./storage";
import { isAuthenticated } from "./replit_integrations/auth";
import { z } from "zod";
import { checkAndAwardBadges } from "./badge-awards";

export function registerSocialRoutes(app: Express) {
  // ============ FOLLOWS ============

  app.post("/api/follows", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const { followeeId } = req.body;
      if (!followeeId) return res.status(400).json({ message: "followeeId required" });
      if (followeeId === userId) return res.status(400).json({ message: "Cannot follow yourself" });

      const already = await storage.isFollowing(userId, followeeId);
      if (already) return res.status(400).json({ message: "Already following" });

      const follow = await storage.createFollow(userId, followeeId);
      checkAndAwardBadges(followeeId);

      const follower = await storage.getUserById(userId);
      if (follower) {
        await storage.createNotification({
          userId: followeeId,
          type: "follow",
          title: "New Follower",
          message: `${follower.firstName || "Someone"} ${follower.lastName || ""} started following you.`,
          link: "/settings",
        });
      }

      res.json(follow);
    } catch (error) {
      console.error("Error creating follow:", error);
      res.status(500).json({ message: "Failed to follow" });
    }
  });

  app.delete("/api/follows", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const { followeeId } = req.body;
      if (!followeeId) return res.status(400).json({ message: "followeeId required" });

      await storage.deleteFollow(userId, followeeId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error unfollowing:", error);
      res.status(500).json({ message: "Failed to unfollow" });
    }
  });

  app.get("/api/users/:id/followers", async (req, res) => {
    try {
      const followers = await storage.getFollowers(req.params.id);
      const count = await storage.getFollowerCount(req.params.id);
      res.json({ followers: followers.map(f => ({ id: f.user.id, firstName: f.user.firstName, lastName: f.user.lastName, profileImageUrl: f.user.profileImageUrl, followedAt: f.followedAt })), count });
    } catch (error) {
      res.status(500).json({ message: "Failed to get followers" });
    }
  });

  app.get("/api/users/:id/following", async (req, res) => {
    try {
      const following = await storage.getFollowing(req.params.id);
      const count = await storage.getFollowingCount(req.params.id);
      res.json({ following: following.map(f => ({ id: f.user.id, firstName: f.user.firstName, lastName: f.user.lastName, profileImageUrl: f.user.profileImageUrl, followedAt: f.followedAt })), count });
    } catch (error) {
      res.status(500).json({ message: "Failed to get following" });
    }
  });

  app.get("/api/users/:id/follow-status", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const isFollow = await storage.isFollowing(userId, req.params.id);
      res.json({ isFollowing: isFollow });
    } catch (error) {
      res.status(500).json({ message: "Failed to check follow status" });
    }
  });

  // ============ PORTFOLIO LIKES ============

  app.post("/api/public/portfolios/:slug/likes", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const portfolio = await storage.getPortfolioBySlug(req.params.slug);
      if (!portfolio) return res.status(404).json({ message: "Portfolio not found" });

      const already = await storage.hasLikedPortfolio(portfolio.id, userId);
      if (already) {
        await storage.unlikePortfolio(portfolio.id, userId);
        const cnt = await storage.getPortfolioLikeCount(portfolio.id);
        return res.json({ liked: false, count: cnt });
      }

      await storage.likePortfolio(portfolio.id, userId);
      const cnt = await storage.getPortfolioLikeCount(portfolio.id);

      if (portfolio.userId !== userId) {
        const liker = await storage.getUserById(userId);
        await storage.createNotification({
          userId: portfolio.userId,
          type: "like",
          title: "Portfolio Liked",
          message: `${liker?.firstName || "Someone"} liked your portfolio "${portfolio.title}".`,
          link: `/p/${portfolio.slug}`,
        });
      }

      res.json({ liked: true, count: cnt });
    } catch (error) {
      console.error("Error toggling like:", error);
      res.status(500).json({ message: "Failed to toggle like" });
    }
  });

  app.get("/api/public/portfolios/:slug/likes", async (req: any, res) => {
    try {
      const portfolio = await storage.getPortfolioBySlug(req.params.slug);
      if (!portfolio) return res.status(404).json({ message: "Portfolio not found" });

      const cnt = await storage.getPortfolioLikeCount(portfolio.id);
      const userId = (req.session as any)?.userId;
      const liked = userId ? await storage.hasLikedPortfolio(portfolio.id, userId) : false;
      res.json({ count: cnt, liked });
    } catch (error) {
      res.status(500).json({ message: "Failed to get likes" });
    }
  });

  // ============ PORTFOLIO COMMENTS ============

  app.get("/api/public/portfolios/:slug/comments", async (req, res) => {
    try {
      const portfolio = await storage.getPortfolioBySlug(req.params.slug);
      if (!portfolio) return res.status(404).json({ message: "Portfolio not found" });

      const comments = await storage.getPortfolioComments(portfolio.id);
      const enriched = await Promise.all(comments.map(async (c) => {
        const user = await storage.getUserById(c.userId);
        return {
          ...c,
          user: user ? { id: user.id, firstName: user.firstName, lastName: user.lastName, profileImageUrl: user.profileImageUrl } : null,
        };
      }));
      res.json(enriched);
    } catch (error) {
      res.status(500).json({ message: "Failed to get comments" });
    }
  });

  app.post("/api/public/portfolios/:slug/comments", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const { body } = req.body;
      if (!body || !body.trim()) return res.status(400).json({ message: "Comment body required" });

      const portfolio = await storage.getPortfolioBySlug(req.params.slug);
      if (!portfolio) return res.status(404).json({ message: "Portfolio not found" });

      const comment = await storage.createPortfolioComment({
        portfolioId: portfolio.id,
        userId,
        body: body.trim(),
      });

      if (portfolio.userId !== userId) {
        const commenter = await storage.getUserById(userId);
        await storage.createNotification({
          userId: portfolio.userId,
          type: "comment",
          title: "New Comment",
          message: `${commenter?.firstName || "Someone"} commented on your portfolio "${portfolio.title}".`,
          link: `/p/${portfolio.slug}`,
        });
      }

      const user = await storage.getUserById(userId);
      res.json({
        ...comment,
        user: user ? { id: user.id, firstName: user.firstName, lastName: user.lastName, profileImageUrl: user.profileImageUrl } : null,
      });
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(500).json({ message: "Failed to create comment" });
    }
  });

  app.delete("/api/public/comments/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUserById(userId);
      const comments = await storage.getPortfolioComments("");
      await storage.deletePortfolioComment(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete comment" });
    }
  });

  // ============ PORTFOLIO CTAs ============

  app.get("/api/portfolios/:id/ctas", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const portfolio = await storage.getPortfolioById(req.params.id);
      if (!portfolio || portfolio.userId !== userId) return res.status(403).json({ message: "Not authorized" });

      const ctas = await storage.getPortfolioCtas(req.params.id);
      res.json(ctas);
    } catch (error) {
      res.status(500).json({ message: "Failed to get CTAs" });
    }
  });

  app.post("/api/portfolios/:id/ctas", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const portfolio = await storage.getPortfolioById(req.params.id);
      if (!portfolio || portfolio.userId !== userId) return res.status(403).json({ message: "Not authorized" });

      const cta = await storage.createPortfolioCta({
        portfolioId: req.params.id,
        label: req.body.label,
        type: req.body.type,
        url: req.body.url || null,
        style: req.body.style || "default",
        sortOrder: req.body.sortOrder || 0,
        enabled: req.body.enabled !== false,
      });
      res.json(cta);
    } catch (error) {
      console.error("Error creating CTA:", error);
      res.status(500).json({ message: "Failed to create CTA" });
    }
  });

  app.patch("/api/ctas/:id", isAuthenticated, async (req: any, res) => {
    try {
      const cta = await storage.updatePortfolioCta(req.params.id, req.body);
      res.json(cta);
    } catch (error) {
      res.status(500).json({ message: "Failed to update CTA" });
    }
  });

  app.delete("/api/ctas/:id", isAuthenticated, async (req: any, res) => {
    try {
      await storage.deletePortfolioCta(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete CTA" });
    }
  });

  app.get("/api/public/portfolios/:slug/ctas", async (req, res) => {
    try {
      const portfolio = await storage.getPortfolioBySlug(req.params.slug);
      if (!portfolio) return res.status(404).json({ message: "Portfolio not found" });

      const ctas = await storage.getPortfolioCtas(portfolio.id);
      res.json(ctas.filter(c => c.enabled));
    } catch (error) {
      res.status(500).json({ message: "Failed to get CTAs" });
    }
  });

  // ============ BADGES ============

  app.get("/api/badges", async (_req, res) => {
    try {
      const allBadges = await storage.getAllBadges();
      res.json(allBadges);
    } catch (error) {
      res.status(500).json({ message: "Failed to get badges" });
    }
  });

  app.get("/api/users/:id/badges", async (req, res) => {
    try {
      const userBadgesList = await storage.getUserBadges(req.params.id);
      res.json(userBadgesList);
    } catch (error) {
      res.status(500).json({ message: "Failed to get user badges" });
    }
  });

  // ============ DISCOVER & TRENDING ============

  app.get("/api/discover", async (req, res) => {
    try {
      const { query, location, template, sort } = req.query as any;
      const results = await storage.discoverPortfolios({ query, location, template, sort });

      const enriched = await Promise.all(results.map(async (p) => {
        const user = await storage.getUserById(p.userId);
        const likeCount = await storage.getPortfolioLikeCount(p.id);
        return {
          ...p,
          likeCount,
          user: user ? { id: user.id, firstName: user.firstName, lastName: user.lastName, profileImageUrl: user.profileImageUrl, verifiedAt: user.verifiedAt } : null,
        };
      }));
      res.json(enriched);
    } catch (error) {
      console.error("Error discovering portfolios:", error);
      res.status(500).json({ message: "Failed to discover portfolios" });
    }
  });

  app.get("/api/trending", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 12;
      const results = await storage.getTrendingPortfolios(limit);

      const enriched = await Promise.all(results.map(async (p) => {
        const user = await storage.getUserById(p.userId);
        const likeCount = await storage.getPortfolioLikeCount(p.id);
        return {
          ...p,
          likeCount,
          user: user ? { id: user.id, firstName: user.firstName, lastName: user.lastName, profileImageUrl: user.profileImageUrl, verifiedAt: user.verifiedAt } : null,
        };
      }));
      res.json(enriched);
    } catch (error) {
      res.status(500).json({ message: "Failed to get trending" });
    }
  });
}
