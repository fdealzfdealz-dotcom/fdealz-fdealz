import type { Prisma } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { contactRepository } from "./contact.repository";

export const contactController = {
  async submit(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = await contactRepository.create(req.body);
      sendSuccess(res, { id }, "Message received", 201);
    } catch (error) {
      next(error);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const { handled, search } = req.query as {
        handled?: "true" | "false";
        search?: string;
      };
      const where: Prisma.ContactMessageWhereInput = {
        ...(handled && { isHandled: handled === "true" }),
        ...(search && {
          OR: [
            { name: { contains: search } },
            { email: { contains: search } },
            { phone: { contains: search } },
            { orderNumber: { contains: search } },
            { subject: { contains: search } },
            { message: { contains: search } },
          ],
        }),
      };
      const [items, total] = await contactRepository.findMany(where, skip, limit);
      sendSuccess(
        res,
        { items, pagination: buildPaginationMeta(total, page, limit) },
        "Messages fetched"
      );
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const message = await contactRepository.update(String(req.params.id), {
        isHandled: req.body.isHandled,
      });
      sendSuccess(res, message, "Message updated");
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await contactRepository.delete(String(req.params.id));
      sendSuccess(res, null, "Message deleted");
    } catch (error) {
      next(error);
    }
  },
};
