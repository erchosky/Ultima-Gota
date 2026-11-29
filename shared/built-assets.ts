import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import type { RequestHandler, Response } from "express";

const ASSET_PATTERN = /^\/assets\/([^/\\]+-[A-Za-z0-9_-]{8,}\.(?:js|css))$/;

/** Vite names compiled assets by content. HTML and lab API/scripts must remain fresh. */
export function builtAssetHeaders(res: Response, file: string) {
  if (
    basename(dirname(file)) === "assets" &&
    /^[^.]+-[A-Za-z0-9_-]{8,}\.(?:js|css)$/.test(basename(file))
  )
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
}

/**
 * Sirve activos inmutables compilados (.js / .css) comprimidos con gzip desde memoria
 * cuando el cliente lo acepta, ahorrando transferencia y lectura en disco repetida.
 */
export function compressedBuiltAssets(distDir: string): RequestHandler {
  const assetsDir = resolve(distDir, "assets");
  const cache = new Map<string, { gz: Buffer; type: string }>();

  return (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    if (req.headers.range) return next();
    const accept = req.headers["accept-encoding"];
    if (typeof accept !== "string" || !/\bgzip\b/i.test(accept)) return next();

    const match = ASSET_PATTERN.exec(req.path);
    if (!match) return next();
    const filename = match[1];

    let entry = cache.get(filename);
    if (!entry) {
      const fullPath = resolve(assetsDir, filename);
      if (!existsSync(fullPath)) return next();
      try {
        const gz = gzipSync(readFileSync(fullPath));
        const type = filename.endsWith(".css")
          ? "text/css; charset=utf-8"
          : "application/javascript; charset=utf-8";
        entry = { gz, type };
        if (cache.size >= 32) cache.delete(cache.keys().next().value!);
        cache.set(filename, entry);
      } catch {
        return next();
      }
    }

    res.setHeader("Content-Type", entry.type);
    res.setHeader("Content-Encoding", "gzip");
    res.setHeader("Vary", "Accept-Encoding");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    if (req.method === "HEAD") return res.status(200).end();
    return res.send(entry.gz);
  };
}
