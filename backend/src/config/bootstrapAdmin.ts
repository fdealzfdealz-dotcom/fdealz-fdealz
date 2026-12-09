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
  const galleryImages = [
    { url: "/images/products/banana-plug/1.jpg", altText: "fdealz 1 Pair (1 Black + 1 Red) 24K Gold-Plated Banana Audio Connector Plugs", isPrimary: true, sortOrder: 1 },
    { url: "/images/products/banana-plug/2.jpg", altText: "Color coded black and red rings for polarity identification on AVR terminals", isPrimary: false, sortOrder: 2 },
    { url: "/images/products/banana-plug/3.jpg", altText: "Brass body construction and 24K gold-plated corrosion resistant connectors", isPrimary: false, sortOrder: 3 },
    { url: "/images/products/banana-plug/4.png", altText: "Open screw disassembled plug with red polarity ring", isPrimary: false, sortOrder: 4 },
    { url: "/images/products/banana-plug/5.png", altText: "Product dimensions 38mm length by 9mm width", isPrimary: false, sortOrder: 5 },
    { url: "/images/products/banana-plug/6.jpg", altText: "Open screw disassembled plug with black polarity ring", isPrimary: false, sortOrder: 6 },
    { url: "/images/products/banana-plug/7.jpg", altText: "Dual angled pair close-up of knurled gold-plated banana plugs", isPrimary: false, sortOrder: 7 },
    { url: "/images/products/banana-plug/8.png", altText: "Single gold-plated banana plug studio view", isPrimary: false, sortOrder: 8 },
    { url: "/images/products/banana-plug/9.png", altText: "Internal threaded open-screw chamber view", isPrimary: false, sortOrder: 9 },
  ];

  const electronicsCat = await prisma.category.upsert({
    where: { slug: "electronics" },
    update: { name: "Electronics", isActive: true },
    create: {
      name: "Electronics",
      slug: "electronics",
      description: "Electrical and consumer electronics",
      isActive: true,
      sortOrder: 1,
    },
  });

  const homeAudioCat = await prisma.category.upsert({
    where: { slug: "home-audio" },
    update: { name: "Home Audio", parentId: electronicsCat.id, isActive: true },
    create: {
      name: "Home Audio",
      slug: "home-audio",
      parentId: electronicsCat.id,
      description: "Home theater systems, amplifiers, and audio gear",
      isActive: true,
      sortOrder: 1,
    },
  });

  const audioAccessoriesCat = await prisma.category.upsert({
    where: { slug: "home-audio-accessories" },
    update: { name: "Accessories", parentId: homeAudioCat.id, isActive: true },
    create: {
      name: "Accessories",
      slug: "home-audio-accessories",
      parentId: homeAudioCat.id,
      description: "Home audio wiring and mounting accessories",
      isActive: true,
      sortOrder: 1,
    },
  });

  const speakerPartsCat = await prisma.category.upsert({
    where: { slug: "speaker-parts-components" },
    update: { name: "Speaker Parts & Components", parentId: audioAccessoriesCat.id, isActive: true },
    create: {
      name: "Speaker Parts & Components",
      slug: "speaker-parts-components",
      parentId: audioAccessoriesCat.id,
      description: "Speaker terminals, binding posts, and audio components",
      isActive: true,
      sortOrder: 1,
    },
  });

  const connectorsCat = await prisma.category.upsert({
    where: { slug: "connectors" },
    update: { name: "Connectors", parentId: speakerPartsCat.id, isActive: true },
    create: {
      name: "Connectors",
      slug: "connectors",
      parentId: speakerPartsCat.id,
      description: "Banana plugs, spade connectors, and audio terminals",
      isActive: true,
      sortOrder: 1,
    },
  });

  const bananaPackVariants = [
    {
      sku: "FDZ-BNP-1PR-BR-STD",
      name: "1 Pair / 2 Pieces [ 1 Black + 1 Red ]",
      price: "285.00",
      compareAtPrice: "599.00",
      isDefault: true,
      options: { packSize: "1 Pair (2 Pieces)", colors: "1 Black + 1 Red", plating: "24K Gold" },
    },
    {
      sku: "FDZ-BNP-2PR-BR",
      name: "2 Pair / 4 Pieces [ 2 Black + 2 Red ]",
      price: "465.00",
      compareAtPrice: "999.00",
      isDefault: false,
      options: { packSize: "2 Pair (4 Pieces)", colors: "2 Black + 2 Red", plating: "24K Gold" },
    },
    {
      sku: "FDZ-BNP-4PR-BR",
      name: "4 Pair / 8 Pieces [ 4 Black + 4 Red ]",
      price: "849.00",
      compareAtPrice: "1699.00",
      isDefault: false,
      options: { packSize: "4 Pair (8 Pieces)", colors: "4 Black + 4 Red", plating: "24K Gold" },
    },
    {
      sku: "FDZ-BNP-6PR-BR",
      name: "6 Pair / 12 Pieces [ 6 Black + 6 Red ]",
      price: "1199.00",
      compareAtPrice: "2299.00",
      isDefault: false,
      options: { packSize: "6 Pair (12 Pieces)", colors: "6 Black + 6 Red", plating: "24K Gold" },
    },
    {
      sku: "FDZ-BNP-12PR-BR",
      name: "12 Pair / 24 Pieces [ 12 Black + 12 Red ]",
      price: "2222.00",
      compareAtPrice: "3900.00",
      isDefault: false,
      options: { packSize: "12 Pair (24 Pieces)", colors: "12 Black + 12 Red", plating: "24K Gold" },
    },
    {
      sku: "FDZ-BNP-16PR-BR",
      name: "16 Pair / 32 Pieces [ 16 Black + 16 Red ]",
      price: "2799.00",
      compareAtPrice: "4599.00",
      isDefault: false,
      options: { packSize: "16 Pair (32 Pieces)", colors: "16 Black + 16 Red", plating: "24K Gold" },
    },
    {
      sku: "FDZ-BNP-24PR-BR",
      name: "24 Pair / 48 Pieces [ 24 Black + 24 Red ]",
      price: "3999.00",
      compareAtPrice: "6899.00",
      isDefault: false,
      options: { packSize: "24 Pair (48 Pieces)", colors: "24 Black + 24 Red", plating: "24K Gold" },
    },
  ];

  const existingProduct = await prisma.product.findUnique({
    where: { slug: "fdealz-banana-audio-connector-plug-1-pair-black-red" },
  });
  if (existingProduct) {
    await prisma.product.update({
      where: { id: existingProduct.id },
      data: {
        basePrice: "285.00",
        compareAtPrice: "599.00",
        discountPercent: "52.00",
      },
    });
    for (const v of bananaPackVariants) {
      const upsertedVariant = await prisma.productVariant.upsert({
        where: { sku: v.sku },
        update: {
          name: v.name,
          price: v.price,
          compareAtPrice: v.compareAtPrice,
          isDefault: v.isDefault,
          isActive: true,
          options: v.options,
        },
        create: {
          productId: existingProduct.id,
          sku: v.sku,
          name: v.name,
          price: v.price,
          compareAtPrice: v.compareAtPrice,
          isDefault: v.isDefault,
          isActive: true,
          options: v.options,
        },
      });
      const inv = await prisma.inventory.findUnique({ where: { variantId: upsertedVariant.id } });
      if (!inv) {
        await prisma.inventory.create({
          data: {
            variantId: upsertedVariant.id,
            quantityOnHand: 100,
            quantityReserved: 0,
            reorderLevel: 15,
            warehouseLocation: "WH-A2",
          },
        });
      }
    }
    await prisma.productCategory.upsert({
      where: {
        productId_categoryId: {
          productId: existingProduct.id,
          categoryId: connectorsCat.id,
        },
      },
      update: { isPrimary: true, sortOrder: 1 },
      create: {
        productId: existingProduct.id,
        categoryId: connectorsCat.id,
        isPrimary: true,
        sortOrder: 1,
      },
    });
    const imgCount = await prisma.productImage.count({
      where: { productId: existingProduct.id },
    });
    if (imgCount < 9) {
      await prisma.productImage.deleteMany({
        where: { productId: existingProduct.id },
      });
      await prisma.productImage.createMany({
        data: galleryImages.map((img) => ({ ...img, productId: existingProduct.id })),
      });
    }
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
      basePrice: "285.00",
      compareAtPrice: "599.00",
      discountPercent: "52.00",
      taxRate: "18.00",
      status: "ACTIVE",
      isFeatured: true,
      weightKg: "0.050",
      metaTitle: "fdealz® Banana Audio Connector Plug (1 Pair - Black & Red) | 24K Gold-Plated",
      metaDescription:
        "Buy fdealz® 1 Pair (1 Black + 1 Red) Open Screw Type 24K Gold-Plated Banana Audio Connector Plugs for speaker wire and home theater setups.",
      categories: {
        create: [
          { categoryId: connectorsCat.id, isPrimary: true, sortOrder: 1 },
          { categoryId: audioCat.id, isPrimary: false, sortOrder: 2 },
          { categoryId: cablesCat.id, isPrimary: false, sortOrder: 3 },
        ],
      },
      images: {
        create: galleryImages,
      },
      specifications: {
        create: [
          { label: "Connector Type", value: "4mm Open Screw Banana Plug", groupName: "General", sortOrder: 1 },
          { label: "Body Material", value: "Brass Body Construction (Corrosion Resistant)", groupName: "Construction", sortOrder: 2 },
          { label: "Plating", value: "24K Gold-Plated Connectors", groupName: "Construction", sortOrder: 3 },
          { label: "Dimensions", value: "38mm (1.50\") × 9mm (0.35\")", groupName: "Dimensions", sortOrder: 4 },
          { label: "Pack Contents", value: "1 Pair / 2 Pieces (1 Black + 1 Red)", groupName: "General", sortOrder: 5 },
          { label: "Wire Gauge Compatibility", value: "12 to 18 AWG Speaker Wire", groupName: "Compatibility", sortOrder: 6 },
          { label: "Termination Method", value: "Solderless Dual Open-Screw Clamp", groupName: "Installation", sortOrder: 7 },
          { label: "Application", value: "Speaker Wire, Home Theater, AV Receivers & Amplifiers", groupName: "Compatibility", sortOrder: 8 },
        ],
      },
      variants: {
        create: bananaPackVariants.map((v) => ({
          sku: v.sku,
          name: v.name,
          price: v.price,
          compareAtPrice: v.compareAtPrice,
          isDefault: v.isDefault,
          isActive: true,
          options: v.options,
          inventory: {
            create: {
              quantityOnHand: 100,
              quantityReserved: 0,
              reorderLevel: 15,
              warehouseLocation: "WH-A2",
            },
          },
        })),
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
