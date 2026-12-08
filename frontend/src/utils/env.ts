export const env = {
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? "Electrical Ecommerce",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  apiBaseUrl:
    process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1",
} as const;
