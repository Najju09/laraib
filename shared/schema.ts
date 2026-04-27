import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, jsonb, index, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";
export * from "./models/chat";
import { users } from "./models/auth";

export const portfolios = pgTable("portfolios", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  tagline: text("tagline"),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  coverImageUrl: text("cover_image_url"),
  heroVideoUrl: text("hero_video_url"),
  cursorStyle: text("cursor_style").default("default"),
  theme: text("theme").default("default"),
  primaryColor: text("primary_color").default("#3b82f6"),
  fontFamily: text("font_family").default("default"),
  visibility: text("visibility").default("public"),
  template: text("template").default("custom"),
  locationName: text("location_name"),
  locationLat: text("location_lat"),
  locationLng: text("location_lng"),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  websiteUrl: text("website_url"),
  linkedinUrl: text("linkedin_url"),
  githubUrl: text("github_url"),
  twitterUrl: text("twitter_url"),
  viewCount: integer("view_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("portfolios_user_id_idx").on(table.userId),
  index("portfolios_slug_idx").on(table.slug),
]);

export const portfolioRelations = relations(portfolios, ({ one, many }) => ({
  user: one(users, { fields: [portfolios.userId], references: [users.id] }),
  sections: many(sections),
  endorsements: many(endorsements),
  views: many(portfolioViews),
}));

export const sections = pgTable("sections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  portfolioId: varchar("portfolio_id").notNull().references(() => portfolios.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  title: text("title").notNull(),
  content: text("content"),
  metadata: jsonb("metadata"),
  sortOrder: integer("sort_order").default(0),
  visibility: text("visibility").default("public"),
  pinHash: text("pin_hash"),
}, (table) => [
  index("sections_portfolio_id_idx").on(table.portfolioId),
]);

export const sectionRelations = relations(sections, ({ one, many }) => ({
  portfolio: one(portfolios, { fields: [sections.portfolioId], references: [portfolios.id] }),
  media: many(media),
}));

export const media = pgTable("media", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sectionId: varchar("section_id").notNull().references(() => sections.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  url: text("url").notNull(),
  title: text("title"),
  description: text("description"),
  sortOrder: integer("sort_order").default(0),
}, (table) => [
  index("media_section_id_idx").on(table.sectionId),
]);

export const mediaRelations = relations(media, ({ one }) => ({
  section: one(sections, { fields: [media.sectionId], references: [sections.id] }),
}));

export const endorsements = pgTable("endorsements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  portfolioId: varchar("portfolio_id").notNull().references(() => portfolios.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  role: text("role"),
  company: text("company"),
  quote: text("quote").notNull(),
  avatarUrl: text("avatar_url"),
  platform: text("platform"),
  rating: integer("rating"),
  sortOrder: integer("sort_order").default(0),
}, (table) => [
  index("endorsements_portfolio_id_idx").on(table.portfolioId),
]);

export const endorsementRelations = relations(endorsements, ({ one }) => ({
  portfolio: one(portfolios, { fields: [endorsements.portfolioId], references: [portfolios.id] }),
}));

export const portfolioViews = pgTable("portfolio_views", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  portfolioId: varchar("portfolio_id").notNull().references(() => portfolios.id, { onDelete: "cascade" }),
  viewedAt: timestamp("viewed_at").defaultNow(),
  referrer: text("referrer"),
  country: text("country"),
}, (table) => [
  index("portfolio_views_portfolio_id_idx").on(table.portfolioId),
  index("portfolio_views_viewed_at_idx").on(table.viewedAt),
]);

export const portfolioViewRelations = relations(portfolioViews, ({ one }) => ({
  portfolio: one(portfolios, { fields: [portfolioViews.portfolioId], references: [portfolios.id] }),
}));

// Admin tables
export const verificationRequests = pgTable("verification_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  type: text("type").notNull(),
  status: text("status").default("pending"),
  documentUrl: text("document_url"),
  notes: text("notes"),
  reviewedBy: varchar("reviewed_by"),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("verification_requests_user_id_idx").on(table.userId),
  index("verification_requests_status_idx").on(table.status),
]);

