import {
  AttributeInputType,
  InventoryMovementType,
  PrismaClient,
  ProductStatus,
} from "@prisma/client";

const prisma = new PrismaClient();

async function seedRolesAndPermissions() {
  const roles = [
    { name: "SUPER_ADMIN", description: "Full system access", isSystem: true },
    { name: "PRODUCT_MANAGER", description: "Manage products and specifications", isSystem: true },
    { name: "CATEGORY_MANAGER", description: "Manage categories and attributes", isSystem: true },
    { name: "INVENTORY_MANAGER", description: "Manage stock and warehouse movements", isSystem: true },
    { name: "ORDER_MANAGER", description: "Manage orders, shipments, and returns", isSystem: true },
    { name: "CUSTOMER_SUPPORT", description: "Support customers, orders, and returns", isSystem: true },
    { name: "MARKETING_MANAGER", description: "Manage banners, coupons, and CMS pages", isSystem: true },
    { name: "CUSTOMER", description: "Standard customer access", isSystem: true },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: role,
    });
  }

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
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: { module: perm.module, description: perm.description },
      create: perm,
    });
  }

  const superAdmin = await prisma.role.findUnique({ where: { name: "SUPER_ADMIN" } });
  const allPerms = await prisma.permission.findMany();

  if (superAdmin) {
    for (const perm of allPerms) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: superAdmin.id,
            permissionId: perm.id,
          },
        },
        update: {},
        create: {
          roleId: superAdmin.id,
          permissionId: perm.id,
        },
      });
    }
  }
}

async function seedStoreSettings() {
  const settings = [
    {
      key: "store_name",
      value: { value: "Electrical Ecommerce" },
      group: "general",
      description: "Public storefront name",
    },
    {
      key: "default_currency",
      value: { code: "INR", symbol: "₹" },
      group: "localization",
      description: "Default store currency",
    },
  ];

  for (const setting of settings) {
    await prisma.storeSetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value, description: setting.description },
      create: setting,
    });
  }
}

async function seedCategoriesAndAttributes() {
  // Root categories
  const electricalRoot = await prisma.category.upsert({
    where: { slug: "electrical-and-audio" },
    update: {},
    create: {
      name: "Electrical & Audio",
      slug: "electrical-and-audio",
      description: "Electrical components, cables, and audio equipment",
      isActive: true,
      sortOrder: 1,
      metaTitle: "Electrical & Audio Equipment",
      metaDescription: "Browse electrical components, cables, and audio gear.",
    },
  });

  // Child level 1
  const cablesCat = await prisma.category.upsert({
    where: { slug: "cables" },
    update: {},
    create: {
      name: "Cables",
      slug: "cables",
      description: "Power, signal, and audio cables",
      parentId: electricalRoot.id,
      isActive: true,
      sortOrder: 1,
      metaTitle: "Electrical & Audio Cables",
      metaDescription: "High-conductivity electrical and audio cables.",
    },
  });

  const speakersCat = await prisma.category.upsert({
    where: { slug: "speakers" },
    update: {},
    create: {
      name: "Speakers",
      slug: "speakers",
      description: "Wired and wireless speakers",
      parentId: electricalRoot.id,
      isActive: true,
      sortOrder: 2,
      metaTitle: "Speakers & Audio Systems",
      metaDescription: "Studio, home, and portable speakers.",
    },
  });

  // Child level 2 (arbitrary nesting)
  const audioCablesCat = await prisma.category.upsert({
    where: { slug: "audio-cables" },
    update: {},
    create: {
      name: "Audio Cables",
      slug: "audio-cables",
      description: "AUX, XLR, and RCA audio interconnect cables",
      parentId: cablesCat.id,
      isActive: true,
      sortOrder: 1,
      metaTitle: "Audio Cables",
      metaDescription: "Shielded audio cables for speakers and amplifiers.",
    },
  });

  // Cable attributes
  const cableAttributes: Array<{
    name: string;
    code: string;
    inputType: AttributeInputType;
    unit?: string;
    options?: string[];
  }> = [
    {
      name: "Connector Type",
      code: "connector_type",
      inputType: AttributeInputType.SELECT,
      options: ["3.5mm AUX", "XLR", "RCA", "USB-C"],
    },
    {
      name: "Cable Length",
      code: "cable_length",
      inputType: AttributeInputType.MEASUREMENT,
      unit: "m",
    },
    {
      name: "Wire Material",
      code: "wire_material",
      inputType: AttributeInputType.SELECT,
      options: ["Oxygen-Free Copper", "Tinned Copper", "PVC"],
    },
    {
      name: "Cable Type",
      code: "cable_type",
      inputType: AttributeInputType.SELECT,
      options: ["Coaxial", "Twisted Pair", "Shielded Audio"],
    },
  ];

  for (let i = 0; i < cableAttributes.length; i++) {
    const attrDef = cableAttributes[i];
    const attr = await prisma.categoryAttribute.upsert({
      where: { code: attrDef.code },
      update: {
        name: attrDef.name,
        inputType: attrDef.inputType,
        unit: attrDef.unit,
        sortOrder: i + 1,
      },
      create: {
        name: attrDef.name,
        code: attrDef.code,
        inputType: attrDef.inputType,
        unit: attrDef.unit,
        isFilterable: true,
        isComparable: true,
        sortOrder: i + 1,
      },
    });

    await prisma.categoryAttributeCategory.upsert({
      where: {
        attributeId_categoryId: {
          attributeId: attr.id,
          categoryId: cablesCat.id,
        },
      },
      update: {},
      create: {
        attributeId: attr.id,
        categoryId: cablesCat.id,
      },
    });

    if (attrDef.options) {
      for (let j = 0; j < attrDef.options.length; j++) {
        const label = attrDef.options[j];
        const value = label.toLowerCase().replace(/[^a-z0-9]+/g, "_");
        await prisma.categoryAttributeOption.upsert({
          where: {
            attributeId_value: {
              attributeId: attr.id,
              value,
            },
          },
          update: { label, sortOrder: j + 1 },
          create: {
            attributeId: attr.id,
            label,
            value,
            sortOrder: j + 1,
          },
        });
      }
    }
  }

  // Speaker attributes
  const speakerAttributes: Array<{
    name: string;
    code: string;
    inputType: AttributeInputType;
    unit?: string;
    options?: string[];
  }> = [
    {
      name: "Output Power",
      code: "output_power",
      inputType: AttributeInputType.MEASUREMENT,
      unit: "W",
    },
    {
      name: "Connectivity",
      code: "connectivity",
      inputType: AttributeInputType.MULTI_SELECT,
      options: ["Bluetooth", "AUX", "Optical", "Wi-Fi"],
    },
    {
      name: "Frequency Response",
      code: "frequency_response",
      inputType: AttributeInputType.TEXT,
      unit: "Hz",
    },
    {
      name: "Impedance",
      code: "impedance",
      inputType: AttributeInputType.MEASUREMENT,
      unit: "Ohm",
    },
  ];

  for (let i = 0; i < speakerAttributes.length; i++) {
    const attrDef = speakerAttributes[i];
    const attr = await prisma.categoryAttribute.upsert({
      where: { code: attrDef.code },
      update: {
        name: attrDef.name,
        inputType: attrDef.inputType,
        unit: attrDef.unit,
        sortOrder: i + 1,
      },
      create: {
        name: attrDef.name,
        code: attrDef.code,
        inputType: attrDef.inputType,
        unit: attrDef.unit,
        isFilterable: true,
        isComparable: true,
        sortOrder: i + 1,
      },
    });

    await prisma.categoryAttributeCategory.upsert({
      where: {
        attributeId_categoryId: {
          attributeId: attr.id,
          categoryId: speakersCat.id,
        },
      },
      update: {},
      create: {
        attributeId: attr.id,
        categoryId: speakersCat.id,
      },
    });

    if (attrDef.options) {
      for (let j = 0; j < attrDef.options.length; j++) {
        const label = attrDef.options[j];
        const value = label.toLowerCase().replace(/[^a-z0-9]+/g, "_");
        await prisma.categoryAttributeOption.upsert({
          where: {
            attributeId_value: {
              attributeId: attr.id,
              value,
            },
          },
          update: { label, sortOrder: j + 1 },
          create: {
            attributeId: attr.id,
            label,
            value,
            sortOrder: j + 1,
          },
        });
      }
    }
  }

  return { cablesCat, audioCablesCat, speakersCat };
}

