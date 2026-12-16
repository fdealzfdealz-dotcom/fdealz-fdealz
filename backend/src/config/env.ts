import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  API_PREFIX: z.string().startsWith("/").default("/api/v1"),
  CORS_ORIGIN: z.string().min(1).default("http://localhost:3000"),
  COOKIE_SECRET: z.string().min(8).default("dev-cookie-secret"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16, "JWT_ACCESS_SECRET must be at least 16 characters")
    .default("dev-access-secret-key-min-16-chars"),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16, "JWT_REFRESH_SECRET must be at least 16 characters")
    .default("dev-refresh-secret-key-min-16-chars"),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(15).default(10),
  COOKIE_SAMESITE: z.enum(["strict", "lax", "none"]).default("lax"),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  RATE_LIMIT_READ_MAX: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(""),
  CLOUDINARY_API_KEY: z.string().optional().default(""),
  CLOUDINARY_API_SECRET: z.string().optional().default(""),
  RAZORPAY_KEY_ID: z.string().optional().default("rzp_test_dev_key_id"),
  RAZORPAY_KEY_SECRET: z
    .string()
    .optional()
    .default("dev_razorpay_test_secret_key"),
  RAZORPAY_WEBHOOK_SECRET: z
    .string()
    .optional()
    .default("dev_razorpay_webhook_secret"),
  SHIPROCKET_API_URL: z
    .string()
    .url()
    .default("https://apiv2.shiprocket.in/v1/external"),
  SHIPROCKET_EMAIL: z.string().optional().default(""),
  SHIPROCKET_PASSWORD: z.string().optional().default(""),
  SHIPROCKET_PICKUP_PINCODE: z.string().optional().default("560001"),
  SHIPROCKET_PICKUP_LOCATION: z.string().optional().default("Primary"),
  GEMINI_API_KEY: z.string().optional().default(""),
  GEMINI_MODEL: z.string().optional().default("gemini-2.5-flash"),
  SMTP_HOST: z.string().optional().default(""),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(""),
  SMTP_PASS: z.string().optional().default(""),
  SMTP_FROM: z
    .string()
    .optional()
    .default("Electrical Ecommerce <no-reply@electrical-ecommerce.local>"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "[env] Invalid environment configuration:",
    parsed.error.flatten().fieldErrors
  );
  throw new Error("Invalid environment variables. Check .env configuration.");
}

export const env = {
  nodeEnv: parsed.data.NODE_ENV,
  port: parsed.data.PORT,
  apiPrefix: parsed.data.API_PREFIX,
  corsOrigin: parsed.data.CORS_ORIGIN,
  cookieSecret: parsed.data.COOKIE_SECRET,
  databaseUrl: parsed.data.DATABASE_URL,
  jwtAccessSecret: parsed.data.JWT_ACCESS_SECRET,
  jwtRefreshSecret: parsed.data.JWT_REFRESH_SECRET,
  jwtAccessExpiresIn: parsed.data.JWT_ACCESS_EXPIRES_IN,
  jwtRefreshExpiresIn: parsed.data.JWT_REFRESH_EXPIRES_IN,
  bcryptSaltRounds: parsed.data.BCRYPT_SALT_ROUNDS,
  cookieSameSite: parsed.data.COOKIE_SAMESITE,
  rateLimitWindowMs: parsed.data.RATE_LIMIT_WINDOW_MS,
  rateLimitMax: parsed.data.RATE_LIMIT_MAX,
  rateLimitReadMax: parsed.data.RATE_LIMIT_READ_MAX,
  logLevel: parsed.data.LOG_LEVEL,
  cloudinaryCloudName: parsed.data.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: parsed.data.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: parsed.data.CLOUDINARY_API_SECRET,
  razorpayKeyId: parsed.data.RAZORPAY_KEY_ID,
  razorpayKeySecret: parsed.data.RAZORPAY_KEY_SECRET,
  razorpayWebhookSecret: parsed.data.RAZORPAY_WEBHOOK_SECRET,
  shiprocketApiUrl: parsed.data.SHIPROCKET_API_URL,
  shiprocketEmail: parsed.data.SHIPROCKET_EMAIL,
  shiprocketPassword: parsed.data.SHIPROCKET_PASSWORD,
  shiprocketPickupPincode: parsed.data.SHIPROCKET_PICKUP_PINCODE,
  shiprocketPickupLocation: parsed.data.SHIPROCKET_PICKUP_LOCATION,
  geminiApiKey: parsed.data.GEMINI_API_KEY.trim(),
  geminiModel: parsed.data.GEMINI_MODEL.trim() || "gemini-2.5-flash",
  smtpHost: parsed.data.SMTP_HOST,
  smtpPort: parsed.data.SMTP_PORT,
  smtpUser: parsed.data.SMTP_USER,
  smtpPass: parsed.data.SMTP_PASS,
  smtpFrom: parsed.data.SMTP_FROM,
} as const;