export const moderationFlags = pgTable("moderation_flags", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  targetType: text("target_type").notNull(),
  targetId: varchar("target_id").notNull(),
  reason: text("reason").notNull(),
  description: text("description"),
  status: text("status").default("pending"),
  reportedBy: varchar("reported_by"),
  reviewedBy: varchar("reviewed_by"),
  reviewedAt: timestamp("reviewed_at"),
  resolution: text("resolution"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("moderation_flags_status_idx").on(table.status),
  index("moderation_flags_target_idx").on(table.targetType, table.targetId),
]);

export const auditLog = pgTable("audit_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  actorId: varchar("actor_id").notNull(),
  action: text("action").notNull(),
  targetType: text("target_type"),
  targetId: varchar("target_id"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("audit_log_actor_idx").on(table.actorId),
  index("audit_log_created_at_idx").on(table.createdAt),
]);

export const featureToggles = pgTable("feature_toggles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  enabled: boolean("enabled").default(false),
  description: text("description"),
  scope: text("scope").default("global"),
  updatedBy: varchar("updated_by"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const supportTickets = pgTable("support_tickets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status").default("open"),
  priority: text("priority").default("normal"),
  adminResponse: text("admin_response"),
  respondedBy: varchar("responded_by"),
  respondedAt: timestamp("responded_at"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("support_tickets_user_id_idx").on(table.userId),
  index("support_tickets_status_idx").on(table.status),
]);

export const feedback = pgTable("feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  category: text("category").notNull(),
  message: text("message").notNull(),
  status: text("status").default("new"),
  adminNotes: text("admin_notes"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("feedback_user_id_idx").on(table.userId),
  index("feedback_status_idx").on(table.status),
]);

// Community tables
export const communityCategories = pgTable("community_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  sortOrder: integer("sort_order").default(0),
});

export const communityPosts = pgTable("community_posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  categoryId: varchar("category_id").notNull().references(() => communityCategories.id),
  title: text("title").notNull(),
  body: text("body").notNull(),
  upvotes: integer("upvotes").default(0),
  downvotes: integer("downvotes").default(0),
  commentCount: integer("comment_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("community_posts_user_id_idx").on(table.userId),
  index("community_posts_category_id_idx").on(table.categoryId),
  index("community_posts_created_at_idx").on(table.createdAt),
]);

export const communityComments = pgTable("community_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  postId: varchar("post_id").notNull().references(() => communityPosts.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id),
  parentId: varchar("parent_id"),
  body: text("body").notNull(),
  upvotes: integer("upvotes").default(0),
  downvotes: integer("downvotes").default(0),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("community_comments_post_id_idx").on(table.postId),
  index("community_comments_user_id_idx").on(table.userId),
]);

export const communityVotes = pgTable("community_votes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  targetType: text("target_type").notNull(),
  targetId: varchar("target_id").notNull(),
  value: integer("value").notNull(),
}, (table) => [
  index("community_votes_user_target_idx").on(table.userId, table.targetType, table.targetId),
  index("community_votes_target_idx").on(table.targetType, table.targetId),
]);

export const communityPostRelations = relations(communityPosts, ({ one, many }) => ({
  user: one(users, { fields: [communityPosts.userId], references: [users.id] }),
  category: one(communityCategories, { fields: [communityPosts.categoryId], references: [communityCategories.id] }),
  comments: many(communityComments),
}));

export const communityCommentRelations = relations(communityComments, ({ one }) => ({
  post: one(communityPosts, { fields: [communityComments.postId], references: [communityPosts.id] }),
  user: one(users, { fields: [communityComments.userId], references: [users.id] }),
}));

// Notifications table
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  link: text("link"),
  read: boolean("read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("notifications_user_id_idx").on(table.userId),
  index("notifications_read_idx").on(table.userId, table.read),
]);

// Bookmarks table
export const bookmarks = pgTable("bookmarks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  postId: varchar("post_id").notNull().references(() => communityPosts.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("bookmarks_user_id_idx").on(table.userId),
  index("bookmarks_user_post_idx").on(table.userId, table.postId),
]);

