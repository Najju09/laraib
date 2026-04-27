import type { Express } from "express";
import { storage } from "./storage";
import { isAuthenticated } from "./replit_integrations/auth";
import { z } from "zod";
import { users } from "@shared/models/auth";
import { db } from "./db";
import { eq } from "drizzle-orm";
import { checkAndAwardBadges } from "./badge-awards";

export function registerCommunityRoutes(app: Express) {
  app.get("/api/community/categories", async (_req, res) => {
    try {
      const categories = await storage.getCommunityCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  app.get("/api/community/posts", async (req: any, res) => {
    try {
      const { categoryId, sort } = req.query;
      const posts = await storage.getCommunityPosts(categoryId as string, sort as string);

      const userIds = Array.from(new Set(posts.map(p => p.userId)));
      const usersData = await Promise.all(userIds.map(id => db.select({ id: users.id, firstName: users.firstName, lastName: users.lastName, profileImageUrl: users.profileImageUrl }).from(users).where(eq(users.id, id))));
      const userMap: Record<string, any> = {};
      usersData.flat().forEach(u => { userMap[u.id] = u; });

      const categories = await storage.getCommunityCategories();
      const catMap: Record<string, any> = {};
      categories.forEach(c => { catMap[c.id] = c; });

      let userVoteMap: Record<string, number> = {};
      if (req.session?.userId) {
        const postIds = posts.map(p => p.id);
        const votes = await storage.getUserVotes(req.session.userId, "post", postIds);
        votes.forEach(v => { userVoteMap[v.targetId] = v.value; });
      }

      const enriched = posts.map(p => ({
        ...p,
        author: userMap[p.userId] || null,
        category: catMap[p.categoryId] || null,
        userVote: userVoteMap[p.id] || 0,
      }));

      res.json(enriched);
    } catch (error) {
      console.error("Error fetching posts:", error);
      res.status(500).json({ message: "Failed to fetch posts" });
    }
  });

  app.get("/api/community/posts/:id", async (req: any, res) => {
    try {
      const post = await storage.getCommunityPostById(req.params.id);
      if (!post) return res.status(404).json({ message: "Post not found" });

      const [author] = await db.select({ id: users.id, firstName: users.firstName, lastName: users.lastName, profileImageUrl: users.profileImageUrl }).from(users).where(eq(users.id, post.userId));
      const categories = await storage.getCommunityCategories();
      const category = categories.find(c => c.id === post.categoryId);

      let userVote = 0;
      if (req.session?.userId) {
        const votes = await storage.getUserVotes(req.session.userId, "post", [post.id]);
        if (votes.length > 0) userVote = votes[0].value;
      }

      res.json({ ...post, author, category, userVote });
    } catch (error) {
      console.error("Error fetching post:", error);
      res.status(500).json({ message: "Failed to fetch post" });
    }
  });

  app.post("/api/community/posts", isAuthenticated, async (req: any, res) => {
    try {
      const schema = z.object({
        categoryId: z.string().min(1),
        title: z.string().min(3).max(300),
        body: z.string().min(1).max(10000),
      });
      const data = schema.parse(req.body);
      const post = await storage.createCommunityPost({ ...data, userId: req.session.userId });
      checkAndAwardBadges(req.session.userId);
      res.status(201).json(post);
    } catch (error: any) {
      if (error.name === "ZodError") return res.status(400).json({ message: "Invalid post data", errors: error.errors });
      console.error("Error creating post:", error);
      res.status(500).json({ message: "Failed to create post" });
    }
  });

  app.delete("/api/community/posts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const post = await storage.getCommunityPostById(req.params.id);
      if (!post) return res.status(404).json({ message: "Post not found" });

      const user = await storage.getUserById(req.session.userId);
      if (post.userId !== req.session.userId && user?.role !== "admin") {
        return res.status(403).json({ message: "Not authorized" });
      }

      await storage.deleteCommunityPost(req.params.id);
      res.json({ message: "Post deleted" });
    } catch (error) {
      console.error("Error deleting post:", error);
      res.status(500).json({ message: "Failed to delete post" });
    }
  });

  app.get("/api/community/posts/:id/comments", async (req: any, res) => {
    try {
      const comments = await storage.getCommunityComments(req.params.id);

      const userIds = Array.from(new Set(comments.map(c => c.userId)));
      const usersData = await Promise.all(userIds.map(id => db.select({ id: users.id, firstName: users.firstName, lastName: users.lastName, profileImageUrl: users.profileImageUrl }).from(users).where(eq(users.id, id))));
      const userMap: Record<string, any> = {};
      usersData.flat().forEach(u => { userMap[u.id] = u; });

      let userVoteMap: Record<string, number> = {};
      if (req.session?.userId) {
        const commentIds = comments.map(c => c.id);
        const votes = await storage.getUserVotes(req.session.userId, "comment", commentIds);
        votes.forEach(v => { userVoteMap[v.targetId] = v.value; });
      }

      const enriched = comments.map(c => ({
        ...c,
        author: userMap[c.userId] || null,
        userVote: userVoteMap[c.id] || 0,
      }));

      res.json(enriched);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ message: "Failed to fetch comments" });
    }
  });

  app.post("/api/community/posts/:id/comments", isAuthenticated, async (req: any, res) => {
    try {
      const schema = z.object({
        body: z.string().min(1).max(5000),
        parentId: z.string().optional(),
      });
      const data = schema.parse(req.body);
      const comment = await storage.createCommunityComment({
        postId: req.params.id,
        userId: req.session.userId,
        body: data.body,
        parentId: data.parentId || null,
      });
      res.status(201).json(comment);
    } catch (error: any) {
      if (error.name === "ZodError") return res.status(400).json({ message: "Invalid comment", errors: error.errors });
      console.error("Error creating comment:", error);
      res.status(500).json({ message: "Failed to create comment" });
    }
  });

  app.delete("/api/community/comments/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { communityComments } = await import("@shared/schema");
      const comments = await db.select().from(communityComments).where(eq(communityComments.id, req.params.id));
      const comment = comments[0];
      if (!comment) return res.status(404).json({ message: "Comment not found" });

      const user = await storage.getUserById(req.session.userId);
      if (comment.userId !== req.session.userId && user?.role !== "admin") {
        return res.status(403).json({ message: "Not authorized" });
      }

      await storage.deleteCommunityComment(req.params.id);
      res.json({ message: "Comment deleted" });
    } catch (error) {
      console.error("Error deleting comment:", error);
      res.status(500).json({ message: "Failed to delete comment" });
    }
  });

  app.post("/api/community/vote", isAuthenticated, async (req: any, res) => {
    try {
      const schema = z.object({
        targetType: z.enum(["post", "comment"]),
        targetId: z.string().min(1),
        value: z.number().refine(v => v === 1 || v === -1),
      });
      const data = schema.parse(req.body);
      await storage.upsertCommunityVote(req.session.userId, data.targetType, data.targetId, data.value);
      res.json({ message: "Vote recorded" });
    } catch (error: any) {
      if (error.name === "ZodError") return res.status(400).json({ message: "Invalid vote", errors: error.errors });
      console.error("Error voting:", error);
      res.status(500).json({ message: "Failed to record vote" });
    }
  });
}
