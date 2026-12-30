import {
  OrderStatus,
  PaymentStatus,
  ProductStatus,
  type Prisma,
} from "@prisma/client";
import { AppError } from "../../utils/AppError";
import { nextSequenceNumber, temporaryOrderReference } from "../../utils/sequence";
import { withTransaction } from "../../utils/transaction";
import { discountedUnitPrice, quantityDiscountPercent } from "../../utils/quantityDiscount";
import {
  findBestAutomaticCoupon,
  getAllCouponRules,
  validateAndComputeCoupon,
} from "../coupons/couponValidator";
import { notificationService } from "../notifications/notification.service";
import { ensureCustomerAccount } from "../customer/ensureCustomerAccount";
import { cartRepository } from "../cart/cart.repository";
import type { CartActor } from "../cart/cart.types";
import { checkoutRepository } from "./checkout.repository";
import type {
  CheckoutConfirmDTO,
  CheckoutPreviewDTO,
} from "./checkout.types";
import { checkIndianPinServiceability } from "./shipping.service";

const CHECKOUT_EXPIRY_MS = 15 * 60 * 1000;

async function loadAndValidateCheckoutCart(
  actor: CartActor,
  couponCode?: string
) {
  const cart = actor.userId
    ? await cartRepository.findByUserId(actor.userId)
    : actor.sessionId
      ? await cartRepository.findBySessionId(actor.sessionId)
      : null;

  if (!cart || cart.items.length === 0) {
    throw new AppError("Cannot proceed to checkout with an empty cart.", 400, [
      { message: "Cart is empty", code: "EMPTY_CART" },
    ]);
  }

  let subtotal = 0;
  let taxTotal = 0;

  const lineItems = cart.items.map((item) => {
    if (!item.variant.isActive || item.variant.product.status !== ProductStatus.ACTIVE) {
      throw new AppError(
        `Product "${item.variant.product.name}" is no longer available.`,
        400,
        [{ field: "items", message: "Unavailable product", code: "UNAVAILABLE_PRODUCT" }]
      );
    }

    const available =
      (item.variant.inventory?.quantityOnHand ?? 0) -
      (item.variant.inventory?.quantityReserved ?? 0);

    if (item.quantity > available || !item.variant.inventory) {
      throw new AppError(
        `Insufficient inventory for "${item.variant.product.name}". Available: ${Math.max(0, available)}.`,
        400,
        [{ field: "items", message: "Insufficient inventory", code: "OUT_OF_STOCK" }]
      );
    }

    // Quantity discount: buying more of one style lowers its unit price
    const unitPrice = discountedUnitPrice(
      Number(item.variant.price),
      quantityDiscountPercent(item.variant.product.quantityDiscounts, item.quantity)
    );
    const lineSubtotal = unitPrice * item.quantity;
    const taxRate = Number(item.variant.product.taxRate ?? 0);
    const taxAmount = (lineSubtotal * taxRate) / 100;

    subtotal += lineSubtotal;
    taxTotal += taxAmount;

    return {
      cartItem: item,
      inventoryId: item.variant.inventory.id,
      unitPrice,
      taxAmount,
      lineSubtotal,
    };
  });

  let discountTotal = 0;
  let freeShipping = false;
  let appliedCoupon: { id: string; code: string } | null = null;
  const validationItems = lineItems.map((li) => ({
    productId: li.cartItem.variant.productId,
    quantity: li.cartItem.quantity,
    unitPrice: li.unitPrice,
    lineTotal: li.lineSubtotal,
  }));

  if (couponCode) {
    const coupon = await cartRepository.findCouponByCode(couponCode);
    if (!coupon) {
      throw new AppError("Coupon is invalid or expired.", 400, [
        { field: "couponCode", message: "Invalid or expired coupon", code: "INVALID_COUPON" },
      ]);
    }
    const rulesMap = await getAllCouponRules();
    const res = await validateAndComputeCoupon({
      coupon,
      rules: rulesMap[coupon.id],
      userId: actor.userId ?? cart.userId,
      subtotal,
      items: validationItems,
    });
    appliedCoupon = { id: coupon.id, code: coupon.code };
    discountTotal = res.discountTotal;
    freeShipping = res.freeShipping;
  } else if (subtotal > 0) {
    const auto = await findBestAutomaticCoupon({
      userId: actor.userId ?? cart.userId,
      subtotal,
      items: validationItems,
    });
    if (auto) {
      appliedCoupon = { id: auto.coupon.id, code: auto.coupon.code };
      discountTotal = auto.discountTotal;
      freeShipping = auto.freeShipping;
    }
  }

  return {
    cart,
    lineItems,
    subtotal,
    discountTotal,
    taxTotal,
    freeShipping,
    appliedCoupon,
  };
}

