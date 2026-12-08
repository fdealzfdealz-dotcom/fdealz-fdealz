import pino from "pino";
import { env } from "./env";

export const logger = pino({
  level: env.nodeEnv === "test" ? "silent" : env.logLevel,
  base: {
    service: "electrical-ecommerce-backend",
    environment: env.nodeEnv,
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});
