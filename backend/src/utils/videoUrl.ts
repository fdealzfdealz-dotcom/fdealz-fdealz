import { z } from "zod";

/** Same rule as the storefront's youTubeId() in frontend/src/utils/video.ts. */
const YOUTUBE_URL =
  /^https:\/\/(?:(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)[\w-]{11}(?![\w-])/i;
const VIDEO_FILE_URL = /^https:\/\/[^\s?#]+\.(?:mp4|webm)(?:[?#]\S*)?$/i;
const STORED_VIDEO_PATH = /^\/(?!\/)\S+$/;

/** An uploaded video, a YouTube link, or a direct link to an MP4/WebM file. */
export const videoUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine(
    (v) =>
      YOUTUBE_URL.test(v) || VIDEO_FILE_URL.test(v) || STORED_VIDEO_PATH.test(v),
    {
      message:
        "Video must be an uploaded file, a YouTube video link, or an https link ending in .mp4 or .webm",
    }
  );
