import type { Express } from "express";
import { ObjectStorageService, ObjectNotFoundError, isLocalStorageMode } from "./objectStorage";
import { isAuthenticated } from "../replit_integrations/auth";

export function registerObjectStorageRoutes(app: Express): void {
  const service = new ObjectStorageService();

  app.post("/api/uploads/request-url", isAuthenticated, async (req, res) => {
    try {
      const { name, size, contentType } = req.body || {};
      if (!name) {
        return res.status(400).json({ error: "Missing required field: name" });
      }

      const { uploadURL, objectPath } = await service.createUploadUrl({ contentType });

      res.json({
        uploadURL,
        objectPath,
        metadata: { name, size, contentType },
      });
    } catch (error) {
      console.error("Error generating upload URL:", error);
      res.status(500).json({ error: "Failed to generate upload URL" });
    }
  });

  // Preview-mode PUT endpoint — receives the file body and writes to local disk.
  // In production (S3 mode), the browser PUTs directly to S3; this endpoint is unused.
  if (isLocalStorageMode) {
    app.put("/api/uploads/local-put/:key", async (req, res) => {
      try {
        const key = decodeURIComponent(req.params.key);
        // Basic safety: only allow our upload prefix.
        if (!key.startsWith("uploads/") || key.includes("..")) {
          return res.status(400).json({ error: "Invalid key" });
        }
        await service.writeLocal(key, req);
        res.status(200).json({ ok: true });
      } catch (err) {
        console.error("Local upload failed:", err);
        if (!res.headersSent) res.status(500).json({ error: "Upload failed" });
      }
    });
  }

  // Serve /objects/<key> — either by redirecting to a CDN or by streaming.
  app.use((req, res, next) => {
    if (req.method !== "GET" || !req.path.startsWith("/objects/")) {
      return next();
    }

    // If a CDN / public URL base is configured, 302-redirect the client there.
    const publicUrl = service.publicUrlFor(req.path);
    if (publicUrl) {
      return res.redirect(302, publicUrl);
    }

    (async () => {
      try {
        await service.streamObject(req.path, res);
      } catch (error) {
        if (error instanceof ObjectNotFoundError) {
          if (!res.headersSent) return res.status(404).json({ error: "Object not found" });
          return;
        }
        console.error("Error serving object:", req.path, error);
        if (!res.headersSent) return res.status(500).json({ error: "Failed to serve object" });
      }
    })();
  });
}

export { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
