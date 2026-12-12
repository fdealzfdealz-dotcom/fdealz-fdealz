import { z } from "zod";

export const createContactMessageSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(190).toLowerCase(),
    phone: z.string().trim().min(6).max(20),
    subject: z.string().trim().min(2).max(120),
    orderNumber: z.string().trim().max(40).optional(),
    message: z.string().trim().min(2).max(5000),
  }),
});

export const listContactMessagesSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    handled: z.enum(["true", "false"]).optional(),
    search: z.string().trim().max(120).optional(),
  }),
});

const idParams = z.object({ id: z.string().uuid("Invalid message ID") });

export const contactMessageIdSchema = z.object({ params: idParams });

export const updateContactMessageSchema = z.object({
  params: idParams,
  body: z.object({ isHandled: z.boolean() }),
});
