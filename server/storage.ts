import {
  portfolios,
  sections,
  media,
  endorsements,
  portfolioViews,
  verificationRequests,
  moderationFlags,
  auditLog,
  featureToggles,
  supportTickets,
  feedback,
  communityCategories,
  communityPosts,
  communityComments,
  communityVotes,
  type Portfolio,
  type InsertPortfolio,
  type Section,
  type InsertSection,
  type Media,
  type InsertMedia,
  type Endorsement,
  type InsertEndorsement,
  type PortfolioView,
  type InsertPortfolioView,
  type VerificationRequest,
  type InsertVerificationRequest,
  type ModerationFlag,
  type InsertModerationFlag,
  type AuditLogEntry,
  type InsertAuditLog,
  type FeatureToggle,
  type InsertFeatureToggle,
  type SupportTicket,
  type InsertSupportTicket,
  type Feedback,
  type InsertFeedback,
  type CommunityCategory,
  type InsertCommunityCategory,
  type CommunityPost,
  type InsertCommunityPost,
  type CommunityComment,
  type InsertCommunityComment,
  type CommunityVote,
  type InsertCommunityVote,
  notifications,
  bookmarks,
  follows,
  portfolioLikes,
  portfolioComments,
  portfolioCtas,
  badges,
  userBadges,
  type Notification,
  type InsertNotification,
  type Bookmark,
  type InsertBookmark,
  type Follow,
  type PortfolioLike,
  type PortfolioComment,
  type InsertPortfolioComment,
  type PortfolioCta,
  type InsertPortfolioCta,
  type Badge,
  type InsertBadge,
  type UserBadge,
} from "@shared/schema";
import { users, type User } from "@shared/models/auth";
import { db } from "./db";
import { eq, and, sql, gte, desc, count, ne, inArray, ilike, or, asc } from "drizzle-orm";

export interface IStorage {
  getPortfoliosByUserId(userId: string): Promise<Portfolio[]>;
  getAllPublicPortfolios(): Promise<Portfolio[]>;
  getPortfolioById(id: string): Promise<Portfolio | undefined>;
  getPortfolioBySlug(slug: string): Promise<Portfolio | undefined>;
  createPortfolio(data: InsertPortfolio): Promise<Portfolio>;
  updatePortfolio(id: string, data: Partial<InsertPortfolio>): Promise<Portfolio | undefined>;
  deletePortfolio(id: string): Promise<void>;
  incrementViewCount(id: string): Promise<void>;

  getSectionsByPortfolioId(portfolioId: string): Promise<Section[]>;
  getSectionById(id: string): Promise<Section | undefined>;
  createSection(data: InsertSection): Promise<Section>;
  updateSection(id: string, data: Partial<InsertSection>): Promise<Section | undefined>;
  deleteSection(id: string): Promise<void>;

  getMediaBySectionId(sectionId: string): Promise<Media[]>;
  getMediaById(id: string): Promise<Media | undefined>;
  createMedia(data: InsertMedia): Promise<Media>;
  updateMedia(id: string, data: Partial<InsertMedia>): Promise<Media | undefined>;
  deleteMedia(id: string): Promise<void>;

  getEndorsementsByPortfolioId(portfolioId: string): Promise<Endorsement[]>;
  getEndorsementById(id: string): Promise<Endorsement | undefined>;
  createEndorsement(data: InsertEndorsement): Promise<Endorsement>;
  updateEndorsement(id: string, data: Partial<InsertEndorsement>): Promise<Endorsement | undefined>;
  deleteEndorsement(id: string): Promise<void>;

  recordView(data: InsertPortfolioView): Promise<void>;
  getViewsByPortfolioId(portfolioId: string, since?: Date): Promise<PortfolioView[]>;
  getViewCountByPortfolioId(portfolioId: string, since?: Date): Promise<number>;
  getDailyViewCounts(portfolioId: string, days: number): Promise<{ date: string; count: number }[]>;

  // Admin: Users
  getAllUsers(): Promise<User[]>;
  getUserById(id: string): Promise<User | undefined>;
  updateUserRole(id: string, role: string): Promise<User | undefined>;
  updateUserStatus(id: string, status: string, banReason?: string): Promise<User | undefined>;
  verifyUser(id: string): Promise<User | undefined>;

  // Admin: Verification
  getVerificationRequests(status?: string): Promise<VerificationRequest[]>;
  getVerificationRequestById(id: string): Promise<VerificationRequest | undefined>;
  createVerificationRequest(data: InsertVerificationRequest): Promise<VerificationRequest>;
  reviewVerificationRequest(id: string, status: string, reviewedBy: string): Promise<VerificationRequest | undefined>;

  // Admin: Moderation
  getModerationFlags(status?: string): Promise<ModerationFlag[]>;
  getModerationFlagById(id: string): Promise<ModerationFlag | undefined>;
  createModerationFlag(data: InsertModerationFlag): Promise<ModerationFlag>;
  reviewModerationFlag(id: string, status: string, resolution: string, reviewedBy: string): Promise<ModerationFlag | undefined>;

