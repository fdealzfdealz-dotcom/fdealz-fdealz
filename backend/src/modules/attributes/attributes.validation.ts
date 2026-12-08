import { AttributeInputType } from "@prisma/client";
import { z } from "zod";

const codeRegex = /^[a-z][a-z0-9_]*$/;

const optionSchema = z.object({
  label: z.string().trim().min(1).max(120),
  value: z.string().trim().min(1).max(120),
  sortOrder: z.number().int().min(0).optional(),
});

export const listAttributesSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    search: z.string().trim().optional(),
    categoryId: z.string().uuid().optional(),
    inputType: z.nativeEnum(AttributeInputType).optional(),
    isFilterable: z
      .enum(["true", "false"])
      .optional()
      .transform((val) => (val === undefined ? undefined : val === "true")),
    isComparable: z
      .enum(["true", "false"])
      .optional()
      .transform((val) => (val === undefined ? undefined : val === "true")),
  }),
});

export const attributeIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid attribute ID format"),
  }),
});

export const createAttributeSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120),
    code: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .regex(codeRegex, "Code must be lowercase snake_case"),
    inputType: z.nativeEnum(AttributeInputType),
    unit: z.string().trim().max(30).nullable().optional(),
    isRequired: z.boolean().optional(),
    isFilterable: z.boolean().optional(),
    isComparable: z.boolean().optional(),
    sortOrder: z.number().int().min(0).optional(),
    categoryIds: z.array(z.string().uuid()).min(1, "Select at least one category"),
    options: z.array(optionSchema).optional(),
  }),
});

export const updateAttributeSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid attribute ID format"),
  }),
  body: z
    .object({
      name: z.string().trim().min(2).max(120).optional(),
      code: z
        .string()
        .trim()
        .min(2)
        .max(100)
        .regex(codeRegex, "Code must be lowercase snake_case")
        .optional(),
      inputType: z.nativeEnum(AttributeInputType).optional(),
      unit: z.string().trim().max(30).nullable().optional(),
      isRequired: z.boolean().optional(),
      isFilterable: z.boolean().optional(),
      isComparable: z.boolean().optional(),
      sortOrder: z.number().int().min(0).optional(),
      categoryIds: z.array(z.string().uuid()).min(1).optional(),
      options: z.array(optionSchema).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided for update",
    }),
});

export const byCategoriesSchema = z.object({
  body: z.object({
    categoryIds: z.array(z.string().uuid()).min(1),
  }),
});

export const validateAttributeValuesSchema = z.object({
  body: z.object({
    categoryIds: z.array(z.string().uuid()).min(1),
    values: z.array(
      z.object({
        attributeId: z.string().uuid(),
        value: z.unknown(),
      })
    ),
  }),
});
