import type { Prisma } from "@prisma/client";
import { nextSequenceNumber } from "../utils/sequence";
import {
  ensureCustomerAccount,
  GUEST_PASSWORD_MARKER,
} from "../modules/customer/ensureCustomerAccount";
import { logger } from "./logger";
import { prisma } from "./prisma";
import {
  ensureComputerHardwareCategories,
  ensureRecommendedProductAttributes,
  linkProductsToComputerHardwareCategories,
} from "./seedComputerHardwareCategories";

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY_MS);
const daysAhead = (n: number) => new Date(Date.now() + n * DAY_MS);

const DEMO_CUSTOMER_EMAIL = "demo.customer@fdealz.local";

/**
 * Returns the fields of `values` whose current value on `row` is null, so a
 * backfill only fills blanks and never overwrites an admin's edits.
 */
function blankFields<T extends Record<string, unknown>>(
  row: Record<string, unknown> | null,
  values: T
): Partial<T> {
  const patch: Partial<T> = {};
  if (!row) return patch;
  for (const key of Object.keys(values) as Array<keyof T>) {
    if (row[key as string] === null || row[key as string] === undefined) {
      patch[key] = values[key];
    }
  }
  return patch;
}

const hasKeys = (obj: object) => Object.keys(obj).length > 0;

type DemoCustomer = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
};

/**
 * A real customer when one exists; otherwise an inactive demo customer that
 * cannot sign in (its password hash is not a valid hash).
 */
async function getDemoCustomer(): Promise<DemoCustomer> {
  const select = { id: true, email: true, firstName: true, lastName: true, phone: true };
  const existing =
    (await prisma.user.findFirst({
      where: { isActive: true, roles: { some: { role: { name: "CUSTOMER" } } } },
      orderBy: { createdAt: "asc" },
      select,
    })) ??
    (await prisma.user.findFirst({
      where: { isActive: true, roles: { none: {} } },
      orderBy: { createdAt: "asc" },
      select,
    }));
  if (existing) return existing;

  const customerRole = await prisma.role.findUnique({ where: { name: "CUSTOMER" } });
  return prisma.user.upsert({
    where: { email: DEMO_CUSTOMER_EMAIL },
    update: {},
    create: {
      email: DEMO_CUSTOMER_EMAIL,
      passwordHash: "demo-seeded-customer",
      firstName: "Aditya",
      lastName: "Rao",
      phone: "+919849012345",
      isActive: false,
      emailVerified: true,
      lastLoginAt: daysAgo(2),
      ...(customerRole ? { roles: { create: { roleId: customerRole.id } } } : {}),
    },
    select,
  });
}

async function getSuperAdminId(): Promise<string | null> {
  const admin = await prisma.user.findFirst({
    where: { roles: { some: { role: { name: "SUPER_ADMIN" } } } },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  return admin?.id ?? null;
}

/** Active variants with their product, image and inventory, oldest product first. */
async function getSampleVariants(take: number) {
  return prisma.productVariant.findMany({
    where: { isActive: true, product: { status: "ACTIVE" } },
    orderBy: [{ product: { createdAt: "asc" } }, { isDefault: "desc" }],
    distinct: ["productId"],
    take,
    include: {
      inventory: true,
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          taxRate: true,
          images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
        },
      },
    },
  });
}

// ---------------------------------------------------------------------------
// Customers
// ---------------------------------------------------------------------------

async function ensureDummyCustomerProfile(): Promise<void> {
  const customer = await getDemoCustomer();
  const profileExtras = {
    companyName: "Rao Electricals & Sound",
    taxId: "36ABCDE1234F1Z5",
    dateOfBirth: new Date("1992-08-14"),
  };

  const profile = await prisma.customerProfile.findUnique({ where: { userId: customer.id } });
  if (!profile) {
    await prisma.$transaction(async (tx) => {
      const customerNumber = await nextSequenceNumber("customer", tx);
      await tx.customerProfile.create({
        data: {
          userId: customer.id,
          customerNumber,
          preferredCurrency: "INR",
          marketingOptIn: true,
          ...profileExtras,
        },
      });
    });
    logger.info("Seeded sample customer profile into database");
    return;
  }

  const patch = blankFields(profile, profileExtras);
  if (hasKeys(patch)) {
    await prisma.customerProfile.update({ where: { id: profile.id }, data: patch });
  }
}

async function ensureDummyAddresses(): Promise<void> {
  const customer = await getDemoCustomer();
  const fullName =
    [customer.firstName, customer.lastName].filter(Boolean).join(" ") || "Customer";
  const phone = customer.phone || "+919876543210";

  if ((await prisma.address.count()) === 0) {
    await prisma.address.createMany({
      data: [
        {
          userId: customer.id,
          label: "Home",
          fullName,
          phone,
          addressLine1: "Plot 42, Madhapur Main Road",
          addressLine2: "Near HITEC City Metro",
          city: "Hyderabad",
          state: "Telangana",
          postalCode: "500081",
          country: "IN",
          isDefault: true,
        },
        {
          userId: customer.id,
          label: "Office",
          fullName,
          phone,
          addressLine1: "4th Floor, Prestige Tech Park, Outer Ring Road",
          addressLine2: "Marathahalli, Opp. Innovative Multiplex",
          city: "Bengaluru",
          state: "Karnataka",
          postalCode: "560103",
          country: "IN",
          isDefault: false,
        },
      ],
    });
    logger.info("Seeded sample customer addresses into database");
  }
}

// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------

async function ensureDummyProductDetails(): Promise<void> {
  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    take: 4,
    select: { id: true },
  });
  const firstProduct = products[0];
  if (!firstProduct) return;

  if ((await prisma.productSpecification.count()) === 0) {
    await prisma.productSpecification.createMany({
      data: [
        {
          productId: firstProduct.id,
          groupName: "General",
          label: "Connector Plating",
          value: "24K Gold-Plated",
          sortOrder: 0,
        },
        {
          productId: firstProduct.id,
          groupName: "General",
          label: "Body Material",
          value: "Solid Brass Alloy",
          sortOrder: 1,
        },
        {
          productId: firstProduct.id,
          groupName: "Compatibility",
          label: "Cable Gauge Support",
          value: "12 – 18",
          unit: "AWG",
          sortOrder: 2,
        },
      ],
    });
    logger.info("Seeded sample product specifications into database");
  }

  const warrantyExtras = {
    coverageDetails:
      "Covers manufacturing defects and connector plating integrity for 12 months.",
    termsUrl: "/pages/terms",
  };
  const warranty = await prisma.productWarranty.findUnique({
    where: { productId: firstProduct.id },
  });
  if (!warranty && (await prisma.productWarranty.count()) === 0) {
    await prisma.productWarranty.create({
      data: {
        productId: firstProduct.id,
        durationMonths: 12,
        warrantyType: "Manufacturer Replacement Warranty",
        ...warrantyExtras,
      },
    });
    logger.info("Seeded sample product warranty into database");
  } else if (warranty) {
    const patch = blankFields(warranty, warrantyExtras);
    if (hasKeys(patch)) {
      await prisma.productWarranty.update({ where: { id: warranty.id }, data: patch });
    }
  }

  // "Frequently bought together": link each sample product to the others
  if ((await prisma.productRelated.count()) === 0 && products.length > 1) {
    const links: Prisma.ProductRelatedCreateManyInput[] = [];
    for (const product of products) {
      products
        .filter((other) => other.id !== product.id)
        .forEach((other, i) =>
          links.push({ productId: product.id, relatedProductId: other.id, sortOrder: i })
        );
    }
    await prisma.productRelated.createMany({ data: links, skipDuplicates: true });
    logger.info("Seeded sample related products into database");
  }
}

