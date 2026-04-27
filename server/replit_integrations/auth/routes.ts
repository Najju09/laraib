import type { Express } from "express";
import { authStorage } from "./storage";
import { isAuthenticated } from "./replitAuth";
import { registerSchema, loginSchema } from "@shared/models/auth";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { sendVerificationEmail } from "../../email";

export function registerAuthRoutes(app: Express): void {
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await authStorage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });
      const { passwordHash, ...safeUser } = user;
      res.json(safeUser);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.post("/api/auth/register", async (req, res) => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0].message });
      }

      const { email, password, firstName, lastName } = parsed.data;
      const referralCode = req.body.referralCode || null;

      const existing = await authStorage.getUserByEmail(email);
      if (existing) {
        return res.status(409).json({ message: "An account with this email already exists" });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const user = await authStorage.createUser({
        email,
        passwordHash,
        firstName,
        lastName,
        ...(referralCode ? { referredBy: referralCode } : {}),
      } as any);

      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await authStorage.createVerificationToken(user.id, token, expiresAt);

      try {
        await sendVerificationEmail(email, token, firstName);
      } catch (emailError) {
        console.error("Failed to send verification email:", emailError);
      }

      (req.session as any).userId = user.id;

      const { passwordHash: _, ...safeUser } = user;
      res.status(201).json({ user: safeUser, message: "Account created. Please check your email to verify your account." });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0].message });
      }

      const { email, password } = parsed.data;

      const user = await authStorage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      if (user.status === "banned") {
        return res.status(403).json({ message: "Your account has been suspended" });
      }

      (req.session as any).userId = user.id;

      const { passwordHash, ...safeUser } = user;
      res.json({ user: safeUser });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Failed to sign in" });
    }
  });

  app.get("/api/auth/verify-email", async (req, res) => {
    try {
      const token = req.query.token as string;
      if (!token) {
        return res.redirect("/?error=invalid-token");
      }

      const record = await authStorage.getVerificationToken(token);
      if (!record) {
        return res.redirect("/?error=expired-token");
      }

      await authStorage.verifyUserEmail(record.userId);
      await authStorage.deleteVerificationTokensByUserId(record.userId);

      (req.session as any).userId = record.userId;

      return res.redirect("/?verified=true");
    } catch (error) {
      console.error("Email verification error:", error);
      return res.redirect("/?error=verification-failed");
    }
  });

  app.post("/api/auth/resend-verification", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await authStorage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      if (user.emailVerified) {
        return res.json({ message: "Email is already verified" });
      }

      await authStorage.deleteVerificationTokensByUserId(userId);

      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await authStorage.createVerificationToken(userId, token, expiresAt);

      await sendVerificationEmail(user.email, token, user.firstName || "there");

      res.json({ message: "Verification email sent" });
    } catch (error) {
      console.error("Resend verification error:", error);
      res.status(500).json({ message: "Failed to send verification email" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Failed to sign out" });
      }
      res.clearCookie("connect.sid");
      res.json({ message: "Signed out" });
    });
  });
}
