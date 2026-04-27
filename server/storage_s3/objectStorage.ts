/**
 * S3-compatible object storage with local-disk fallback for preview/dev mode.
 *
 * Production: Set S3_BUCKET + S3_ACCESS_KEY_ID + S3_SECRET_ACCESS_KEY (+ S3_ENDPOINT for R2).
 *
 * Preview / local: When S3 env vars are unset, files are stored on local disk
 * under ./.preview-data/uploads and served directly from this Node server.
 *
 * Works with:
 *   - AWS S3
 *   - Cloudflare R2  (https://developers.cloudflare.com/r2/)
 *   - Backblaze B2
 *   - DigitalOcean Spaces
 *   - MinIO (self-hosted)
 *
 * Required environment variables (production):
 *   S3_ENDPOINT           e.g. https://<account-id>.r2.cloudflarestorage.com  (omit for AWS S3)
 *   S3_REGION             e.g. us-east-1  (use "auto" for R2)
 *   S3_ACCESS_KEY_ID
 *   S3_SECRET_ACCESS_KEY
 *   S3_BUCKET             the bucket where uploads live
 *   S3_PUBLIC_URL_BASE    (optional) CDN / public base URL, e.g. https://media.laraibah.com
 *   S3_FORCE_PATH_STYLE   "true" for MinIO / some providers; defaults to false
 */

import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";
import type { Response } from "express";
import { Readable } from "stream";
import * as fs from "fs";
import * as path from "path";

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
    Object.setPrototypeOf(this, ObjectNotFoundError.prototype);
  }
}

const UPLOAD_KEY_PREFIX = "uploads/";

// Preview mode is active when S3 isn't configured.
export const isLocalStorageMode = !process.env.S3_BUCKET;

const LOCAL_STORAGE_DIR = path.resolve(
  process.cwd(),
  ".preview-data",
  "uploads"
);
if (isLocalStorageMode) {
  fs.mkdirSync(LOCAL_STORAGE_DIR, { recursive: true });
  // We also need a sidecar to remember content types for streaming.
  fs.mkdirSync(path.join(LOCAL_STORAGE_DIR, ".meta"), { recursive: true });
}

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) {
    throw new Error(`${name} is not set.`);
  }
  return v;
}

let _client: S3Client | null = null;
function getClient(): S3Client {
  if (_client) return _client;

  const region = process.env.S3_REGION || "auto";
  const endpoint = process.env.S3_ENDPOINT;
  const forcePathStyle = process.env.S3_FORCE_PATH_STYLE === "true";
  const accessKeyId = requireEnv("S3_ACCESS_KEY_ID");
  const secretAccessKey = requireEnv("S3_SECRET_ACCESS_KEY");

  _client = new S3Client({
    region,
    endpoint,
    forcePathStyle,
    credentials: { accessKeyId, secretAccessKey },
  });
  return _client;
}

function getBucket(): string {
  return requireEnv("S3_BUCKET");
}

function pathToKey(objectPath: string): string {
  let p = objectPath;
  while (p.includes("/objects//objects/")) {
    p = p.replace("/objects//objects/", "/objects/");
  }
  if (!p.startsWith("/objects/")) {
    throw new ObjectNotFoundError();
  }
  return p.slice("/objects/".length);
}