  // Admin: Audit
  getAuditLog(limit?: number): Promise<AuditLogEntry[]>;
  createAuditLog(data: InsertAuditLog): Promise<void>;

  // Admin: Feature Toggles
  getFeatureToggles(): Promise<FeatureToggle[]>;
  getFeatureToggleByKey(key: string): Promise<FeatureToggle | undefined>;
  upsertFeatureToggle(data: InsertFeatureToggle): Promise<FeatureToggle>;
  deleteFeatureToggle(id: string): Promise<void>;

  // Admin: Support
  getSupportTickets(status?: string): Promise<SupportTicket[]>;
  getSupportTicketById(id: string): Promise<SupportTicket | undefined>;
  createSupportTicket(data: InsertSupportTicket): Promise<SupportTicket>;
  respondToTicket(id: string, response: string, respondedBy: string): Promise<SupportTicket | undefined>;
  updateTicketStatus(id: string, status: string): Promise<SupportTicket | undefined>;

  // Admin: Feedback
  getAllFeedback(status?: string): Promise<Feedback[]>;
  createFeedback(data: InsertFeedback): Promise<Feedback>;
  updateFeedbackStatus(id: string, status: string, adminNotes?: string): Promise<Feedback | undefined>;

  // Community
  getCommunityCategories(): Promise<CommunityCategory[]>;
  getCommunityCategory(slug: string): Promise<CommunityCategory | undefined>;
  createCommunityCategory(data: InsertCommunityCategory): Promise<CommunityCategory>;
  getCommunityPosts(categoryId?: string, sort?: string): Promise<CommunityPost[]>;
  getCommunityPostById(id: string): Promise<CommunityPost | undefined>;
  createCommunityPost(data: InsertCommunityPost): Promise<CommunityPost>;
  deleteCommunityPost(id: string): Promise<void>;
  getCommunityComments(postId: string): Promise<CommunityComment[]>;
  createCommunityComment(data: InsertCommunityComment): Promise<CommunityComment>;
  deleteCommunityComment(id: string): Promise<void>;
  upsertCommunityVote(userId: string, targetType: string, targetId: string, value: number): Promise<void>;
  getUserVotes(userId: string, targetType: string, targetIds: string[]): Promise<CommunityVote[]>;

  // Notifications
  getNotifications(userId: string): Promise<Notification[]>;
  getUnreadNotificationCount(userId: string): Promise<number>;
  createNotification(data: InsertNotification): Promise<Notification>;
  markNotificationRead(id: string, userId: string): Promise<void>;
  markAllNotificationsRead(userId: string): Promise<void>;

  // Bookmarks
  getBookmarks(userId: string): Promise<Bookmark[]>;
  createBookmark(userId: string, postId: string): Promise<Bookmark>;
  deleteBookmark(userId: string, postId: string): Promise<void>;
  isBookmarked(userId: string, postId: string): Promise<boolean>;

  // Search
  searchPortfolios(query: string): Promise<Portfolio[]>;
  searchCommunityPosts(query: string): Promise<CommunityPost[]>;

  // Profile
  updateUserProfile(id: string, data: { firstName?: string; lastName?: string; profileImageUrl?: string }): Promise<User | undefined>;

  // Follows
  createFollow(followerId: string, followeeId: string): Promise<Follow>;
  deleteFollow(followerId: string, followeeId: string): Promise<void>;
  isFollowing(followerId: string, followeeId: string): Promise<boolean>;
  getFollowers(userId: string): Promise<{ user: User; followedAt: Date | null }[]>;
  getFollowing(userId: string): Promise<{ user: User; followedAt: Date | null }[]>;
  getFollowerCount(userId: string): Promise<number>;
  getFollowingCount(userId: string): Promise<number>;

  // Portfolio Likes
  likePortfolio(portfolioId: string, userId: string): Promise<PortfolioLike>;
  unlikePortfolio(portfolioId: string, userId: string): Promise<void>;
  hasLikedPortfolio(portfolioId: string, userId: string): Promise<boolean>;
  getPortfolioLikeCount(portfolioId: string): Promise<number>;

  // Portfolio Comments
  getPortfolioComments(portfolioId: string): Promise<PortfolioComment[]>;
  createPortfolioComment(data: InsertPortfolioComment): Promise<PortfolioComment>;
  deletePortfolioComment(id: string): Promise<void>;

  // Portfolio CTAs
  getPortfolioCtas(portfolioId: string): Promise<PortfolioCta[]>;
  createPortfolioCta(data: InsertPortfolioCta): Promise<PortfolioCta>;
  updatePortfolioCta(id: string, data: Partial<InsertPortfolioCta>): Promise<PortfolioCta | undefined>;
  deletePortfolioCta(id: string): Promise<void>;

