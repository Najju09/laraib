import session from "express-session";
import type { Express, RequestHandler } from "express";
import connectPg from "connect-pg-simple";
import createMemoryStore from "memorystore";
import { isPreviewMode } from "../../db";

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000;

  let sessionStore: session.Store;
  if (isPreviewMode) {
    // PGlite isn't compatible with connect-pg-simple, so use in-memory
    // sessions for preview / local mode. Sessions are lost on server restart.
    const MemoryStore = createMemoryStore(session);
    sessionStore = new MemoryStore({ checkPeriod: sessionTtl });
  } else {
    const pgStore = connectPg(session);
    sessionStore = new pgStore({
      conString: process.env.DATABASE_URL,
      createTableIfMissing: false,
      ttl: sessionTtl,
      tableName: "sessions",
    });
  }

  return session({
    secret: process.env.SESSION_SECRET || "preview-mode-insecure-default-secret",
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      maxAge: sessionTtl,
    },
  });
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
}

export const isAuthenticated: RequestHandler = (req, res, next) => {
  if (!(req.session as any).userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
};
