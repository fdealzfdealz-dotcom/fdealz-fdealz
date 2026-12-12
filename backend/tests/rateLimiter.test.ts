import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";

vi.mock("../src/config/env", () => ({
  env: { rateLimitWindowMs: 60_000, rateLimitMax: 2, rateLimitReadMax: 5 },
}));

import {
  apiReadRateLimiter,
  apiWriteRateLimiter,
} from "../src/middlewares/rateLimiter";

describe("API rate limits", () => {
  it("counts reads and writes separately", async () => {
    const app = express();
    app.use(apiReadRateLimiter, apiWriteRateLimiter);
    app.all("/", (_req, res) => {
      res.sendStatus(200);
    });

    // Using up the write limit must not stop shoppers from browsing
    for (let i = 0; i < 2; i++) {
      expect((await request(app).post("/")).status).toBe(200);
    }
    expect((await request(app).post("/")).status).toBe(429);

    for (let i = 0; i < 5; i++) {
      expect((await request(app).get("/")).status).toBe(200);
    }
    const blocked = await request(app).get("/");
    expect(blocked.status).toBe(429);
    expect(blocked.body.errors[0].code).toBe("RATE_LIMIT_EXCEEDED");
  });
});
