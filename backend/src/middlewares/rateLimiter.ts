import type { Request, Response } from "express";
import rateLimit from "express-rate-limit";
import { env } from "../config/env";

const isReadRequest = (req: Request) =>
  req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS";

const handleLimitExceeded = (_req: Request, res: Response) => {
  res.status(429).json({
    success: false,
    message: "Too many requests, please try again later.",
    errors: [{ message: "Rate limit exceeded", code: "RATE_LIMIT_EXCEEDED" }],
  });
};

/**
 * Browsing limit. One storefront page makes around ten reads, and shoppers on
 * the same network share an IP, so this must be far higher than the write limit.
 */
export const apiReadRateLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitReadMax,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => !isReadRequest(req),
  handler: handleLimitExceeded,
});

/** Limit for requests that change data (cart, checkout, admin edits). */
export const apiWriteRateLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  skip: isReadRequest,
  handler: handleLimitExceeded,
});

/** The contact form is open to everyone, so keep bots from flooding it. */
export const contactRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: handleLimitExceeded,
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many authentication attempts, please try again later.",
      errors: [{ message: "Auth rate limit exceeded", code: "AUTH_RATE_LIMIT" }],
    });
  },
});
