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
function getSharp(): Sharp | null {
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
 * Adds a faint FDealz logo watermark in the center.
 * Returns high-quality WebP, at most 2400 px wide.
 */
export async function watermark(input: Buffer): Promise<{ body: Buffer; type: string } | null> {
  const sharp = getSharp();
  const logo = await getLogo();
  if (!sharp || !logo) return null;

  const base = sharp(input, { failOn: "none" }).rotate().resize({
    width: 2400,
    height: 2400,
    fit: "inside",
    withoutEnlargement: true,
  });
  const { data, info } = await base.toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;

  const centre = await fadedLogo(sharp, logo, Math.min(w * 0.5, h * 1.0), 0.05);
  const centreMeta = await sharp(centre).metadata();

  const body = await sharp(data)
    .composite([
      {
        input: centre,
        left: Math.max(0, Math.round((w - (centreMeta.width ?? 0)) / 2)),
        top: Math.max(0, Math.round((h - (centreMeta.height ?? 0)) / 2)),
      },
    ])
    .sharpen({ sigma: 0.55 })
    .webp({ quality: 95, smartSubsample: false, effort: 4 })
    .toBuffer();
  return { body, type: "image/webp" };
}

/**
 * Removes a solid or soft-gradient studio background from a product photo
 * using edge flood-fill so it floats cleanly inside the Hero Showcase ring.
 */
export async function removeSolidBackground(
  input: Buffer
): Promise<{ body: Buffer; type: string } | null> {
  const sharp = getSharp();
  if (!sharp) return null;

  const { data, info } = await sharp(input, { failOn: "none" })
    .rotate()
    .resize({
      width: 1000,
      height: 1000,
      fit: "inside",
      withoutEnlargement: true,
    })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const total = w * h;
  if (w < 8 || h < 8) return null;

  // Sample 4 corners to check if already transparent and estimate background RGB
  const cornerCoords = [
    [2, 2],
    [w - 3, 2],
    [2, h - 3],
    [w - 3, h - 3],
  ];
  let alphaSum = 0;
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  for (const [cx, cy] of cornerCoords) {
    const idx = (cy * w + cx) * 4;
    rSum += data[idx];
    gSum += data[idx + 1];
    bSum += data[idx + 2];
    alphaSum += data[idx + 3];
  }

  // Already has transparent corners — keep existing transparency
  if (alphaSum / 4 < 200) {
    const body = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
      .webp({ quality: 94, alphaQuality: 100 })
      .toBuffer();
    return { body, type: "image/webp" };
  }

  const bgR = rSum / 4;
  const bgG = gSum / 4;
  const bgB = bSum / 4;

  const colorDist = (idx: number, r: number, g: number, b: number) => {
    const dr = data[idx] - r;
    const dg = data[idx + 1] - g;
    const db = data[idx + 2] - b;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  // Flood-fill from all 4 image edges to remove connected background
  const visited = new Uint8Array(total);
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (x: number, y: number) => {
    const pos = y * w + x;
    if (visited[pos]) return;
    const idx = pos * 4;
    if (colorDist(idx, bgR, bgG, bgB) <= 72) {
      visited[pos] = 1;
      bgMask[pos] = 1;
      queue[tail++] = pos;
    }
  };

  for (let x = 0; x < w; x++) {
    trySeed(x, 0);
    trySeed(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    trySeed(0, y);
    trySeed(w - 1, y);
  }

  const dx = [1, -1, 0, 0];
  const dy = [0, 0, 1, -1];

  while (head < tail) {
    const pos = queue[head++];
    const x = pos % w;
    const y = (pos - x) / w;
    const pIdx = pos * 4;
    const pr = data[pIdx];
    const pg = data[pIdx + 1];
    const pb = data[pIdx + 2];

    for (let d = 0; d < 4; d++) {
      const nx = x + dx[d];
      const ny = y + dy[d];
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const nPos = ny * w + nx;
      if (visited[nPos]) continue;
      visited[nPos] = 1;
      const nIdx = nPos * 4;
      const globalD = colorDist(nIdx, bgR, bgG, bgB);
      const stepD = colorDist(nIdx, pr, pg, pb);
      if (globalD <= 62 || (globalD <= 88 && stepD <= 14)) {
        bgMask[nPos] = 1;
        queue[tail++] = nPos;
      }
    }
  }

  // Clear background alpha and softly feather 1px boundary pixels
  const out = Buffer.from(data);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const pos = y * w + x;
      const idx = pos * 4;
      if (bgMask[pos]) {
        out[idx + 3] = 0;
      } else {
        let bgNeighbors = 0;
        for (let d = 0; d < 4; d++) {
          const nx = x + dx[d];
          const ny = y + dy[d];
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && bgMask[ny * w + nx]) {
            bgNeighbors++;
          }
        }
        if (bgNeighbors >= 2) {
          out[idx + 3] = Math.round(out[idx + 3] * 0.45);
        } else if (bgNeighbors === 1) {
          out[idx + 3] = Math.round(out[idx + 3] * 0.78);
        }
      }
    }
  }

  const body = await sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .webp({ quality: 94, alphaQuality: 100 })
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