export const insertCommunityCategorySchema = createInsertSchema(communityCategories).omit({ id: true });
export const insertCommunityPostSchema = createInsertSchema(communityPosts).omit({ id: true, upvotes: true, downvotes: true, commentCount: true, createdAt: true });
export const insertCommunityCommentSchema = createInsertSchema(communityComments).omit({ id: true, upvotes: true, downvotes: true, createdAt: true });
export const insertCommunityVoteSchema = createInsertSchema(communityVotes).omit({ id: true });

export type CommunityCategory = typeof communityCategories.$inferSelect;
export type InsertCommunityCategory = z.infer<typeof insertCommunityCategorySchema>;
export type CommunityPost = typeof communityPosts.$inferSelect;
export type InsertCommunityPost = z.infer<typeof insertCommunityPostSchema>;
export type CommunityComment = typeof communityComments.$inferSelect;
export type InsertCommunityComment = z.infer<typeof insertCommunityCommentSchema>;
export type CommunityVote = typeof communityVotes.$inferSelect;
export type InsertCommunityVote = z.infer<typeof insertCommunityVoteSchema>;

export const insertNotificationSchema = createInsertSchema(notifications).omit({ id: true, read: true, createdAt: true });
export const insertBookmarkSchema = createInsertSchema(bookmarks).omit({ id: true, createdAt: true });

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Bookmark = typeof bookmarks.$inferSelect;
export type InsertBookmark = z.infer<typeof insertBookmarkSchema>;

// Insert schemas for admin tables
export const insertVerificationRequestSchema = createInsertSchema(verificationRequests).omit({ id: true, reviewedBy: true, reviewedAt: true, createdAt: true });
export const insertModerationFlagSchema = createInsertSchema(moderationFlags).omit({ id: true, reviewedBy: true, reviewedAt: true, resolution: true, createdAt: true });
export const insertAuditLogSchema = createInsertSchema(auditLog).omit({ id: true, createdAt: true });
export const insertFeatureToggleSchema = createInsertSchema(featureToggles).omit({ id: true, updatedAt: true });
export const insertSupportTicketSchema = createInsertSchema(supportTickets).omit({ id: true, adminResponse: true, respondedBy: true, respondedAt: true, createdAt: true });
export const insertFeedbackSchema = createInsertSchema(feedback).omit({ id: true, adminNotes: true, createdAt: true });

export type VerificationRequest = typeof verificationRequests.$inferSelect;
export type InsertVerificationRequest = z.infer<typeof insertVerificationRequestSchema>;
export type ModerationFlag = typeof moderationFlags.$inferSelect;
export type InsertModerationFlag = z.infer<typeof insertModerationFlagSchema>;
export type AuditLogEntry = typeof auditLog.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type FeatureToggle = typeof featureToggles.$inferSelect;
export type InsertFeatureToggle = z.infer<typeof insertFeatureToggleSchema>;
export type SupportTicket = typeof supportTickets.$inferSelect;
export type InsertSupportTicket = z.infer<typeof insertSupportTicketSchema>;
export type Feedback = typeof feedback.$inferSelect;
export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;

export const follows = pgTable("follows", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  followerId: varchar("follower_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  followeeId: varchar("followee_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("follows_follower_id_idx").on(table.followerId),
  index("follows_followee_id_idx").on(table.followeeId),
  uniqueIndex("follows_follower_followee_idx").on(table.followerId, table.followeeId),
]);

export const portfolioLikes = pgTable("portfolio_likes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  portfolioId: varchar("portfolio_id").notNull().references(() => portfolios.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("portfolio_likes_portfolio_id_idx").on(table.portfolioId),
  uniqueIndex("portfolio_likes_portfolio_user_idx").on(table.portfolioId, table.userId),
]);

export const portfolioComments = pgTable("portfolio_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  portfolioId: varchar("portfolio_id").notNull().references(() => portfolios.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("portfolio_comments_portfolio_id_idx").on(table.portfolioId),
  index("portfolio_comments_user_id_idx").on(table.userId),
]);

export const portfolioCtas = pgTable("portfolio_ctas", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  portfolioId: varchar("portfolio_id").notNull().references(() => portfolios.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  type: text("type").notNull(),
  url: text("url"),
  style: text("style").default("default"),
  sortOrder: integer("sort_order").default(0),
  enabled: boolean("enabled").default(true),
}, (table) => [
  index("portfolio_ctas_portfolio_id_idx").on(table.portfolioId),
]);

