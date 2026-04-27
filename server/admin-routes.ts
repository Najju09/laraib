import type { Express, Request, Response, NextFunction } from "express";
import { storage } from "./storage";
import { isAuthenticated } from "./replit_integrations/auth";
import { z } from "zod";

async function isAdmin(req: any, res: Response, next: NextFunction) {
  const userId = (req.session as any)?.userId;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const user = await storage.getUserById(userId);
  if (!user || user.role !== "admin") {
    return res.status(403).json({ message: "Forbidden: Admin access required" });
  }
  next();
}

async function logAction(actorId: string, action: string, targetType?: string, targetId?: string, metadata?: any) {
  await storage.createAuditLog({ actorId, action, targetType, targetId, metadata });
}

export function registerAdminRoutes(app: Express) {
  // Platform Stats
  app.get("/api/admin/stats", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const stats = await storage.getPlatformStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching platform stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // User Management
  app.get("/api/admin/users", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const allUsers = await storage.getAllUsers();
      res.json(allUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.patch("/api/admin/users/:id/role", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { role } = z.object({ role: z.enum(["user", "admin", "moderator"]) }).parse(req.body);
      const user = await storage.updateUserRole(req.params.id, role);
      if (!user) return res.status(404).json({ message: "User not found" });
      await logAction((req.session as any).userId, "update_role", "user", req.params.id, { newRole: role });
      res.json(user);
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ message: "Failed to update role" });
    }
  });

  app.patch("/api/admin/users/:id/status", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { status, banReason } = z.object({
        status: z.enum(["active", "restricted", "banned"]),
        banReason: z.string().optional(),
      }).parse(req.body);
      const user = await storage.updateUserStatus(req.params.id, status, banReason);
      if (!user) return res.status(404).json({ message: "User not found" });
      await logAction((req.session as any).userId, `set_status_${status}`, "user", req.params.id, { banReason });
      res.json(user);
    } catch (error) {
      console.error("Error updating user status:", error);
      res.status(500).json({ message: "Failed to update status" });
    }
  });

  app.patch("/api/admin/users/:id/verify", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const user = await storage.verifyUser(req.params.id);
      if (!user) return res.status(404).json({ message: "User not found" });
      await logAction((req.session as any).userId, "verify_user", "user", req.params.id);
      res.json(user);
    } catch (error) {
      console.error("Error verifying user:", error);
      res.status(500).json({ message: "Failed to verify user" });
    }
  });

  // Verification Requests
  app.get("/api/admin/verifications", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const status = req.query.status as string | undefined;
      const items = await storage.getVerificationRequests(status);
      res.json(items);
    } catch (error) {
      console.error("Error fetching verifications:", error);
      res.status(500).json({ message: "Failed to fetch verifications" });
    }
  });

  app.patch("/api/admin/verifications/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { status } = z.object({ status: z.enum(["approved", "rejected"]) }).parse(req.body);
      const item = await storage.reviewVerificationRequest(req.params.id, status, (req.session as any).userId);
      if (!item) return res.status(404).json({ message: "Not found" });
      if (status === "approved" && item.userId) {
        await storage.verifyUser(item.userId);
      }
      await logAction((req.session as any).userId, `verification_${status}`, "verification", req.params.id);
      res.json(item);
    } catch (error) {
      console.error("Error reviewing verification:", error);
      res.status(500).json({ message: "Failed to review verification" });
    }
  });

  // User-facing: Submit verification request
  app.post("/api/verifications", isAuthenticated, async (req: any, res) => {
    try {
      const { type, documentUrl, notes } = z.object({
        type: z.enum(["id", "business"]),
        documentUrl: z.string().optional(),
        notes: z.string().optional(),
      }).parse(req.body);
      const item = await storage.createVerificationRequest({
        userId: (req.session as any).userId,
        type,
        documentUrl: documentUrl || null,
        notes: notes || null,
        status: "pending",
      });
      res.status(201).json(item);
    } catch (error) {
      console.error("Error creating verification:", error);
      res.status(500).json({ message: "Failed to submit verification" });
    }
  });

  // Moderation Flags
  app.get("/api/admin/flags", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const status = req.query.status as string | undefined;
      const items = await storage.getModerationFlags(status);
      res.json(items);
    } catch (error) {
      console.error("Error fetching flags:", error);
      res.status(500).json({ message: "Failed to fetch flags" });
    }
  });

  app.patch("/api/admin/flags/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { status, resolution } = z.object({
        status: z.enum(["resolved", "dismissed"]),
        resolution: z.string().min(1),
      }).parse(req.body);
      const item = await storage.reviewModerationFlag(req.params.id, status, resolution, (req.session as any).userId);
      if (!item) return res.status(404).json({ message: "Not found" });
      await logAction((req.session as any).userId, `flag_${status}`, "flag", req.params.id, { resolution });
      res.json(item);
    } catch (error) {
      console.error("Error reviewing flag:", error);
      res.status(500).json({ message: "Failed to review flag" });
    }
  });

  // User-facing: Report content
  app.post("/api/flags", isAuthenticated, async (req: any, res) => {
    try {
      const data = z.object({
        targetType: z.enum(["portfolio", "section", "media"]),
        targetId: z.string().min(1),
        reason: z.string().min(1),
        description: z.string().optional(),
      }).parse(req.body);
      const item = await storage.createModerationFlag({
        ...data,
        reportedBy: (req.session as any).userId,
        status: "pending",
        description: data.description || null,
      });
      res.status(201).json(item);
    } catch (error) {
      console.error("Error creating flag:", error);
      res.status(500).json({ message: "Failed to report content" });
    }
  });

  // Admin: Content management - get all portfolios
  app.get("/api/admin/portfolios", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const allPortfolios = await storage.getAllPortfolios();
      res.json(allPortfolios);
    } catch (error) {
      console.error("Error fetching all portfolios:", error);
      res.status(500).json({ message: "Failed to fetch portfolios" });
    }
  });

  // Admin: Remove portfolio (content moderation)
  app.delete("/api/admin/portfolios/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const portfolio = await storage.getPortfolioById(req.params.id);
      if (!portfolio) return res.status(404).json({ message: "Not found" });
      await storage.deletePortfolio(req.params.id);
      await logAction((req.session as any).userId, "remove_portfolio", "portfolio", req.params.id, { title: portfolio.title });
      res.json({ message: "Portfolio removed" });
    } catch (error) {
      console.error("Error removing portfolio:", error);
      res.status(500).json({ message: "Failed to remove portfolio" });
    }
  });

  // Feature Toggles
  app.get("/api/admin/features", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const items = await storage.getFeatureToggles();
      res.json(items);
    } catch (error) {
      console.error("Error fetching features:", error);
      res.status(500).json({ message: "Failed to fetch features" });
    }
  });

  app.post("/api/admin/features", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const data = z.object({
        key: z.string().min(1),
        enabled: z.boolean(),
        description: z.string().optional(),
        scope: z.enum(["global", "premium"]).optional(),
      }).parse(req.body);
      const item = await storage.upsertFeatureToggle({
        ...data,
        updatedBy: (req.session as any).userId,
        description: data.description || null,
        scope: data.scope || "global",
      });
      await logAction((req.session as any).userId, data.enabled ? "enable_feature" : "disable_feature", "feature", item.id, { key: data.key });
      res.json(item);
    } catch (error) {
      console.error("Error upserting feature:", error);
      res.status(500).json({ message: "Failed to save feature toggle" });
    }
  });

  app.delete("/api/admin/features/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      await storage.deleteFeatureToggle(req.params.id);
      await logAction((req.session as any).userId, "delete_feature", "feature", req.params.id);
      res.json({ message: "Feature toggle deleted" });
    } catch (error) {
      console.error("Error deleting feature:", error);
      res.status(500).json({ message: "Failed to delete feature" });
    }
  });

  // Support Tickets
  app.get("/api/admin/tickets", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const status = req.query.status as string | undefined;
      const items = await storage.getSupportTickets(status);
      res.json(items);
    } catch (error) {
      console.error("Error fetching tickets:", error);
      res.status(500).json({ message: "Failed to fetch tickets" });
    }
  });

  app.patch("/api/admin/tickets/:id/respond", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { response } = z.object({ response: z.string().min(1) }).parse(req.body);
      const item = await storage.respondToTicket(req.params.id, response, (req.session as any).userId);
      if (!item) return res.status(404).json({ message: "Not found" });
      await logAction((req.session as any).userId, "respond_ticket", "ticket", req.params.id);
      res.json(item);
    } catch (error) {
      console.error("Error responding to ticket:", error);
      res.status(500).json({ message: "Failed to respond to ticket" });
    }
  });

  app.patch("/api/admin/tickets/:id/status", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { status } = z.object({ status: z.enum(["open", "responded", "closed"]) }).parse(req.body);
      const item = await storage.updateTicketStatus(req.params.id, status);
      if (!item) return res.status(404).json({ message: "Not found" });
      res.json(item);
    } catch (error) {
      console.error("Error updating ticket status:", error);
      res.status(500).json({ message: "Failed to update ticket" });
    }
  });

  // User-facing: Submit support ticket
  app.post("/api/tickets", isAuthenticated, async (req: any, res) => {
    try {
      const data = z.object({
        subject: z.string().min(1),
        message: z.string().min(1),
        priority: z.enum(["low", "normal", "high", "urgent"]).optional(),
      }).parse(req.body);
      const item = await storage.createSupportTicket({
        ...data,
        userId: (req.session as any).userId,
        status: "open",
        priority: data.priority || "normal",
      });
      res.status(201).json(item);
    } catch (error) {
      console.error("Error creating ticket:", error);
      res.status(500).json({ message: "Failed to create ticket" });
    }
  });

  // User-facing: Get my tickets
  app.get("/api/tickets", isAuthenticated, async (req: any, res) => {
    try {
      const allTickets = await storage.getSupportTickets();
      const myTickets = allTickets.filter(t => t.userId === (req.session as any).userId);
      res.json(myTickets);
    } catch (error) {
      console.error("Error fetching tickets:", error);
      res.status(500).json({ message: "Failed to fetch tickets" });
    }
  });

  // Feedback
  app.get("/api/admin/feedback", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const status = req.query.status as string | undefined;
      const items = await storage.getAllFeedback(status);
      res.json(items);
    } catch (error) {
      console.error("Error fetching feedback:", error);
      res.status(500).json({ message: "Failed to fetch feedback" });
    }
  });

  app.patch("/api/admin/feedback/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { status, adminNotes } = z.object({
        status: z.enum(["new", "reviewed", "planned", "completed", "dismissed"]),
        adminNotes: z.string().optional(),
      }).parse(req.body);
      const item = await storage.updateFeedbackStatus(req.params.id, status, adminNotes);
      if (!item) return res.status(404).json({ message: "Not found" });
      res.json(item);
    } catch (error) {
      console.error("Error updating feedback:", error);
      res.status(500).json({ message: "Failed to update feedback" });
    }
  });

  // User-facing: Submit feedback
  app.post("/api/feedback", isAuthenticated, async (req: any, res) => {
    try {
      const data = z.object({
        category: z.enum(["bug", "feature", "improvement", "other"]),
        message: z.string().min(1),
      }).parse(req.body);
      const item = await storage.createFeedback({
        ...data,
        userId: (req.session as any).userId,
        status: "new",
      });
      res.status(201).json(item);
    } catch (error) {
      console.error("Error creating feedback:", error);
      res.status(500).json({ message: "Failed to create feedback" });
    }
  });

  // Audit Log
  app.get("/api/admin/audit-log", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 100;
      const items = await storage.getAuditLog(limit);
      res.json(items);
    } catch (error) {
      console.error("Error fetching audit log:", error);
      res.status(500).json({ message: "Failed to fetch audit log" });
    }
  });

  // Admin: Check current user's admin status
  app.get("/api/admin/me", isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUserById((req.session as any).userId);
      if (!user) return res.status(404).json({ message: "User not found" });
      res.json({ isAdmin: user.role === "admin", role: user.role });
    } catch (error) {
      console.error("Error checking admin status:", error);
      res.status(500).json({ message: "Failed to check admin status" });
    }
  });
}
