import { storage } from "./storage";
import { db } from "./db";
import { communityPosts } from "@shared/schema";
import { eq, sql } from "drizzle-orm";

export async function checkAndAwardBadges(userId: string) {
  try {
    const user = await storage.getUserById(userId);
    if (!user) return;

    const portfolios = await storage.getPortfoliosByUserId(userId);
    const followerCount = await storage.getFollowerCount(userId);

    const [postCountResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(communityPosts)
      .where(eq(communityPosts.userId, userId));
    const postCount = postCountResult?.count ?? 0;

    const checks = [
      { key: "first_portfolio", condition: portfolios.length >= 1 },
      { key: "5_portfolios", condition: portfolios.length >= 5 },
      { key: "100_views", condition: portfolios.some(p => (p.viewCount || 0) >= 100) },
      { key: "500_views", condition: portfolios.some(p => (p.viewCount || 0) >= 500) },
      { key: "1000_views", condition: portfolios.some(p => (p.viewCount || 0) >= 1000) },
      { key: "verified", condition: !!user.verifiedAt },
      { key: "10_followers", condition: followerCount >= 10 },
      { key: "50_followers", condition: followerCount >= 50 },
      { key: "community_contributor", condition: postCount >= 5 },
      { key: "early_adopter", condition: user.createdAt ? new Date(user.createdAt) < new Date("2026-06-01") : false },
    ];

    for (const check of checks) {
      if (check.condition) {
        const badge = await storage.getBadgeByKey(check.key);
        if (badge) {
          const has = await storage.hasBadge(userId, badge.id);
          if (!has) {
            await storage.awardBadge(userId, badge.id);
            await storage.createNotification({
              userId,
              type: "badge",
              title: "Badge Earned!",
              message: `You earned the "${badge.name}" badge: ${badge.description}`,
              link: "/settings",
            });
          }
        }
      }
    }
  } catch (error) {
    console.error("Error checking badges for user:", userId, error);
  }
}