  // Badges
  getAllBadges(): Promise<Badge[]>;
  createBadge(data: InsertBadge): Promise<Badge>;
  getUserBadges(userId: string): Promise<(UserBadge & { badge: Badge })[]>;
  awardBadge(userId: string, badgeId: string): Promise<UserBadge>;
  hasBadge(userId: string, badgeId: string): Promise<boolean>;
  getBadgeByKey(key: string): Promise<Badge | undefined>;

  // Discover
  discoverPortfolios(filters?: { query?: string; location?: string; template?: string; sort?: string }): Promise<Portfolio[]>;
  getTrendingPortfolios(limit?: number): Promise<Portfolio[]>;

  // Admin: Platform stats
  getPlatformStats(): Promise<{
    totalUsers: number;
    totalPortfolios: number;
    totalViews: number;
    pendingVerifications: number;
    pendingFlags: number;
    openTickets: number;
    newFeedback: number;
  }>;
  getAllPortfolios(): Promise<Portfolio[]>;
}

export class DatabaseStorage implements IStorage {
  async getPortfoliosByUserId(userId: string): Promise<Portfolio[]> {
    return db.select().from(portfolios).where(eq(portfolios.userId, userId));
  }

  async getAllPublicPortfolios(): Promise<Portfolio[]> {
    return db.select().from(portfolios).where(eq(portfolios.visibility, "public"));
  }

  async getPortfolioById(id: string): Promise<Portfolio | undefined> {
    const [p] = await db.select().from(portfolios).where(eq(portfolios.id, id));
    return p;
  }

  async getPortfolioBySlug(slug: string): Promise<Portfolio | undefined> {
    const [p] = await db.select().from(portfolios).where(eq(portfolios.slug, slug));
    return p;
  }

  async createPortfolio(data: InsertPortfolio): Promise<Portfolio> {
    const [p] = await db.insert(portfolios).values(data).returning();
    return p;
  }

  async updatePortfolio(id: string, data: Partial<InsertPortfolio>): Promise<Portfolio | undefined> {
    const [p] = await db.update(portfolios).set(data).where(eq(portfolios.id, id)).returning();
    return p;
  }

  async deletePortfolio(id: string): Promise<void> {
    await db.delete(endorsements).where(eq(endorsements.portfolioId, id));
    await db.delete(portfolioViews).where(eq(portfolioViews.portfolioId, id));
    await db.delete(sections).where(eq(sections.portfolioId, id));
    await db.delete(portfolios).where(eq(portfolios.id, id));
  }

  async incrementViewCount(id: string): Promise<void> {
    await db.update(portfolios).set({ viewCount: sql`${portfolios.viewCount} + 1` }).where(eq(portfolios.id, id));
  }

  async getSectionsByPortfolioId(portfolioId: string): Promise<Section[]> {
    return db.select().from(sections).where(eq(sections.portfolioId, portfolioId));
  }

  async getSectionById(id: string): Promise<Section | undefined> {
    const [s] = await db.select().from(sections).where(eq(sections.id, id));
    return s;
  }

  async createSection(data: InsertSection): Promise<Section> {
    const [s] = await db.insert(sections).values(data).returning();
    return s;
  }

  async updateSection(id: string, data: Partial<InsertSection>): Promise<Section | undefined> {
    const [s] = await db.update(sections).set(data).where(eq(sections.id, id)).returning();
    return s;
  }

  async deleteSection(id: string): Promise<void> {
    await db.delete(media).where(eq(media.sectionId, id));
    await db.delete(sections).where(eq(sections.id, id));
  }

  async getMediaBySectionId(sectionId: string): Promise<Media[]> {
    return db.select().from(media).where(eq(media.sectionId, sectionId));
  }

  async getMediaById(id: string): Promise<Media | undefined> {
    const [m] = await db.select().from(media).where(eq(media.id, id));
    return m;
  }

  async createMedia(data: InsertMedia): Promise<Media> {
    const [m] = await db.insert(media).values(data).returning();
    return m;
  }

  async updateMedia(id: string, data: Partial<InsertMedia>): Promise<Media | undefined> {
    const [m] = await db.update(media).set(data).where(eq(media.id, id)).returning();
    return m;
  }

  async deleteMedia(id: string): Promise<void> {
    await db.delete(media).where(eq(media.id, id));
  }

  async getEndorsementsByPortfolioId(portfolioId: string): Promise<Endorsement[]> {
    return db.select().from(endorsements).where(eq(endorsements.portfolioId, portfolioId));
  }

  async getEndorsementById(id: string): Promise<Endorsement | undefined> {
    const [e] = await db.select().from(endorsements).where(eq(endorsements.id, id));
    return e;
  }

  async createEndorsement(data: InsertEndorsement): Promise<Endorsement> {
    const [e] = await db.insert(endorsements).values(data).returning();
    return e;
  }

  async updateEndorsement(id: string, data: Partial<InsertEndorsement>): Promise<Endorsement | undefined> {
    const [e] = await db.update(endorsements).set(data).where(eq(endorsements.id, id)).returning();
    return e;
  }

