import { OrderStatus, ShipmentStatus, type Prisma } from "@prisma/client";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { withTransaction } from "../../utils/transaction";
import { shiprocketClient } from "./shiprocket.client";
import { shiprocketRepository } from "./shiprocket.repository";

function mapShiprocketStatus(statusText: string | undefined): ShipmentStatus {
  const s = (statusText ?? "").toUpperCase();
  if (s.includes("DELIVERED")) return ShipmentStatus.DELIVERED;
  if (s.includes("OUT FOR DELIVERY")) return ShipmentStatus.OUT_FOR_DELIVERY;
  if (s.includes("CANCEL") || s.includes("RTO")) return ShipmentStatus.RETURNED;
  if (s.includes("IN TRANSIT") || s.includes("PICKED UP") || s.includes("SHIPPED")) {
    return ShipmentStatus.IN_TRANSIT;
  }
  return ShipmentStatus.LABEL_CREATED;
}

export const shiprocketService = {
  async listShipments(query: { page?: number; limit?: number }) {
    const { page, limit, skip } = parsePagination(query);
    const [items, total] = await shiprocketRepository.findAllShipments(
      skip,
      limit
    );
    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async checkServiceability(params: {
    deliveryPostcode: string;
    weightKg: number;
    cod: boolean;
  }) {
    const result = await shiprocketClient.checkServiceability({
      pickupPostcode: env.shiprocketPickupPincode,
      deliveryPostcode: params.deliveryPostcode,
      weightKg: params.weightKg,
      cod: params.cod,
    });
    return result.data?.available_courier_companies ?? [];
  },

  async createShipmentForOrder(dto: {
    orderId: string;
    weightKg: number;
    lengthCm: number;
    breadthCm: number;
    heightCm: number;
  }) {
    const order = await shiprocketRepository.findOrderForShipment(dto.orderId);
    if (!order) {
      throw new AppError("Order not found.", 404);
    }

    if (order.status === OrderStatus.CANCELLED) {
      throw new AppError("Cannot create shipment for a cancelled order.", 400);
    }

    // Duplicate shipment prevention
    const existingActive = order.shipments.find(
      (s) => s.shiprocketShipmentId && s.status !== ShipmentStatus.RETURNED
    );
    if (existingActive) {
      throw new AppError(
        "A Shiprocket shipment already exists for this order.",
        409,
        [{ message: "Duplicate shipment prevented", code: "SHIPMENT_ALREADY_EXISTS" }]
      );
    }

    const addr = order.shippingAddressSnapshot as {
      fullName?: string;
      mobile?: string;
      email?: string;
      houseNumber?: string;
      street?: string;
      area?: string;
      landmark?: string;
      city?: string;
      state?: string;
      pinCode?: string;
    };

    const isCod = order.payments.some((p) => p.provider === "COD");

    const providerOrder = await shiprocketClient.createAdhocOrder({
      order_id: order.orderNumber,
      order_date: order.placedAt.toISOString().slice(0, 16).replace("T", " "),
      pickup_location: env.shiprocketPickupLocation,
      billing_customer_name: addr.fullName ?? "Customer",
      billing_last_name: "",
      billing_address: [addr.houseNumber, addr.street, addr.area, addr.landmark]
        .filter(Boolean)
        .join(" "),
      billing_city: addr.city ?? "",
      billing_pincode: addr.pinCode ?? "",
      billing_state: addr.state ?? "",
      billing_country: "India",
      billing_email: addr.email ?? order.user?.email ?? order.guestEmail ?? "",
      billing_phone: addr.mobile ?? order.user?.phone ?? order.guestPhone ?? "",
      shipping_is_billing: true,
      order_items: order.items.map((item) => ({
        name: item.productName,
        sku: item.sku,
        units: item.quantity,
        selling_price: Number(item.unitPrice),
      })),
      payment_method: isCod ? "COD" : "Prepaid",
      sub_total: Number(order.grandTotal),
      length: dto.lengthCm,
      breadth: dto.breadthCm,
      height: dto.heightCm,
      weight: dto.weightKg,
    });

    return shiprocketRepository.createShipment({
      order: { connect: { id: order.id } },
      carrier: "Shiprocket",
      shiprocketOrderId: String(providerOrder.order_id),
      shiprocketShipmentId: String(providerOrder.shipment_id),
      status: ShipmentStatus.PENDING,
      providerResponse: providerOrder as unknown as Prisma.InputJsonValue,
    });
  },

  async assignCourierAndAwb(shipmentId: string, courierId?: number) {
    const shipment = await shiprocketRepository.findShipmentById(shipmentId);
    if (!shipment || !shipment.shiprocketShipmentId) {
      throw new AppError("Shiprocket shipment not found.", 404);
    }

    const res = await shiprocketClient.assignAwb(
      Number(shipment.shiprocketShipmentId),
      courierId
    );
    const awbData = res.response?.data;
    if (!awbData?.awb_code) {
      throw new AppError(
        "Shiprocket did not return an AWB tracking code.",
        502,
        [{ message: "AWB generation failed", code: "AWB_NOT_ASSIGNED" }]
      );
    }

    return shiprocketRepository.updateShipment(shipment.id, {
      awbCode: awbData.awb_code,
      trackingNumber: awbData.awb_code,
      courierId: awbData.courier_company_id ?? courierId ?? null,
      carrier: awbData.courier_name ?? shipment.carrier,
      status: ShipmentStatus.LABEL_CREATED,
      providerResponse: res as unknown as Prisma.InputJsonValue,
    });
  },

  async generateLabel(shipmentId: string) {
    const shipment = await shiprocketRepository.findShipmentById(shipmentId);
    if (!shipment || !shipment.shiprocketShipmentId) {
      throw new AppError("Shiprocket shipment not found.", 404);
    }

    const res = await shiprocketClient.generateLabel([
      Number(shipment.shiprocketShipmentId),
    ]);
    if (!res.label_url) {
      throw new AppError("Shiprocket failed to generate shipping label.", 502);
    }

    return shiprocketRepository.updateShipment(shipment.id, {
      labelUrl: res.label_url,
    });
  },

  async requestPickup(shipmentId: string) {
    const shipment = await shiprocketRepository.findShipmentById(shipmentId);
    if (!shipment || !shipment.shiprocketShipmentId) {
      throw new AppError("Shiprocket shipment not found.", 404);
    }

    const res = await shiprocketClient.requestPickup([
      Number(shipment.shiprocketShipmentId),
    ]);

    return shiprocketRepository.updateShipment(shipment.id, {
      pickupScheduledAt: new Date(),
      status: ShipmentStatus.IN_TRANSIT,
      shippedAt: new Date(),
      providerResponse: res as unknown as Prisma.InputJsonValue,
    });
  },

  async syncTracking(shipmentId: string) {
    const shipment = await shiprocketRepository.findShipmentById(shipmentId);
    if (!shipment || !shipment.awbCode) {
      throw new AppError("Shipment or AWB code not found for tracking.", 404);
    }

    const trackingRes = await shiprocketClient.trackByAwb(shipment.awbCode);
    const trackData = trackingRes.tracking_data;
    const latestSummary = trackData?.shipment_track?.[0];
    const activities = trackData?.shipment_track_activities ?? [];

    const nextStatus = mapShiprocketStatus(latestSummary?.current_status);

    return withTransaction(async (tx) => {
      await shiprocketRepository.updateShipment(
        shipment.id,
        {
          status: nextStatus,
          trackingUrl: trackData?.track_url ?? shipment.trackingUrl,
          ...(nextStatus === ShipmentStatus.DELIVERED
            ? { deliveredAt: new Date() }
            : {}),
        },
        tx
      );

      if (activities.length > 0) {
        return shiprocketRepository.replaceTrackingEvents(
          shipment.id,
          activities.map((act) => ({
            status: mapShiprocketStatus(act.status),
            location: act.location,
            description: act.activity,
            occurredAt: new Date(act.date),
          })),
          tx
        );
      }

      return shiprocketRepository.findShipmentById(shipment.id, tx);
    });
  },

  async cancelShipment(shipmentId: string) {
    const shipment = await shiprocketRepository.findShipmentById(shipmentId);
    if (!shipment || !shipment.shiprocketOrderId) {
      throw new AppError("Shiprocket shipment not found.", 404);
    }

    await shiprocketClient.cancelOrder([Number(shipment.shiprocketOrderId)]);

    return shiprocketRepository.updateShipment(shipment.id, {
      status: ShipmentStatus.RETURNED,
    });
  },

  async getCustomerOrderTracking(userId: string, orderId: string) {
    const order = await shiprocketRepository.findCustomerOrderShipments(orderId);
    if (!order) {
      throw new AppError("Order not found.", 404);
    }
    if (order.userId !== userId) {
      throw new AppError("Forbidden: cannot track another user's order.", 403);
    }
    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      orderStatus: order.status,
      shipments: order.shipments.map((s) => ({
        id: s.id,
        carrier: s.carrier,
        trackingNumber: s.trackingNumber ?? s.awbCode,
        trackingUrl: s.trackingUrl,
        status: s.status,
        shippedAt: s.shippedAt,
        deliveredAt: s.deliveredAt,
        trackingEvents: s.trackingEvents,
      })),
    };
  },
};
