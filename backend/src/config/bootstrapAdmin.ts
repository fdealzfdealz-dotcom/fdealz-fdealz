import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

/**
 * Ensures the SUPER_ADMIN role, core permissions, and initial admin user exist
 * when ADMIN_EMAIL and ADMIN_PASSWORD are provided in environment variables.
 */
export async function bootstrapAdminUser(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (!email || !password) {
    return;
  }

  const superAdmin = await prisma.role.upsert({
    where: { name: "SUPER_ADMIN" },
    update: {},
    create: {
      name: "SUPER_ADMIN",
      description: "Full system access",
      isSystem: true,
    },
  });

  const permissions = [
    { code: "catalog:read", module: "catalog", description: "View catalog" },
    { code: "catalog:write", module: "catalog", description: "Manage catalog" },
    { code: "inventory:read", module: "inventory", description: "View inventory" },
    { code: "inventory:write", module: "inventory", description: "Manage inventory" },
    { code: "orders:read", module: "orders", description: "View orders" },
    { code: "orders:write", module: "orders", description: "Manage orders" },
    { code: "customers:read", module: "customers", description: "View customers" },
    { code: "marketing:write", module: "marketing", description: "Manage promotions & CMS" },
    { code: "users:read", module: "users", description: "View users" },
    { code: "users:write", module: "users", description: "Manage users" },
    { code: "settings:write", module: "settings", description: "Manage store settings" },
  ];

  for (const perm of permissions) {
    const record = await prisma.permission.upsert({
      where: { code: perm.code },
      update: {},
      create: perm,
    });
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: superAdmin.id,
          permissionId: record.id,
        },
      },
      update: {},
      create: {
        roleId: superAdmin.id,
        permissionId: record.id,
      },
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      isActive: true,
      emailVerified: true,
    },
    create: {
      email,
      passwordHash,
      firstName: "Store",
      lastName: "Admin",
      isActive: true,
      emailVerified: true,
    },
  });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: user.id,
        roleId: superAdmin.id,
      },
    },
    update: {},
    create: {
      userId: user.id,
      roleId: superAdmin.id,
    },
  });

  console.log(`[bootstrap] Admin account ensured for ${email}`);
}

/**
 * Ensures core categories, fdealz brand, and initial products exist if the catalog is empty.
 */
