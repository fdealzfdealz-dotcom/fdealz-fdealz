import type { NextFunction, Request, Response } from "express";
import { env } from "../../config/env";
import { issueCsrfCookie } from "../../middlewares/csrf";
import { sendSuccess } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import { authService } from "./auth.service";

const ACCESS_COOKIE = "access_token";
const REFRESH_COOKIE = "refresh_token";

function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
  refreshExpiresAt: Date
) {
  const isProd = env.nodeEnv === "production";

  res.cookie(ACCESS_COOKIE, accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: env.cookieSameSite,
    maxAge: 2 * 60 * 60 * 1000,
    path: "/",
  });

  res.cookie(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: env.cookieSameSite,
    expires: refreshExpiresAt,
    path: "/",
  });

  issueCsrfCookie(res);
}

function clearAuthCookies(res: Response) {
  res.clearCookie(ACCESS_COOKIE, { path: "/" });
  res.clearCookie(REFRESH_COOKIE, { path: "/" });
  res.clearCookie("csrf_token", { path: "/" });
}

function getRequestMeta(req: Request) {
  return {
    ipAddress: req.ip,
    userAgent: req.header("user-agent"),
  };
}

export const authController = {
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.registerCustomer(
        req.body,
        getRequestMeta(req)
      );
      setAuthCookies(
        res,
        result.accessToken,
        result.refreshToken,
        result.refreshExpiresAt
      );
      sendSuccess(
        res,
        { user: result.user, accessToken: result.accessToken },
        "Registration successful",
        201
      );
    } catch (error) {
      next(error);
    }
  },

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.loginCustomer(
        req.body,
        getRequestMeta(req)
      );
      setAuthCookies(
        res,
        result.accessToken,
        result.refreshToken,
        result.refreshExpiresAt
      );
      sendSuccess(
        res,
        { user: result.user, accessToken: result.accessToken },
        "Login successful"
      );
    } catch (error) {
      next(error);
    }
  },

  async adminLogin(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await authService.loginAdmin(
        req.body,
        getRequestMeta(req)
      );
      setAuthCookies(
        res,
        result.accessToken,
        result.refreshToken,
        result.refreshExpiresAt
      );
      sendSuccess(
        res,
        { user: result.user, accessToken: result.accessToken },
        "Admin login successful"
      );
    } catch (error) {
      next(error);
    }
  },

  async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawToken =
        (req.cookies?.[REFRESH_COOKIE] as string | undefined) ||
        (req.body?.refreshToken as string | undefined);

      if (!rawToken) {
        throw new AppError("Refresh token is required.", 401, [
          { message: "Missing refresh token", code: "MISSING_REFRESH_TOKEN" },
        ]);
      }

      const result = await authService.rotateRefreshToken(
        rawToken,
        getRequestMeta(req)
      );
      setAuthCookies(
        res,
        result.accessToken,
        result.refreshToken,
        result.refreshExpiresAt
      );
      sendSuccess(
        res,
        { user: result.user, accessToken: result.accessToken },
        "Token refreshed successfully"
      );
    } catch (error) {
      next(error);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;
      await authService.logout(rawToken);
      clearAuthCookies(res);
      sendSuccess(res, null, "Logged out successfully");
    } catch (error) {
      next(error);
    }
  },

  async adminLogout(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const rawToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;
      await authService.logout(rawToken, req.user?.id, getRequestMeta(req));
      clearAuthCookies(res);
      sendSuccess(res, null, "Admin logged out successfully");
    } catch (error) {
      next(error);
    }
  },

  async logoutAll(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      await authService.revokeAllSessions(req.user!.id);
      clearAuthCookies(res);
      sendSuccess(res, null, "All sessions revoked");
    } catch (error) {
      next(error);
    }
  },

  async forgotPassword(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await authService.forgotPassword(req.body.email);
      sendSuccess(
        res,
        env.nodeEnv !== "production" && result.resetToken
          ? { resetToken: result.resetToken }
          : null,
        "If an account exists for this email, a password reset link has been sent."
      );
    } catch (error) {
      next(error);
    }
  },

  async resetPassword(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      await authService.resetPassword(req.body);
      clearAuthCookies(res);
      sendSuccess(res, null, "Password reset successful");
    } catch (error) {
      next(error);
    }
  },

  async changePassword(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      await authService.changePassword(req.user!.id, req.body);
      clearAuthCookies(res);
      sendSuccess(res, null, "Password changed successfully. Please log in again.");
    } catch (error) {
      next(error);
    }
  },

  async getProfile(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const profile = await authService.getProfile(req.user!.id);
      sendSuccess(res, profile, "Profile fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async updateProfile(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const profile = await authService.updateProfile(req.user!.id, req.body);
      sendSuccess(res, profile, "Profile updated successfully");
    } catch (error) {
      next(error);
    }
  },
};
