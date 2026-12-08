import { z } from "zod";

export const createShipmentSchema = z.object({
  body: z.object({
    orderId: z.string().uuid("Invalid order ID"),
    weightKg: z.coerce.number().positive().default(0.5),
    lengthCm: z.coerce.number().positive().default(20),
    breadthCm: z.coerce.number().positive().default(15),
    heightCm: z.coerce.number().positive().default(10),
  }),
});

export const shipmentIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid shipment ID"),
  }),
});

export const assignAwbSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid shipment ID"),
  }),
  body: z.object({
    courierId: z.coerce.number().int().positive().optional(),
  }),
});

export const serviceabilityQuerySchema = z.object({
  query: z.object({
    deliveryPostcode: z.string().regex(/^[1-9][0-9]{5}$/),
    weightKg: z.coerce.number().positive().default(0.5),
    cod: z
      .enum(["true", "false"])
      .optional()
      .transform((v) => v === "true"),
  }),
});
