import crypto from "crypto";
import type { NextFunction, Request, Response } from "express";

/**
 * Assigns a unique request ID from the incoming `X-Request-Id` header or generates one.
 */
export function requestIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const incomingId = req.header("x-request-id");
  const requestId =
    incomingId && incomingId.trim().length > 0
      ? incomingId.trim()
      : crypto.randomUUID();

  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
}
