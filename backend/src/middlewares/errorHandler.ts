import { Prisma } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import multer from "multer";
import { ZodError } from "zod";
import { env } from "../config/env";
import { logger } from "../config/logger";
import { sendError } from "../utils/apiResponse";
import { AppError, type ApiFieldError } from "../utils/AppError";

/**
 * Centralized Express error-handling middleware.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    sendError(res, err.message, err.statusCode, err.errors);
    return;
  }

  if (err instanceof ZodError) {
    const errors: ApiFieldError[] = err.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
      code: issue.code,
    }));
    sendError(res, "Validation failed", 400, errors);
    return;
  }

  if (err instanceof multer.MulterError) {
    const tooLarge = err.code === "LIMIT_FILE_SIZE";
    sendError(
      res,
      tooLarge ? "The file is too large to upload." : err.message,
      tooLarge ? 413 : 400,
      [{ field: err.field ?? "file", message: err.message, code: err.code }]
    );
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      // MySQL names the index ("coupons_code_key"), other databases the columns
      const index = err.meta?.target;
      const target = Array.isArray(index)
        ? index.join(", ")
        : (/_(email|code|slug|sku|name|phone)_key$/.exec(String(index))?.[1] ??
          "value");
      sendError(res, `This ${target} is already in use. Please choose another.`, 409, [
        { field: target, message: `A record with this ${target} already exists`, code: err.code },
      ]);
      return;
    }

    if (err.code === "P2025") {
      sendError(res, "Requested resource was not found", 404, [
        { message: "Record not found", code: err.code },
      ]);
      return;
    }

    if (err.code === "P2000") {
      const column = String(err.meta?.column_name ?? "field");
      sendError(res, `The value for ${column} is too long to be saved`, 400, [
        { field: column, message: "Value is too long", code: err.code },
      ]);
      return;
    }

    if (err.code === "P2003") {
      sendError(res, "Invalid relation reference", 400, [
        { message: "Referenced record does not exist", code: err.code },
      ]);
      return;
    }
  }

  if (err instanceof jwt.TokenExpiredError) {
    sendError(res, "Access token expired", 401, [
      { message: err.message, code: "TOKEN_EXPIRED" },
    ]);
    return;
  }

  if (err instanceof jwt.JsonWebTokenError) {
    sendError(res, "Invalid access token", 401, [
      { message: err.message, code: "INVALID_TOKEN" },
    ]);
    return;
  }

  const message =
    err instanceof Error && env.nodeEnv !== "production"
      ? err.message
      : "Internal server error";

  logger.error(
    {
      requestId: req.requestId,
      err: err instanceof Error ? { message: err.message, stack: err.stack } : err,
    },
    "Unhandled server error"
  );

  sendError(res, message, 500, []);
}
