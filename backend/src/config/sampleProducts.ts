import {
  InventoryMovementType,
  ProductStatus,
  type PrismaClient,
} from "@prisma/client";

/**
 * fdealz sample products. Used by prisma/seed.ts, prisma/add-sample-products.ts
 * and, on the live server, bootstrapSampleProducts at startup.
 */

export interface SeedStyle {
  sku: string;
  name: string;
  price: string;
  mrp: string;
  stock: number;
  isDefault?: boolean;
}

export interface SeedProduct {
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
export async function createProductOnce(
  prisma: PrismaClient,
  p: SeedProduct,
  brandId: string,
  categoryId: string
): Promise<boolean> {
  if (await prisma.product.findUnique({ where: { slug: p.slug } })) return false;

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
  return true;
}

// fdealz 1.5 m 3.5mm stereo female to 2 x 6.35mm mono male Y cable, four styles
export const stereoToMonoYCable: SeedProduct = {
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
export const db9SerialCable: SeedProduct = {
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
export const usbToXlrMicCable: SeedProduct = {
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

export interface AddSampleProductsResult {
  /** Categories that could not be found; nothing was added when set. */
  missing: string[];
  /** Every category slug in the database, to help pick the right one. */
  availableCategories: Array<{ slug: string; name: string }>;
  added: string[];
  skipped: string[];
}

async function findCategoryBySlugs(prisma: PrismaClient, slugs: string[]) {
  for (const slug of slugs) {
    const category = await prisma.category.findUnique({ where: { slug } });
    if (category) return category;
  }
  return null;
}

/**
 * Adds the three fdealz sample products and nothing else. Each is skipped
 * when a product with its slug already exists. Categories are found by slug:
 * the live store uses "wires-cables" and "connectors", the seed "cables" and
 * "audio-cables"; other slugs can be given.
 */
export async function addSampleProducts(
  prisma: PrismaClient,
  options: { cablesSlugs?: string[]; audioSlugs?: string[] } = {}
): Promise<AddSampleProductsResult> {
  const cables = await findCategoryBySlugs(
    prisma,
    options.cablesSlugs ?? ["wires-cables", "cables", "wires-and-cables"]
  );
  const audio = await findCategoryBySlugs(
    prisma,
    options.audioSlugs ?? ["connectors", "audio-cables", "audio-connectors"]
  );

  const result: AddSampleProductsResult = {
    missing: [],
    availableCategories: [],
    added: [],
    skipped: [],
  };
  if (!cables) result.missing.push("cables");
  if (!audio) result.missing.push("audio");
  if (!cables || !audio) {
    result.availableCategories = await prisma.category.findMany({
      select: { slug: true, name: true },
      orderBy: { name: "asc" },
    });
    return result;
  }

  // Created only if missing; an existing brand is left as it is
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

  const plan = [
    { product: stereoToMonoYCable, categoryId: audio.id },
    { product: db9SerialCable, categoryId: cables.id },
    { product: usbToXlrMicCable, categoryId: audio.id },
  ];
  for (const { product, categoryId } of plan) {
    const created = await createProductOnce(prisma, product, brand.id, categoryId);
    (created ? result.added : result.skipped).push(product.sku);
  }
  return result;
}