export class ObjectStorageService {
  /**
   * Returns `{ uploadURL, objectPath }`.
   *
   * In production: presigns a PUT URL the browser can upload to directly.
   * In preview mode: returns a URL pointing at this server's /api/uploads/local-put,
   * which writes to disk.
   */
  async createUploadUrl(opts: {
    contentType?: string;
  }): Promise<{ uploadURL: string; objectPath: string }> {
    if (isLocalStorageMode) {
      const id = randomUUID();
      const key = `${UPLOAD_KEY_PREFIX}${id}`;
      // The browser will PUT to this server's local-put endpoint.
      // We need the absolute URL because the client uses it directly.
      const uploadURL = `/api/uploads/local-put/${encodeURIComponent(key)}`;
      // Save content type now (the client also sets it on the PUT, but we
      // record it so the server can echo it on later GETs).
      if (opts.contentType) {
        fs.writeFileSync(
          path.join(LOCAL_STORAGE_DIR, ".meta", id + ".type"),
          opts.contentType,
          "utf8"
        );
      }
      return { uploadURL, objectPath: `/objects/${key}` };
    }

    const client = getClient();
    const bucket = getBucket();
    const key = `${UPLOAD_KEY_PREFIX}${randomUUID()}`;

    const cmd = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: opts.contentType,
    });

    const uploadURL = await getSignedUrl(client, cmd, { expiresIn: 900 });
    return {
      uploadURL,
      objectPath: `/objects/${key}`,
    };
  }

  /**
   * Stream an object to the given Express response.
   */
  async streamObject(
    objectPath: string,
    res: Response,
    cacheTtlSec = 3600
  ): Promise<void> {
    const key = pathToKey(objectPath);

    if (isLocalStorageMode) {
      const filePath = path.join(LOCAL_STORAGE_DIR, key);
      if (!fs.existsSync(filePath)) {
        throw new ObjectNotFoundError();
      }
      const stat = fs.statSync(filePath);
      const id = path.basename(key);
      const typePath = path.join(LOCAL_STORAGE_DIR, ".meta", id + ".type");
      const contentType = fs.existsSync(typePath)
        ? fs.readFileSync(typePath, "utf8")
        : "application/octet-stream";
      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Length", String(stat.size));
      res.setHeader("Cache-Control", `public, max-age=${cacheTtlSec}`);
      const rs = fs.createReadStream(filePath);
      rs.on("error", () => {
        if (!res.headersSent) res.status(500).end();
      });
      rs.pipe(res);
      return;
    }

    const client = getClient();
    const bucket = getBucket();
    try {
      const head = await client.send(
        new HeadObjectCommand({ Bucket: bucket, Key: key })
      );
      const body = await client.send(
        new GetObjectCommand({ Bucket: bucket, Key: key })
      );

      if (head.ContentType) res.setHeader("Content-Type", head.ContentType);
      if (head.ContentLength != null)
        res.setHeader("Content-Length", String(head.ContentLength));
      res.setHeader("Cache-Control", `public, max-age=${cacheTtlSec}, immutable`);
      if (head.ETag) res.setHeader("ETag", head.ETag);

      const stream = body.Body;
      if (stream instanceof Readable) {
        stream.on("error", (err) => {
          console.error("S3 stream error:", err);
          if (!res.headersSent) res.status(500).json({ error: "Stream error" });
        });
        stream.pipe(res);
      } else if (
        stream &&
        typeof (stream as ReadableStream).getReader === "function"
      ) {
        const nodeStream = Readable.fromWeb(stream as any);
        nodeStream.pipe(res);
      } else {
        throw new Error("Unexpected S3 response body");
      }
    } catch (err: any) {
      if (
        err?.$metadata?.httpStatusCode === 404 ||
        err?.name === "NotFound" ||
        err?.name === "NoSuchKey"
      ) {
        throw new ObjectNotFoundError();
      }
      throw err;
    }
  }

  /**
   * For local mode: write a request body to disk under the given key.
   */
  async writeLocal(key: string, req: import("express").Request): Promise<void> {
    if (!isLocalStorageMode) throw new Error("writeLocal only in preview mode");
    const filePath = path.join(LOCAL_STORAGE_DIR, key);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    return new Promise((resolve, reject) => {
      const ws = fs.createWriteStream(filePath);
      req.pipe(ws);
      ws.on("finish", () => {
        // Capture content type from header on PUT
        const ct = req.headers["content-type"];
        if (ct) {
          const id = path.basename(key);
          fs.writeFileSync(
            path.join(LOCAL_STORAGE_DIR, ".meta", id + ".type"),
            String(ct),
            "utf8"
          );
        }
        resolve();
      });
      ws.on("error", reject);
      req.on("error", reject);
    });
  }

  publicUrlFor(objectPath: string): string | null {
    const base = process.env.S3_PUBLIC_URL_BASE;
    if (!base) return null;
    const key = pathToKey(objectPath);
    return `${base.replace(/\/$/, "")}/${key}`;
  }
}

