import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const CHUNK = 1024 * 1024;

const db = vi.hoisted(() => ({
  mediaAsset: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    deleteMany: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  },
  mediaChunk: { findUniqueOrThrow: vi.fn(), create: vi.fn() },
  productVideo: { findMany: vi.fn() },
}));
vi.mock("../src/config/prisma", () => ({ prisma: db }));
vi.mock("../src/config/cloudinary", () => ({
  isCloudinaryConfigured: () => false,
  uploadImageBufferToCloudinary: vi.fn(),
}));

import { createApp } from "../src/app";
import { isPlayableVideo, storeVideo } from "../src/utils/storeVideo";
import { videoUrlSchema } from "../src/utils/videoUrl";

const app = createApp();
const video = Buffer.alloc(CHUNK + 1000, 1);
video.fill(2, CHUNK);

beforeEach(() => {
  vi.resetAllMocks();
  db.mediaAsset.findUnique.mockResolvedValue({
    id: "v1",
    mimeType: "video/mp4",
    data: new Uint8Array(0),
    size: video.length,
  });
  db.mediaChunk.findUniqueOrThrow.mockImplementation(
    async ({ where }: { where: { assetId_position: { position: number } } }) => {
      const start = where.assetId_position.position * CHUNK;
      return { data: new Uint8Array(video.subarray(start, start + CHUNK)) };
    }
  );
});

describe("product video links", () => {
  it.each([
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://www.youtube.com/watch?app=desktop&v=dQw4w9WgXcQ&t=5s",
    "https://youtu.be/dQw4w9WgXcQ?si=abc",
    "https://youtube.com/shorts/dQw4w9WgXcQ",
    "https://res.cloudinary.com/demo/video/upload/v1/a.mp4",
    "/api/v1/media/0b0e",
  ])("accepts %s", (url) => {
    expect(videoUrlSchema.safeParse(url).success).toBe(true);
  });

  it.each([
    "javascript:alert(1)",
    "//evil.test/a.mp4",
    "http://x.test/a.mp4",
    "https://x.test/page",
    "https://www.youtube.com/@channel",
    "https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ",
  ])("rejects %s", (url) => {
    expect(videoUrlSchema.safeParse(url).success).toBe(false);
  });
});

describe("stored videos", () => {
  it("checks the content, not only the reported type", () => {
    expect(isPlayableVideo(Buffer.from("\0\0\0\x18ftypmp42", "latin1"), "video/mp4")).toBe(true);
    expect(isPlayableVideo(Buffer.from("<html>not a video"), "video/mp4")).toBe(false);
    expect(isPlayableVideo(Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0]), "video/webm")).toBe(true);
  });

  it("saves in chunks and deletes only old videos no product uses", async () => {
    db.mediaAsset.findMany.mockResolvedValue([{ id: "used" }, { id: "unused" }]);
    db.productVideo.findMany.mockResolvedValue([{ url: "/api/v1/media/used" }]);
    db.mediaAsset.create.mockResolvedValue({ id: "new" });

    const saved = await storeVideo({ buffer: video, mimetype: "video/mp4" }, "f");

    expect(saved.url).toMatch(/\/media\/new$/);
    expect(db.mediaAsset.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: ["unused"] } },
    });
    const sizes = db.mediaChunk.create.mock.calls.map(([arg]) => arg.data.data.length);
    expect(sizes).toEqual([CHUNK, 1000]);
  });

  it("serves the whole video", async () => {
    const res = await request(app).get("/api/v1/media/v1").buffer(true);
    expect(res.status).toBe(200);
    expect(res.headers["accept-ranges"]).toBe("bytes");
    expect(Buffer.compare(res.body, video)).toBe(0);
  });

  it("serves a byte range across two chunks", async () => {
    const res = await request(app)
      .get("/api/v1/media/v1")
      .set("Range", `bytes=${CHUNK - 2}-${CHUNK + 1}`)
      .buffer(true);
    expect(res.status).toBe(206);
    expect(res.headers["content-range"]).toBe(
      `bytes ${CHUNK - 2}-${CHUNK + 1}/${video.length}`
    );
    expect([...res.body]).toEqual([1, 1, 2, 2]);
  });

  it("refuses a range past the end", async () => {
    const res = await request(app)
      .get("/api/v1/media/v1")
      .set("Range", "bytes=99999999-");
    expect(res.status).toBe(416);
  });
});
