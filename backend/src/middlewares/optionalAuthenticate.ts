import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import type { AuthenticatedUser } from "../types/express";

interface JwtPayload extends jwt.JwtPayload {
  sub?: string;
  email?: string;
  roles?: string[];
  permissions?: string[];
}

/**
 * Attaches `req.user` if a valid access token is present, otherwise continues as guest.
 */
export function optionalAuthenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.header("authorization");
  const bearerToken =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.slice("Bearer ".length).trim()
      : undefined;
  const cookieToken = req.cookies?.access_token as string | undefined;
  const token = bearerToken || cookieToken;

  if (!token) {
    next();
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtAccessSecret) as JwtPayload;
    if (decoded.sub && decoded.email) {
      const user: AuthenticatedUser = {
        id: decoded.sub,
        email: decoded.email,
        roles: Array.isArray(decoded.roles) ? decoded.roles : [],
        permissions: Array.isArray(decoded.permissions) ? decoded.permissions : [],
      };
      req.user = user;
    }
  } catch {
    // Ignore invalid/expired token for guest-compatible routes
  }

  next();
}
