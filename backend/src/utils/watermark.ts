import fs from "fs/promises";
import path from "path";
import { prisma } from "../config/prisma";
import { env } from "../config/env";

/**
 * Product photos are watermarked when they are shown, not when they are
 * uploaded: every photo gets it (old ones, files in the site, uploads and
 * linked photos), and the stored originals stay clean.
 */

type Sharp = typeof import("sharp");
let sharpLib: Sharp | null | undefined;

/** sharp is a native module; if it cannot load, photos are shown unwatermarked. */
export function getSharp(): Sharp | null {
  if (sharpLib === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      sharpLib = require("sharp") as Sharp;
    } catch (err) {
      console.warn("[watermark] sharp not available; photos are not watermarked:", err);
      sharpLib = null;
    }
  }
  return sharpLib;
}

/** Hosts whose photos may be fetched and watermarked (admin-linked product photos). */
const ALLOWED_HOSTS = [
  /(^|\.)media-amazon\.com$/i,
  /(^|\.)ssl-images-amazon\.com$/i,
  /(^|\.)gstatic\.com$/i,
  /^res\.cloudinary\.com$/i,
];

export function isWatermarkableSource(src: string): boolean {
  if (src.startsWith("/images/")) return true;
  if (src.startsWith(`${env.apiPrefix}/media/`) && !src.includes("/media/wm")) return true;
  try {
    const u = new URL(src);
    return u.protocol === "https:" && ALLOWED_HOSTS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}

let publicDir: string | null | undefined;

/** The storefront's public folder (frontend/public), where /images/... files live. */
async function findPublicDir(): Promise<string | null> {
  if (publicDir !== undefined) return publicDir;
  const candidates = [
    path.resolve(__dirname, "../../../frontend/public"),
    path.resolve(__dirname, "../../frontend/public"),
    path.resolve(process.cwd(), "frontend/public"),
    path.resolve(process.cwd(), "../frontend/public"),
  ];
  for (const dir of candidates) {
    try {
      await fs.access(path.join(dir, "images"));
      publicDir = dir;
      return dir;
    } catch {
      // try the next one
    }
  }
  publicDir = null;
  return null;
}

const MAX_SOURCE_BYTES = 10 * 1024 * 1024;

/** The original photo's bytes, or null when it cannot be found or is not allowed. */
export async function loadSourceImage(src: string): Promise<Buffer | null> {
  if (!isWatermarkableSource(src)) return null;

  if (src.startsWith("/images/")) {
    const dir = await findPublicDir();
    if (!dir) return null;
    const clean = decodeURIComponent(src.split("?")[0]);
    const file = path.resolve(dir, "." + clean);
    // Never read outside the public folder
    if (!file.startsWith(path.join(dir, "images") + path.sep)) return null;
    try {
      return await fs.readFile(file);
    } catch {
      return null;
    }
  }

  if (src.startsWith(`${env.apiPrefix}/media/`)) {
    const id = src.slice(`${env.apiPrefix}/media/`.length).split(/[/?#]/)[0];
    const asset = await prisma.mediaAsset.findUnique({
      where: { id },
      select: { mimeType: true, data: true, size: true },
    });
    if (!asset || !asset.mimeType.startsWith("image/") || asset.size !== null) return null;
    return Buffer.from(asset.data);
  }

  try {
    const res = await fetch(src, { signal: AbortSignal.timeout(8000), redirect: "error" });
    if (!res.ok || !(res.headers.get("content-type") ?? "").startsWith("image/")) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    return bytes.length > MAX_SOURCE_BYTES ? null : bytes;
  } catch {
    return null;
  }
}

let logoCache: Buffer | null | undefined;

async function getLogo(): Promise<Buffer | null> {
  if (logoCache !== undefined) return logoCache;
  const dir = await findPublicDir();
  try {
    logoCache = dir ? await fs.readFile(path.join(dir, "images", "fdealz-logo.png")) : null;
  } catch {
    logoCache = null;
  }
  return logoCache;
}

/** The logo at a width, with its transparency scaled to opacity (0..1). */
async function fadedLogo(sharp: Sharp, logo: Buffer, width: number, opacity: number) {
  return sharp(logo)
    .resize({ width: Math.max(24, Math.round(width)) })
    .ensureAlpha()
    .composite([
      {
        input: Buffer.from([255, 255, 255, Math.round(255 * opacity)]),
        raw: { width: 1, height: 1, channels: 4 },
        tile: true,
        blend: "dest-in",
      },
    ])
    .png()
    .toBuffer();
}

/**
 * Adds the FDealz logo: large and faint in the middle, small and clearer in
 * the bottom-right corner. Returns WebP, at most 1600 px wide.
 */
export async function watermark(input: Buffer): Promise<{ body: Buffer; type: string } | null> {
  const sharp = getSharp();
  const logo = await getLogo();
  if (!sharp || !logo) return null;

  const base = sharp(input, { failOn: "none" }).rotate().resize({
    width: 1600,
    height: 1600,
    fit: "inside",
    withoutEnlargement: true,
  });
  const { data, info } = await base.toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;

  const centre = await fadedLogo(sharp, logo, Math.min(w * 0.5, h * 1.0), 0.16);
  const corner = await fadedLogo(sharp, logo, Math.max(60, w * 0.18), 0.55);
  const centreMeta = await sharp(centre).metadata();
  const cornerMeta = await sharp(corner).metadata();
  const margin = Math.round(Math.min(w, h) * 0.03);

  const body = await sharp(data)
    .composite([
      {
        input: centre,
        left: Math.max(0, Math.round((w - (centreMeta.width ?? 0)) / 2)),
        top: Math.max(0, Math.round((h - (centreMeta.height ?? 0)) / 2)),
      },
      {
        input: corner,
        left: Math.max(0, w - (cornerMeta.width ?? 0) - margin),
        top: Math.max(0, h - (cornerMeta.height ?? 0) - margin),
      },
    ])
    .webp({ quality: 84 })
    .toBuffer();
  return { body, type: "image/webp" };
}

/** Recently made watermarked photos, so each is made once per server run. */
const cache = new Map<string, { body: Buffer; type: string }>();
const CACHE_MAX_BYTES = 80 * 1024 * 1024;
let cacheBytes = 0;

export function cacheGet(key: string) {
  const hit = cache.get(key);
  if (hit) {
    // Most recently used last
    cache.delete(key);
    cache.set(key, hit);
  }
  return hit;
}

export function cacheSet(key: string, value: { body: Buffer; type: string }) {
  cache.set(key, value);
  cacheBytes += value.body.length;
  for (const [k, v] of cache) {
    if (cacheBytes <= CACHE_MAX_BYTES) break;
    cache.delete(k);
    cacheBytes -= v.body.length;
  }
}
