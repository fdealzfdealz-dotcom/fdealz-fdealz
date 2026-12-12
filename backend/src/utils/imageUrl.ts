import { z } from "zod";

/** An uploaded http(s) image, or one shipped with the storefront (/images/...). */
export const imageUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .refine((v) => /^\/(?!\/)/.test(v) || /^https?:\/\//i.test(v), {
    message: "Must be an http(s) URL or a relative /images/... path",
  });
