import crypto from "crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env";

export interface AccessTokenPayload {
  sub: string;
  email: string;
  roles: string[];
  permissions: string[];
}

export interface RefreshTokenPayload {
  sub: string;
  jti: string;
  type: "refresh";
}

export interface PasswordResetPayload {
  sub: string;
  email: string;
  type: "password_reset";
}

export function signAccessToken(payload: AccessTokenPayload): string {
  const expiresIn =
    !env.jwtAccessExpiresIn || env.jwtAccessExpiresIn === "15m"
      ? "2h"
      : env.jwtAccessExpiresIn;
  return jwt.sign(payload, env.jwtAccessSecret, {
    expiresIn: expiresIn as SignOptions["expiresIn"],
  });
}

export function signRefreshToken(userId: string): {
  token: string;
  jti: string;
  expiresAt: Date;
} {
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    { sub: userId, jti, type: "refresh" } satisfies RefreshTokenPayload,
    env.jwtRefreshSecret,
    {
      expiresIn: env.jwtRefreshExpiresIn as SignOptions["expiresIn"],
    }
  );
  const decoded = jwt.decode(token) as { exp?: number } | null;
  const expiresAt = decoded?.exp
    ? new Date(decoded.exp * 1000)
    : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  return { token, jti, expiresAt };
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  const decoded = jwt.verify(token, env.jwtRefreshSecret) as RefreshTokenPayload;
  if (decoded.type !== "refresh" || !decoded.sub || !decoded.jti) {
    throw new jwt.JsonWebTokenError("Invalid refresh token payload");
  }
  return decoded;
}

export function signPasswordResetToken(userId: string, email: string): string {
  return jwt.sign(
    { sub: userId, email, type: "password_reset" } satisfies PasswordResetPayload,
    env.jwtAccessSecret,
    { expiresIn: "30m" }
  );
}

export function verifyPasswordResetToken(token: string): PasswordResetPayload {
  const decoded = jwt.verify(token, env.jwtAccessSecret) as PasswordResetPayload;
  if (decoded.type !== "password_reset" || !decoded.sub || !decoded.email) {
    throw new jwt.JsonWebTokenError("Invalid password reset token");
  }
  return decoded;
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