export const badges = pgTable("badges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  icon: text("icon"),
});

export const userBadges = pgTable("user_badges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  badgeId: varchar("badge_id").notNull().references(() => badges.id, { onDelete: "cascade" }),
  awardedAt: timestamp("awarded_at").defaultNow(),
}, (table) => [
  index("user_badges_user_id_idx").on(table.userId),
  uniqueIndex("user_badges_user_badge_idx").on(table.userId, table.badgeId),
]);

export const insertFollowSchema = createInsertSchema(follows).omit({ id: true, createdAt: true });
export const insertPortfolioLikeSchema = createInsertSchema(portfolioLikes).omit({ id: true, createdAt: true });
export const insertPortfolioCommentSchema = createInsertSchema(portfolioComments).omit({ id: true, createdAt: true });
export const insertPortfolioCtaSchema = createInsertSchema(portfolioCtas).omit({ id: true });
export const insertBadgeSchema = createInsertSchema(badges).omit({ id: true });
export const insertUserBadgeSchema = createInsertSchema(userBadges).omit({ id: true, awardedAt: true });

export type Follow = typeof follows.$inferSelect;
export type InsertFollow = z.infer<typeof insertFollowSchema>;
export type PortfolioLike = typeof portfolioLikes.$inferSelect;
export type InsertPortfolioLike = z.infer<typeof insertPortfolioLikeSchema>;
export type PortfolioComment = typeof portfolioComments.$inferSelect;
export type InsertPortfolioComment = z.infer<typeof insertPortfolioCommentSchema>;
export type PortfolioCta = typeof portfolioCtas.$inferSelect;
export type InsertPortfolioCta = z.infer<typeof insertPortfolioCtaSchema>;
export type Badge = typeof badges.$inferSelect;
export type InsertBadge = z.infer<typeof insertBadgeSchema>;
export type UserBadge = typeof userBadges.$inferSelect;
export type InsertUserBadge = z.infer<typeof insertUserBadgeSchema>;

export const feedbackPins = pgTable("feedback_pins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  portfolioId: varchar("portfolio_id").notNull().references(() => portfolios.id, { onDelete: "cascade" }),
  reviewToken: varchar("review_token").notNull(),
  xPercent: text("x_percent").notNull(),
  yPercent: text("y_percent").notNull(),
  comment: text("comment").notNull(),
  authorName: text("author_name").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("feedback_pins_portfolio_id_idx").on(table.portfolioId),
  index("feedback_pins_review_token_idx").on(table.reviewToken),
]);

export const insertFeedbackPinSchema = createInsertSchema(feedbackPins).omit({ id: true, createdAt: true });
export type FeedbackPin = typeof feedbackPins.$inferSelect;
export type InsertFeedbackPin = z.infer<typeof insertFeedbackPinSchema>;

export const insertPortfolioSchema = createInsertSchema(portfolios).omit({
  id: true,
  viewCount: true,
  createdAt: true,
});

export const insertSectionSchema = createInsertSchema(sections).omit({
  id: true,
});

export const insertMediaSchema = createInsertSchema(media).omit({
  id: true,
});

export const insertEndorsementSchema = createInsertSchema(endorsements).omit({
  id: true,
});

export const insertPortfolioViewSchema = createInsertSchema(portfolioViews).omit({
  id: true,
});

export type Portfolio = typeof portfolios.$inferSelect;
export type InsertPortfolio = z.infer<typeof insertPortfolioSchema>;
export type Section = typeof sections.$inferSelect;
export type InsertSection = z.infer<typeof insertSectionSchema>;
export type Media = typeof media.$inferSelect;
export type InsertMedia = z.infer<typeof insertMediaSchema>;
export type Endorsement = typeof endorsements.$inferSelect;
export type InsertEndorsement = z.infer<typeof insertEndorsementSchema>;
export type PortfolioView = typeof portfolioViews.$inferSelect;
export type InsertPortfolioView = z.infer<typeof insertPortfolioViewSchema>;
