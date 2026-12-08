import { Router, type Request, type Response } from "express";
import { env } from "../config/env";
import { sendSuccess } from "../utils/apiResponse";

const healthRouter = Router();

healthRouter.get("/", (_req: Request, res: Response) => {
  sendSuccess(
    res,
    {
      status: "ok",
      service: "electrical-ecommerce-backend",
      environment: env.nodeEnv,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    },
    "Service is healthy"
  );
});

export { healthRouter };
