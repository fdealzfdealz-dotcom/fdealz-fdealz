import crypto from "crypto";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";

export const CSRF_COOKIE_NAME = "csrf_token";
export const CSRF_HEADER_NAME = "x-csrf-token";

export function issueCsrfCookie(res: Response): string {
  const token = crypto.randomBytes(24).toString("hex");
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false, // Readable by frontend JS to send in X-CSRF-Token header
    secure: env.nodeEnv === "production",
    sameSite: env.cookieSameSite,
    path: "/",
  });
  return token;
}

/**
 * Double-submit cookie CSRF protection for cookie-authenticated state-changing requests.
 */
export function verifyCsrf(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME] as string | undefined;
  const headerToken = req.header(CSRF_HEADER_NAME);

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    next(
      new AppError("Invalid or missing CSRF token.", 403, [
        { message: "CSRF validation failed", code: "CSRF_INVALID" },
      ])
    );
    return;
  }

  next();
}