export const checkoutService = {
  async preview(actor: CartActor, dto: CheckoutPreviewDTO) {
    const {
      lineItems,
      subtotal,
      discountTotal,
      taxTotal,
      freeShipping,
      appliedCoupon,
    } = await loadAndValidateCheckoutCart(actor, dto.couponCode);

    const discountedSubtotal = Math.max(0, subtotal - discountTotal);
    const shipping = checkIndianPinServiceability(
      dto.address.pinCode,
      discountedSubtotal,
      freeShipping
    );

    const grandTotal = discountedSubtotal + taxTotal + shipping.shippingFee;
    const checkoutExpiresAt = new Date(Date.now() + CHECKOUT_EXPIRY_MS);

    return {
      items: lineItems.map((l) => ({
        variantId: l.cartItem.variantId,
        productName: l.cartItem.variant.product.name,
        variantName: l.cartItem.variant.name,
        sku: l.cartItem.variant.sku,
        quantity: l.cartItem.quantity,
        unitPrice: l.unitPrice.toFixed(2),
        taxAmount: l.taxAmount.toFixed(2),
        lineTotal: (l.lineSubtotal + l.taxAmount).toFixed(2),
      })),
      shipping,
      pricing: {
        subtotal: subtotal.toFixed(2),
        discountTotal: discountTotal.toFixed(2),
        taxTotal: taxTotal.toFixed(2),
        shippingTotal: shipping.shippingFee.toFixed(2),
        grandTotal: grandTotal.toFixed(2),
        couponCode: appliedCoupon?.code ?? null,
      },
      checkoutExpiresAt: checkoutExpiresAt.toISOString(),
    };
  },

  async confirm(actor: CartActor, dto: CheckoutConfirmDTO) {
    if (!dto.idempotencyKey) {
      throw new AppError("Idempotency key is required for order confirmation.", 400, [
        { field: "idempotencyKey", message: "Missing idempotency key", code: "IDEMPOTENCY_REQUIRED" },
      ]);
    }

    if (dto.checkoutExpiresAt) {
      const expiresAtMs = new Date(dto.checkoutExpiresAt).getTime();
      if (Number.isFinite(expiresAtMs) && expiresAtMs < Date.now()) {
        throw new AppError("Checkout session has expired. Please review your cart again.", 400, [
          { message: "Checkout expired", code: "CHECKOUT_EXPIRED" },
        ]);
      }
    }

    // Idempotency / duplicate order prevention
    const existingOrder = await checkoutRepository.findOrderByIdempotencyKey(
      dto.idempotencyKey
    );
    if (existingOrder) {
      return existingOrder;
    }

    const {
      cart,
      lineItems,
      subtotal,
      discountTotal,
      taxTotal,
      freeShipping,
      appliedCoupon,
    } = await loadAndValidateCheckoutCart(actor, dto.couponCode);

    const discountedSubtotal = Math.max(0, subtotal - discountTotal);
    const shipping = checkIndianPinServiceability(
      dto.address.pinCode,
      discountedSubtotal,
      freeShipping
    );

    if (dto.paymentMethod === "COD" && !shipping.codAvailable) {
      throw new AppError(
        "Cash on Delivery is not available for orders above ₹50,000.",
        400
      );
    }

    const grandTotal = discountedSubtotal + taxTotal + shipping.shippingFee;
    const createdOrder = await withTransaction(async (tx) => {
      // Online payments get their ORD number only once paid (see
      // paymentRepository.updateOrderPaymentCaptured); cash on delivery is a
      // placed order straight away
      const payOnline = dto.paymentMethod === "RAZORPAY";
      const orderNumber = payOnline
        ? temporaryOrderReference()
        : await nextSequenceNumber("order", tx);
      // Reserve stock for every line item
      for (const line of lineItems) {
        await checkoutRepository.reserveInventory(
          line.inventoryId,
          line.cartItem.quantity,
          orderNumber,
          actor.userId,
          tx
        );
      }

      const orderUserId =
        actor.userId ??
        (!payOnline && dto.address.email
          ? await ensureCustomerAccount(
              {
                email: dto.address.email,
                fullName: dto.address.fullName,
                phone: dto.address.mobile,
              },
              tx
            )
          : undefined);

      const order = await checkoutRepository.createOrder(
        {
          orderNumber,
          idempotencyKey: dto.idempotencyKey,
          ...(orderUserId ? { user: { connect: { id: orderUserId } } } : {}),
          guestEmail: actor.userId ? null : dto.address.email,
          guestPhone: actor.userId ? null : dto.address.mobile,
          status: OrderStatus.PENDING,
          paymentStatus: PaymentStatus.PENDING, // Never paid until verification succeeds
          currency: "INR",
          subtotal: subtotal.toFixed(2),
          discountTotal: discountTotal.toFixed(2),
          taxTotal: taxTotal.toFixed(2),
          shippingTotal: shipping.shippingFee.toFixed(2),
          grandTotal: grandTotal.toFixed(2),
          couponCode: appliedCoupon?.code ?? null,
          shippingAddressSnapshot: dto.address as unknown as Prisma.InputJsonValue,
          billingAddressSnapshot: (dto.billingAddress ?? dto.address) as unknown as Prisma.InputJsonValue,
          notes: dto.notes,
          checkoutExpiresAt: new Date(Date.now() + CHECKOUT_EXPIRY_MS),
          items: {
            create: lineItems.map((l) => ({
              productId: l.cartItem.variant.product.id,
              variantId: l.cartItem.variantId,
              productName: l.cartItem.variant.product.name,
              productSlug: l.cartItem.variant.product.slug,
              sku: l.cartItem.variant.sku,
              variantName: l.cartItem.variant.name,
              imageUrl: l.cartItem.variant.product.images[0]?.url ?? null,
              quantity: l.cartItem.quantity,
              unitPrice: l.unitPrice.toFixed(2),
              taxAmount: l.taxAmount.toFixed(2),
              discountAmount: "0.00",
              totalPrice: (l.lineSubtotal + l.taxAmount).toFixed(2),
            })),
          },
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: OrderStatus.PENDING,
              comment: "Order created at checkout; awaiting payment verification",
              changedById: actor.userId,
            },
          },
          payments: {
            create: {
              provider: dto.paymentMethod,
              status: PaymentStatus.PENDING,
              amount: grandTotal.toFixed(2),
              currency: "INR",
            },
          },
        },
        tx
      );

      if (appliedCoupon) {
        await checkoutRepository.incrementCouponUsage(appliedCoupon.id, tx);
        if (orderUserId) {
          await tx.couponUsage.create({
            data: {
              couponId: appliedCoupon.id,
              userId: orderUserId,
              orderId: order.id,
              discountApplied: discountTotal.toFixed(2),
            },
          });
        }
      }

      await checkoutRepository.clearCartItems(cart.id, tx);

      return order;
    });

    // An online order is confirmed by email once it is paid
    if (dto.paymentMethod === "RAZORPAY") return createdOrder;

    notificationService
      .sendOrderConfirmation({
        userId: createdOrder.userId,
        email: dto.address.email ?? createdOrder.guestEmail,
        customerName: dto.address.fullName || "Customer",
        orderNumber: createdOrder.orderNumber,
        totalAmount: Number(createdOrder.grandTotal),
        paymentMethod: dto.paymentMethod,
      })
      .catch(() => {});

    return createdOrder;
  },
};
