import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import { shiprocketService } from "./shiprocket.service";

export const shiprocketController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await shiprocketService.listShipments(
        req.query as { page?: number; limit?: number }
      );
      sendSuccess(res, result, "Shipments fetched");
    } catch (error) {
      next(error);
    }
  },

  async checkServiceability(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const couriers = await shiprocketService.checkServiceability(
        req.query as unknown as {
          deliveryPostcode: string;
          weightKg: number;
          cod: boolean;
        }
      );
      sendSuccess(res, couriers, "Serviceability fetched from Shiprocket");
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const shipment = await shiprocketService.createShipmentForOrder(req.body);
      sendSuccess(res, shipment, "Shiprocket shipment created", 201);
    } catch (error) {
      next(error);
    }
  },

  async assignAwb(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const shipment = await shiprocketService.assignCourierAndAwb(
        String(req.params.id),
        req.body.courierId
      );
      sendSuccess(res, shipment, "Courier & AWB assigned");
    } catch (error) {
      next(error);
    }
  },

  async generateLabel(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const shipment = await shiprocketService.generateLabel(
        String(req.params.id)
      );
      sendSuccess(res, shipment, "Shipping label generated");
    } catch (error) {
      next(error);
    }
  },

  async requestPickup(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const shipment = await shiprocketService.requestPickup(
        String(req.params.id)
      );
      sendSuccess(res, shipment, "Pickup requested");
    } catch (error) {
      next(error);
    }
  },

  async syncTracking(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const shipment = await shiprocketService.syncTracking(
        String(req.params.id)
      );
      sendSuccess(res, shipment, "Tracking synchronized");
    } catch (error) {
      next(error);
    }
  },

  async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const shipment = await shiprocketService.cancelShipment(
        String(req.params.id)
      );
      sendSuccess(res, shipment, "Shipment cancelled");
    } catch (error) {
      next(error);
    }
  },

  async getCustomerTracking(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const tracking = await shiprocketService.getCustomerOrderTracking(
        req.user!.id,
        String(req.params.orderId)
      );
      sendSuccess(res, tracking, "Order tracking fetched");
    } catch (error) {
      next(error);
    }
  },
};
