import { logger } from "./logger";
import { prisma } from "./prisma";

const SAMPLE_REVIEWS = [
  {
    email: "review+ramesh@fdealz.local",
    firstName: "Ramesh",
    lastName: "Kumar",
    rating: 5,
    title: "Solid build & clean finish",
    comment:
      "Works flawlessly with my audio setup. Tight fit, zero signal loss, and arrived quickly with a proper GST invoice.",
  },
  {
    email: "review+priya@fdealz.local",
    firstName: "Priya",
    lastName: "Sharma",
    rating: 5,
    title: "Genuine quality, worth the price",
    comment:
      "Using this for our workshop and studio wiring. Conductivity and insulation quality are reliable, and packaging was neat.",
  },
  {
    email: "review+karthik@fdealz.local",
    firstName: "Karthik",
    lastName: "Reddy",
    rating: 4,
    title: "Good industrial-grade component",
    comment:
      "Sturdy construction and accurate specs. Great value for electricians, contractors, and regular installation work.",
  },
];

async function ensureDummyReviews(): Promise<void> {
  if ((await prisma.review.count()) > 0) return;

  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    take: 3,
    select: { id: true },
  });
  if (products.length === 0) return;

  for (let i = 0; i < SAMPLE_REVIEWS.length; i++) {
    const sample = SAMPLE_REVIEWS[i];
    const product = products[i % products.length];
    const reviewer = await prisma.user.upsert({
      where: { email: sample.email },
      update: {},
      create: {
        email: sample.email,
        passwordHash: "admin-seeded-review",
        firstName: sample.firstName,
        lastName: sample.lastName,
        isActive: false,
        emailVerified: true,
      },
      select: { id: true },
    });

    await prisma.review.upsert({
      where: {
        productId_userId: {
          productId: product.id,
          userId: reviewer.id,
        },
      },
      update: {},
      create: {
        productId: product.id,
        userId: reviewer.id,
        rating: sample.rating,
        title: sample.title,
        comment: sample.comment,
        isVerifiedPurchase: true,
        status: "APPROVED",
      },
    });
  }
  logger.info("Seeded 3 sample approved reviews into database");
}

async function ensureDummyBanners(): Promise<void> {
  if ((await prisma.banner.count()) > 0) return;

  await prisma.banner.createMany({
    data: [
      {
        title: "Pro Electrical & Cabling Deals",
        subtitle: "Certified copper wires, switchgear & testing tools with GST invoice.",
        imageUrl: "/images/hero/electrical-tools.webp",
        linkUrl: "/products",
        placement: "PROMO",
        sortOrder: 0,
        isActive: true,
      },
      {
        title: "24K Gold-Plated Audio Connectors",
        subtitle: "Studio-grade banana plugs, XLR cables & stereo splitters in stock.",
        imageUrl: "/images/hero/copper-cables.webp",
        linkUrl: "/categories",
        placement: "PROMO",
        sortOrder: 1,
        isActive: true,
      },
    ],
  });
  logger.info("Seeded sample promotional banners into database");
}

async function ensureDummyCoupons(): Promise<void> {
  if ((await prisma.coupon.count()) > 0) return;

  const now = new Date();
  const nextYear = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

  await prisma.coupon.createMany({
    data: [
      {
        code: "WEL10",
        description: "10% off on your order above ₹299",
        discountType: "PERCENTAGE",
        discountValue: "10",
        minOrderAmount: "299",
        maxDiscountAmount: "500",
        startsAt: now,
        expiresAt: nextYear,
        isActive: true,
        isPublic: true,
      },
      {
        code: "FDEALZ50",
        description: "Flat ₹50 off on orders above ₹499",
        discountType: "FIXED_AMOUNT",
        discountValue: "50",
        minOrderAmount: "499",
        startsAt: now,
        expiresAt: nextYear,
        isActive: true,
        isPublic: true,
      },
    ],
  });
  logger.info("Seeded sample coupons into database");
}

async function ensureDummyContactMessages(): Promise<void> {
  if ((await prisma.contactMessage.count()) > 0) return;

  await prisma.contactMessage.createMany({
    data: [
      {
        name: "Arjun Verma",
        email: "arjun.verma@example.com",
        phone: "+919876543210",
        subject: "Bulk / B2B Quote",
        message:
          "Looking for bulk pricing on 200m copper speaker cables and 50 banana plug pairs with GST invoice.",
        isHandled: false,
      },
      {
        name: "Meera Nair",
        email: "meera.nair@example.com",
        phone: "+919812345678",
        subject: "General Inquiry",
        message:
          "Do you dispatch electrical switchgear orders to Kochi with same-week delivery?",
        isHandled: false,
      },
    ],
  });
  logger.info("Seeded sample contact messages into database");
}