async function seedSampleCatalog(categories: {
  cablesCat: { id: string };
  audioCablesCat: { id: string };
}) {
  const { audioCablesCat } = categories;
  const brand = await prisma.brand.upsert({
    where: { slug: "polycab" },
    update: {},
    create: {
      name: "Polycab",
      slug: "polycab",
      description: "Electrical wires, cables, and accessories",
      isActive: true,
    },
  });

  const product = await prisma.product.upsert({
    where: { slug: "braided-ofc-aux-audio-cable-2m" },
    update: {},
    create: {
      name: "Braided OFC 3.5mm AUX Audio Cable",
      slug: "braided-ofc-aux-audio-cable-2m",
      sku: "ELEC-CBL-AUX-001",
      shortDescription: "Gold-plated 3.5mm stereo audio cable with braided jacket",
      description:
        "Shielded oxygen-free copper audio interconnect cable designed for low-noise signal transfer.",
      brandId: brand.id,
      basePrice: "499.00",
      compareAtPrice: "699.00",
      taxRate: "18.00",
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      weightKg: "0.120",
      metaTitle: "Braided OFC 3.5mm AUX Audio Cable",
      metaDescription: "2m braided oxygen-free copper 3.5mm AUX cable.",
    },
  });

  // Assign product to multiple categories
  await prisma.productCategory.upsert({
    where: {
      productId_categoryId: {
        productId: product.id,
        categoryId: audioCablesCat.id,
      },
    },
    update: { isPrimary: true },
    create: {
      productId: product.id,
      categoryId: audioCablesCat.id,
      isPrimary: true,
      sortOrder: 1,
    },
  });

  await prisma.productCategory.upsert({
    where: {
      productId_categoryId: {
        productId: product.id,
        categoryId: categories.cablesCat.id,
      },
    },
    update: { isPrimary: false },
    create: {
      productId: product.id,
      categoryId: categories.cablesCat.id,
      isPrimary: false,
      sortOrder: 2,
    },
  });

  const variant = await prisma.productVariant.upsert({
    where: { sku: "ELEC-CBL-AUX-001-2M" },
    update: {},
    create: {
      productId: product.id,
      sku: "ELEC-CBL-AUX-001-2M",
      name: "2 Meter / Black",
      price: "499.00",
      compareAtPrice: "699.00",
      isDefault: true,
      isActive: true,
      options: { length: "2m", color: "Black" },
    },
  });

  const existingInventory = await prisma.inventory.findUnique({
    where: { variantId: variant.id },
  });

  if (!existingInventory) {
    await prisma.$transaction(async (tx) => {
      const inv = await tx.inventory.create({
        data: {
          variantId: variant.id,
          quantityOnHand: 50,
          quantityReserved: 0,
          reorderLevel: 10,
          warehouseLocation: "WH-A1",
        },
      });

      await tx.inventoryMovement.create({
        data: {
          inventoryId: inv.id,
          type: InventoryMovementType.RESTOCK,
          quantityDelta: 50,
          referenceType: "SEED",
          notes: "Initial development stock",
        },
      });
    });
  }

  await prisma.productWarranty.upsert({
    where: { productId: product.id },
    update: {},
    create: {
      productId: product.id,
      durationMonths: 12,
      warrantyType: "Manufacturer Replacement Warranty",
      coverageDetails: "Covers manufacturing defects and connector failure.",
    },
  });

  // Brand: fdealz
  const fdealzBrand = await prisma.brand.upsert({
    where: { slug: "fdealz" },
    update: {},
    create: {
      name: "fdealz",
      slug: "fdealz",
      description: "Precision electrical & home theater audio connectors and accessories",
      isActive: true,
    },
  });

  // Product: fdealz 1 Pair (2 Pieces: 1 Black + 1 Red) Banana Audio Connector Plug (ASIN B0BXNT22PK)
  const bananaPlugProduct = await prisma.product.upsert({
    where: { slug: "fdealz-banana-audio-connector-plug-1-pair-black-red" },
    update: {},
    create: {
      name: "fdealz® 1 Pair (2 Pieces: 1 Black + 1 Red) Banana Audio Connector Plug — Open Screw Type, 24K Gold-Plated",
      slug: "fdealz-banana-audio-connector-plug-1-pair-black-red",
      sku: "FDZ-BNP-1PR-BR",
      modelNumber: "B0BXNT22PK",
      partNumber: "FDZ-BNP-24K-1PR",
      shortDescription:
        "24K gold-plated brass open-screw banana audio connector plugs (1 Black + 1 Red) for 8–20 AWG speaker wire and home theater systems.",
      description:
        "• Attach speaker wire and provides a clear sound from home theater / audio video receiver / amplifiers and other sound systems; corrosion-resistant, 24K Gold Plated Brass Plug. Isolates wires to keep them from shorting out and keeps connections secure for a cleaner installation.\n• Color-coded Black/Red rings for maintaining proper polarity. The open-screw design makes the wire connection solid with solder-free technology and standard size that fits most speakers.\n• Accepts bare wire or spades and supports 8 to 20 AWG speaker wires. Red and black color-coded sleeves provide easy polarity identification while finishing exposed speaker wire ends neatly.\n• Color: Gold Plated with Red/Black Ring ; Height: 38mm ; Plug Diameter: 5mm ; Plug Length: 15mm ; Audio Cable Diameter: 4mm\n• Package Contents: 2 x Banana Plugs [ 1 Pair ]",
      brandId: fdealzBrand.id,
      basePrice: "285.00",
      compareAtPrice: "599.00",
      discountPercent: "52.00",
      taxRate: "18.00",
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      weightKg: "0.050",
      metaTitle: "fdealz® Banana Audio Connector Plug (1 Pair - Black & Red) | 24K Gold-Plated",
      metaDescription:
        "Buy fdealz® 1 Pair (1 Black + 1 Red) Open Screw Type 24K Gold-Plated Banana Audio Connector Plugs for speaker wire and home theater setups.",
    },
  });

  await prisma.productCategory.upsert({
    where: {
      productId_categoryId: {
        productId: bananaPlugProduct.id,
        categoryId: audioCablesCat.id,
      },
    },
    update: { isPrimary: true },
    create: {
      productId: bananaPlugProduct.id,
      categoryId: audioCablesCat.id,
      isPrimary: true,
      sortOrder: 1,
    },
  });

  await prisma.productImage.deleteMany({
    where: { productId: bananaPlugProduct.id },
  });
  await prisma.productImage.createMany({
    data: [
      { productId: bananaPlugProduct.id, url: "/images/products/banana-plug/1.jpg", altText: "fdealz 1 Pair (1 Black + 1 Red) 24K Gold-Plated Banana Audio Connector Plugs", isPrimary: true, sortOrder: 1 },
      { productId: bananaPlugProduct.id, url: "/images/products/banana-plug/2.jpg", altText: "Color coded black and red rings for polarity identification on AVR terminals", isPrimary: false, sortOrder: 2 },
      { productId: bananaPlugProduct.id, url: "/images/products/banana-plug/3.jpg", altText: "Brass body construction and 24K gold-plated corrosion resistant connectors", isPrimary: false, sortOrder: 3 },
      { productId: bananaPlugProduct.id, url: "/images/products/banana-plug/4.png", altText: "Open screw disassembled plug with red polarity ring", isPrimary: false, sortOrder: 4 },
      { productId: bananaPlugProduct.id, url: "/images/products/banana-plug/5.png", altText: "Product dimensions 38mm length by 9mm width", isPrimary: false, sortOrder: 5 },
      { productId: bananaPlugProduct.id, url: "/images/products/banana-plug/6.jpg", altText: "Open screw disassembled plug with black polarity ring", isPrimary: false, sortOrder: 6 },
      { productId: bananaPlugProduct.id, url: "/images/products/banana-plug/7.jpg", altText: "Dual angled pair close-up of knurled gold-plated banana plugs", isPrimary: false, sortOrder: 7 },
      { productId: bananaPlugProduct.id, url: "/images/products/banana-plug/8.png", altText: "Single gold-plated banana plug studio view", isPrimary: false, sortOrder: 8 },
      { productId: bananaPlugProduct.id, url: "/images/products/banana-plug/9.png", altText: "Internal threaded open-screw chamber view", isPrimary: false, sortOrder: 9 },
    ],
  });

  await prisma.productSpecification.deleteMany({
    where: { productId: bananaPlugProduct.id },
  });
  await prisma.productSpecification.createMany({
    data: [
      { productId: bananaPlugProduct.id, label: "Connector Type", value: "4mm Open Screw Banana Plug", groupName: "General", sortOrder: 1 },
      { productId: bananaPlugProduct.id, label: "Body Material", value: "Brass Body Construction (Corrosion Resistant)", groupName: "Construction", sortOrder: 2 },
      { productId: bananaPlugProduct.id, label: "Plating", value: "24K Gold-Plated Connectors (Minimal Signal Loss)", groupName: "Construction", sortOrder: 3 },
      { productId: bananaPlugProduct.id, label: "Color", value: "Gold Plated with Red / Black Ring", groupName: "General", sortOrder: 4 },
      { productId: bananaPlugProduct.id, label: "Height", value: "38mm", groupName: "Dimensions", sortOrder: 5 },
      { productId: bananaPlugProduct.id, label: "Plug Diameter", value: "5mm", groupName: "Dimensions", sortOrder: 6 },
      { productId: bananaPlugProduct.id, label: "Plug Length", value: "15mm", groupName: "Dimensions", sortOrder: 7 },
      { productId: bananaPlugProduct.id, label: "Audio Cable Diameter", value: "4mm", groupName: "Dimensions", sortOrder: 8 },
      { productId: bananaPlugProduct.id, label: "Wire Gauge Compatibility", value: "8 to 20 AWG Speaker Wire (Bare Wire or Spades)", groupName: "Compatibility", sortOrder: 9 },
      { productId: bananaPlugProduct.id, label: "Termination Method", value: "Solder-Free Dual Open-Screw Locking", groupName: "Installation", sortOrder: 10 },
      { productId: bananaPlugProduct.id, label: "Package Contents", value: "2 x Banana Plugs [ 1 Pair ] (1 Black + 1 Red)", groupName: "General", sortOrder: 11 },
    ],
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

  for (const v of bananaPackVariants) {
    const bananaVariant = await prisma.productVariant.upsert({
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
        productId: bananaPlugProduct.id,
        sku: v.sku,
        name: v.name,
        price: v.price,
        compareAtPrice: v.compareAtPrice,
        isDefault: v.isDefault,
        isActive: true,
        options: v.options,
      },
    });

    const existingBananaInv = await prisma.inventory.findUnique({
      where: { variantId: bananaVariant.id },
    });

    if (!existingBananaInv) {
      await prisma.$transaction(async (tx) => {
        const inv = await tx.inventory.create({
          data: {
            variantId: bananaVariant.id,
            quantityOnHand: 100,
            quantityReserved: 0,
            reorderLevel: 15,
            warehouseLocation: "WH-A2",
          },
        });

        await tx.inventoryMovement.create({
          data: {
            inventoryId: inv.id,
            type: InventoryMovementType.RESTOCK,
            quantityDelta: 100,
            referenceType: "SEED",
            notes: `Initial stock for fdealz Banana Audio Connector Plug (${v.name})`,
          },
        });
      });
    }
  }

  await prisma.productWarranty.upsert({
    where: { productId: bananaPlugProduct.id },
    update: {},
    create: {
      productId: bananaPlugProduct.id,
      durationMonths: 12,
      warrantyType: "Manufacturer Replacement Warranty",
      coverageDetails: "Covers manufacturing defects and plating/terminal faults.",
    },
  });

  // ── fdealz [ 2 Pieces ] 6.35mm Stereo Jack Y Splitter Adapter ────────────────
  const splitterProduct = await prisma.product.upsert({
    where: { slug: "fdealz-6-35mm-stereo-jack-y-splitter-adapter-2-pieces" },
    update: {
      name: "fdealz® [ 2 Pieces ] 6.35mm Stereo Jack Plug to 2 x Twin 6.35mm Stereo Jack Socket Splitter Adapter Dual Stereo 1/4 Y Splitter Adaptor",
      brandId: fdealzBrand.id,
      basePrice: "293.00",
      compareAtPrice: "850.00",
      discountPercent: "66.00",
      taxRate: "18.00",
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      shortDescription:
        "Dual 6.35mm (1/4 inch) stereo TRS male plug to 2x 6.35mm stereo female jack Y-splitter adapters (Pack of 2) for clean audio splitting without extra cables.",
      description:
        "• Allows you Connect audio devices with 6.35mm socket. 6.35mm Stereo Jack Plug to 2 x Twin 6.35mm Stereo Jack Socket Splitter Adapter Dual Stereo 1/4 Y Adaptor\n• This Y splitter adapter is most commonly used to split one Stereo output into Two. It can also be used to connect two 6.35 Stereo devices to one Stereo input.\n• Audio / Video Products, Easy to convert without having to buy extra wires and instruments.\n• Connectors resist corrosion and ensure minimal signal loss. Small design provide convenience for carrying, easy to use and install.\n• Package Contents: 2x 6.35mm Y Splitter",
    },
    create: {
      name: "fdealz® [ 2 Pieces ] 6.35mm Stereo Jack Plug to 2 x Twin 6.35mm Stereo Jack Socket Splitter Adapter Dual Stereo 1/4 Y Splitter Adaptor",
      slug: "fdealz-6-35mm-stereo-jack-y-splitter-adapter-2-pieces",
      sku: "FDZ-635-YSPL-2PC",
      modelNumber: "FDZ-635-Y2",
      partNumber: "FDZ-TRS-635-2PC",
      shortDescription:
        "Dual 6.35mm (1/4 inch) stereo TRS male plug to 2x 6.35mm stereo female jack Y-splitter adapters (Pack of 2) for clean audio splitting without extra cables.",
      description:
        "• Allows you Connect audio devices with 6.35mm socket. 6.35mm Stereo Jack Plug to 2 x Twin 6.35mm Stereo Jack Socket Splitter Adapter Dual Stereo 1/4 Y Adaptor\n• This Y splitter adapter is most commonly used to split one Stereo output into Two. It can also be used to connect two 6.35 Stereo devices to one Stereo input.\n• Audio / Video Products, Easy to convert without having to buy extra wires and instruments.\n• Connectors resist corrosion and ensure minimal signal loss. Small design provide convenience for carrying, easy to use and install.\n• Package Contents: 2x 6.35mm Y Splitter",
      brandId: fdealzBrand.id,
      basePrice: "293.00",
      compareAtPrice: "850.00",
      discountPercent: "66.00",
      taxRate: "18.00",
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      weightKg: "0.060",
      metaTitle: "fdealz® [ 2 Pieces ] 6.35mm Stereo Jack Y Splitter Adapter | Dual 1/4 Inch TRS",
      metaDescription:
        "Buy fdealz® 2 Pieces 6.35mm (1/4 inch) Stereo Jack Plug to Twin 6.35mm Stereo Socket Y Splitter Adapter for amplifiers, mixers, headphones, and studio gear.",
    },
  });

  await prisma.productCategory.upsert({
    where: {
      productId_categoryId: {
        productId: splitterProduct.id,
        categoryId: audioCablesCat.id,
      },
    },
    update: { isPrimary: true },
    create: {
      productId: splitterProduct.id,
      categoryId: audioCablesCat.id,
      isPrimary: true,
      sortOrder: 1,
    },
  });

  await prisma.productImage.deleteMany({
    where: { productId: splitterProduct.id },
  });
  await prisma.productImage.createMany({
    data: [
      { productId: splitterProduct.id, url: "/images/products/635mm-y-splitter/1.jpg", altText: "fdealz 2 Pieces 6.35mm Stereo Jack Plug to Twin 6.35mm Stereo Socket Y Splitter Adapter", isPrimary: true, sortOrder: 1 },
      { productId: splitterProduct.id, url: "/images/products/635mm-y-splitter/2.jpg", altText: "Diagonal pair view of 6.35mm dual stereo Y splitter adapters", isPrimary: false, sortOrder: 2 },
      { productId: splitterProduct.id, url: "/images/products/635mm-y-splitter/3.jpg", altText: "Front and socket view showing twin 6.35mm female stereo jacks", isPrimary: false, sortOrder: 3 },
      { productId: splitterProduct.id, url: "/images/products/635mm-y-splitter/4.jpg", altText: "Pair of 6.35mm stereo TRS male plugs with textured grip housing", isPrimary: false, sortOrder: 4 },
      { productId: splitterProduct.id, url: "/images/products/635mm-y-splitter/5.jpg", altText: "Angled close-up of corrosion-resistant 6.35mm stereo connectors", isPrimary: false, sortOrder: 5 },
      { productId: splitterProduct.id, url: "/images/products/635mm-y-splitter/6.jpg", altText: "Tight snapping fit into input jacks with minimal signal loss (2Pcs)", isPrimary: false, sortOrder: 6 },
      { productId: splitterProduct.id, url: "/images/products/635mm-y-splitter/7.jpg", altText: "Compact pocket-sized 6.35mm Y splitter adapters held in hand", isPrimary: false, sortOrder: 7 },
      { productId: splitterProduct.id, url: "/images/products/635mm-y-splitter/8.jpg", altText: "0.25 inch (6.35mm) dual stereo jack socket close-up", isPrimary: false, sortOrder: 8 },
      { productId: splitterProduct.id, url: "/images/products/635mm-y-splitter/9.jpg", altText: "Front and back studio view of 2x 6.35mm stereo Y splitter adapters", isPrimary: false, sortOrder: 9 },
    ],
  });

  await prisma.productSpecification.deleteMany({
    where: { productId: splitterProduct.id },
  });
  await prisma.productSpecification.createMany({
    data: [
      { productId: splitterProduct.id, label: "Input Connector", value: "6.35mm (1/4 inch) Stereo TRS Male Plug", groupName: "Connectivity", sortOrder: 1 },
      { productId: splitterProduct.id, label: "Output Connectors", value: "2 x 6.35mm (1/4 inch) Stereo TRS Female Sockets", groupName: "Connectivity", sortOrder: 2 },
      { productId: splitterProduct.id, label: "Signal Type", value: "Dual Stereo / Audio Y-Splitter", groupName: "Audio", sortOrder: 3 },
      { productId: splitterProduct.id, label: "Connector Finish", value: "Corrosion-Resistant Nickel-Plated Contacts", groupName: "Construction", sortOrder: 4 },
      { productId: splitterProduct.id, label: "Housing Material", value: "Compact Molded ABS Grip Body", groupName: "Construction", sortOrder: 5 },
      { productId: splitterProduct.id, label: "Compatibility", value: "Amplifiers, Mixers, Headphones, Keyboards, Audio Interfaces", groupName: "Compatibility", sortOrder: 6 },
      { productId: splitterProduct.id, label: "Package Contents", value: "2 x 6.35mm Stereo Y Splitter Adapters", groupName: "General", sortOrder: 7 },
    ],
  });

  const splitterVariant = await prisma.productVariant.upsert({
    where: { sku: "FDZ-635-YSPL-2PC-STD" },
    update: {
      name: "2 Pieces (1 Pair)",
      price: "293.00",
      compareAtPrice: "850.00",
      isDefault: true,
      isActive: true,
      options: { packSize: "2 Pieces", connectorSize: "6.35mm (1/4 inch)", type: "Stereo TRS Y-Splitter" },
    },
    create: {
      productId: splitterProduct.id,
      sku: "FDZ-635-YSPL-2PC-STD",
      name: "2 Pieces (1 Pair)",
      price: "293.00",
      compareAtPrice: "850.00",
      isDefault: true,
      isActive: true,
      options: { packSize: "2 Pieces", connectorSize: "6.35mm (1/4 inch)", type: "Stereo TRS Y-Splitter" },
    },
  });

  const existingSplitterInv = await prisma.inventory.findUnique({
    where: { variantId: splitterVariant.id },
  });

  if (!existingSplitterInv) {
    await prisma.$transaction(async (tx) => {
      const inv = await tx.inventory.create({
        data: {
          variantId: splitterVariant.id,
          quantityOnHand: 100,
          quantityReserved: 0,
          reorderLevel: 15,
          warehouseLocation: "WH-A2",
        },
      });

      await tx.inventoryMovement.create({
        data: {
          inventoryId: inv.id,
          type: InventoryMovementType.RESTOCK,
          quantityDelta: 100,
          referenceType: "SEED",
          notes: "Initial stock for fdealz 6.35mm Stereo Jack Y Splitter Adapter (2 Pieces)",
        },
      });
    });
  }

  await prisma.productWarranty.upsert({
    where: { productId: splitterProduct.id },
    update: {},
    create: {
      productId: splitterProduct.id,
      durationMonths: 12,
      warrantyType: "Manufacturer Replacement Warranty",
      coverageDetails: "Covers manufacturing defects and connector contact faults.",
    },
  });

  await createProductOnce(stereoToMonoYCable, fdealzBrand.id, audioCablesCat.id);
  await createProductOnce(db9SerialCable, fdealzBrand.id, categories.cablesCat.id);
  await createProductOnce(usbToXlrMicCable, fdealzBrand.id, audioCablesCat.id);
}

interface SeedStyle {
  sku: string;
  name: string;
  price: string;
  mrp: string;
  stock: number;
  isDefault?: boolean;
}

interface SeedProduct {
  slug: string;
  name: string;
  sku: string;
  modelNumber?: string;
  shortDescription: string;
  description: string[];
  highlights: string[];
  basePrice: string;
  compareAtPrice: string;
  discountPercent: string;
  weightKg: string;
  isFeatured?: boolean;
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  image: { url: string; altText: string };
  specs: Array<{ label: string; value: string; groupName: string; unit?: string }>;
  styles: SeedStyle[];
}

/**
 * Creates a product with its image, specifications, warranty, styles and
 * stock. Created once: a product that already exists is left as it is, so
 * edits made in the admin panel are never overwritten by a re-seed.
 */
async function createProductOnce(p: SeedProduct, brandId: string, categoryId: string) {
  if (await prisma.product.findUnique({ where: { slug: p.slug } })) return;

  const product = await prisma.product.create({
    data: {
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      modelNumber: p.modelNumber,
      shortDescription: p.shortDescription,
      description: p.description.map((line) => `• ${line}`).join("\n"),
      highlights: p.highlights,
      brandId,
      basePrice: p.basePrice,
      compareAtPrice: p.compareAtPrice,
      discountPercent: p.discountPercent,
      taxRate: "18.00",
      status: ProductStatus.ACTIVE,
      isFeatured: p.isFeatured ?? true,
      weightKg: p.weightKg,
      metaTitle: p.metaTitle,
      metaDescription: p.metaDescription,
      metaKeywords: p.metaKeywords,
      categories: { create: { categoryId, isPrimary: true, sortOrder: 1 } },
      images: { create: { ...p.image, isPrimary: true, sortOrder: 1 } },
      specifications: {
        create: p.specs.map((spec, i) => ({ ...spec, sortOrder: i + 1 })),
      },
      warranty: {
        create: {
          durationMonths: 12,
          warrantyType: "Manufacturer Replacement Warranty",
          coverageDetails: "Covers manufacturing defects and connector contact faults.",
        },
      },
    },
  });

  for (const style of p.styles) {
    await prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.create({
        data: {
          productId: product.id,
          sku: style.sku,
          name: style.name,
          price: style.price,
          compareAtPrice: style.mrp,
          isDefault: style.isDefault ?? false,
          isActive: true,
          options: { style: style.name },
        },
      });
      const inv = await tx.inventory.create({
        data: { variantId: variant.id, quantityOnHand: style.stock, reorderLevel: 10 },
      });
      await tx.inventoryMovement.create({
        data: {
          inventoryId: inv.id,
          type: InventoryMovementType.RESTOCK,
          quantityDelta: style.stock,
          referenceType: "SEED",
          notes: `Initial stock for ${style.name}`,
        },
      });
    });
  }
}

