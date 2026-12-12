/** Same rule as videoUrlSchema in backend/src/utils/videoUrl.ts. */
const YOUTUBE_URL =
  /^https:\/\/(?:(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})(?![\w-])/i;

/** The video id of a YouTube link, or null for any other URL. */
export function youTubeId(url: string): string | null {
  return YOUTUBE_URL.exec(url.trim())?.[1] ?? null;
}