async function ensureDummyNotifications(): Promise<void> {
  if ((await prisma.notification.count()) > 0) return;

  const customer = await prisma.user.findFirst({
    where: {
      isActive: true,
      roles: { none: { role: { name: "SUPER_ADMIN" } } },
    },
    select: { id: true },
  });
  if (!customer) return;

  await prisma.notification.createMany({
    data: [
      {
        userId: customer.id,
        type: "WELCOME",
        title: "Welcome to FDealz",
        message:
          "Explore genuine electrical components and audio gear with GST-compliant invoices.",
        isRead: false,
      },
      {
        userId: customer.id,
        type: "PROMO",
        title: "Use code WEL10 for 10% off",
        message: "Apply WEL10 at checkout on orders above ₹299.",
        isRead: false,
      },
    ],
  });
  logger.info("Seeded sample notifications into database");
}

async function ensureDummyShipmentAndReturn(): Promise<void> {
  const sampleOrder = await prisma.order.findFirst({
    orderBy: { createdAt: "desc" },
    include: { items: { take: 1 } },
  });
  if (!sampleOrder) return;

  if ((await prisma.shipment.count()) === 0) {
    await prisma.shipment.create({
      data: {
        orderId: sampleOrder.id,
        carrier: "Delhivery",
        trackingNumber: `DLV-${sampleOrder.orderNumber}`,
        status: "IN_TRANSIT",
        shippedAt: new Date(),
        trackingEvents: {
          create: {
            status: "IN_TRANSIT",
            location: "Hyderabad Hub",
            description: "Package dispatched from fulfillment center",
            occurredAt: new Date(),
          },
        },
      },
    });
    logger.info("Seeded sample shipment into database");
  }

  if (
    (await prisma.returnRequest.count()) === 0 &&
    sampleOrder.userId &&
    sampleOrder.items[0]
  ) {
    await prisma.returnRequest.create({
      data: {
        returnNumber: `RET-${sampleOrder.orderNumber}`,
        orderId: sampleOrder.id,
        userId: sampleOrder.userId,
        status: "REQUESTED",
        reason: "Requested exchange for alternate variant length",
        items: {
          create: {
            orderItemId: sampleOrder.items[0].id,
            quantity: 1,
            condition: "Unopened",
            reason: "Alternate length required",
          },
        },
      },
    });
    logger.info("Seeded sample return request into database");
  }
}

async function ensureDummyProductDetails(): Promise<void> {
  const firstProduct = await prisma.product.findFirst({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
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
          value: "12 AWG – 18 AWG",
          sortOrder: 2,
        },
      ],
    });
    logger.info("Seeded sample product specifications into database");
  }

  if ((await prisma.productWarranty.count()) === 0) {
    await prisma.productWarranty.create({
      data: {
        productId: firstProduct.id,
        durationMonths: 12,
        warrantyType: "Manufacturer Replacement Warranty",
        coverageDetails:
          "Covers manufacturing defects and connector plating integrity for 12 months.",
      },
    });
    logger.info("Seeded sample product warranty into database");
  }
}

async function ensureDummyAddresses(): Promise<void> {
  if ((await prisma.address.count()) > 0) return;

  const customer =
    (await prisma.user.findFirst({
      where: {
        isActive: true,
        roles: { none: { role: { name: "SUPER_ADMIN" } } },
      },
      select: { id: true, firstName: true, lastName: true, phone: true },
    })) ??
    (await prisma.user.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      select: { id: true, firstName: true, lastName: true, phone: true },
    }));
  if (!customer) return;

  await prisma.address.create({
    data: {
      userId: customer.id,
      label: "Home",
      fullName:
        [customer.firstName, customer.lastName].filter(Boolean).join(" ") ||
        "Customer",
      phone: customer.phone || "+919876543210",
      addressLine1: "Plot 42, Madhapur Main Road",
      addressLine2: "Near HITEC City Metro",
      city: "Hyderabad",
      state: "Telangana",
      postalCode: "500081",
      country: "IN",
      isDefault: true,
    },
  });
  logger.info("Seeded sample customer address into database");
}

async function ensureDummySuperCapacitors(): Promise<void> {
  if ((await prisma.superCapacitor.count()) > 0) return;

  await prisma.superCapacitor.createMany({
    data: [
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
        isActive: true,
      },
    ],
  });
  logger.info("Seeded sample super capacitors into database");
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

/**
 * Seeds lightweight sample rows into empty tables on startup so both Admin and
 * Customer views have realistic data to inspect and test CRUD without affecting
 * any existing records.
 */
export async function seedDummyTablesIfEmpty(): Promise<void> {
  const tasks: Array<[string, () => Promise<void>]> = [
    ["super_admin_name", ensureSuperAdminName],
    ["reviews", ensureDummyReviews],
    ["banners", ensureDummyBanners],
    ["coupons", ensureDummyCoupons],
    ["contact_messages", ensureDummyContactMessages],
    ["notifications", ensureDummyNotifications],
    ["shipments_and_returns", ensureDummyShipmentAndReturn],
    ["product_details", ensureDummyProductDetails],
    ["addresses", ensureDummyAddresses],
    ["super_capacitors", ensureDummySuperCapacitors],
  ];

  for (const [name, task] of tasks) {
    try {
      await task();
    } catch (err) {
      logger.warn({ err, table: name }, "Skipped startup dummy seed for table");
    }
  }
}