async function ensureDummyAttributeValues(): Promise<void> {
  if ((await prisma.productAttributeValue.count()) > 0) return;

  // Pick a product together with an attribute assigned to one of its categories
  const link = await prisma.productCategory.findFirst({
    where: {
      product: { status: "ACTIVE" },
      category: { attributes: { some: {} } },
    },
    orderBy: { createdAt: "asc" },
    select: {
      productId: true,
      category: {
        select: {
          attributes: {
            take: 3,
            select: {
              attribute: {
                select: {
                  id: true,
                  inputType: true,
                  options: { orderBy: { sortOrder: "asc" }, take: 1 },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!link) return;

  for (const { attribute } of link.category.attributes) {
    const option = attribute.options[0];
    const data: Prisma.ProductAttributeValueUncheckedCreateInput = {
      productId: link.productId,
      attributeId: attribute.id,
    };
    switch (attribute.inputType) {
      case "SELECT":
      case "MULTI_SELECT":
        data.optionId = option?.id;
        data.textValue = option?.label ?? "Standard";
        data.jsonValue = option ? [option.value] : ["standard"];
        break;
      case "NUMBER":
      case "MEASUREMENT":
        data.numberValue = "2.5";
        data.textValue = "2.5";
        break;
      case "BOOLEAN":
        data.booleanValue = true;
        data.textValue = "Yes";
        break;
      default:
        data.textValue = "Gold-plated brass";
    }
    await prisma.productAttributeValue.create({ data });
  }
  logger.info("Seeded sample product attribute values into database");
}

async function ensureDummyInventory(): Promise<void> {
  const variants = await getSampleVariants(4);
  const adminId = await getSuperAdminId();
  const locations = ["HYD-WH1 / Rack A3", "HYD-WH1 / Rack B1", "BLR-WH2 / Bin 12", "HYD-WH1 / Rack C7"];

  for (let i = 0; i < variants.length; i++) {
    const variant = variants[i];
    if (!variant.inventory) {
      await prisma.inventory.create({
        data: {
          variantId: variant.id,
          quantityOnHand: 50,
          quantityReserved: 2,
          reorderLevel: 10,
          warehouseLocation: locations[i % locations.length],
          movements: {
            create: {
              type: "RESTOCK",
              quantityDelta: 50,
              referenceType: "PURCHASE_ORDER",
              referenceId: `PO-2026-${String(101 + i)}`,
              notes: "Opening stock received from distributor",
              createdById: adminId,
            },
          },
        },
      });
    } else if (!variant.inventory.warehouseLocation) {
      await prisma.inventory.update({
        where: { id: variant.inventory.id },
        data: { warehouseLocation: locations[i % locations.length] },
      });
    }
  }

  // Movements with every optional column filled, of each kind the admin log shows
  const inventory = await prisma.inventory.findFirst({
    where: { variantId: variants[0]?.id },
  });
  if (!inventory) return;
  const detailed = await prisma.inventoryMovement.count({
    where: { inventoryId: inventory.id, type: { in: ["ADJUSTMENT", "RETURN"] } },
  });
  if (detailed > 0) return;

  await prisma.inventoryMovement.createMany({
    data: [
      {
        inventoryId: inventory.id,
        type: "ADJUSTMENT",
        quantityDelta: -1,
        referenceType: "STOCK_AUDIT",
        referenceId: "AUDIT-2026-12",
        notes: "One unit found with damaged packaging during monthly audit",
        createdById: adminId,
      },
      {
        inventoryId: inventory.id,
        type: "RETURN",
        quantityDelta: 1,
        referenceType: "RETURN_REQUEST",
        referenceId: "RET-DEMO",
        notes: "Customer return inspected and restocked",
        createdById: adminId,
      },
    ],
  });
  logger.info("Seeded sample inventory movements into database");
}

// ---------------------------------------------------------------------------
// Shopping
// ---------------------------------------------------------------------------

async function ensureDummyCartWishlistComparison(): Promise<void> {
  const customer = await getDemoCustomer();
  const variants = await getSampleVariants(3);
  if (variants.length === 0) return;

  if ((await prisma.cart.count()) === 0) {
    await prisma.cart.create({
      data: {
        userId: customer.id,
        currency: "INR",
        items: {
          create: variants.slice(0, 2).map((v, i) => ({
            variantId: v.id,
            quantity: i + 1,
            unitPriceSnapshot: v.price,
          })),
        },
      },
    });
    // A guest cart, identified by browser session
    await prisma.cart.create({
      data: {
        sessionId: "demo-guest-session-0001",
        currency: "INR",
        items: {
          create: { variantId: variants[0].id, quantity: 1, unitPriceSnapshot: variants[0].price },
        },
      },
    });
    logger.info("Seeded sample carts into database");
  }

  if ((await prisma.wishlist.count()) === 0) {
    await prisma.wishlist.create({
      data: {
        userId: customer.id,
        name: "Studio Upgrade",
        isDefault: true,
        items: {
          create: variants.map((v) => ({ productId: v.productId, variantId: v.id })),
        },
      },
    });
    logger.info("Seeded sample wishlist into database");
  }

  if ((await prisma.productComparison.count()) === 0) {
    await prisma.productComparison.createMany({
      data: [
        ...variants.slice(0, 2).map((v) => ({ userId: customer.id, productId: v.productId })),
        ...variants.slice(0, 2).map((v) => ({
          sessionId: "demo-guest-session-0001",
          productId: v.productId,
        })),
      ],
    });
    logger.info("Seeded sample product comparisons into database");
  }
}

// ---------------------------------------------------------------------------
// Promotions & content
// ---------------------------------------------------------------------------

const SAMPLE_BANNERS = [
  {
    title: "Pro Electrical & Cabling Deals",
    subtitle: "Certified copper wires, switchgear & testing tools with GST invoice.",
    imageUrl: "/images/hero/electrical-tools.webp",
    mobileImageUrl: "/images/hero/electrical-tools.png",
    linkUrl: "/products",
    placement: "PROMO",
    sortOrder: 0,
    isActive: true,
  },
  {
    title: "24K Gold-Plated Audio Connectors",
    subtitle: "Studio-grade banana plugs, XLR cables & stereo splitters in stock.",
    imageUrl: "/images/hero/copper-cables.webp",
    mobileImageUrl: "/images/hero/audio-connectors.png",
    linkUrl: "/categories",
    placement: "PROMO",
    sortOrder: 1,
    isActive: true,
  },
];

async function ensureDummyBanners(): Promise<void> {
  const window = { startsAt: daysAgo(7), endsAt: daysAhead(90) };

  if ((await prisma.banner.count()) === 0) {
    await prisma.banner.createMany({
      data: SAMPLE_BANNERS.map((b) => ({ ...b, ...window })),
    });
    logger.info("Seeded sample promotional banners into database");
    return;
  }

  for (const sample of SAMPLE_BANNERS) {
    const row = await prisma.banner.findFirst({ where: { title: sample.title } });
    const patch = blankFields(row, { mobileImageUrl: sample.mobileImageUrl, ...window });
    if (row && hasKeys(patch)) {
      await prisma.banner.update({ where: { id: row.id }, data: patch });
    }
  }
}

const SAMPLE_COUPONS = [
  {
    code: "WEL10",
    description: "10% off on your order above ₹299",
    discountType: "PERCENTAGE" as const,
    discountValue: "10",
    minOrderAmount: "299",
    maxDiscountAmount: "500",
    usageLimit: 1000,
    usageLimitPerUser: 1,
  },
  {
    code: "FDEALZ50",
    description: "Flat ₹50 off on orders above ₹499",
    discountType: "FIXED_AMOUNT" as const,
    discountValue: "50",
    minOrderAmount: "499",
    maxDiscountAmount: "50",
    usageLimit: 500,
    usageLimitPerUser: 3,
  },
  {
    code: "FREESHIP",
    description: "Free shipping on any order, valid for registered customers",
    discountType: "FREE_SHIPPING" as const,
    discountValue: "0",
    minOrderAmount: "199",
    maxDiscountAmount: "79",
    usageLimit: 200,
    usageLimitPerUser: 2,
    isPublic: false,
  },
];

async function ensureDummyCoupons(): Promise<void> {
  const now = new Date();
  const nextYear = daysAhead(365);

  if ((await prisma.coupon.count()) === 0) {
    await prisma.coupon.createMany({
      data: SAMPLE_COUPONS.map((c) => ({
        isPublic: true,
        ...c,
        startsAt: now,
        expiresAt: nextYear,
        isActive: true,
      })),
    });
    logger.info("Seeded sample coupons into database");
    return;
  }

  for (const sample of SAMPLE_COUPONS) {
    const row = await prisma.coupon.findUnique({ where: { code: sample.code } });
    const patch = blankFields(row, {
      description: sample.description,
      minOrderAmount: sample.minOrderAmount,
      maxDiscountAmount: sample.maxDiscountAmount,
      usageLimit: sample.usageLimit,
      usageLimitPerUser: sample.usageLimitPerUser,
    });
    if (row && hasKeys(patch)) {
      await prisma.coupon.update({ where: { id: row.id }, data: patch });
    }
  }
}

const SAMPLE_CONTACT_MESSAGES = [
  {
    name: "Arjun Verma",
    email: "arjun.verma@example.com",
    phone: "+919876543210",
    subject: "Bulk / B2B Quote",
    orderNumber: "ORD-001",
    message:
      "Looking for bulk pricing on 200m copper speaker cables and 50 banana plug pairs with GST invoice.",
    isHandled: false,
  },
  {
    name: "Meera Nair",
    email: "meera.nair@example.com",
    phone: "+919812345678",
    subject: "General Inquiry",
    orderNumber: "ORD-002",
    message: "Do you dispatch electrical switchgear orders to Kochi with same-week delivery?",
    isHandled: true,
  },
];

async function ensureDummyContactMessages(): Promise<void> {
  if ((await prisma.contactMessage.count()) === 0) {
    await prisma.contactMessage.createMany({ data: SAMPLE_CONTACT_MESSAGES });
    logger.info("Seeded sample contact messages into database");
    return;
  }

  for (const sample of SAMPLE_CONTACT_MESSAGES) {
    const row = await prisma.contactMessage.findFirst({ where: { email: sample.email } });
    const patch = blankFields(row, { orderNumber: sample.orderNumber });
    if (row && hasKeys(patch)) {
      await prisma.contactMessage.update({ where: { id: row.id }, data: patch });
    }
  }
}

async function ensureDummyNotifications(): Promise<void> {
  if ((await prisma.notification.count()) > 0) return;
  const customer = await getDemoCustomer();

  await prisma.notification.createMany({
    data: [
      {
        userId: customer.id,
        type: "WELCOME",
        title: "Welcome to FDealz",
        message:
          "Explore genuine electrical components and audio gear with GST-compliant invoices.",
        data: { link: "/products" },
        isRead: true,
        readAt: daysAgo(10),
      },
      {
        userId: customer.id,
        type: "PROMO",
        title: "Use code WEL10 for 10% off",
        message: "Apply WEL10 at checkout on orders above ₹299.",
        data: { couponCode: "WEL10", link: "/cart" },
        isRead: false,
      },
    ],
  });
  logger.info("Seeded sample notifications into database");
}

const SAMPLE_SUPER_CAPACITORS = [
  {
    name: "2.7V 10F Radial Super Capacitor",
    sku: "SCAP-2V7-10F",
    capacitance: "10F",
    voltage: "2.7V",
    esr: "45 mΩ",
    tolerance: "±20%",
    packageSize: "10 × 30 mm",
    price: "149.00",
    stock: 60,
    description:
      "High-reliability EDLC radial supercapacitor for backup power, solar modules, and IoT memory retention.",
    imageUrl: "/images/hero/electrical-tools.webp",
    isActive: true,
  },
  {
    name: "5.5V 1.5F Coin Type Super Capacitor",
    sku: "SCAP-5V5-1F5",
    capacitance: "1.5F",
    voltage: "5.5V",
    esr: "180 mΩ",
    tolerance: "-20% / +80%",
    packageSize: "21.5 × 8.5 mm",
    price: "199.00",
    stock: 45,
    description:
      "Compact 5.5V coin-cell supercapacitor ideal for RTC backup, smart meters, and industrial controllers.",
    imageUrl: "/images/hero/multimeter.webp",
    isActive: true,
  },
];

async function ensureDummySuperCapacitors(): Promise<void> {
  if ((await prisma.superCapacitor.count()) === 0) {
    await prisma.superCapacitor.createMany({ data: SAMPLE_SUPER_CAPACITORS });
    logger.info("Seeded sample super capacitors into database");
    return;
  }

  for (const sample of SAMPLE_SUPER_CAPACITORS) {
    const row = await prisma.superCapacitor.findUnique({ where: { sku: sample.sku } });
    const patch = blankFields(row, {
      esr: sample.esr,
      tolerance: sample.tolerance,
      packageSize: sample.packageSize,
      description: sample.description,
      imageUrl: sample.imageUrl,
    });
    if (row && hasKeys(patch)) {
      await prisma.superCapacitor.update({ where: { id: row.id }, data: patch });
    }
  }
}

// ---------------------------------------------------------------------------
// Orders, payments, shipping, returns
// ---------------------------------------------------------------------------

type SampleVariant = Awaited<ReturnType<typeof getSampleVariants>>[number];

function orderLine(variant: SampleVariant, quantity: number, discountAmount = 0) {
  const unitPrice = Number(variant.price);
  const lineSubtotal = unitPrice * quantity;
  const taxAmount = (lineSubtotal * Number(variant.product.taxRate)) / 100;
  return {
    lineSubtotal,
    taxAmount,
    discountAmount,
    item: {
      productId: variant.product.id,
      variantId: variant.id,
      productName: variant.product.name,
      productSlug: variant.product.slug,
      sku: variant.sku,
      variantName: variant.name,
      variantAttributesSnapshot: (variant.options ?? { style: variant.name }) as Prisma.InputJsonValue,
      imageUrl: variant.product.images[0]?.url ?? null,
      quantity,
      unitPrice: unitPrice.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      totalPrice: (lineSubtotal + taxAmount - discountAmount).toFixed(2),
    },
  };
}

function addressSnapshot(customer: DemoCustomer) {
  return {
    fullName: [customer.firstName, customer.lastName].filter(Boolean).join(" ") || "Aditya Rao",
    mobile: (customer.phone ?? "9849012345").replace(/^\+91/, "").slice(-10),
    email: customer.email,
    houseNumber: "Plot 42",
    street: "Madhapur Main Road",
    area: "HITEC City",
    landmark: "Near HITEC City Metro",
    city: "Hyderabad",
    state: "Telangana",
    pinCode: "500081",
  };
}

/**
 * Two demo orders that between them fill every order, payment, shipment,
 * return and refund column: one delivered, paid online with a coupon and
 * partly refunded; one shipped as cash on delivery.
 */
async function ensureDummyOrders(): Promise<void> {
  if ((await prisma.order.count()) > 0) return;

  const variants = await getSampleVariants(2);
  if (variants.length === 0) return;
  const customer = await getDemoCustomer();
  const adminId = await getSuperAdminId();
  const coupon = await prisma.coupon.findUnique({ where: { code: "WEL10" } });
  const address = addressSnapshot(customer);
  const guestAddress = { fullName: "Neha Gupta", mobile: "9811122233", email: "guest.buyer@example.com", houseNumber: "B-204", street: "Sector 18 Road", area: "Noida Sector 18", landmark: "Near Atta Market", city: "Noida", state: "Uttar Pradesh", pinCode: "201301" };
  const billing = { ...address, houseNumber: "4th Floor, Prestige Tech Park", street: "Outer Ring Road", area: "Marathahalli", landmark: "Opp. Innovative Multiplex", city: "Bengaluru", state: "Karnataka", pinCode: "560103" };

  await prisma.$transaction(
    async (tx) => {
      // ---- Order 1: delivered, paid via Razorpay, WEL10 applied, one unit returned
      const v1 = variants[0];
      const firstLines = [orderLine(v1, 2)];
      const sub1 = firstLines.reduce((s, l) => s + l.lineSubtotal, 0);
      const tax1 = firstLines.reduce((s, l) => s + l.taxAmount, 0);
      const disc1 = coupon ? Math.min(sub1 * 0.1, 500) : 0;
      const ship1 = sub1 - disc1 >= 999 ? 0 : 59;
      const total1 = sub1 - disc1 + tax1 + ship1;
      const orderNumber1 = await nextSequenceNumber("order", tx);
      const placed1 = daysAgo(12);

      const order1 = await tx.order.create({
        data: {
          orderNumber: orderNumber1,
          idempotencyKey: `demo-${orderNumber1}`,
          userId: customer.id,
          status: "DELIVERED",
          paymentStatus: "PARTIALLY_REFUNDED",
          currency: "INR",
          subtotal: sub1.toFixed(2),
          discountTotal: disc1.toFixed(2),
          taxTotal: tax1.toFixed(2),
          shippingTotal: ship1.toFixed(2),
          grandTotal: total1.toFixed(2),
          couponCode: coupon?.code ?? null,
          shippingAddressSnapshot: address,
          billingAddressSnapshot: billing,
          notes: "Please call before delivery; office closes at 7 PM.",
          checkoutExpiresAt: new Date(placed1.getTime() + 30 * 60 * 1000),
          placedAt: placed1,
          items: { create: firstLines.map((l) => l.item) },
          statusHistory: {
            create: [
              { fromStatus: null, toStatus: "PENDING", comment: "Order created at checkout; awaiting payment verification", changedById: customer.id, createdAt: placed1 },
              { fromStatus: "PENDING", toStatus: "CONFIRMED", comment: "Razorpay payment verified", changedById: adminId, createdAt: daysAgo(12) },
              { fromStatus: "CONFIRMED", toStatus: "PACKED", comment: "Packed at HYD-WH1", changedById: adminId, createdAt: daysAgo(11) },
              { fromStatus: "PACKED", toStatus: "SHIPPED", comment: "Handed over to Delhivery", changedById: adminId, createdAt: daysAgo(10) },
              { fromStatus: "SHIPPED", toStatus: "DELIVERED", comment: "Delivered and signed by customer", changedById: adminId, createdAt: daysAgo(8) },
            ],
          },
        },
        include: { items: true },
      });

      const payment1 = await tx.payment.create({
        data: {
          orderId: order1.id,
          provider: "RAZORPAY",
          providerPaymentId: "pay_DemoQ9xLk2Rt7a",
          status: "PARTIALLY_REFUNDED",
          amount: total1.toFixed(2),
          currency: "INR",
          method: "upi",
          rawResponse: {
            razorpay_order_id: "order_DemoP4mWn8Zc1b",
            razorpay_payment_id: "pay_DemoQ9xLk2Rt7a",
            method: "upi",
            vpa: "aditya@okhdfcbank",
            status: "captured",
          },
          paidAt: placed1,
        },
      });

      await tx.paymentWebhookEvent.create({
        data: {
          paymentId: payment1.id,
          provider: "RAZORPAY",
          eventId: "evt_DemoCaptured0001",
          eventType: "payment.captured",
          payload: { event: "payment.captured", payment_id: "pay_DemoQ9xLk2Rt7a", amount: Math.round(total1 * 100) },
          processed: true,
          processedAt: placed1,
        },
      });
      await tx.paymentWebhookEvent.create({
        data: {
          paymentId: payment1.id,
          provider: "RAZORPAY",
          eventId: "evt_DemoDuplicate0002",
          eventType: "payment.captured",
          payload: { event: "payment.captured", payment_id: "pay_DemoQ9xLk2Rt7a", duplicate: true },
          processed: false,
          errorMessage: "Duplicate event ignored: payment already captured",
        },
      });

      if (coupon && disc1 > 0) {
        await tx.couponUsage.create({
          data: {
            couponId: coupon.id,
            userId: customer.id,
            orderId: order1.id,
            discountApplied: disc1.toFixed(2),
            usedAt: placed1,
          },
        });
        await tx.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
      }

      await tx.shipment.create({
        data: {
          orderId: order1.id,
          carrier: "Delhivery",
          courierId: 54,
          shiprocketOrderId: "SR-DEMO-781001",
          shiprocketShipmentId: "SR-SHIP-DEMO-781001",
          awbCode: "1490118020001",
          trackingNumber: "1490118020001",
          trackingUrl: "https://shiprocket.co/tracking/1490118020001",
          labelUrl: "https://shiprocket.co/labels/demo-781001.pdf",
          pickupScheduledAt: daysAgo(11),
          providerResponse: { courier_name: "Delhivery Surface", awb_code: "1490118020001", status: "DELIVERED" },
          status: "DELIVERED",
          shippedAt: daysAgo(10),
          estimatedDeliveryAt: daysAgo(7),
          deliveredAt: daysAgo(8),
          trackingEvents: {
            create: [
              { status: "LABEL_CREATED", location: "Hyderabad", description: "Shipping label generated", occurredAt: daysAgo(11) },
              { status: "IN_TRANSIT", location: "Hyderabad Hub", description: "Package dispatched from fulfillment center", occurredAt: daysAgo(10) },
              { status: "OUT_FOR_DELIVERY", location: "Madhapur Delivery Centre", description: "Out for delivery with field executive", occurredAt: daysAgo(8) },
              { status: "DELIVERED", location: "Madhapur, Hyderabad", description: "Delivered to customer", occurredAt: daysAgo(8) },
            ],
          },
        },
      });

      const returnNumber = await nextSequenceNumber("return", tx);
      const returnedItem = order1.items[0];
      const returnRequest = await tx.returnRequest.create({
        data: {
          returnNumber,
          orderId: order1.id,
          userId: customer.id,
          status: "REFUNDED",
          reason: "One unit has a loose connector pin",
          customerNotes: "The second plug in the pair wobbles when inserted into the amplifier.",
          adminNotes: "Approved after photo review; refund for one unit.",
          images: ["/images/products/banana-plug/1.jpg"],
          pickupCarrier: "Delhivery Reverse",
          pickupTrackingNumber: "1490118020099",
          inspectionPassed: true,
          inspectionNotes: "Defect confirmed on pin solder joint; unit scrapped.",
          requestedAt: daysAgo(6),
          resolvedAt: daysAgo(2),
          items: {
            create: {
              orderItemId: returnedItem.id,
              quantity: 1,
              condition: "Opened – defective",
              reason: "Loose connector pin",
            },
          },
        },
      });

      const refundAmount = Number(returnedItem.unitPrice) * (1 + Number(v1.product.taxRate) / 100);
      await tx.refund.create({
        data: {
          paymentId: payment1.id,
          orderId: order1.id,
          returnRequestId: returnRequest.id,
          amount: refundAmount.toFixed(2),
          reason: "Refund for one defective unit (return " + returnNumber + ")",
          status: "SUCCEEDED",
          providerRefundId: "rfnd_DemoH3sJk9Lp2q",
          processedAt: daysAgo(2),
        },
      });

      // ---- Order 2: guest checkout, shipped, cash on delivery, payment still pending
      const v2 = variants[1] ?? variants[0];
      const secondLines = [orderLine(v2, 1)];
      const sub2 = secondLines.reduce((s, l) => s + l.lineSubtotal, 0);
      const tax2 = secondLines.reduce((s, l) => s + l.taxAmount, 0);
      const ship2 = sub2 >= 999 ? 0 : 79;
      const total2 = sub2 + tax2 + ship2;
      const orderNumber2 = await nextSequenceNumber("order", tx);
      const placed2 = daysAgo(2);

      const order2 = await tx.order.create({
        data: {
          orderNumber: orderNumber2,
          idempotencyKey: `demo-${orderNumber2}`,
          guestEmail: guestAddress.email,
          guestPhone: guestAddress.mobile,
          status: "SHIPPED",
          paymentStatus: "PENDING",
          currency: "INR",
          subtotal: sub2.toFixed(2),
          discountTotal: "0.00",
          taxTotal: tax2.toFixed(2),
          shippingTotal: ship2.toFixed(2),
          grandTotal: total2.toFixed(2),
          shippingAddressSnapshot: guestAddress,
          billingAddressSnapshot: guestAddress,
          notes: "Deliver to office reception.",
          checkoutExpiresAt: new Date(placed2.getTime() + 30 * 60 * 1000),
          placedAt: placed2,
          items: { create: secondLines.map((l) => l.item) },
          statusHistory: {
            create: [
              { fromStatus: null, toStatus: "PENDING", comment: "Guest cash on delivery order placed", createdAt: placed2 },
              { fromStatus: "PENDING", toStatus: "CONFIRMED", comment: "COD order confirmed by phone", changedById: adminId, createdAt: daysAgo(2) },
              { fromStatus: "CONFIRMED", toStatus: "SHIPPED", comment: "Handed over to Blue Dart", changedById: adminId, createdAt: daysAgo(1) },
            ],
          },
          payments: {
            create: {
              provider: "COD",
              status: "PENDING",
              amount: total2.toFixed(2),
              currency: "INR",
              method: "cash",
              rawResponse: { collectOnDelivery: true },
            },
          },
        },
      });

      await tx.shipment.create({
        data: {
          orderId: order2.id,
          carrier: "Blue Dart",
          courierId: 12,
          shiprocketOrderId: "SR-DEMO-781002",
          shiprocketShipmentId: "SR-SHIP-DEMO-781002",
          awbCode: "77412365098",
          trackingNumber: "77412365098",
          trackingUrl: "https://shiprocket.co/tracking/77412365098",
          labelUrl: "https://shiprocket.co/labels/demo-781002.pdf",
          pickupScheduledAt: daysAgo(1),
          providerResponse: { courier_name: "Blue Dart Air", awb_code: "77412365098", status: "IN TRANSIT" },
          status: "IN_TRANSIT",
          shippedAt: daysAgo(1),
          estimatedDeliveryAt: daysAhead(2),
          trackingEvents: {
            create: [
              { status: "LABEL_CREATED", location: "Hyderabad", description: "Shipping label generated", occurredAt: daysAgo(1) },
              { status: "IN_TRANSIT", location: "Hyderabad Air Hub", description: "Shipment departed origin hub", occurredAt: new Date() },
            ],
          },
        },
      });
    },
    { maxWait: 20_000, timeout: 60_000 }
  );
  logger.info("Seeded sample orders, payments, shipments, returns and refunds into database");
}

/** Fills the optional columns of the shipment and return seeded by earlier versions. */
async function backfillLegacyShipmentAndReturn(): Promise<void> {
  const shipment = await prisma.shipment.findFirst({
    where: { trackingNumber: { startsWith: "DLV-" } },
  });
  if (shipment) {
    const patch = blankFields(shipment, {
      courierId: 54,
      awbCode: shipment.trackingNumber,
      trackingUrl: `https://shiprocket.co/tracking/${shipment.trackingNumber}`,
      labelUrl: `https://shiprocket.co/labels/${shipment.trackingNumber}.pdf`,
      pickupScheduledAt: shipment.shippedAt ?? new Date(),
      estimatedDeliveryAt: daysAhead(3),
    });
    if (hasKeys(patch)) {
      await prisma.shipment.update({ where: { id: shipment.id }, data: patch });
    }
  }

  const ret = await prisma.returnRequest.findFirst({
    where: { returnNumber: { startsWith: "RET-ORD" } },
  });
  if (ret) {
    const patch = blankFields(ret, {
      customerNotes: "Need the 3m length instead of 2m for my rack setup.",
      adminNotes: "Awaiting pickup scheduling.",
      images: ["/images/products/635mm-y-splitter/1.jpg"] as Prisma.InputJsonValue,
      pickupCarrier: "Delhivery Reverse",
      pickupTrackingNumber: `RVP-${ret.returnNumber}`,
    });
    if (hasKeys(patch)) {
      await prisma.returnRequest.update({ where: { id: ret.id }, data: patch });
    }
  }
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

const SAMPLE_REVIEWS = [
  {
    email: "review+ramesh@fdealz.local",
    firstName: "Ramesh",
    lastName: "Kumar",
    phone: "+919700011122",
    rating: 5,
    title: "Solid build & clean finish",
    comment:
      "Works flawlessly with my audio setup. Tight fit, zero signal loss, and arrived quickly with a proper GST invoice.",
    status: "APPROVED" as const,
    moderationNotes: "Verified buyer; approved.",
  },
  {
    email: "review+priya@fdealz.local",
    firstName: "Priya",
    lastName: "Sharma",
    phone: "+919700033344",
    rating: 5,
    title: "Genuine quality, worth the price",
    comment:
      "Using this for our workshop and studio wiring. Conductivity and insulation quality are reliable, and packaging was neat.",
    status: "APPROVED" as const,
    moderationNotes: "Approved by moderation team.",
  },
  {
    email: "review+karthik@fdealz.local",
    firstName: "Karthik",
    lastName: "Reddy",
    phone: "+919700055566",
    rating: 4,
    title: "Good industrial-grade component",
    comment:
      "Sturdy construction and accurate specs. Great value for electricians, contractors, and regular installation work.",
    status: "APPROVED" as const,
    moderationNotes: "Approved; mentions specs accurately.",
  },
];

async function ensureDummyReviews(): Promise<void> {
  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    take: 3,
    select: { id: true, images: { take: 1, select: { url: true } } },
  });
  if (products.length === 0) return;

  if ((await prisma.review.count()) === 0) {
    for (let i = 0; i < SAMPLE_REVIEWS.length; i++) {
      const { email, firstName, lastName, phone, ...review } = SAMPLE_REVIEWS[i];
      const product = products[i % products.length];
      const reviewer = await prisma.user.upsert({
        where: { email },
        update: {},
        create: {
          email,
          passwordHash: "admin-seeded-review",
          firstName,
          lastName,
          phone,
          isActive: false,
          emailVerified: true,
        },
        select: { id: true },
      });

      await prisma.review.upsert({
        where: { productId_userId: { productId: product.id, userId: reviewer.id } },
        update: {},
        create: {
          productId: product.id,
          userId: reviewer.id,
          ...review,
          images: product.images[0] ? [product.images[0].url] : [],
          isVerifiedPurchase: true,
        },
      });
    }
    logger.info("Seeded 3 sample approved reviews into database");
  }

  // The demo customer reviews what they bought, linked to the order; left pending
  const customer = await getDemoCustomer();
  const orderItem = await prisma.orderItem.findFirst({
    where: { order: { userId: customer.id, status: "DELIVERED" }, productId: { not: null } },
    select: { orderId: true, productId: true, imageUrl: true },
  });
  if (orderItem?.productId) {
    await prisma.review.upsert({
      where: { productId_userId: { productId: orderItem.productId, userId: customer.id } },
      update: {},
      create: {
        productId: orderItem.productId,
        userId: customer.id,
        orderId: orderItem.orderId,
        rating: 3,
        title: "Good, but one unit was faulty",
        comment: "Sound quality is great. One plug had a loose pin; return was handled quickly.",
        images: orderItem.imageUrl ? [orderItem.imageUrl] : [],
        isVerifiedPurchase: true,
        status: "PENDING",
        moderationNotes: "Check against return request before approving.",
      },
    });
  }

  // Fill blanks on the reviews seeded by earlier versions
  for (const sample of SAMPLE_REVIEWS) {
    const user = await prisma.user.findUnique({ where: { email: sample.email } });
    if (!user) continue;
    if (!user.phone) {
      await prisma.user.update({ where: { id: user.id }, data: { phone: sample.phone } });
    }
    const review = await prisma.review.findFirst({
      where: { userId: user.id },
      include: { product: { select: { images: { take: 1, select: { url: true } } } } },
    });
    if (!review) continue;
    const imageUrl = review.product.images[0]?.url;
    const patch = blankFields(review, {
      moderationNotes: sample.moderationNotes,
      ...(imageUrl ? { images: [imageUrl] as Prisma.InputJsonValue } : {}),
    });
    if (hasKeys(patch)) {
      await prisma.review.update({ where: { id: review.id }, data: patch });
    }
  }
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

async function ensureDummyAdminActivityLogs(): Promise<void> {
  if ((await prisma.adminActivityLog.count()) > 0) return;
  const adminId = await getSuperAdminId();
  if (!adminId) return;

  const [product, coupon, order] = await Promise.all([
    prisma.product.findFirst({ orderBy: { createdAt: "asc" }, select: { id: true, name: true } }),
    prisma.coupon.findFirst({ orderBy: { createdAt: "asc" }, select: { id: true, code: true } }),
    prisma.order.findFirst({ orderBy: { createdAt: "asc" }, select: { id: true, orderNumber: true } }),
  ]);

  const ipAddress = "103.48.196.21";
  const userAgent =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
  const logs: Prisma.AdminActivityLogCreateManyInput[] = [
    {
      adminUserId: adminId,
      action: "LOGIN",
      entityType: "User",
      entityId: adminId,
      changes: { method: "password" },
      ipAddress,
      userAgent,
      createdAt: daysAgo(3),
    },
  ];
  if (product) {
    logs.push({
      adminUserId: adminId,
      action: "UPDATE",
      entityType: "Product",
      entityId: product.id,
      changes: { name: product.name, isFeatured: { from: false, to: true } },
      ipAddress,
      userAgent,
      createdAt: daysAgo(3),
    });
  }
  if (coupon) {
    logs.push({
      adminUserId: adminId,
      action: "CREATE",
      entityType: "Coupon",
      entityId: coupon.id,
      changes: { code: coupon.code },
      ipAddress,
      userAgent,
      createdAt: daysAgo(2),
    });
  }
  if (order) {
    logs.push({
      adminUserId: adminId,
      action: "STATUS_CHANGE",
      entityType: "Order",
      entityId: order.id,
      changes: { orderNumber: order.orderNumber, status: { from: "SHIPPED", to: "DELIVERED" } },
      ipAddress,
      userAgent,
      createdAt: daysAgo(1),
    });
  }
  await prisma.adminActivityLog.createMany({ data: logs });
  logger.info("Seeded sample admin activity logs into database");
}

async function cleanupUnpaidOrd003(): Promise<void> {
  const unpaid = await prisma.order.findFirst({
    where: {
      orderNumber: "ORD-003",
      status: "CANCELLED",
      paymentStatus: "PENDING",
    },
    select: { id: true, userId: true },
  });
  if (unpaid) {
    await prisma.order.delete({ where: { id: unpaid.id } });
    logger.info("Removed unpaid/abandoned order ORD-003");
  }

  const guestUser = await prisma.user.findUnique({
    where: { email: "kameswarip98@gmail.com" },
    select: {
      id: true,
      passwordHash: true,
      _count: { select: { orders: true } },
    },
  });
  if (
    guestUser &&
    guestUser.passwordHash === GUEST_PASSWORD_MARKER &&
    guestUser._count.orders === 0
  ) {
    await prisma.user.delete({ where: { id: guestUser.id } });
    logger.info("Removed auto-created guest customer for unpaid ORD-003");
  }
}

async function syncGuestOrdersToCustomers(): Promise<void> {
  const guestOrders = await prisma.order.findMany({
    where: {
      userId: null,
      guestEmail: { not: null },
      NOT: { status: "CANCELLED", paymentStatus: "PENDING" },
    },
    select: {
      id: true,
      orderNumber: true,
      guestEmail: true,
      guestPhone: true,
      shippingAddressSnapshot: true,
    },
  });
  if (guestOrders.length === 0) return;

  for (const order of guestOrders) {
    if (!order.guestEmail) continue;
    const snap = order.shippingAddressSnapshot as {
      fullName?: string;
      mobile?: string;
    } | null;
    const userId = await ensureCustomerAccount({
      email: order.guestEmail,
      fullName: snap?.fullName ?? null,
      phone: order.guestPhone ?? snap?.mobile ?? null,
    });
    await prisma.order.update({
      where: { id: order.id },
      data: { userId },
    });
    logger.info(
      { orderNumber: order.orderNumber, email: order.guestEmail },
      "Linked guest order to customer account"
    );
  }
}

async function ensureSuperAdminName(): Promise<void> {
  const admin = await prisma.user.findUnique({
    where: { email: "fdealzfdealz@gmail.com" },
    select: { id: true, firstName: true },
  });
  if (admin && admin.firstName?.toLowerCase() === "sravani") {
    await prisma.user.update({
      where: { id: admin.id },
      data: { firstName: "FDealz", lastName: "Admin" },
    });
    logger.info("Updated Super Admin display name to FDealz Admin");
  }
}

const CLEANUP_BULBS_CAPACITORS_MARKER = "cleanup_removed_bulbs_capacitors_v1";

/** One-time removal of Bulbs and Capacitors categories (and their subcategories). */
async function removeBulbsAndCapacitorsCategories(): Promise<void> {
  const existingMarker = await prisma.storeSetting.findUnique({
    where: { key: CLEANUP_BULBS_CAPACITORS_MARKER },
  });
  if (existingMarker) return;

  const targets = await prisma.category.findMany({
    where: {
      OR: [
        { slug: { in: ["capacitors", "super-capacitors", "led-bulbs-tube-lights", "bulbs"] } },
        { name: { in: ["Capacitors", "Super Capacitors", "LED Bulbs & Tube Lights", "Bulbs"] } },
      ],
    },
    select: { id: true },
  });

  if (targets.length > 0) {
    const idsToDelete = new Set<string>(targets.map((c) => c.id));
    let frontier = [...idsToDelete];

    while (frontier.length > 0) {
      const children = await prisma.category.findMany({
        where: { parentId: { in: frontier } },
        select: { id: true },
      });
      frontier = [];
      for (const child of children) {
        if (!idsToDelete.has(child.id)) {
          idsToDelete.add(child.id);
          frontier.push(child.id);
        }
      }
    }

    const allIds = [...idsToDelete];
    await prisma.productCategory.deleteMany({
      where: { categoryId: { in: allIds } },
    });
    // Delete children before parents to avoid self-referencing FK constraint errors
    await prisma.category.deleteMany({
      where: { id: { in: allIds }, parentId: { not: null } },
    });
    await prisma.category.deleteMany({
      where: { id: { in: allIds } },
    });
    logger.info({ count: allIds.length }, "Removed Bulbs and Capacitors categories");
  }

  await prisma.storeSetting.upsert({
    where: { key: CLEANUP_BULBS_CAPACITORS_MARKER },
    create: { key: CLEANUP_BULBS_CAPACITORS_MARKER, value: "true" },
    update: { value: "true" },
  });
}

const SEEDED_COMPUTER_BRANDS_MARKER = "seeded_computer_hardware_brands_v10";

const COMPUTER_HARDWARE_BRANDS = [
  {
    name: "HP",
    slug: "hp",
    description: "Laptops, desktops, workstations, and business all-in-ones.",
  },
  {
    name: "Lenovo",
    slug: "lenovo",
    description: "ThinkPad, IdeaPad, Legion laptops, desktops, and all-in-ones.",
  },
  {
    name: "Dell",
    slug: "dell",
    description: "Inspiron, Latitude, XPS, OptiPlex, and Precision systems.",
  },
  {
    name: "Acer",
    slug: "acer",
    description: "Aspire, Nitro, Predator, Swift laptops, and desktops.",
  },
  {
    name: "ASUS",
    slug: "asus",
    description: "ROG, TUF, Zenbook, Vivobook laptops, and PC hardware.",
  },
  {
    name: "Apple",
    slug: "apple",
    description: "MacBook Air, MacBook Pro, iMac, and Mac desktops.",
  },
  {
    name: "MSI",
    slug: "msi",
    description: "Gaming laptops, creator PCs, motherboards, and desktops.",
  },
  {
    name: "Samsung",
    slug: "samsung",
    description: "Galaxy Book laptops, monitors, SSDs, and memory.",
  },
  {
    name: "LG",
    slug: "lg",
    description: "LG Gram laptops, UltraGear & IPS monitors, and all-in-ones.",
  },
  {
    name: "Microsoft",
    slug: "microsoft",
    description: "Surface laptops, 2-in-1 tablets, and accessories.",
  },
  {
    name: "Gigabyte",
    slug: "gigabyte",
    description: "AORUS & Aero laptops, motherboards, graphics cards, and PCs.",
  },
  {
    name: "Infinix",
    slug: "infinix",
    description: "INBook series thin-and-light laptops and accessories.",
  },
  {
    name: "Honor",
    slug: "honor",
    description: "MagicBook series laptops and smart computing devices.",
  },
  {
    name: "Xiaomi",
    slug: "xiaomi",
    description: "Xiaomi Notebook, RedmiBook laptops, and computing accessories.",
  },
  {
    name: "Intel",
    slug: "intel",
    description: "Core processors, Xeon server CPUs, Arc GPUs, and NUC mini PCs.",
  },
  {
    name: "AMD",
    slug: "amd",
    description: "Ryzen processors, EPYC server CPUs, and Radeon graphics.",
  },
  {
    name: "NVIDIA",
    slug: "nvidia",
    description: "GeForce RTX graphics cards, workstation GPUs, and AI hardware.",
  },
  {
    name: "Zotac",
    slug: "zotac",
    description: "GeForce graphics cards, ZBOX mini PCs, and cooling hardware.",
  },
  {
    name: "ASRock",
    slug: "asrock",
    description: "Motherboards, Radeon/Arc graphics cards, and mini PCs.",
  },
  {
    name: "Sapphire",
    slug: "sapphire",
    description: "Pulse and Nitro+ AMD Radeon graphics cards.",
  },
  {
    name: "PowerColor",
    slug: "powercolor",
    description: "Red Devil, Hellhound, and Fighter AMD Radeon graphics cards.",
  },
  {
    name: "Inno3D",
    slug: "inno3d",
    description: "GeForce RTX iChill and Twin X2 graphics cards.",
  },
  {
    name: "Galax",
    slug: "galax",
    description: "GeForce RTX graphics cards, gaming memory, and SSDs.",
  },
  {
    name: "Corsair",
    slug: "corsair",
    description: "Vengeance/Dominator RAM, PSUs, AIO coolers, and PC cases.",
  },
  {
    name: "G.Skill",
    slug: "g-skill",
    description: "Trident Z, Ripjaws, and Flare X high-performance DDR4/DDR5 RAM.",
  },
  {
    name: "Kingston",
    slug: "kingston",
    description: "FURY RAM, NVMe/SATA SSDs, USB flash drives, and memory cards.",
  },
  {
    name: "Crucial",
    slug: "crucial",
    description: "Micron consumer DDR4/DDR5 RAM modules and NVMe/SATA SSDs.",
  },
  {
    name: "ADATA (XPG)",
    slug: "adata",
    description: "ADATA & XPG gaming RAM, NVMe SSDs, and external storage.",
  },
  {
    name: "Western Digital (WD)",
    slug: "western-digital",
    description: "WD Black, Blue, Red, Purple HDDs, and NVMe SSDs.",
  },
  {
    name: "Seagate",
    slug: "seagate",
    description: "Barracuda, IronWolf NAS, SkyHawk surveillance, and FireCuda drives.",
  },
  {
    name: "Cooler Master",
    slug: "cooler-master",
    description: "PC cabinets, power supplies, CPU air/liquid coolers, and fans.",
  },
  {
    name: "DeepCool",
    slug: "deepcool",
    description: "AK/AG CPU coolers, AIO liquid coolers, PSUs, and PC cases.",
  },
  {
    name: "Antec",
    slug: "antec",
    description: "Power supply units (PSUs), PC chassis, and cooling fans.",
  },
  {
    name: "NZXT",
    slug: "nzxt",
    description: "H-Series PC cases, Kraken liquid coolers, and modular PSUs.",
  },
  {
    name: "Lian Li",
    slug: "lian-li",
    description: "O11/Lancool PC cases, UNI FANs, Strimer cables, and coolers.",
  },
  {
    name: "Phanteks",
    slug: "phanteks",
    description: "Enthoo/Eclipse PC cases, cooling fans, and PSU accessories.",
  },
  {
    name: "Thermaltake",
    slug: "thermaltake",
    description: "PC cases, Toughpower PSUs, and air/liquid cooling components.",
  },
  {
    name: "Ant Esports",
    slug: "ant-esports",
    description: "Gaming cabinets, PSUs, coolers, keyboards, and mice.",
  },
  {
    name: "Zebronics",
    slug: "zebronics",
    description: "PC cabinets, power supplies, peripherals, and audio hardware.",
  },
  {
    name: "Circle",
    slug: "circle",
    description: "PC cabinets, SMPS power supplies, and computer accessories.",
  },
  {
    name: "Noctua",
    slug: "noctua",
    description: "Premium quiet CPU coolers, industrial/case fans, and thermal paste.",
  },
  {
    name: "Arctic",
    slug: "arctic",
    description: "Liquid Freezer AIO coolers, P-series fans, and MX thermal paste.",
  },
  {
    name: "Epson",
    slug: "epson",
    description: "EcoTank ink tank printers, scanners, and thermal POS printers.",
  },
  {
    name: "Canon",
    slug: "canon",
    description: "PIXMA, imageCLASS laser printers, and document scanners.",
  },
  {
    name: "Brother",
    slug: "brother",
    description: "Mono/color laser printers, label printers, and MFC scanners.",
  },
  {
    name: "TVS Electronics",
    slug: "tvs-electronics",
    description: "Thermal receipt printers, barcode scanners, and POS hardware.",
  },
  {
    name: "Pantum",
    slug: "pantum",
    description: "Compact monochrome laser printers and multifunction devices.",
  },
  {
    name: "Ricoh",
    slug: "ricoh",
    description: "Enterprise laser printers, MFPs, and office imaging systems.",
  },
  {
    name: "Kyocera",
    slug: "kyocera",
    description: "ECOSYS and TASKalfa printers, copiers, and toner supplies.",
  },
  {
    name: "Xerox",
    slug: "xerox",
    description: "VersaLink/WorkCentre laser printers and office imaging hardware.",
  },
  {
    name: "Kodak",
    slug: "kodak",
    description: "Document scanners, photo printers, and imaging accessories.",
  },
  {
    name: "Fujifilm",
    slug: "fujifilm",
    description: "Instax printers, imaging devices, and office printing hardware.",
  },
  {
    name: "BenQ",
    slug: "benq",
    description: "Designer, ZOWIE gaming, and Eye-Care IPS monitors and projectors.",
  },
  {
    name: "ViewSonic",
    slug: "viewsonic",
    description: "ColorPro, Omni gaming, and commercial display monitors.",
  },
  {
    name: "Frontech",
    slug: "frontech",
    description: "LED monitors, SMPS power supplies, and computer peripherals.",
  },
  {
    name: "FINGERS",
    slug: "fingers",
    description: "Monitors, PC accessories, webcams, and audio peripherals.",
  },
  {
    name: "Logitech",
    slug: "logitech",
    description: "Logitech & Logitech G keyboards, mice, webcams, and headsets.",
  },
  {
    name: "iBall",
    slug: "iball",
    description: "Keyboards, mice, speakers, UPS, and computer peripherals.",
  },
  {
    name: "Foxin",
    slug: "foxin",
    description: "Keyboards, mice, monitors, SMPS, and IT accessories.",
  },
  {
    name: "Lapcare",
    slug: "lapcare",
    description: "Laptop batteries, adapters, keyboards, mice, and peripherals.",
  },
  {
    name: "Cosmic Byte",
    slug: "cosmic-byte",
    description: "Mechanical gaming keyboards, mice, headsets, and controllers.",
  },
  {
    name: "Redragon",
    slug: "redragon",
    description: "Mechanical gaming keyboards, RGB mice, and gaming audio.",
  },
  {
    name: "Kreo",
    slug: "kreo",
    description: "Gaming keyboards, lightweight mice, capture cards, and mics.",
  },
  {
    name: "AULA",
    slug: "aula",
    description: "Wireless mechanical keyboards, gaming mice, and peripherals.",
  },
  {
    name: "Razer",
    slug: "razer",
    description: "BlackWidow/Huntsman keyboards, DeathAdder/Viper mice, and gear.",
  },
  {
    name: "HyperX",
    slug: "hyperx",
    description: "Alloy gaming keyboards, Pulsefire mice, Cloud headsets, and mics.",
  },
  {
    name: "SteelSeries",
    slug: "steelseries",
    description: "Apex mechanical keyboards, Rival/Aerox mice, and Arctis audio.",
  },
  {
    name: "Keychron",
    slug: "keychron",
    description: "Custom QMK/VIA wireless mechanical keyboards and switches.",
  },
  {
    name: "Royal Kludge (RK)",
    slug: "royal-kludge",
    description: "Hot-swappable compact wireless mechanical keyboards.",
  },
  {
    name: "Wacom",
    slug: "wacom",
    description: "Intuos, One, and Cintiq pen tablets and interactive displays.",
  },
  {
    name: "XP-Pen",
    slug: "xp-pen",
    description: "Deco and Artist series drawing tablets and pen displays.",
  },
  {
    name: "JBL",
    slug: "jbl",
    description: "Desktop speakers, Quantum gaming headsets, and audio gear.",
  },
  {
    name: "Sony",
    slug: "sony",
    description: "Headphones, headsets, microphones, and desktop audio systems.",
  },
  {
    name: "Bose",
    slug: "bose",
    description: "Companion desktop speakers and noise-cancelling headphones.",
  },
  {
    name: "Creative",
    slug: "creative",
    description: "Sound Blaster sound cards, Pebble speakers, and webcams.",
  },
  {
    name: "Fifine",
    slug: "fifine",
    description: "USB/XLR streaming microphones, audio mixers, and boom arms.",
  },
  {
    name: "Maono",
    slug: "maono",
    description: "Podcasting microphones, audio interfaces, and studio headsets.",
  },
  {
    name: "Blue (Logitech)",
    slug: "blue",
    description: "Yeti and Snowball USB condenser microphones by Logitech.",
  },
  {
    name: "Artis",
    slug: "artis",
    description: "PC speakers, UPS systems, laptop adapters, and accessories.",
  },
  {
    name: "boAt",
    slug: "boat",
    description: "Headphones, soundbars, gaming headsets, and audio cables.",
  },
  {
    name: "Jabra",
    slug: "jabra",
    description: "Evolve office headsets, speakerphones, and PanaCast webcams.",
  },
  {
    name: "Poly (HP)",
    slug: "poly",
    description: "Plantronics/Poly enterprise headsets, webcams, and conference audio.",
  },
  {
    name: "SanDisk",
    slug: "sandisk",
    description: "Extreme portable SSDs, Ultra/Extreme SD cards, and USB flash drives.",
  },
  {
    name: "Transcend",
    slug: "transcend",
    description: "External rugged HDDs, SSDs, memory cards, and card readers.",
  },
  {
    name: "Anker",
    slug: "anker",
    description: "USB-C hubs, GaN chargers, docking stations, and cables.",
  },
  {
    name: "Belkin",
    slug: "belkin",
    description: "Thunderbolt/USB-C docks, surge protectors, and braided cables.",
  },
  {
    name: "Targus",
    slug: "targus",
    description: "Universal USB-C docking stations, laptop bags, and stands.",
  },
  {
    name: "UGREEN",
    slug: "ugreen",
    description: "USB-C hubs, NVMe enclosures, Ethernet adapters, and HDMI cables.",
  },
  {
    name: "Portronics",
    slug: "portronics",
    description: "USB hubs, laptop stands, power banks, and desktop accessories.",
  },
  {
    name: "Honeywell",
    slug: "honeywell",
    description: "USB hubs, HDMI/LAN cables, barcode scanners, and surge protectors.",
  },
  {
    name: "TP-Link",
    slug: "tp-link",
    description: "Archer/Deco Wi-Fi routers, mesh systems, switches, and adapters.",
  },
  {
    name: "D-Link",
    slug: "d-link",
    description: "Routers, Gigabit/PoE switches, LAN cables, and Wi-Fi adapters.",
  },
  {
    name: "Netgear",
    slug: "netgear",
    description: "Nighthawk/Orbi Wi-Fi routers, mesh systems, and managed switches.",
  },
  {
    name: "Mercusys",
    slug: "mercusys",
    description: "Affordable Wi-Fi routers, Halo mesh systems, and range extenders.",
  },
  {
    name: "Ubiquiti (UniFi)",
    slug: "ubiquiti",
    description: "UniFi access points, PoE switches, gateways, and enterprise networking.",
  },
  {
    name: "Cisco",
    slug: "cisco",
    description: "Enterprise switches, routers, firewalls, and SFP modules.",
  },
  {
    name: "Aruba",
    slug: "aruba",
    description: "Instant On access points, PoE switches, and campus networking.",
  },
  {
    name: "Tenda",
    slug: "tenda",
    description: "Wi-Fi routers, Nova mesh kits, switches, and USB Wi-Fi adapters.",
  },
  {
    name: "APC (Schneider Electric)",
    slug: "apc",
    description: "Back-UPS, Smart-UPS, surge protectors, and rack power distribution.",
  },
  {
    name: "Microtek",
    slug: "microtek",
    description: "UPS systems, inverters, voltage stabilizers, and power backup.",
  },
  {
    name: "Luminous",
    slug: "luminous",
    description: "UPS systems, inverters, batteries, and power protection.",
  },
  {
    name: "GM Modular",
    slug: "gm-modular",
    description: "Surge-protected extension boards, modular switches, and sockets.",
  },
  {
    name: "Amazon Basics",
    slug: "amazon-basics",
    description: "HDMI, USB-C, Ethernet cables, adapters, and office accessories.",
  },
  {
    name: "CableCreation",
    slug: "cablecreation",
    description: "USB-C, DisplayPort, HDMI, audio, and data extension cables.",
  },
  {
    name: "Fedus",
    slug: "fedus",
    description: "Cat6/Cat6a LAN patch cords, fiber/HDMI cables, and CCTV wiring.",
  },
];

async function ensureComputerHardwareBrands(): Promise<void> {
  const marker = await prisma.storeSetting.findUnique({
    where: { key: SEEDED_COMPUTER_BRANDS_MARKER },
  });
  if (marker) return;

  for (const b of COMPUTER_HARDWARE_BRANDS) {
    await prisma.brand.upsert({
      where: { slug: b.slug },
      update: {},
      create: {
        name: b.name,
        slug: b.slug,
        description: b.description,
        isActive: true,
      },
    });
  }

  await prisma.storeSetting.upsert({
    where: { key: SEEDED_COMPUTER_BRANDS_MARKER },
    create: { key: SEEDED_COMPUTER_BRANDS_MARKER, value: "true" },
    update: { value: "true" },
  });
  logger.info(
    { count: COMPUTER_HARDWARE_BRANDS.length },
    "Seeded computer hardware brands"
  );
}

const CLEANUP_SEO_TITLE_MARKER = "cleanup_fix_desktop_seo_title_v1";

async function fixDesktopSeoTitle(): Promise<void> {
  const marker = await prisma.storeSetting.findUnique({
    where: { key: CLEANUP_SEO_TITLE_MARKER },
  });
  if (marker) return;

  const existing = await prisma.storeSetting.findUnique({
    where: { key: "seo_default_title" },
  });
  const val =
    typeof existing?.value === "string" ? existing.value.trim().toLowerCase() : "";
  if (val === "desktop") {
    await prisma.storeSetting.update({
      where: { key: "seo_default_title" },
      data: { value: "FDealz — Computer Hardware, Electrical & Audio Components" },
    });
  }

  await prisma.storeSetting.upsert({
    where: { key: CLEANUP_SEO_TITLE_MARKER },
    create: { key: CLEANUP_SEO_TITLE_MARKER, value: "true" },
    update: { value: "true" },
  });
}

/**
 * Seeds sample rows on startup so both Admin and Customer views have realistic
 * data in every table and field to inspect and test CRUD. Each table is seeded
 * only while empty, and backfills only fill blank columns of rows this file
 * created, so existing records are never changed.
 */
export async function seedDummyTablesIfEmpty(): Promise<void> {
  const tasks: Array<[string, () => Promise<void>]> = [
    ["super_admin_name", ensureSuperAdminName],
    ["fix_desktop_seo_title", fixDesktopSeoTitle],
    ["cleanup_unpaid_ord003", cleanupUnpaidOrd003],
    ["remove_bulbs_and_capacitors_categories", removeBulbsAndCapacitorsCategories],
    ["computer_hardware_brands", ensureComputerHardwareBrands],
    ["guest_orders_to_customers", syncGuestOrdersToCustomers],
    ["computer_hardware_categories", ensureComputerHardwareCategories],
    ["computer_hardware_product_links", linkProductsToComputerHardwareCategories],
    ["recommended_product_attributes", ensureRecommendedProductAttributes],
    ["customer_profiles", ensureDummyCustomerProfile],
    ["addresses", ensureDummyAddresses],
    ["product_details", ensureDummyProductDetails],
    ["product_attribute_values", ensureDummyAttributeValues],
    ["inventory", ensureDummyInventory],
    ["banners", ensureDummyBanners],
    ["coupons", ensureDummyCoupons],
    ["cart_wishlist_comparison", ensureDummyCartWishlistComparison],
    ["orders", ensureDummyOrders],
    ["legacy_shipment_and_return", backfillLegacyShipmentAndReturn],
    ["reviews", ensureDummyReviews],
    ["contact_messages", ensureDummyContactMessages],
    ["notifications", ensureDummyNotifications],
    ["super_capacitors", ensureDummySuperCapacitors],
    ["admin_activity_logs", ensureDummyAdminActivityLogs],
  ];

  for (const [name, task] of tasks) {
    try {
      await task();
    } catch (err) {
      logger.warn({ err, table: name }, "Skipped startup dummy seed for table");
    }
  }
}
