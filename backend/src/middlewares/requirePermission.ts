import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

/**
 * Ensures the authenticated user has all required permissions (SUPER_ADMIN bypasses).
 */
export function requirePermission(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError("Authentication required.", 401));
      return;
    }

    if (req.user.roles.includes("SUPER_ADMIN")) {
      next();
      return;
    }

    const missing = requiredPermissions.filter(
      (perm) => !req.user!.permissions.includes(perm)
    );

    if (missing.length > 0) {
      next(
        new AppError("Forbidden: missing required permissions.", 403, [
          {
            message: `Missing permissions: ${missing.join(", ")}`,
            code: "FORBIDDEN_PERMISSION",
          },
        ])
      );
      return;
    }

    next();
  };
}
