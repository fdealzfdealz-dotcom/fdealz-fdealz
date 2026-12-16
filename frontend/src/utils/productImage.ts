import { env } from "./env";

/**
 * Product photos are shown through the backend's watermark proxy
 * (GET /media/wm?src=...), which stamps the FDealz logo on them. The original
 * files stay clean, so admins can change the watermark later.
 *
 * Keep this list in step with isWatermarkableSource in
 * backend/src/utils/watermark.ts.
 */
const WATERMARK_HOSTS = [
  /(^|\.)media-amazon\.com$/i,
  /(^|\.)ssl-images-amazon\.com$/i,
  /(^|\.)gstatic\.com$/i,
  /^res\.cloudinary\.com$/i,
];

/** Bump to make browsers fetch freshly watermarked copies. */
const WATERMARK_VERSION = "1";

function canWatermark(src: string): boolean {
  if (src.startsWith("/images/")) return true;
  if (/^\/api\/v\d+\/media\/[^/?]+$/.test(src) && !src.includes("/media/wm")) {
    return true;
  }
  try {
    const u = new URL(src);
    return u.protocol === "https:" && WATERMARK_HOSTS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}

/** The URL to show a product photo at: watermarked when the source allows it. */
export function productImageUrl(src: string | null | undefined): string {
  if (!src) return "";
  if (!canWatermark(src)) return src;
  return `${env.apiBaseUrl}/media/wm?src=${encodeURIComponent(src)}&v=${WATERMARK_VERSION}`;
}

/**
 * Props that make a photo harder to save: no right-click menu, no dragging it
 * out of the page, no long-press "Save image" on phones (see .protected-img in
 * globals.css). Screenshots can't be blocked; the watermark covers those.
 */
export const protectedImageProps = {
  draggable: false,
  onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
  onDragStart: (e: { preventDefault: () => void }) => e.preventDefault(),
} as const;
