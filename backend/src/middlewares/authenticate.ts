import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import type { AuthenticatedUser } from "../types/express";
import { isAccessRevoked } from "../utils/accessRevocation";
import { AppError } from "../utils/AppError";

interface JwtPayload extends jwt.JwtPayload {
  sub?: string;
  email?: string;
  roles?: string[];
  permissions?: string[];
}

/**
 * Verifies the Bearer JWT access token and attaches `req.user`.
 */
export function authenticate(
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
    next(
      new AppError("Authentication required.", 401, [
        { message: "Missing access token", code: "UNAUTHORIZED" },
      ])
    );
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtAccessSecret) as JwtPayload;
    if (!decoded.sub || !decoded.email) {
      next(
        new AppError("Invalid token payload.", 401, [
          { message: "Token missing required subject claims", code: "INVALID_TOKEN" },
        ])
      );
      return;
    }

    if (isAccessRevoked(decoded.sub, decoded.iat)) {
      next(
        new AppError("Please sign in again.", 401, [
          { message: "Access was changed or removed", code: "INVALID_TOKEN" },
        ])
      );
      return;
    }

    const user: AuthenticatedUser = {
      id: decoded.sub,
      email: decoded.email,
      roles: Array.isArray(decoded.roles) ? decoded.roles : [],
      permissions: Array.isArray(decoded.permissions) ? decoded.permissions : [],
    };

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}
