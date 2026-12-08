import type { NextFunction, Request, Response } from "express";
import type { z } from "zod";

/**
 * Validates request `body`, `query`, and `params` using a Zod schema.
 */
export function validate(schema: z.ZodType) {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const parsed = (await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      })) as {
        body?: Request["body"];
        query?: Request["query"];
        params?: Request["params"];
      };

      if (parsed.body !== undefined) req.body = parsed.body;
      if (parsed.query !== undefined) req.query = parsed.query;
      if (parsed.params !== undefined) req.params = parsed.params;

      next();
    } catch (error) {
      next(error);
    }
  };
}
