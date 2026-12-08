import { env } from "./env";

export const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "Electrical Ecommerce API",
    version: "1.0.0",
    description:
      "Modular Express + TypeScript + Prisma REST API for Electrical Ecommerce.",
  },
  servers: [
    {
      url: `http://localhost:${env.port}${env.apiPrefix}`,
      description: "Local development server",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      SuccessEnvelope: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: { type: "string", example: "Success" },
          data: { type: "object" },
        },
      },
      ErrorEnvelope: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: { type: "string", example: "Error" },
          errors: {
            type: "array",
            items: {
              type: "object",
              properties: {
                field: { type: "string" },
                message: { type: "string" },
                code: { type: "string" },
              },
            },
          },
        },
      },
      CategoryInput: {
        type: "object",
        required: ["name", "slug"],
        properties: {
          name: { type: "string", example: "Cables" },
          slug: { type: "string", example: "cables" },
          description: { type: "string" },
          image: { type: "string" },
          parentId: { type: "string", nullable: true },
          isActive: { type: "boolean", default: true },
          sortOrder: { type: "integer", default: 0 },
          metaTitle: { type: "string" },
          metaDescription: { type: "string" },
          metaKeywords: { type: "string" },
        },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "API health check",
        responses: {
          "200": { description: "Service is healthy" },
        },
      },
    },
    "/categories": {
      get: {
        tags: ["Categories"],
        summary: "List categories with pagination, search, and filtering",
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 20 } },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "parentId", in: "query", schema: { type: "string" } },
          { name: "isActive", in: "query", schema: { type: "boolean" } },
        ],
        responses: {
          "200": { description: "Paginated category list" },
        },
      },
      post: {
        tags: ["Categories"],
        summary: "Create a category",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CategoryInput" },
            },
          },
        },
        responses: {
          "201": { description: "Category created" },
          "400": { description: "Validation error" },
          "401": { description: "Unauthorized" },
          "403": { description: "Forbidden" },
        },
      },
    },
    "/categories/tree": {
      get: {
        tags: ["Categories"],
        summary: "Get nested category tree",
        responses: {
          "200": { description: "Hierarchical category tree" },
        },
      },
    },
    "/categories/{id}": {
      get: {
        tags: ["Categories"],
        summary: "Get category by ID",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: {
          "200": { description: "Category details" },
          "404": { description: "Category not found" },
        },
      },
      patch: {
        tags: ["Categories"],
        summary: "Update a category (with cycle prevention)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CategoryInput" },
            },
          },
        },
        responses: {
          "200": { description: "Category updated" },
          "400": { description: "Validation or cycle error" },
          "404": { description: "Category not found" },
        },
      },
      delete: {
        tags: ["Categories"],
        summary: "Delete a category",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: {
          "200": { description: "Category deleted" },
          "400": { description: "Category has child categories" },
          "404": { description: "Category not found" },
        },
      },
    },
  },
} as const;
