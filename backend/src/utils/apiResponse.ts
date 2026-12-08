import type { Response } from "express";
import type { ApiFieldError } from "./AppError";

export interface SuccessEnvelope<T> {
  success: true;
  message: string;
  data: T;
}

export interface ErrorEnvelope {
  success: false;
  message: string;
  errors: ApiFieldError[];
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  message = "Success",
  statusCode = 200
): Response<SuccessEnvelope<T>> {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export function sendError(
  res: Response,
  message = "Error",
  statusCode = 500,
  errors: ApiFieldError[] = []
): Response<ErrorEnvelope> {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
}