export async function bootstrapInitialCatalog(): Promise<void> {
  const existingProduct = await prisma.product.findUnique({
    where: { slug: "fdealz-banana-audio-connector-plug-1-pair-black-red" },
  });
  if (existingProduct) {
    await prisma.productImage.updateMany({
      where: {
        productId: existingProduct.id,
        url: "/images/products/fdealz-banana-plug-pair.svg",
      },
      data: {
        url: "/images/products/fdealz-banana-plug-pair.png",
      },
    });
    return;
  }

  const cablesCat = await prisma.category.upsert({
    where: { slug: "cables-wires" },
    update: {},
    create: {
      name: "Cables & Wires",
      slug: "cables-wires",
      description: "Electrical and audio cabling solutions",
      isActive: true,
      sortOrder: 1,
    },
  });

  const audioCat = await prisma.category.upsert({
    where: { slug: "audio-cables" },
    update: {},
    create: {
      name: "Audio Connectors & Cables",
      slug: "audio-cables",
      parentId: cablesCat.id,
      description: "Banana plugs, speaker wire, and home theater audio connectors",
      isActive: true,
      sortOrder: 1,
    },
  });

  const brand = await prisma.brand.upsert({
    where: { slug: "fdealz" },
    update: {},
    create: {
      name: "fdealz",
      slug: "fdealz",
      description: "Precision electrical & home theater audio connectors and accessories",
      isActive: true,
    },
  });

  const prod = await prisma.product.create({
    data: {
      name: "fdealz® 1 Pair (2 Pieces: 1 Black + 1 Red) Banana Audio Connector Plug — Open Screw Type, 24K Gold-Plated",
      slug: "fdealz-banana-audio-connector-plug-1-pair-black-red",
      sku: "FDZ-BNP-1PR-BR",
      modelNumber: "B0BXNT22PK",
      partNumber: "FDZ-BNP-24K-1PR",
      shortDescription:
        "24K gold-plated 4mm open-screw banana audio connector plugs (1 Black + 1 Red) for 12–18 AWG speaker wire and home theater systems.",
      description:
        "fdealz® 1 Pair (2 Pieces: 1 Black + 1 Red) Open Screw Type Banana Audio Connector Plugs designed for clean, solderless speaker wire termination in home theater systems, AV receivers, and amplifiers.\n\n• 24K Gold-Plated 4mm Connectors: Corrosion-resistant plating ensures minimal signal loss and high-fidelity audio transfer.\n• Open-Screw Solderless Locking: Dual screw terminals firmly clamp 12 to 18 AWG bare speaker wire or spades.\n• Color-Coded Polarity: 1 Black + 1 Red sleeve for quick, mistake-free positive/negative channel identification.",
      brandId: brand.id,
      basePrice: "299.00",
      compareAtPrice: "599.00",
      discountPercent: "50.00",
      taxRate: "18.00",
      status: "ACTIVE",
      isFeatured: true,
      weightKg: "0.050",
      metaTitle: "fdealz® Banana Audio Connector Plug (1 Pair - Black & Red) | 24K Gold-Plated",
      metaDescription:
        "Buy fdealz® 1 Pair (1 Black + 1 Red) Open Screw Type 24K Gold-Plated Banana Audio Connector Plugs for speaker wire and home theater setups.",
      categories: {
        create: [
          { categoryId: audioCat.id, isPrimary: true, sortOrder: 1 },
          { categoryId: cablesCat.id, isPrimary: false, sortOrder: 2 },
        ],
      },
      images: {
        create: [
          {
            url: "/images/products/fdealz-banana-plug-pair.png",
            altText: "fdealz 1 Pair (1 Black + 1 Red) 24K Gold-Plated Open Screw Banana Audio Connector Plugs",
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
      specifications: {
        create: [
          { label: "Connector Type", value: "4mm Open Screw Banana Plug", groupName: "General", sortOrder: 1 },
          { label: "Plating", value: "24K Gold-Plated", groupName: "Construction", sortOrder: 2 },
          { label: "Pack Contents", value: "1 Pair / 2 Pieces (1 Black + 1 Red)", groupName: "General", sortOrder: 3 },
          { label: "Wire Gauge Compatibility", value: "12 to 18 AWG Speaker Wire", groupName: "Compatibility", sortOrder: 4 },
          { label: "Termination Method", value: "Solderless Dual Open-Screw Clamp", groupName: "Installation", sortOrder: 5 },
          { label: "Application", value: "Speaker Wire, Home Theater, AV Receivers & Amplifiers", groupName: "Compatibility", sortOrder: 6 },
        ],
      },
      variants: {
        create: [
          {
            sku: "FDZ-BNP-1PR-BR-STD",
            name: "1 Pair (1 Black + 1 Red)",
            price: "299.00",
            compareAtPrice: "599.00",
            isDefault: true,
            isActive: true,
            options: { packSize: "1 Pair (2 Pieces)", colors: "1 Black + 1 Red", plating: "24K Gold" },
            inventory: {
              create: {
                quantityOnHand: 100,
                quantityReserved: 0,
                reorderLevel: 15,
                warehouseLocation: "WH-A2",
              },
            },
          },
        ],
      },
      warranty: {
        create: {
          durationMonths: 12,
          warrantyType: "Manufacturer Replacement Warranty",
          coverageDetails: "Covers manufacturing defects and plating/terminal faults.",
        },
      },
    },
  });

  console.log(`[bootstrap] Initialized fdealz Banana Audio Connector Plug (${prod.sku})`);
}