// fdealz 1.5 m 3.5mm stereo female to 2 x 6.35mm mono male Y cable, four styles
const stereoToMonoYCable: SeedProduct = {
  slug: "fdealz-3-5mm-stereo-female-to-dual-6-35mm-mono-male-y-cable-1-5m",
  name: "[ 1.5 Meter ] 3.5mm Stereo Female to 2 Ports 6.35 Male Mono Cable, 3.5mm 1/8 TRS Female to Dual 6.35mm 1/4 TS Male Stereo to Mono Y Splitter Cable, 3.5 Female to 2 Ports 6.35 Male Mono Cable",
  sku: "FDZ-35F-2X635M-YCBL-1.5M",
  modelNumber: "FDZ-35F-2X635M",
  shortDescription:
    "1.5 m Y splitter cable: 3.5mm (1/8 inch) TRS stereo female socket to two 6.35mm (1/4 inch) TS mono male plugs, splitting a stereo signal into separate left and right mono channels.",
  description: [
    "Stereo to mono Y splitter: a 3.5mm (1/8 inch) TRS stereo female socket splits into two 6.35mm (1/4 inch) TS mono male plugs, one for the left channel and one for the right.",
    "Connect a phone, laptop, tablet or MP3 player to mixers, amplifiers, audio interfaces, powered speakers and other gear with 1/4 inch mono inputs.",
    "Low-noise shielded microphone-grade cable for clean signal transfer.",
    "Gold-plated 6.35mm plugs and 3.5mm socket for reliable contact and corrosion resistance.",
    "1.5 metre length with a moulded Y junction.",
    "Package Contents: 1 x 3.5mm Female to 2 x 6.35mm Male Mono Y Cable",
  ],
  highlights: [
    "3.5mm TRS stereo female to 2 x 6.35mm TS mono male",
    "Splits stereo into separate left and right mono channels",
    "Gold-plated connectors",
    "Low-noise shielded cable",
    "1.5 metre length",
  ],
  basePrice: "593.00",
  compareAtPrice: "1199.00",
  discountPercent: "51.00",
  weightKg: "0.100",
  metaTitle: "fdealz 1.5m 3.5mm Female to Dual 6.35mm Male Mono Y Splitter Cable",
  metaDescription:
    "Buy fdealz 1.5 m 3.5mm (1/8 inch) TRS stereo female to dual 6.35mm (1/4 inch) TS mono male Y splitter cable for mixers, amplifiers and audio interfaces.",
  metaKeywords:
    "3.5mm female to 6.35mm male, 1/8 to dual 1/4 cable, stereo to mono y splitter, 3.5mm to 2 x 6.35mm cable, fdealz",
  image: {
    url: "/images/products/35mm-female-to-dual-635mm-male-y-cable/1.png",
    altText: "fdealz 3.5mm stereo female to dual 6.35mm mono male Y splitter cable, 1.5 metre, gold-plated plugs",
  },
  specs: [
    { label: "Input Connector", value: "3.5mm (1/8 inch) TRS Stereo Female Socket", groupName: "Connectivity" },
    { label: "Output Connectors", value: "2 x 6.35mm (1/4 inch) TS Mono Male Plugs", groupName: "Connectivity" },
    { label: "Signal Type", value: "Stereo to Dual Mono (Left / Right) Y Splitter", groupName: "Audio" },
    { label: "Cable Length", value: "1.5", unit: "m", groupName: "General" },
    { label: "Connector Finish", value: "Gold-Plated", groupName: "Construction" },
    { label: "Cable Type", value: "Low-Noise Shielded Microphone Cable", groupName: "Construction" },
    { label: "Colour", value: "Black", groupName: "General" },
    { label: "Compatibility", value: "Mixers, Amplifiers, Audio Interfaces, Powered Speakers, Phones, Laptops", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 x 3.5mm Female to 2 x 6.35mm Male Mono Y Cable", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-35F-2X635M-YCBL-1.5M-STD", name: "3.5 Female to 2 x 6.35 Male Mono Cable", price: "593.00", mrp: "1199.00", stock: 50, isDefault: true },
    { sku: "FDZ-35M-2X635M-YCBL", name: "3.5mm to 2 x Mono 6.35mm Splitter Cable", price: "547.00", mrp: "1100.00", stock: 50 },
    { sku: "FDZ-635ST-2X635-YCBL", name: "6.35mm Stereo to 2 x 6.35mm Cable", price: "899.00", mrp: "1899.00", stock: 50 },
    { sku: "FDZ-635M-2X635M-MONO", name: "6.35 Male to Dual Mono 6.35 Male Cable", price: "1230.00", mrp: "1999.00", stock: 50 },
  ],
};

