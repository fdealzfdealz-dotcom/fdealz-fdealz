import nodemailer from "nodemailer";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { emailTemplates, type EmailTemplateOutput } from "./email.templates";

export function extractOrderContact(order: {
  guestEmail?: string | null;
  shippingAddressSnapshot?: unknown;
  user?: { email?: string | null; firstName?: string | null; lastName?: string | null } | null;
}): { email: string | null; customerName: string } {
  const snap =
    order.shippingAddressSnapshot && typeof order.shippingAddressSnapshot === "object"
      ? (order.shippingAddressSnapshot as Record<string, unknown>)
      : {};
  const snapEmail = typeof snap.email === "string" ? snap.email : null;
  const snapName = typeof snap.fullName === "string" ? snap.fullName : null;
  const userName = order.user
    ? `${order.user.firstName ?? ""} ${order.user.lastName ?? ""}`.trim()
    : "";
  return {
    email: order.user?.email ?? order.guestEmail ?? snapEmail ?? null,
    customerName: snapName || userName || "Customer",
  };
}

function createTransporter() {
  if (env.smtpHost && env.smtpUser && env.smtpPass) {
    return nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
  }
  return nodemailer.createTransport({ jsonTransport: true });
}

interface DispatchParams {
  userId?: string | null;
  email?: string | null;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  template: EmailTemplateOutput;
}

class NotificationService {
  private transporter = createTransporter();

  async dispatch(params: DispatchParams): Promise<{ emailSent: boolean; inAppCreated: boolean }> {
    let inAppCreated = false;
    let emailSent = false;

    if (params.userId) {
      try {
        await prisma.notification.create({
          data: {
            userId: params.userId,
            type: params.type,
            title: params.title,
            message: params.message,
            data: (params.data ?? {}) as never,
          },
        });
        inAppCreated = true;
      } catch {
        // Never break core transactions if notification persistence fails
      }
    }

    if (params.email) {
      try {
        await this.transporter.sendMail({
          from: env.smtpFrom,
          to: params.email,
          subject: params.template.subject,
          text: params.template.text,
          html: params.template.html,
        });
        emailSent = true;
      } catch {
        // Never break core transactions if SMTP delivery fails
      }
    }

    return { emailSent, inAppCreated };
  }

  async sendRegistration(params: { userId?: string; email: string; name: string }) {
    const template = emailTemplates.registration({ name: params.name });
    return this.dispatch({
      userId: params.userId,
      email: params.email,
      type: "REGISTRATION",
      title: template.subject,
      message: "Welcome to Electrical Ecommerce. Your account is ready.",
      template,
    });
  }

  async sendOrderConfirmation(params: {
    userId?: string | null;
    email?: string | null;
    customerName: string;
    orderNumber: string;
    totalAmount: number;
    paymentMethod: string;
  }) {
    const template = emailTemplates.orderConfirmation(params);
    return this.dispatch({
      userId: params.userId,
      email: params.email,
      type: "ORDER_CONFIRMED",
      title: template.subject,
      message: `Order ${params.orderNumber} placed for INR ${Number(params.totalAmount).toFixed(2)}.`,
      data: { orderNumber: params.orderNumber, totalAmount: params.totalAmount },
      template,
    });
  }

  async sendPaymentSuccess(params: {
    userId?: string | null;
    email?: string | null;
    customerName: string;
    orderNumber: string;
    amount: number;
    paymentId?: string;
  }) {
    const template = emailTemplates.paymentSuccess(params);
    return this.dispatch({
      userId: params.userId,
      email: params.email,
      type: "PAYMENT_SUCCESS",
      title: template.subject,
      message: `Payment of INR ${Number(params.amount).toFixed(2)} received for order ${params.orderNumber}.`,
      data: { orderNumber: params.orderNumber, amount: params.amount, paymentId: params.paymentId },
      template,
    });
  }

  async sendPaymentFailure(params: {
    userId?: string | null;
    email?: string | null;
    customerName: string;
    orderNumber: string;
    reason?: string;
  }) {
    const template = emailTemplates.paymentFailure(params);
    return this.dispatch({
      userId: params.userId,
      email: params.email,
      type: "PAYMENT_FAILED",
      title: template.subject,
      message: `Payment failed for order ${params.orderNumber}.`,
      data: { orderNumber: params.orderNumber, reason: params.reason },
      template,
    });
  }

  async sendOrderShipped(params: {
    userId?: string | null;
    email?: string | null;
    customerName: string;
    orderNumber: string;
    courierName?: string;
    awbCode?: string;
    trackingUrl?: string;
  }) {
    const template = emailTemplates.orderShipped(params);
    return this.dispatch({
      userId: params.userId,
      email: params.email,
      type: "ORDER_SHIPPED",
      title: template.subject,
      message: `Order ${params.orderNumber} has shipped${params.awbCode ? ` (AWB: ${params.awbCode})` : ""}.`,
      data: { orderNumber: params.orderNumber, courierName: params.courierName, awbCode: params.awbCode },
      template,
    });
  }

  async sendDeliveryUpdate(params: {
    userId?: string | null;
    email?: string | null;
    customerName: string;
    orderNumber: string;
    status: string;
  }) {
    const template = emailTemplates.deliveryUpdate(params);
    return this.dispatch({
      userId: params.userId,
      email: params.email,
      type: "DELIVERY_UPDATE",
      title: template.subject,
      message: `Order ${params.orderNumber} status updated to ${params.status}.`,
      data: { orderNumber: params.orderNumber, status: params.status },
      template,
    });
  }

  async sendOrderCancelled(params: {
    userId?: string | null;
    email?: string | null;
    customerName: string;
    orderNumber: string;
    reason?: string;
  }) {
    const template = emailTemplates.orderCancelled(params);
    return this.dispatch({
      userId: params.userId,
      email: params.email,
      type: "ORDER_CANCELLED",
      title: template.subject,
      message: `Order ${params.orderNumber} has been cancelled.`,
      data: { orderNumber: params.orderNumber, reason: params.reason },
      template,
    });
  }

  async sendReturnStatus(params: {
    userId?: string | null;
    email?: string | null;
    customerName: string;
    orderNumber: string;
    status: string;
    notes?: string;
  }) {
    const template = emailTemplates.returnStatus(params);
    return this.dispatch({
      userId: params.userId,
      email: params.email,
      type: "RETURN_STATUS",
      title: template.subject,
      message: `Return request for order ${params.orderNumber} is ${params.status}.`,
      data: { orderNumber: params.orderNumber, status: params.status },
      template,
    });
  }

  async sendRefundStatus(params: {
    userId?: string | null;
    email?: string | null;
    customerName: string;
    orderNumber: string;
    amount: number;
    status: string;
  }) {
    const template = emailTemplates.refundStatus(params);
    return this.dispatch({
      userId: params.userId,
      email: params.email,
      type: "REFUND_STATUS",
      title: template.subject,
      message: `Refund of INR ${Number(params.amount).toFixed(2)} for order ${params.orderNumber} is ${params.status}.`,
      data: { orderNumber: params.orderNumber, amount: params.amount, status: params.status },
      template,
    });
  }
}

export const notificationService = new NotificationService();
