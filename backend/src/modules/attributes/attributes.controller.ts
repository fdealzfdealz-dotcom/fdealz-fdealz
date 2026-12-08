import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import { attributeService } from "./attributes.service";
import type { ListAttributesQuery } from "./attributes.types";

export const attributeController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await attributeService.list(
        req.query as unknown as ListAttributesQuery
      );
      sendSuccess(res, result, "Attributes fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const attr = await attributeService.getById(String(req.params.id));
      sendSuccess(res, attr, "Attribute fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async getByCategories(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const attrs = await attributeService.getByCategoryIds(
        req.body.categoryIds
      );
      sendSuccess(res, attrs, "Category attributes fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async validateValues(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await attributeService.validateValuesForCategories(
        req.body.categoryIds,
        req.body.values
      );
      sendSuccess(res, result, "Attribute values are valid");
    } catch (error) {
      next(error);
    }
  },

  async getCustomerFilters(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await attributeService.getCustomerFiltersByCategorySlug(
        String(req.params.slug)
      );
      sendSuccess(res, result, "Category filters fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const attr = await attributeService.create(req.body);
      sendSuccess(res, attr, "Attribute created successfully", 201);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const attr = await attributeService.update(
        String(req.params.id),
        req.body
      );
      sendSuccess(res, attr, "Attribute updated successfully");
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const attr = await attributeService.remove(String(req.params.id));
      sendSuccess(res, attr, "Attribute deleted successfully");
    } catch (error) {
      next(error);
    }
  },
};