// Sample data: fdealz DB9 serial cable, male to male, pack of 2, three lengths
const db9SerialCable: SeedProduct = {
  slug: "fdealz-db9-rs232-serial-cable-male-to-male-pack-of-2",
  name: "fdealz [ Pack of 2 ] DB9 RS232 Serial Cable Male to Male, 9 Pin Null Modem / Straight Through Serial Port Cable for PC, PLC, CNC, Routers and Industrial Equipment (White)",
  sku: "FDZ-DB9-MM-2PK",
  modelNumber: "FDZ-DB9-MM",
  shortDescription:
    "Pack of two white DB9 (9-pin) male to male RS232 serial cables with thumbscrew connectors, for computers, PLCs, CNC machines, routers, switches and POS equipment.",
  description: [
    "DB9 male to male RS232 serial cable with 9-pin D-sub connectors on both ends.",
    "Connects PCs and laptops to PLCs, CNC machines, routers, switches, UPS units, barcode scanners and POS printers.",
    "Thumbscrew connectors lock into the port to prevent accidental disconnection.",
    "Shielded cable with a moulded strain-relief boot at each end for long service life.",
    "Supports standard serial data rates up to 115.2 kbps.",
    "Package Contents: 2 x DB9 Male to Male Serial Cable",
  ],
  highlights: [
    "Pack of 2 cables",
    "DB9 (9-pin) male to male RS232",
    "Thumbscrew locking connectors",
    "Shielded cable with strain relief",
    "Available in 1.5 m, 3 m and 5 m",
  ],
  basePrice: "449.00",
  compareAtPrice: "899.00",
  discountPercent: "50.00",
  weightKg: "0.250",
  metaTitle: "fdealz Pack of 2 DB9 RS232 Serial Cable Male to Male (White)",
  metaDescription:
    "Buy fdealz DB9 9-pin RS232 male to male serial cable, pack of 2, for PCs, PLCs, CNC machines, routers and POS equipment. 1.5 m, 3 m and 5 m lengths.",
  metaKeywords: "db9 cable, rs232 serial cable, 9 pin male to male, serial port cable, null modem cable, fdealz",
  image: {
    url: "/images/products/db9-serial-cable-male-to-male/1.png",
    altText: "Two white fdealz DB9 9-pin male to male RS232 serial cables with thumbscrew connectors",
  },
  specs: [
    { label: "Connector A", value: "DB9 (9-pin D-sub) Male with Thumbscrews", groupName: "Connectivity" },
    { label: "Connector B", value: "DB9 (9-pin D-sub) Male with Thumbscrews", groupName: "Connectivity" },
    { label: "Interface", value: "RS232 Serial", groupName: "Connectivity" },
    { label: "Max Data Rate", value: "115.2", unit: "kbps", groupName: "Performance" },
    { label: "Shielding", value: "Foil + Braid Shielded", groupName: "Construction" },
    { label: "Jacket Material", value: "PVC", groupName: "Construction" },
    { label: "Colour", value: "White", groupName: "General" },
    { label: "Compatibility", value: "PCs, PLCs, CNC Machines, Routers, Switches, UPS, POS Printers", groupName: "Compatibility" },
    { label: "Package Contents", value: "2 x DB9 Male to Male Serial Cable", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-DB9-MM-2PK-1.5M", name: "1.5 Meter (Pack of 2)", price: "449.00", mrp: "899.00", stock: 40, isDefault: true },
    { sku: "FDZ-DB9-MM-2PK-3M", name: "3 Meter (Pack of 2)", price: "599.00", mrp: "1199.00", stock: 30 },
    { sku: "FDZ-DB9-MM-2PK-5M", name: "5 Meter (Pack of 2)", price: "799.00", mrp: "1599.00", stock: 20 },
  ],
};

// Sample data: fdealz USB to XLR female microphone cable, two lengths
const usbToXlrMicCable: SeedProduct = {
  slug: "fdealz-usb-to-xlr-female-microphone-cable",
  name: "fdealz USB to XLR Female Microphone Cable, USB Male to 3 Pin XLR Female Mic Link Converter Cable with Built-in Audio Interface for PC, Laptop, Recording and Streaming (Black)",
  sku: "FDZ-USB-XLRF-MIC",
  modelNumber: "FDZ-USB-XLRF",
  shortDescription:
    "Plug a dynamic XLR microphone straight into a computer's USB port. Built-in audio converter, plug and play on Windows and macOS, with an LED power indicator.",
  description: [
    "Connects a dynamic microphone with a 3-pin XLR male plug directly to the USB port of a PC or laptop, with no separate audio interface needed.",
    "Built-in analogue to digital converter chip turns the microphone signal into digital audio.",
    "Plug and play on Windows and macOS: no driver installation required.",
    "Red LED on the USB housing shows when the cable is powered.",
    "Ideal for podcasting, streaming, voice-over, online meetings and home recording.",
    "Not suitable for condenser microphones that need 48V phantom power.",
    "Package Contents: 1 x USB to XLR Female Microphone Cable",
  ],
  highlights: [
    "USB-A male to 3-pin XLR female",
    "Built-in audio converter, plug and play",
    "LED power indicator",
    "Works with dynamic microphones",
    "Available in 3 m and 5 m",
  ],
  basePrice: "699.00",
  compareAtPrice: "1499.00",
  discountPercent: "53.00",
  weightKg: "0.150",
  metaTitle: "fdealz USB to XLR Female Microphone Cable with Built-in Audio Interface",
  metaDescription:
    "Buy fdealz USB male to 3-pin XLR female microphone cable with built-in audio converter. Plug and play for PC and laptop recording, podcasting and streaming.",
  metaKeywords: "usb to xlr cable, xlr female to usb, microphone usb cable, mic to pc cable, usb mic adapter, fdealz",
  image: {
    url: "/images/products/usb-to-xlr-female-microphone-cable/1.png",
    altText: "Black fdealz USB male to 3-pin XLR female microphone cable with red LED indicator",
  },
  specs: [
    { label: "Connector A", value: "USB 2.0 Type-A Male", groupName: "Connectivity" },
    { label: "Connector B", value: "3-Pin XLR Female", groupName: "Connectivity" },
    { label: "Audio Converter", value: "Built-in, 16-bit / 48 kHz", groupName: "Audio" },
    { label: "Microphone Type", value: "Dynamic (no phantom power)", groupName: "Audio" },
    { label: "Operating Systems", value: "Windows, macOS (plug and play)", groupName: "Compatibility" },
    { label: "Indicator", value: "Red LED power light", groupName: "General" },
    { label: "Colour", value: "Black", groupName: "General" },
    { label: "Package Contents", value: "1 x USB to XLR Female Microphone Cable", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-USB-XLRF-MIC-3M", name: "3 Meter", price: "699.00", mrp: "1499.00", stock: 35, isDefault: true },
    { sku: "FDZ-USB-XLRF-MIC-5M", name: "5 Meter", price: "849.00", mrp: "1799.00", stock: 25 },
  ],
};

async function seedCmsPages() {
  const now = new Date();
  const pages = [
    {
      slug: "about",
      title: "About Us",
      excerpt: "Learn about Electrical Ecommerce, our sourcing standards, and technical support.",
      content:
        "Electrical Ecommerce supplies certified electrical components, industrial cables, connectors, and professional audio electronics across India.\n\nEvery SKU is sourced from authorized distributors and inspected for compliance, safety ratings, and manufacturer warranty support.",
      metaTitle: "About Us | Electrical Ecommerce",
      metaDescription:
        "Certified electrical components, cables, and audio electronics sourced from authorized brands across India.",
    },
    {
      slug: "contact",
      title: "Contact Us",
      excerpt: "Reach our customer support and technical sales desk.",
      content:
        "Customer Support Hours: Monday to Saturday, 9:30 AM – 6:30 PM IST\nEmail: support@electricalecommerce.in\nPhone: +91-80-4000-1234\n\nFor bulk B2B quotes or technical compatibility questions, include the product SKU or model number in your message.",
      metaTitle: "Contact Us | Electrical Ecommerce",
      metaDescription: "Get in touch with Electrical Ecommerce customer support and technical sales.",
    },
    {
      slug: "privacy",
      title: "Privacy Policy",
      excerpt: "How we collect, store, and protect your personal information.",
      content:
        "We respect your privacy and collect only the information needed to fulfill orders, verify payments, arrange shipping, and provide customer support.\n\nAnalytics tracking is strictly opt-in and only activated after your explicit consent. Payment card and UPI details are processed securely by Razorpay and never stored on our servers.",
      metaTitle: "Privacy Policy | Electrical Ecommerce",
      metaDescription: "Read our privacy practices, opt-in analytics policy, and data protection standards.",
    },
    {
      slug: "terms",
      title: "Terms & Conditions",
      excerpt: "Terms governing use of our storefront and product purchases.",
      content:
        "All orders placed on Electrical Ecommerce are subject to stock availability, PIN code serviceability, and payment verification.\n\nPrices are listed in INR inclusive of applicable GST unless stated otherwise. Technical specifications are provided as supplied by manufacturers.",
      metaTitle: "Terms & Conditions | Electrical Ecommerce",
      metaDescription: "Terms and conditions for purchasing electrical components on Electrical Ecommerce.",
    },
    {
      slug: "shipping-policy",
      title: "Shipping Policy",
      excerpt: "Dispatch timelines, courier partners, and PIN code delivery coverage.",
      content:
        "Confirmed orders are dispatched within 1–2 business days via Shiprocket-enabled courier partners.\n\nDelivery timelines typically range from 2–7 business days depending on your PIN code. Live tracking details and AWB numbers are shared as soon as your shipment is picked up.",
      metaTitle: "Shipping Policy | Electrical Ecommerce",
      metaDescription: "Pan-India shipping coverage, dispatch timelines, and courier tracking details.",
    },
    {
      slug: "return-policy",
      title: "Return & Refund Policy",
      excerpt: "Return eligibility, inspection process, and Razorpay refund timelines.",
      content:
        "Eligible products can be requested for return within the configured return window (default 7 days from delivery) if unused, undamaged, and in original packaging.\n\nOnce returned items pass warehouse inspection, refunds are initiated back to your original payment method via Razorpay and typically reflect within 5–7 business days.",
      metaTitle: "Return & Refund Policy | Electrical Ecommerce",
      metaDescription: "How returns, pickups, inspections, and Razorpay refunds work at Electrical Ecommerce.",
    },
    {
      slug: "faq",
      title: "Frequently Asked Questions",
      excerpt: "Answers to common questions on ordering, GST invoices, shipping, and warranty.",
      content:
        "Q: Do you provide GST invoices?\nA: Yes, every order includes a downloadable GST tax invoice.\n\nQ: How do I track my shipment?\nA: Log in to your customer dashboard and open Order Details to view live courier tracking and AWB status.\n\nQ: Are products covered by manufacturer warranty?\nA: Yes, warranty duration and coverage type are listed on each product page.",
      metaTitle: "FAQ | Electrical Ecommerce",
      metaDescription: "Frequently asked questions about orders, GST invoices, shipping, and warranty.",
    },
  ];

  for (const page of pages) {
    await prisma.cMSPage.upsert({
      where: { slug: page.slug },
      update: {
        title: page.title,
        excerpt: page.excerpt,
        content: page.content,
        metaTitle: page.metaTitle,
        metaDescription: page.metaDescription,
        isPublished: true,
        publishedAt: now,
      },
      create: {
        slug: page.slug,
        title: page.title,
        excerpt: page.excerpt,
        content: page.content,
        metaTitle: page.metaTitle,
        metaDescription: page.metaDescription,
        isPublished: true,
        publishedAt: now,
      },
    });
  }
}

async function main() {
  console.log("[seed] Starting idempotent development seed...");
  await seedRolesAndPermissions();
  await seedStoreSettings();
  const categories = await seedCategoriesAndAttributes();
  await seedSampleCatalog(categories);
  await seedCmsPages();
  console.log("[seed] Development seed completed.");
}

main()
  .catch((error) => {
    console.error("[seed] Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