  async deleteEndorsement(id: string): Promise<void> {
    await db.delete(endorsements).where(eq(endorsements.id, id));
  }

  async recordView(data: InsertPortfolioView): Promise<void> {
    await db.insert(portfolioViews).values(data);
  }

  async getViewsByPortfolioId(portfolioId: string, since?: Date): Promise<PortfolioView[]> {
    if (since) {
      return db.select().from(portfolioViews)
        .where(and(eq(portfolioViews.portfolioId, portfolioId), gte(portfolioViews.viewedAt, since)))
        .orderBy(desc(portfolioViews.viewedAt));
    }
    return db.select().from(portfolioViews)
      .where(eq(portfolioViews.portfolioId, portfolioId))
      .orderBy(desc(portfolioViews.viewedAt));
  }

  async getViewCountByPortfolioId(portfolioId: string, since?: Date): Promise<number> {
    const views = await this.getViewsByPortfolioId(portfolioId, since);
    return views.length;
  }

  async getDailyViewCounts(portfolioId: string, days: number): Promise<{ date: string; count: number }[]> {
    const since = new Date();
    since.setDate(since.getDate() - days);
    const views = await this.getViewsByPortfolioId(portfolioId, since);

    const counts: Record<string, number> = {};
    for (let i = 0; i < days; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      counts[d.toISOString().split("T")[0]] = 0;
    }

    for (const v of views) {
      if (v.viewedAt) {
        const key = new Date(v.viewedAt).toISOString().split("T")[0];
        if (counts[key] !== undefined) counts[key]++;
      }
    }

    return Object.entries(counts)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  // Admin: Users
  async getAllUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getUserById(id: string): Promise<User | undefined> {
    const [u] = await db.select().from(users).where(eq(users.id, id));
    return u;
  }

  async updateUserRole(id: string, role: string): Promise<User | undefined> {
    const [u] = await db.update(users).set({ role, updatedAt: new Date() }).where(eq(users.id, id)).returning();
    return u;
  }

  async updateUserStatus(id: string, status: string, banReason?: string): Promise<User | undefined> {
    const updates: any = { status, updatedAt: new Date() };
    if (status === "banned") {
      updates.banReason = banReason || null;
      updates.bannedAt = new Date();
    } else {
      updates.banReason = null;
      updates.bannedAt = null;
    }
    const [u] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return u;
  }

  async verifyUser(id: string): Promise<User | undefined> {
    const [u] = await db.update(users).set({ verifiedAt: new Date(), updatedAt: new Date() }).where(eq(users.id, id)).returning();
    return u;
  }

  // Admin: Verification
  async getVerificationRequests(status?: string): Promise<VerificationRequest[]> {
    if (status) {
      return db.select().from(verificationRequests).where(eq(verificationRequests.status, status)).orderBy(desc(verificationRequests.createdAt));
    }
    return db.select().from(verificationRequests).orderBy(desc(verificationRequests.createdAt));
  }

  async getVerificationRequestById(id: string): Promise<VerificationRequest | undefined> {
    const [v] = await db.select().from(verificationRequests).where(eq(verificationRequests.id, id));
    return v;
  }

  async createVerificationRequest(data: InsertVerificationRequest): Promise<VerificationRequest> {
    const [v] = await db.insert(verificationRequests).values(data).returning();
    return v;
  }

  async reviewVerificationRequest(id: string, status: string, reviewedBy: string): Promise<VerificationRequest | undefined> {
    const [v] = await db.update(verificationRequests).set({ status, reviewedBy, reviewedAt: new Date() }).where(eq(verificationRequests.id, id)).returning();
    return v;
  }

  // Admin: Moderation
  async getModerationFlags(status?: string): Promise<ModerationFlag[]> {
    if (status) {
      return db.select().from(moderationFlags).where(eq(moderationFlags.status, status)).orderBy(desc(moderationFlags.createdAt));
    }
    return db.select().from(moderationFlags).orderBy(desc(moderationFlags.createdAt));
  }

  async getModerationFlagById(id: string): Promise<ModerationFlag | undefined> {
    const [f] = await db.select().from(moderationFlags).where(eq(moderationFlags.id, id));
    return f;
  }

  async createModerationFlag(data: InsertModerationFlag): Promise<ModerationFlag> {
    const [f] = await db.insert(moderationFlags).values(data).returning();
    return f;
  }

  async reviewModerationFlag(id: string, status: string, resolution: string, reviewedBy: string): Promise<ModerationFlag | undefined> {
    const [f] = await db.update(moderationFlags).set({ status, resolution, reviewedBy, reviewedAt: new Date() }).where(eq(moderationFlags.id, id)).returning();
    return f;
  }

  // Admin: Audit
  async getAuditLog(limit = 100): Promise<AuditLogEntry[]> {
    return db.select().from(auditLog).orderBy(desc(auditLog.createdAt)).limit(limit);
  }

  async createAuditLog(data: InsertAuditLog): Promise<void> {
    await db.insert(auditLog).values(data);
  }

  // Admin: Feature Toggles
  async getFeatureToggles(): Promise<FeatureToggle[]> {
    return db.select().from(featureToggles).orderBy(featureToggles.key);
  }

  async getFeatureToggleByKey(key: string): Promise<FeatureToggle | undefined> {
    const [f] = await db.select().from(featureToggles).where(eq(featureToggles.key, key));
    return f;
  }

  async upsertFeatureToggle(data: InsertFeatureToggle): Promise<FeatureToggle> {
    const [f] = await db.insert(featureToggles).values(data).onConflictDoUpdate({
      target: featureToggles.key,
      set: { enabled: data.enabled, description: data.description, scope: data.scope, updatedBy: data.updatedBy, updatedAt: new Date() },
    }).returning();
    return f;
  }

  async deleteFeatureToggle(id: string): Promise<void> {
    await db.delete(featureToggles).where(eq(featureToggles.id, id));
  }

  // Admin: Support
  async getSupportTickets(status?: string): Promise<SupportTicket[]> {
    if (status) {
      return db.select().from(supportTickets).where(eq(supportTickets.status, status)).orderBy(desc(supportTickets.createdAt));
    }
    return db.select().from(supportTickets).orderBy(desc(supportTickets.createdAt));
  }

  async getSupportTicketById(id: string): Promise<SupportTicket | undefined> {
    const [t] = await db.select().from(supportTickets).where(eq(supportTickets.id, id));
    return t;
  }

  async createSupportTicket(data: InsertSupportTicket): Promise<SupportTicket> {
    const [t] = await db.insert(supportTickets).values(data).returning();
    return t;
  }

  async respondToTicket(id: string, response: string, respondedBy: string): Promise<SupportTicket | undefined> {
    const [t] = await db.update(supportTickets).set({
      adminResponse: response,
      respondedBy,
      respondedAt: new Date(),
      status: "responded",
    }).where(eq(supportTickets.id, id)).returning();
    return t;
  }

  async updateTicketStatus(id: string, status: string): Promise<SupportTicket | undefined> {
    const [t] = await db.update(supportTickets).set({ status }).where(eq(supportTickets.id, id)).returning();
    return t;
  }

  // Admin: Feedback
  async getAllFeedback(status?: string): Promise<Feedback[]> {
    if (status) {
      return db.select().from(feedback).where(eq(feedback.status, status)).orderBy(desc(feedback.createdAt));
    }
    return db.select().from(feedback).orderBy(desc(feedback.createdAt));
  }

  async createFeedback(data: InsertFeedback): Promise<Feedback> {
    const [f] = await db.insert(feedback).values(data).returning();
    return f;
  }

  async updateFeedbackStatus(id: string, status: string, adminNotes?: string): Promise<Feedback | undefined> {
    const updates: any = { status };
    if (adminNotes !== undefined) updates.adminNotes = adminNotes;
    const [f] = await db.update(feedback).set(updates).where(eq(feedback.id, id)).returning();
    return f;
  }

  // Admin: Platform stats
  async getPlatformStats() {
    const [userCount] = await db.select({ value: count() }).from(users);
    const [portfolioCount] = await db.select({ value: count() }).from(portfolios);
    const viewSum = await db.select({ value: sql<number>`COALESCE(SUM(${portfolios.viewCount}), 0)` }).from(portfolios);
    const [pendingVerif] = await db.select({ value: count() }).from(verificationRequests).where(eq(verificationRequests.status, "pending"));
    const [pendingMod] = await db.select({ value: count() }).from(moderationFlags).where(eq(moderationFlags.status, "pending"));
    const [openTix] = await db.select({ value: count() }).from(supportTickets).where(eq(supportTickets.status, "open"));
    const [newFb] = await db.select({ value: count() }).from(feedback).where(eq(feedback.status, "new"));

    return {
      totalUsers: userCount.value,
      totalPortfolios: portfolioCount.value,
      totalViews: Number(viewSum[0]?.value || 0),
      pendingVerifications: pendingVerif.value,
      pendingFlags: pendingMod.value,
      openTickets: openTix.value,
      newFeedback: newFb.value,
    };
  }

  async getAllPortfolios(): Promise<Portfolio[]> {
    return db.select().from(portfolios).orderBy(desc(portfolios.createdAt));
  }

  // Community
  async getCommunityCategories(): Promise<CommunityCategory[]> {
    return db.select().from(communityCategories).orderBy(communityCategories.sortOrder);
  }

  async getCommunityCategory(slug: string): Promise<CommunityCategory | undefined> {
    const [c] = await db.select().from(communityCategories).where(eq(communityCategories.slug, slug));
    return c;
  }

  async createCommunityCategory(data: InsertCommunityCategory): Promise<CommunityCategory> {
    const [c] = await db.insert(communityCategories).values(data).returning();
    return c;
  }

  async getCommunityPosts(categoryId?: string, sort?: string): Promise<CommunityPost[]> {
    const orderBy = sort === "top"
      ? desc(sql`${communityPosts.upvotes} - ${communityPosts.downvotes}`)
      : desc(communityPosts.createdAt);

    if (categoryId) {
      return db.select().from(communityPosts)
        .where(eq(communityPosts.categoryId, categoryId))
        .orderBy(orderBy)
        .limit(100);
    }
    return db.select().from(communityPosts).orderBy(orderBy).limit(100);
  }

  async getCommunityPostById(id: string): Promise<CommunityPost | undefined> {
    const [p] = await db.select().from(communityPosts).where(eq(communityPosts.id, id));
    return p;
  }

  async createCommunityPost(data: InsertCommunityPost): Promise<CommunityPost> {
    const [p] = await db.insert(communityPosts).values(data).returning();
    return p;
  }

  async deleteCommunityPost(id: string): Promise<void> {
    await db.delete(communityVotes).where(and(eq(communityVotes.targetType, "comment"), sql`${communityVotes.targetId} IN (SELECT id FROM community_comments WHERE post_id = ${id})`));
    await db.delete(communityComments).where(eq(communityComments.postId, id));
    await db.delete(communityVotes).where(and(eq(communityVotes.targetType, "post"), eq(communityVotes.targetId, id)));
    await db.delete(communityPosts).where(eq(communityPosts.id, id));
  }

  async getCommunityComments(postId: string): Promise<CommunityComment[]> {
    return db.select().from(communityComments)
      .where(eq(communityComments.postId, postId))
      .orderBy(communityComments.createdAt);
  }

  async createCommunityComment(data: InsertCommunityComment): Promise<CommunityComment> {
    const [c] = await db.insert(communityComments).values(data).returning();
    await db.update(communityPosts)
      .set({ commentCount: sql`${communityPosts.commentCount} + 1` })
      .where(eq(communityPosts.id, data.postId));
    return c;
  }

  async deleteCommunityComment(id: string): Promise<void> {
    const [comment] = await db.select().from(communityComments).where(eq(communityComments.id, id));
    if (comment) {
      const replies = await db.select().from(communityComments).where(eq(communityComments.parentId, id));
      for (const reply of replies) {
        await this.deleteCommunityComment(reply.id);
      }
      await db.delete(communityVotes).where(and(eq(communityVotes.targetType, "comment"), eq(communityVotes.targetId, id)));
      await db.delete(communityComments).where(eq(communityComments.id, id));
      await db.update(communityPosts)
        .set({ commentCount: sql`GREATEST(${communityPosts.commentCount} - 1, 0)` })
        .where(eq(communityPosts.id, comment.postId));
    }
  }

  async upsertCommunityVote(userId: string, targetType: string, targetId: string, value: number): Promise<void> {
    const [existing] = await db.select().from(communityVotes)
      .where(and(eq(communityVotes.userId, userId), eq(communityVotes.targetType, targetType), eq(communityVotes.targetId, targetId)));

    const table = targetType === "post" ? communityPosts : communityComments;
    const idCol = targetType === "post" ? communityPosts.id : communityComments.id;
    const upCol = targetType === "post" ? communityPosts.upvotes : communityComments.upvotes;
    const downCol = targetType === "post" ? communityPosts.downvotes : communityComments.downvotes;

    if (existing) {
      if (existing.value === value) {
        await db.delete(communityVotes).where(eq(communityVotes.id, existing.id));
        if (value === 1) {
          await db.update(table).set({ upvotes: sql`GREATEST(${upCol} - 1, 0)` }).where(eq(idCol, targetId));
        } else {
          await db.update(table).set({ downvotes: sql`GREATEST(${downCol} - 1, 0)` }).where(eq(idCol, targetId));
        }
      } else {
        await db.update(communityVotes).set({ value }).where(eq(communityVotes.id, existing.id));
        if (value === 1) {
          await db.update(table).set({ upvotes: sql`${upCol} + 1`, downvotes: sql`GREATEST(${downCol} - 1, 0)` }).where(eq(idCol, targetId));
        } else {
          await db.update(table).set({ downvotes: sql`${downCol} + 1`, upvotes: sql`GREATEST(${upCol} - 1, 0)` }).where(eq(idCol, targetId));
        }
      }
    } else {
      await db.insert(communityVotes).values({ userId, targetType, targetId, value });
      if (value === 1) {
        await db.update(table).set({ upvotes: sql`${upCol} + 1` }).where(eq(idCol, targetId));
      } else {
        await db.update(table).set({ downvotes: sql`${downCol} + 1` }).where(eq(idCol, targetId));
      }
    }
  }

  async getUserVotes(userId: string, targetType: string, targetIds: string[]): Promise<CommunityVote[]> {
    if (targetIds.length === 0) return [];
    return db.select().from(communityVotes)
      .where(and(
        eq(communityVotes.userId, userId),
        eq(communityVotes.targetType, targetType),
        inArray(communityVotes.targetId, targetIds)
      ));
  }

  // Notifications
  async getNotifications(userId: string): Promise<Notification[]> {
    return db.select().from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(50);
  }

  async getUnreadNotificationCount(userId: string): Promise<number> {
    const [result] = await db.select({ value: count() }).from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.read, false)));
    return result.value;
  }

  async createNotification(data: InsertNotification): Promise<Notification> {
    const [n] = await db.insert(notifications).values(data).returning();
    return n;
  }

  async markNotificationRead(id: string, userId: string): Promise<void> {
    await db.update(notifications).set({ read: true })
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)));
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    await db.update(notifications).set({ read: true })
      .where(and(eq(notifications.userId, userId), eq(notifications.read, false)));
  }

  // Bookmarks
  async getBookmarks(userId: string): Promise<Bookmark[]> {
    return db.select().from(bookmarks)
      .where(eq(bookmarks.userId, userId))
      .orderBy(desc(bookmarks.createdAt));
  }

  async createBookmark(userId: string, postId: string): Promise<Bookmark> {
    const [b] = await db.insert(bookmarks).values({ userId, postId }).returning();
    return b;
  }

  async deleteBookmark(userId: string, postId: string): Promise<void> {
    await db.delete(bookmarks).where(and(eq(bookmarks.userId, userId), eq(bookmarks.postId, postId)));
  }

  async isBookmarked(userId: string, postId: string): Promise<boolean> {
    const [b] = await db.select().from(bookmarks)
      .where(and(eq(bookmarks.userId, userId), eq(bookmarks.postId, postId)));
    return !!b;
  }

  // Search
  async searchPortfolios(query: string): Promise<Portfolio[]> {
    const searchTerm = `%${query}%`;
    return db.select().from(portfolios)
      .where(and(
        eq(portfolios.visibility, "public"),
        sql`(${portfolios.title} ILIKE ${searchTerm} OR ${portfolios.tagline} ILIKE ${searchTerm} OR ${portfolios.bio} ILIKE ${searchTerm})`
      ))
      .orderBy(desc(portfolios.viewCount))
      .limit(20);
  }

  async searchCommunityPosts(query: string): Promise<CommunityPost[]> {
    const searchTerm = `%${query}%`;
    return db.select().from(communityPosts)
      .where(sql`(${communityPosts.title} ILIKE ${searchTerm} OR ${communityPosts.body} ILIKE ${searchTerm})`)
      .orderBy(desc(communityPosts.createdAt))
      .limit(20);
  }

  // Profile
  async updateUserProfile(id: string, data: { firstName?: string; lastName?: string; profileImageUrl?: string }): Promise<User | undefined> {
    const [u] = await db.update(users).set({ ...data, updatedAt: new Date() }).where(eq(users.id, id)).returning();
    return u;
  }

  // Follows
  async createFollow(followerId: string, followeeId: string): Promise<Follow> {
    const [f] = await db.insert(follows).values({ followerId, followeeId }).returning();
    return f;
  }

  async deleteFollow(followerId: string, followeeId: string): Promise<void> {
    await db.delete(follows).where(and(eq(follows.followerId, followerId), eq(follows.followeeId, followeeId)));
  }

  async isFollowing(followerId: string, followeeId: string): Promise<boolean> {
    const [f] = await db.select().from(follows).where(and(eq(follows.followerId, followerId), eq(follows.followeeId, followeeId)));
    return !!f;
  }

  async getFollowers(userId: string): Promise<{ user: User; followedAt: Date | null }[]> {
    const rows = await db.select({ user: users, followedAt: follows.createdAt })
      .from(follows)
      .innerJoin(users, eq(follows.followerId, users.id))
      .where(eq(follows.followeeId, userId))
      .orderBy(desc(follows.createdAt));
    return rows;
  }

  async getFollowing(userId: string): Promise<{ user: User; followedAt: Date | null }[]> {
    const rows = await db.select({ user: users, followedAt: follows.createdAt })
      .from(follows)
      .innerJoin(users, eq(follows.followeeId, users.id))
      .where(eq(follows.followerId, userId))
      .orderBy(desc(follows.createdAt));
    return rows;
  }

  async getFollowerCount(userId: string): Promise<number> {
    const [result] = await db.select({ value: count() }).from(follows).where(eq(follows.followeeId, userId));
    return result.value;
  }

  async getFollowingCount(userId: string): Promise<number> {
    const [result] = await db.select({ value: count() }).from(follows).where(eq(follows.followerId, userId));
    return result.value;
  }

  // Portfolio Likes
  async likePortfolio(portfolioId: string, userId: string): Promise<PortfolioLike> {
    const [l] = await db.insert(portfolioLikes).values({ portfolioId, userId }).returning();
    return l;
  }

  async unlikePortfolio(portfolioId: string, userId: string): Promise<void> {
    await db.delete(portfolioLikes).where(and(eq(portfolioLikes.portfolioId, portfolioId), eq(portfolioLikes.userId, userId)));
  }

  async hasLikedPortfolio(portfolioId: string, userId: string): Promise<boolean> {
    const [l] = await db.select().from(portfolioLikes).where(and(eq(portfolioLikes.portfolioId, portfolioId), eq(portfolioLikes.userId, userId)));
    return !!l;
  }

  async getPortfolioLikeCount(portfolioId: string): Promise<number> {
    const [result] = await db.select({ value: count() }).from(portfolioLikes).where(eq(portfolioLikes.portfolioId, portfolioId));
    return result.value;
  }

  // Portfolio Comments
  async getPortfolioComments(portfolioId: string): Promise<PortfolioComment[]> {
    return db.select().from(portfolioComments)
      .where(eq(portfolioComments.portfolioId, portfolioId))
      .orderBy(desc(portfolioComments.createdAt));
  }

  async createPortfolioComment(data: InsertPortfolioComment): Promise<PortfolioComment> {
    const [c] = await db.insert(portfolioComments).values(data).returning();
    return c;
  }

  async deletePortfolioComment(id: string): Promise<void> {
    await db.delete(portfolioComments).where(eq(portfolioComments.id, id));
  }

  // Portfolio CTAs
  async getPortfolioCtas(portfolioId: string): Promise<PortfolioCta[]> {
    return db.select().from(portfolioCtas)
      .where(eq(portfolioCtas.portfolioId, portfolioId))
      .orderBy(asc(portfolioCtas.sortOrder));
  }

  async createPortfolioCta(data: InsertPortfolioCta): Promise<PortfolioCta> {
    const [c] = await db.insert(portfolioCtas).values(data).returning();
    return c;
  }

  async updatePortfolioCta(id: string, data: Partial<InsertPortfolioCta>): Promise<PortfolioCta | undefined> {
    const [c] = await db.update(portfolioCtas).set(data).where(eq(portfolioCtas.id, id)).returning();
    return c;
  }

  async deletePortfolioCta(id: string): Promise<void> {
    await db.delete(portfolioCtas).where(eq(portfolioCtas.id, id));
  }

  // Badges
  async getAllBadges(): Promise<Badge[]> {
    return db.select().from(badges).orderBy(badges.name);
  }

  async createBadge(data: InsertBadge): Promise<Badge> {
    const [b] = await db.insert(badges).values(data).returning();
    return b;
  }

  async getUserBadges(userId: string): Promise<(UserBadge & { badge: Badge })[]> {
    const rows = await db.select()
      .from(userBadges)
      .innerJoin(badges, eq(userBadges.badgeId, badges.id))
      .where(eq(userBadges.userId, userId))
      .orderBy(desc(userBadges.awardedAt));
    return rows.map(r => ({ ...r.user_badges, badge: r.badges }));
  }

  async awardBadge(userId: string, badgeId: string): Promise<UserBadge> {
    const [ub] = await db.insert(userBadges).values({ userId, badgeId }).returning();
    return ub;
  }

  async hasBadge(userId: string, badgeId: string): Promise<boolean> {
    const [ub] = await db.select().from(userBadges).where(and(eq(userBadges.userId, userId), eq(userBadges.badgeId, badgeId)));
    return !!ub;
  }

  async getBadgeByKey(key: string): Promise<Badge | undefined> {
    const [b] = await db.select().from(badges).where(eq(badges.key, key));
    return b;
  }

  // Discover
  async discoverPortfolios(filters?: { query?: string; location?: string; template?: string; sort?: string }): Promise<Portfolio[]> {
    const conditions = [eq(portfolios.visibility, "public")];
    if (filters?.query) {
      const term = `%${filters.query}%`;
      conditions.push(sql`(${portfolios.title} ILIKE ${term} OR ${portfolios.tagline} ILIKE ${term} OR ${portfolios.bio} ILIKE ${term})`);
    }
    if (filters?.location) {
      const locTerm = `%${filters.location}%`;
      conditions.push(sql`${portfolios.locationName} ILIKE ${locTerm}`);
    }
    if (filters?.template && filters.template !== "all") {
      conditions.push(eq(portfolios.template, filters.template));
    }

    const orderBy = filters?.sort === "trending"
      ? desc(portfolios.viewCount)
      : filters?.sort === "oldest"
        ? asc(portfolios.createdAt)
        : desc(portfolios.createdAt);

    return db.select().from(portfolios)
      .where(and(...conditions))
      .orderBy(orderBy)
      .limit(50);
  }

  async getTrendingPortfolios(limit = 12): Promise<Portfolio[]> {
    return db.select().from(portfolios)
      .where(eq(portfolios.visibility, "public"))
      .orderBy(desc(portfolios.viewCount))
      .limit(limit);
  }
}

export const storage = new DatabaseStorage();
