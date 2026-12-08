import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

/**
 * Ensures the authenticated user holds at least one of the allowed roles.
 */
export function authorize(...allowedRoles: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError("Authentication required.", 401));
      return;
    }

    if (allowedRoles.length === 0) {
      next();
      return;
    }

    const hasRole = req.user.roles.some((role) => allowedRoles.includes(role));
    if (!hasRole) {
      next(
        new AppError("Forbidden: insufficient role privileges.", 403, [
          {
            message: `Required one of roles: ${allowedRoles.join(", ")}`,
            code: "FORBIDDEN_ROLE",
          },
        ])
      );
      return;
    }

    next();
  };
}
