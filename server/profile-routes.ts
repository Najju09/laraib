import type { Express } from "express";
import { storage } from "./storage";
import { isAuthenticated } from "./replit_integrations/auth";
import { authStorage } from "./replit_integrations/auth/storage";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { users } from "@shared/models/auth";
import { communityPosts, communityCategories } from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

const updateProfileSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  profileImageUrl: z.string().nullable().optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters"),
});

export function registerProfileRoutes(app: Express): void {
  app.patch("/api/profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const parsed = updateProfileSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0].message });
      }
      const updated = await storage.updateUserProfile(userId, parsed.data as any);
      if (!updated) return res.status(404).json({ message: "User not found" });
      const { passwordHash, ...safeUser } = updated;
      res.json(safeUser);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  app.post("/api/profile/change-password", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const parsed = changePasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0].message });
      }
      const user = await authStorage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      const valid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
      if (!valid) return res.status(400).json({ message: "Current password is incorrect" });

      const newHash = await bcrypt.hash(parsed.data.newPassword, 12);
      await db.update(users).set({ passwordHash: newHash, updatedAt: new Date() }).where(eq(users.id, userId));

      res.json({ message: "Password changed successfully" });
    } catch (error) {
      console.error("Error changing password:", error);
      res.status(500).json({ message: "Failed to change password" });
    }
  });

  // Notifications
  app.get("/api/notifications", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const notifs = await storage.getNotifications(userId);
      res.json(notifs);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.get("/api/notifications/unread-count", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const count = await storage.getUnreadNotificationCount(userId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching notification count:", error);
      res.status(500).json({ message: "Failed to fetch notification count" });
    }
  });

  app.patch("/api/notifications/:id/read", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      await storage.markNotificationRead(req.params.id, userId);
      res.json({ message: "Marked as read" });
    } catch (error) {
      console.error("Error marking notification:", error);
      res.status(500).json({ message: "Failed to mark notification" });
    }
  });

  app.post("/api/notifications/mark-all-read", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      await storage.markAllNotificationsRead(userId);
      res.json({ message: "All marked as read" });
    } catch (error) {
      console.error("Error marking notifications:", error);
      res.status(500).json({ message: "Failed to mark notifications" });
    }
  });

  // Bookmarks
  app.get("/api/bookmarks", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const bmarks = await storage.getBookmarks(userId);
      const enriched = await Promise.all(bmarks.map(async (b) => {
        const post = await storage.getCommunityPostById(b.postId);
        if (!post) return null;
        const [author] = await db.select({ id: users.id, firstName: users.firstName, lastName: users.lastName }).from(users).where(eq(users.id, post.userId));
        const cats = await storage.getCommunityCategories();
        const cat = cats.find(c => c.id === post.categoryId);
        return { ...b, post: { ...post, author, category: cat } };
      }));
      res.json(enriched.filter(Boolean));
    } catch (error) {
      console.error("Error fetching bookmarks:", error);
      res.status(500).json({ message: "Failed to fetch bookmarks" });
    }
  });

  app.post("/api/bookmarks", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const { postId } = req.body;
      if (!postId) return res.status(400).json({ message: "Post ID required" });
      const existing = await storage.isBookmarked(userId, postId);
      if (existing) return res.status(409).json({ message: "Already bookmarked" });
      const bookmark = await storage.createBookmark(userId, postId);
      res.status(201).json(bookmark);
    } catch (error) {
      console.error("Error creating bookmark:", error);
      res.status(500).json({ message: "Failed to create bookmark" });
    }
  });

  app.delete("/api/bookmarks/:postId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      await storage.deleteBookmark(userId, req.params.postId);
      res.json({ message: "Bookmark removed" });
    } catch (error) {
      console.error("Error removing bookmark:", error);
      res.status(500).json({ message: "Failed to remove bookmark" });
    }
  });

  // Search
  app.get("/api/search", async (req: any, res) => {
    try {
      const q = (req.query.q as string || "").trim();
      if (!q || q.length < 2) return res.json({ portfolios: [], posts: [] });

      const [portfolioResults, postResults] = await Promise.all([
        storage.searchPortfolios(q),
        storage.searchCommunityPosts(q),
      ]);

      const postUserIds = Array.from(new Set(postResults.map(p => p.userId)));
      const usersData = await Promise.all(postUserIds.map(id =>
        db.select({ id: users.id, firstName: users.firstName, lastName: users.lastName }).from(users).where(eq(users.id, id))
      ));
      const userMap: Record<string, any> = {};
      usersData.flat().forEach(u => { userMap[u.id] = u; });

      const categories = await storage.getCommunityCategories();
      const catMap: Record<string, any> = {};
      categories.forEach(c => { catMap[c.id] = c; });

      const enrichedPosts = postResults.map(p => ({
        ...p,
        author: userMap[p.userId] || null,
        category: catMap[p.categoryId] || null,
      }));

      res.json({ portfolios: portfolioResults, posts: enrichedPosts });
    } catch (error) {
      console.error("Error searching:", error);
      res.status(500).json({ message: "Search failed" });
    }
  });
}
