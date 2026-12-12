import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { corsOptions } from "./config/cors";
import { env } from "./config/env";
import { swaggerSpec } from "./config/swagger";
import { errorHandler } from "./middlewares/errorHandler";
import { notFoundHandler } from "./middlewares/notFound";
import { apiReadRateLimiter, apiWriteRateLimiter } from "./middlewares/rateLimiter";
import { requestIdMiddleware } from "./middlewares/requestId";
import { requestLoggerMiddleware } from "./middlewares/requestLogger";
import { apiRouter } from "./routes";
import { mediaRouter } from "./routes/media.routes";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(requestIdMiddleware);
  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(
    express.json({
      limit: "1mb",
      verify: (req, _res, buf) => {
        (req as express.Request).rawBody = buf;
      },
    })
  );
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser(env.cookieSecret));
  app.use(requestLoggerMiddleware);

  if (env.nodeEnv !== "production") {
    app.get("/api/docs.json", (_req, res) => {
      res.json(swaggerSpec);
    });
    app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  }

  app.use(`${env.apiPrefix}/media`, mediaRouter);

  // Admin edits must show on the storefront at once, so no browser or CDN copies
  app.use(env.apiPrefix, (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use(env.apiPrefix, apiReadRateLimiter, apiWriteRateLimiter, apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
