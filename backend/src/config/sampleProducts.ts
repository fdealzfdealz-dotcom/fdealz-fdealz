import {
  InventoryMovementType,
  ProductStatus,
  type PrismaClient,
} from "@prisma/client";
import { nextFreeProductSku } from "../utils/productSku";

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
  /** Main picture; leave out only for a draft that gets its photos in the admin panel */
  image?: { url: string; altText: string };
  /** Defaults to ACTIVE. DRAFT keeps the product hidden from shoppers until published */
  status?: ProductStatus;
  /** More pictures shown after the main image, in this order */
  gallery?: Array<{ url: string; altText: string }>;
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
      status: p.status ?? ProductStatus.ACTIVE,
      isFeatured: p.status === ProductStatus.DRAFT ? false : (p.isFeatured ?? true),
      weightKg: p.weightKg,
      metaTitle: p.metaTitle,
      metaDescription: p.metaDescription,
      metaKeywords: p.metaKeywords,
      categories: { create: { categoryId, isPrimary: true, sortOrder: 1 } },
      images: {
        create: [
          ...(p.image ? [{ ...p.image, isPrimary: true, sortOrder: 1 }] : []),
          ...(p.gallery ?? []).map((img, i) => ({
            ...img,
            isPrimary: !p.image && i === 0,
            sortOrder: i + 2,
          })),
        ],
      },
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

const STEREO_635_Y_IMAGES = "/images/products/635mm-stereo-to-dual-635mm-mono-y-cable";

// fdealz 1.5 m 6.35mm stereo TRS male to 2 x 6.35mm mono TS male Y splitter cable
export const stereo635ToDualMonoYCable: SeedProduct = {
  slug: "fdealz-6-35mm-stereo-to-dual-6-35mm-mono-y-splitter-cable-1-5m",
  name: "1.5 Meter 6.35mm Stereo to Dual 6.35mm Mono Y Splitter Cable, 1/4 Inch TRS Male to 2 x 1/4 Inch TS Male Insert Cable, Gold-Plated Shell Audio Splitter Cable for Mixer, Amplifier and Audio Equipment",
  sku: "FDZ-635ST-2X635M-YCBL-1.5M",
  modelNumber: "FDZ-635ST-2X635M",
  shortDescription:
    "1.5 m Y splitter cable: one 6.35mm (1/4 inch) TRS stereo male plug to two 6.35mm (1/4 inch) TS mono male plugs, with gold-plated contacts and dual shielding for mixers, amplifiers and audio equipment.",
  description: [
    "Connects audio output devices with a 6.35mm jack output to a device with 2 x 6.35mm jack inputs, such as speakers, a mixing desk and so on. Dual shielding and corrosion-resistant gold-plated connectors make the sound signal transmit with minimal signal loss.",
    "6.35mm 1/4 inch Male to 2 x 6.35mm 1/4 inch Male cable is durable: this cable has a flexible PVC jacket for easy use and storage, sturdy copper housing connectors have 24K gold-plated contacts, and both ends can be used as input and output.",
    "Durable material protects the cable from harsh installation where the cable is tugged across sharp edges. Dual shielding and corrosion-resistant gold-plated connectors greatly minimise sound signal loss.",
    "Compatible with professional audio equipment, it is often used in recording studios and live performances. Can be used for microphones, mixers, amplifiers and speakers. Also suitable for keyboards, electric pianos, drums, monitor speakers and more.",
    "Package Contents: 1 x 1/4 inch TRS Male to Dual 6.35mm 1/4 inch TS Male Mono Cable [ 1.5 Meter ]",
  ],
  highlights: [
    "6.35mm (1/4 inch) TRS stereo male to 2 x 6.35mm TS mono male",
    "Splits one stereo output into two mono inputs",
    "24K gold-plated contacts, copper housing",
    "Dual-shielded, flexible PVC jacket",
    "1.5 metre length",
  ],
  basePrice: "899.00",
  compareAtPrice: "1899.00",
  discountPercent: "53.00",
  weightKg: "0.150",
  metaTitle: "fdealz 1.5m 6.35mm Stereo to Dual 6.35mm Mono Y Splitter Cable",
  metaDescription:
    "Buy fdealz 1.5 m 6.35mm (1/4 inch) TRS stereo male to dual 6.35mm TS mono male Y splitter cable with gold-plated connectors for mixers, amplifiers, speakers and audio equipment.",
  metaKeywords:
    "6.35mm stereo to dual 6.35mm mono, 1/4 trs to 2 x 1/4 ts, y splitter cable, 6.35mm y cable, insert cable, fdealz",
  image: {
    url: `${STEREO_635_Y_IMAGES}/1.png`,
    altText: "fdealz 6.35mm stereo to dual 6.35mm mono Y splitter cable, 1.5 metre, coiled",
  },
  gallery: [
    {
      url: `${STEREO_635_Y_IMAGES}/2.png`,
      altText: "Close-up of the gold-plated 6.35mm stereo TRS plug and two 6.35mm mono TS plugs",
    },
    {
      url: `${STEREO_635_Y_IMAGES}/3.png`,
      altText: "Full 1.5 metre Y splitter cable with moulded junction and fdealz plugs",
    },
    {
      url: `${STEREO_635_Y_IMAGES}/4.png`,
      altText: "Input 6.35mm stereo plug to 2 ports 6.35mm mono output",
    },
    {
      url: `${STEREO_635_Y_IMAGES}/5.png`,
      altText: "Compatible with speakers, headphones, electric piano, amplifier, electric guitar, mixer and CD player",
    },
  ],
  specs: [
    { label: "Input Connector", value: "6.35mm (1/4 inch) TRS Stereo Male Plug", groupName: "Connectivity" },
    { label: "Output Connectors", value: "2 x 6.35mm (1/4 inch) TS Mono Male Plugs", groupName: "Connectivity" },
    { label: "Signal Type", value: "Stereo to Dual Mono (Left / Right) Y Splitter / Insert Cable", groupName: "Audio" },
    { label: "Cable Length", value: "1.5", unit: "m", groupName: "General" },
    { label: "Connector Finish", value: "24K Gold-Plated Contacts, Copper Housing", groupName: "Construction" },
    { label: "Cable Jacket", value: "Flexible PVC, Dual Shielded", groupName: "Construction" },
    { label: "Colour", value: "Black", groupName: "General" },
    { label: "Compatibility", value: "Mixers, Amplifiers, Speakers, Microphones, Keyboards, Electric Pianos, Drums, Monitor Speakers", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 x 1/4 inch TRS Male to Dual 6.35mm 1/4 inch TS Male Mono Cable (1.5 m)", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-635ST-2X635M-YCBL-1.5M-STD", name: "6.35mm Stereo to 2 x 6.35mm Cable", price: "899.00", mrp: "1899.00", stock: 50, isDefault: true },
  ],
};

const MONO_35_SPLITTER_IMAGES = "/images/products/35mm-to-dual-635mm-mono-splitter-cable";

// fdealz 1.5 m 3.5mm stereo TRS male to 2 x 6.35mm mono TS male splitter cable
export const mono35ToDual635SplitterCable: SeedProduct = {
  slug: "fdealz-3-5mm-to-2-x-mono-6-35mm-splitter-cable-1-5m",
  name: "[ 1.5 Meter ] 3.5mm to 2 x Mono 6.35mm Splitter Cable ; 3.5mm 1/8\" TRS to Dual 6.35mm 1/4\" TS Mono Stereo Y-Cable Splitter Cord for Smartphone, Computer, CD Player, Speakers",
  sku: "FDZ-35M-2X635M-SPLT-1.5M",
  modelNumber: "FDZ-35M-2X635M",
  shortDescription:
    "1.5 m Y splitter cord: one 3.5mm (1/8 inch) TRS stereo male plug to two 6.35mm (1/4 inch) TS mono male plugs, with 24K gold-plated plugs and oxygen-free copper for phones, laptops, mixers, amplifiers and speakers.",
  description: [
    "1/8 inch to 1/4 inch stereo cable provides a high quality connection between your laptop or PC with a 3.5mm jack output and an AV receiver, amplifier, mixer, Hi-Fi stereo audio system, home theater system, computer sound, recording equipment, or speaker with dual 6.35mm jack inputs. Suitable for all kinds of audio signal transmission and interconnection between electrical appliances.",
    "The 3.5 to double 6.35 splitter cable features a high quality jacket that makes it easier to route, place and install the cable under any circumstances, adding to its durability and keeping it tangle free. Polished metal moulding and corrosion-resistant 24K gold-plated plugs ensure reliable performance and minimal signal loss. Ideal for live performance, recording and computer multimedia settings.",
    "The cable is built with good quality oxygen-free copper with shielding, ensuring high fidelity sound quality and providing maximum conductivity and durability. It is especially great for studio or live performances.",
    "The cable is very flexible and soft: it is made of PVC, flexible and strong. Repeated bend tests make the audio cable durable and tangle free, and its tensile strength protects the lead, avoiding breaking easily when twisting and kinking.",
    "Package Contents: 1 x 3.5mm to 2 x Mono 6.35mm Splitter Cable [ 1.5 Meter ]",
  ],
  highlights: [
    "3.5mm (1/8 inch) TRS stereo male to 2 x 6.35mm (1/4 inch) TS mono male",
    "Connects phones, laptops and PCs to mixers, amplifiers and speakers",
    "24K gold-plated plugs, polished metal moulding",
    "Oxygen-free copper with shielding, flexible PVC jacket",
    "1.5 metre length",
  ],
  basePrice: "547.00",
  compareAtPrice: "1100.00",
  discountPercent: "50.00",
  weightKg: "0.100",
  metaTitle: "fdealz 1.5m 3.5mm to 2 x Mono 6.35mm Splitter Cable",
  metaDescription:
    "Buy fdealz 1.5 m 3.5mm (1/8 inch) TRS to dual 6.35mm (1/4 inch) TS mono Y splitter cable with gold-plated plugs for smartphones, computers, CD players, mixers and speakers.",
  metaKeywords:
    "3.5mm to 2 x 6.35mm cable, 1/8 to dual 1/4 cable, 3.5mm to 6.35mm y splitter, aux to 2 x 6.35mm mono, stereo y cable, fdealz",
  image: {
    url: `${MONO_35_SPLITTER_IMAGES}/1.png`,
    altText: "fdealz 3.5mm to 2 x mono 6.35mm splitter cable, 1.5 metre, coiled",
  },
  gallery: [
    {
      url: `${MONO_35_SPLITTER_IMAGES}/2.png`,
      altText: "3.5mm plug and two 6.35mm mono plugs with moulded Y junction",
    },
    {
      url: `${MONO_35_SPLITTER_IMAGES}/3.png`,
      altText: "Full 1.5 metre 3.5mm to dual 6.35mm splitter cable",
    },
    {
      url: `${MONO_35_SPLITTER_IMAGES}/4.png`,
      altText: "3.5mm to dual 6.35mm splitter cable with cable tie",
    },
    {
      url: `${MONO_35_SPLITTER_IMAGES}/5.png`,
      altText: "Close-up of the gold-plated 3.5mm TRS plug and two 6.35mm TS plugs",
    },
    {
      url: `${MONO_35_SPLITTER_IMAGES}/6.png`,
      altText: "fdealz branded 3.5mm and 6.35mm plugs on coiled cable",
    },
    {
      url: `${MONO_35_SPLITTER_IMAGES}/7.png`,
      altText: "Cable construction: PVC sheath, shielding layers and tinned copper conductors",
    },
    {
      url: `${MONO_35_SPLITTER_IMAGES}/8.png`,
      altText: "Compatible with speakers, smartphones, laptops, MP3 players, amplifiers, mixers and CD players",
    },
  ],
  specs: [
    { label: "Input Connector", value: "3.5mm (1/8 inch) TRS Stereo Male Plug", groupName: "Connectivity" },
    { label: "Output Connectors", value: "2 x 6.35mm (1/4 inch) TS Mono Male Plugs", groupName: "Connectivity" },
    { label: "Signal Type", value: "Stereo to Dual Mono (Left / Right) Y Splitter", groupName: "Audio" },
    { label: "Cable Length", value: "1.5", unit: "m", groupName: "General" },
    { label: "Connector Finish", value: "24K Gold-Plated, Polished Metal Moulding", groupName: "Construction" },
    { label: "Conductor", value: "Oxygen-Free Copper, Shielded", groupName: "Construction" },
    { label: "Cable Jacket", value: "Flexible PVC", groupName: "Construction" },
    { label: "Colour", value: "Black", groupName: "General" },
    { label: "Compatibility", value: "Smartphones, Laptops, PCs, MP3 Players, CD Players, AV Receivers, Amplifiers, Mixers, Speakers", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 x 3.5mm to 2 x Mono 6.35mm Splitter Cable (1.5 m)", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-35M-2X635M-SPLT-1.5M-STD", name: "3.5mm to 2 x Mono 6.35mm Splitter Cable", price: "547.00", mrp: "1100.00", stock: 50, isDefault: true },
  ],
};

const DB9_2M_IMAGES = "/images/products/db9-male-to-male-serial-cable-2m";

// fdealz DB9 RS232 serial cable, male to male, 2 m, pack of 2
export const db9MaleToMale2mCable: SeedProduct = {
  slug: "fdealz-db9-male-to-male-rs232-serial-cable-2m-pack-of-2",
  name: "[2 Pieces] DB9 Male to Male RS232 Serial Cable, 9-Pin D-Sub Straight-Through Extension Cable, 2 Meter Male to Male Data Cable for Computer, Industrial Controllers, Networking Devices and Compatible",
  sku: "FDZ-DB9-MM-2M-2PK",
  modelNumber: "FDZ-DB9-MM-2M",
  shortDescription:
    "Pack of 2 DB9 (9-pin D-Sub) male to male RS232 serial cables, 2 m each, fully shielded with gold-plated pins and thumbscrews, for computers, CNC machines, POS terminals, PLCs and other serial devices.",
  description: [
    "The DB9 serial cable uses high-quality nickel-plated connectors and plugs and a high-quality PVC injection housing, with wear-resistant, durable, smooth transmission and other functions. The DB9 serial cable allows you to flexibly expand computer peripherals where needed; each extension cable is fully shielded to prevent unnecessary EMI/RFI interference, and connector thumbscrews provide quick and easy connection every time.",
    "Suitable for connection and signal transmission of computers and tax control machines, CNC machine tools, PDAs, set-top boxes and other serial devices. The DB9 serial cable is perfect for connecting 9-pin serial devices to laptops, computers and expansion/interface cards that have a 9-pin serial port. This male to male serial cable is solidly constructed.",
    "DB9 serial cable RS232 male to male 9-pin data extension cable is used for two computers to access each other: two devices communicate without data transmission conflict, sending and receiving signals to ensure correct data transmission.",
    "High quality RS-232 serial cable features a PVC hood and foil shields, while the contacts are gold-plated for maximum connectivity and signal transfer. The pins on these cables are gold-plated to avoid erosion and provide a reliable signal between devices.",
    "Package Contents: 2 x DB9 Male to Male Cable",
  ],
  highlights: [
    "Pack of 2 DB9 (9-pin) male to male RS232 cables",
    "2 metre length each",
    "Fully shielded against EMI/RFI interference",
    "Gold-plated pins, nickel-plated connectors, thumbscrews",
    "For PCs, CNC machines, POS terminals, PLCs and networking devices",
  ],
  basePrice: "499.00",
  compareAtPrice: "900.00",
  discountPercent: "45.00",
  weightKg: "0.250",
  metaTitle: "fdealz DB9 Male to Male RS232 Serial Cable 2m (Pack of 2)",
  metaDescription:
    "Buy fdealz pack of 2 DB9 male to male RS232 serial cables, 2 metre, 9-pin D-Sub, shielded with gold-plated pins for computers, industrial controllers and networking devices.",
  metaKeywords:
    "db9 male to male cable, rs232 serial cable, 9 pin serial cable 2m, d-sub serial extension cable, db9 cable pack of 2, fdealz",
  image: {
    url: `${DB9_2M_IMAGES}/1.png`,
    altText: "fdealz pack of 2 DB9 male to male RS232 serial cables, 2 metre",
  },
  gallery: [
    {
      url: `${DB9_2M_IMAGES}/2.png`,
      altText: "DB9 male to male serial cable with thumbscrew connectors, coiled",
    },
    {
      url: `${DB9_2M_IMAGES}/3.png`,
      altText: "DB9 9-pin male connectors on both ends of the 2 metre serial cable",
    },
    {
      url: `${DB9_2M_IMAGES}/4.png`,
      altText: "Full length DB9 male to male RS232 serial cable",
    },
    {
      url: `${DB9_2M_IMAGES}/5.png`,
      altText: "Connects computers, POS terminals, label printers, barcode scanners, card machines and routers",
    },
  ],
  specs: [
    { label: "Connector A", value: "DB9 (9-Pin D-Sub) Male with Thumbscrews", groupName: "Connectivity" },
    { label: "Connector B", value: "DB9 (9-Pin D-Sub) Male with Thumbscrews", groupName: "Connectivity" },
    { label: "Interface", value: "RS232 Serial", groupName: "Connectivity" },
    { label: "Wiring", value: "Straight-Through Extension", groupName: "Connectivity" },
    { label: "Cable Length", value: "2", unit: "m", groupName: "General" },
    { label: "Pins", value: "Gold-Plated", groupName: "Construction" },
    { label: "Shielding", value: "Foil Shielded, EMI/RFI Protection", groupName: "Construction" },
    { label: "Housing", value: "PVC Injection Moulded Hood, Nickel-Plated Shell", groupName: "Construction" },
    { label: "Colour", value: "Grey / White", groupName: "General" },
    { label: "Compatibility", value: "Computers, CNC Machines, POS / Tax Control Machines, PLCs, Set-Top Boxes, Networking Devices", groupName: "Compatibility" },
    { label: "Package Contents", value: "2 x DB9 Male to Male Cable", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-DB9-MM-2M-2PK-STD", name: "Male to Male (2 Meter)", price: "499.00", mrp: "900.00", stock: 40, isDefault: true },
  ],
};

const XLR_PANEL_IMAGES = "/images/products/xlr-3-pin-female-panel-mount-socket";

// fdealz XLR 3-pin female panel mount socket, pack of 4
export const xlrFemalePanelSocket4pk: SeedProduct = {
  slug: "fdealz-xlr-3-pin-female-panel-mount-socket-pack-of-4",
  name: "[ 4 Pieces ] XLR 3-Pin Female Jack Socket Audio Speaker Panel Mount Connector Adapter for Microphone",
  sku: "FDZ-XLR3F-PNL-4PK",
  modelNumber: "FDZ-XLR3F-PNL",
  shortDescription:
    "Pack of 4 XLR 3-pin female panel mount sockets with heavy-duty metal housing, precision machined solder contacts and a separate ground contact, 35.5 x 26 mm flange, for microphones, amplifiers and audio panels.",
  description: [
    "Heavy duty metal construction; precision machined contacts are durable and easy to solder.",
    "Separate ground contact to the mating connector shell and front panel.",
    "Size: 35.5 x 26 mm. Easy to install.",
    "Suitable for audio equipment. Can be used for microphone connections, audio electronics, amplifiers and cabling applications.",
    "Package Contents: 4 x XLR 3-Pin Female Socket Audio Adapter Connector",
  ],
  highlights: [
    "Pack of 4 XLR 3-pin female panel mount sockets",
    "Heavy-duty metal housing",
    "Precision machined solder contacts",
    "Separate ground contact to shell and panel",
    "35.5 x 26 mm mounting flange",
  ],
  basePrice: "499.00",
  compareAtPrice: "950.00",
  discountPercent: "47.00",
  weightKg: "0.080",
  metaTitle: "fdealz XLR 3-Pin Female Panel Mount Socket (Pack of 4)",
  metaDescription:
    "Buy fdealz pack of 4 XLR 3-pin female panel mount sockets with metal housing and solder contacts, 35.5 x 26 mm, for microphones, amplifiers, speakers and audio panels.",
  metaKeywords:
    "xlr female panel mount, xlr 3 pin female socket, xlr chassis connector, microphone socket, xlr jack panel, fdealz",
  image: {
    url: `${XLR_PANEL_IMAGES}/1.png`,
    altText: "fdealz XLR 3-pin female panel mount socket, 35.5 x 26 mm flange",
  },
  gallery: [
    {
      url: `${XLR_PANEL_IMAGES}/2.png`,
      altText: "Rear view of XLR female panel socket showing 3 solder contacts and ground tab",
    },
  ],
  specs: [
    { label: "Connector Type", value: "XLR 3-Pin Female Socket", groupName: "Connectivity" },
    { label: "Mounting", value: "Panel / Chassis Mount, 2 Screw Holes", groupName: "Connectivity" },
    { label: "Termination", value: "Solder Contacts, Separate Ground Contact", groupName: "Connectivity" },
    { label: "Flange Size", value: "35.5 x 26", unit: "mm", groupName: "General" },
    { label: "Housing", value: "Heavy-Duty Metal", groupName: "Construction" },
    { label: "Contacts", value: "Precision Machined", groupName: "Construction" },
    { label: "Colour", value: "Silver", groupName: "General" },
    { label: "Compatibility", value: "Microphones, Audio Electronics, Amplifiers, Speakers, Cabling", groupName: "Compatibility" },
    { label: "Package Contents", value: "4 x XLR 3-Pin Female Socket Audio Adapter Connector", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-XLR3F-PNL-4PK-STD", name: "XLR 3-Pin Female Socket (Pack of 4)", price: "499.00", mrp: "950.00", stock: 40, isDefault: true },
  ],
};

// fdealz USB to XLR microphone cable with audio signal boost, 3 m
export const usbToXlrMicCable3mBoost: SeedProduct = {
  slug: "fdealz-usb-to-xlr-microphone-cable-3m",
  name: "3 Meters USB Microphone Cable, Computer USB to XLR Audio Cable Adapter, Microphone Connect Computer Cable (USB to XLR (3 Meter))",
  sku: "FDZ-USB-XLR-3M-BOOST",
  modelNumber: "FDZ-USB-XLR-3M",
  shortDescription:
    "3 m USB 2.0 male to XLR female microphone cable with embedded A/D converter and audio signal boost. USB powered, plug and play with no driver, with an LED indicator.",
  description: [
    "Embedded A/D converter with audio signal boost.",
    "Power supply via the USB interface, with a USB connection LED indicator. The red indicator light shows when a signal is being transmitted.",
    "Easily change your standard XLR microphone or other XLR device into a perfect personal recording studio, enabling you to record high quality digital music.",
    "Plug and play connection without an additional driver.",
    "Great for recording high quality digital music, karaoke and home audio recording.",
    "Length: 3 Meters. Colour: Black.",
    "Package Contents: 1 x USB to XLR Microphone Cable",
  ],
  highlights: [
    "USB 2.0 male to XLR female",
    "Embedded A/D converter with audio signal boost",
    "USB powered, plug and play, no driver needed",
    "Red LED indicator while signal is transmitted",
    "3 metre length",
  ],
  basePrice: "1499.00",
  compareAtPrice: "2200.00",
  discountPercent: "32.00",
  weightKg: "0.180",
  metaTitle: "fdealz 3m USB to XLR Microphone Cable with Audio Signal Boost",
  metaDescription:
    "Buy fdealz 3 metre USB to XLR female microphone cable with embedded A/D converter and signal boost. Plug and play recording for laptops, guitars and microphones.",
  metaKeywords:
    "usb to xlr cable 3m, usb microphone cable, xlr to usb adapter, microphone to computer cable, usb xlr converter, fdealz",
  image: {
    url: "/images/products/usb-to-xlr-female-microphone-cable/1.png",
    altText: "Black fdealz USB male to XLR female microphone cable, 3 metre, with LED indicator",
  },
  specs: [
    { label: "Connector A", value: "USB 2.0 Male", groupName: "Connectivity" },
    { label: "Connector B", value: "XLR Female", groupName: "Connectivity" },
    { label: "Cable Type", value: "USB", groupName: "Connectivity" },
    { label: "Audio Converter", value: "Embedded A/D Converter with Audio Signal Boost", groupName: "Audio" },
    { label: "Power", value: "USB Bus Powered", groupName: "General" },
    { label: "Driver", value: "Plug and Play, No Driver Required", groupName: "Compatibility" },
    { label: "Indicator", value: "Red LED when signal is transmitted", groupName: "General" },
    { label: "Cable Length", value: "3", unit: "m", groupName: "General" },
    { label: "Colour", value: "Black", groupName: "General" },
    { label: "Compatible Devices", value: "Guitar, Laptop, Microphone", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 x USB to XLR Microphone Cable", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-USB-XLR-3M-BOOST-STD", name: "USB Microphone Cable (3 Meter)", price: "1499.00", mrp: "2200.00", stock: 30, isDefault: true },
  ],
};

const TRS_PLUG_IMAGES = "/images/products/635mm-trs-stereo-male-solder-plug";

// fdealz 6.35mm (1/4 inch) TRS stereo male solder plug, pack of 5
export const trsStereoSolderPlug5pk: SeedProduct = {
  slug: "fdealz-6-35mm-trs-stereo-male-solder-plug-pack-of-5",
  name: "[ 5 Pieces ] 1/4\" Audio Plugs 6.35 mm Plug TRS Male 1/4 inch Solder Type Stereo Plug Straight Design Connector Spring DJ Mixer Speaker Cables Guitar Cables Phono Patch Cable Microphone Cable",
  sku: "FDZ-635-TRS-SOLDER-5PK",
  modelNumber: "FDZ-635-TRS-SLD",
  shortDescription:
    "Pack of 5 nickel-plated 6.35mm (1/4 inch) TRS stereo male solder plugs with die-cast metal shell and spring strain relief, fitting cables up to 7.0 mm, for guitar, DJ mixer, speaker, patch and microphone cables.",
  description: [
    "High quality 6.35mm (1/4 inch) stereo male connector; needs soldering.",
    "6.35mm (1/4 inch) stereo male, nickel plated, robust die-cast connector with a spring strain relief.",
    "Fits up to 7.0 mm cable. Used for the termination of guitar and instrument audio cables.",
    "Ideal for demanding professional stage, PA/DJ, live sound and studio recording applications.",
    "Package Contents: 5 x 6.35mm Stereo Connector for soldering",
  ],
  highlights: [
    "Pack of 5 6.35mm (1/4 inch) TRS stereo male plugs",
    "Solder type, fits cables up to 7.0 mm",
    "Nickel-plated die-cast metal shell",
    "Spring strain relief protects the cable",
    "For guitar, DJ mixer, speaker, patch and microphone cables",
  ],
  basePrice: "469.00",
  compareAtPrice: "950.00",
  discountPercent: "51.00",
  weightKg: "0.100",
  metaTitle: "fdealz 6.35mm TRS Stereo Male Solder Plug (Pack of 5)",
  metaDescription:
    "Buy fdealz pack of 5 6.35mm (1/4 inch) TRS stereo male solder plugs with nickel-plated die-cast shell and spring strain relief for guitar, DJ, speaker and microphone cables.",
  metaKeywords:
    "6.35mm stereo plug, 1/4 inch trs plug, jack plug solder, guitar cable connector, 6.35mm male connector, fdealz",
  image: {
    url: `${TRS_PLUG_IMAGES}/1.png`,
    altText: "fdealz 6.35mm TRS stereo male solder plug with metal shell, spring strain relief and insulating sleeve",
  },
  gallery: [
    {
      url: `${TRS_PLUG_IMAGES}/2.png`,
      altText: "6.35mm plugs used with guitars, DJ mixers, amplifiers and microphones",
    },
  ],
  specs: [
    { label: "Connector Type", value: "6.35mm (1/4 inch) TRS Stereo Male Plug", groupName: "Connectivity" },
    { label: "Termination", value: "Solder", groupName: "Connectivity" },
    { label: "Cable Diameter", value: "Up to 7.0", unit: "mm", groupName: "Connectivity" },
    { label: "Design", value: "Straight", groupName: "General" },
    { label: "Shell", value: "Nickel-Plated Die-Cast Metal", groupName: "Construction" },
    { label: "Strain Relief", value: "Spring", groupName: "Construction" },
    { label: "Colour", value: "Silver", groupName: "General" },
    { label: "Compatibility", value: "Guitar, DJ Mixer, Speaker, Patch and Microphone Cables", groupName: "Compatibility" },
    { label: "Package Contents", value: "5 x 6.35mm Stereo Connector for soldering", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-635-TRS-SOLDER-5PK-STD", name: "6.35MM Stereo [ 5 Pieces ]", price: "469.00", mrp: "950.00", stock: 50, isDefault: true },
  ],
};

// fdealz 30 cm 90 degree RJ45 male to female panel mount extension cable.
// Added as a DRAFT: no product photos yet; upload them in the admin panel, then publish.
export const rj45RightAnglePanelExtension30cm: SeedProduct = {
  slug: "fdealz-30cm-90-degree-rj45-male-to-female-panel-mount-extension-cable",
  name: "[ 30 CM ] 90 Degree RJ45 Ethernet Extension Cable, RJ45 Male to Female Ethernet Network Connector Screw Panel Mount Extension Cable, 8P8C Network Extension for Router, Set Top Box",
  sku: "FDZ-RJ45-90-MF-PNL-30CM",
  modelNumber: "FDZ-RJ45-90-MF",
  status: ProductStatus.DRAFT,
  shortDescription:
    "30 cm RJ45 Ethernet extension cable with a 90 degree shielded male plug and a shielded female screw panel mount socket, gold-plated contacts, hot swap and no driver needed, for routers, PCs, switches and set top boxes.",
  description: [
    "RJ45 Ethernet extender. Connector 1: 90 degree (bend) RJ45 shielded male plug. Connector 2: RJ45 female shielded screw panel mounting hole plug. Works with any Ethernet cable extension, so you can surf the Internet, watch videos and download files fast.",
    "RJ45 Ethernet extender with gold-plated contacts to ensure high-speed and efficient signal transmission. The up-sloping compact design and compact shape save space. Panel mount cables have mounting heads and screws for use with equipment or wiring, and protect computer network ports from constant plugging and unplugging.",
    "The 90-degree Ethernet adapter makes it more convenient to use the RJ45 port to connect network devices. The 90 degree elbow design can be used in narrow spaces like behind furniture or behind a TV. It avoids continuous plugging and unplugging of the network port, preventing the network cable from being bent and damaged. A wired RJ45 Ethernet connection gives stable signal transmission and is faster than WiFi.",
    "Easy to install: supports hot swap, no driver required. Black colour, length about 30 CM. Used for computer servers, PCs, routers, printers, switches, network media players and other equipment.",
    "Package Contents: 1 x 90 Degree RJ45 Ethernet Extension Cable [ 30 CM ]",
  ],
  highlights: [
    "90 degree shielded RJ45 male plug to shielded RJ45 female panel mount socket",
    "Gold-plated contacts for high-speed signal transmission",
    "Screw panel mount protects network ports from wear",
    "Hot swap, no driver required",
    "Black, about 30 cm",
  ],
  basePrice: "359.00",
  compareAtPrice: "749.00",
  discountPercent: "52.00",
  weightKg: "0.050",
  metaTitle: "fdealz 30cm 90 Degree RJ45 Male to Female Panel Mount Extension Cable",
  metaDescription:
    "Buy fdealz 30 cm 90 degree RJ45 (8P8C) male to female Ethernet extension cable with screw panel mount socket for routers, set top boxes and network panels.",
  metaKeywords:
    "rj45 panel mount extension, rj45 male to female cable, 90 degree ethernet cable, 8p8c extension, panel mount ethernet, fdealz",
  specs: [
    { label: "Connector A", value: "RJ45 (8P8C) Shielded Male Plug, 90 Degree (Bend)", groupName: "Connectivity" },
    { label: "Connector B", value: "RJ45 (8P8C) Shielded Female Socket, Screw Panel Mount", groupName: "Connectivity" },
    { label: "Cable Type", value: "Ethernet Network Extension", groupName: "Connectivity" },
    { label: "Contacts", value: "Gold-Plated", groupName: "Construction" },
    { label: "Installation", value: "Hot Swap, No Driver Required", groupName: "Compatibility" },
    { label: "Cable Length", value: "30", unit: "cm", groupName: "General" },
    { label: "Colour", value: "Black", groupName: "General" },
    { label: "Compatibility", value: "Computer Servers, PCs, Routers, Printers, Switches, Network Media Players, Set Top Boxes", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 x 90 Degree RJ45 Ethernet Extension Cable [ 30 CM ]", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-RJ45-90-MF-PNL-30CM-STD", name: "30 CM", price: "359.00", mrp: "749.00", stock: 30, isDefault: true },
  ],
};

// fdealz 6.35mm stereo male to dual 6.35mm female audio splitter cable, 0.3 m and 3 m.
// Draft until its photos are uploaded: the listing came without product images.
export const stereo635MaleToDual635FemaleSplitter: SeedProduct = {
  slug: "fdealz-6-35mm-stereo-male-to-dual-6-35mm-female-audio-splitter-cable",
  name: "6.35mm Stereo Audio Splitter Cable, 1/4 Inch TRS Stereo Male to Dual 6.35mm (1/4 Inch) TRS Female Adapter, 2-Port Headphone Audio Y Splitter Cable for Headphones, Studio Monitors, Audio Interfaces, Audio Mixer, Amplifier",
  sku: "FDZ-635M-2X635F-SPLIT",
  modelNumber: "FDZ-635M-2X635F",
  status: ProductStatus.DRAFT,
  shortDescription:
    "6.35mm (1/4 inch) TRS stereo male to dual 6.35mm TRS female Y splitter cable in 0.3 m and 3 m lengths, with a 24K gold-plated male plug, for headphones, studio monitors, audio interfaces, mixers and home recording.",
  description: [
    "6.35mm (1/4 Inch) audio splitter with a 24K gold-plated connector on the male end and PVC chrome plated female connectors on the other end for high-fidelity audio transmission, delivering an exceptional listening experience for music enthusiasts. 6.35mm (1/4 Inch) Audio Splitter, 1/4 Inch TRS to Dual 1/4 Inch TRS Female for Headphones.",
    "This 6.35mm (1/4 Inch) splitter is designed to withstand wear and tear, ensuring long-lasting durability and a secure audio connection. Robust shielding minimizes external electromagnetic interference, providing a clear and noise-free audio experience.",
    "This versatile splitter works with a variety of audio devices such as home theaters, sound systems, amplifiers and mixers, making it a must-have accessory for your audio setup.",
    "The 6.35mm (1/4 Inch) splitter is simple to install, offering a hassle-free solution for expanding your audio connections. We are dedicated to providing high-quality products and exceptional customer service. If you have any issues during your purchase or usage, we are always here to help.",
    "Package Contents: 1 x 6.35 Stereo Male to 2 x 6.35 Female Cable [ 30 CM or 300 CM, as per the style chosen ]",
  ],
  highlights: [
    "6.35mm (1/4 inch) TRS stereo male to 2 x 6.35mm TRS female",
    "24K gold-plated male plug, chrome plated female sockets",
    "Shielded cable for clear, noise-free audio",
    "For headphones, studio monitors, audio interfaces, amplifiers and mixers",
    "Available in 30 cm and 3 m lengths",
  ],
  basePrice: "595.00",
  compareAtPrice: "1100.00",
  discountPercent: "46.00",
  weightKg: "0.060",
  metaTitle: "fdealz 6.35mm Stereo Male to Dual 6.35mm Female Splitter Cable, 0.3m / 3m",
  metaDescription:
    "Buy fdealz 0.3 m or 3 m 6.35mm (1/4 inch) TRS stereo male to dual 6.35mm female Y splitter cable with gold-plated plug for headphones, studio monitors and audio interfaces.",
  metaKeywords:
    "6.35mm splitter, 1/4 inch y splitter, 6.35mm male to dual female, trs y adapter, headphone splitter 6.35mm, fdealz",
  specs: [
    { label: "Connector A", value: "6.35mm (1/4 inch) TRS Stereo Male, 24K Gold-Plated", groupName: "Connectivity" },
    { label: "Connector B", value: "2 x 6.35mm (1/4 inch) TRS Stereo Female, Chrome Plated", groupName: "Connectivity" },
    { label: "Cable Type", value: "Y Splitter, Shielded", groupName: "Connectivity" },
    { label: "Cable Length", value: "30 cm / 300 cm (3 m)", groupName: "General" },
    { label: "Compatibility", value: "Headphones, Studio Monitors, Audio Interfaces, Home Theaters, Amplifiers, Mixers, Home Recording Equipment", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 x 6.35 Stereo Male to 2 x 6.35 Female Cable [ 30 CM or 300 CM ]", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-635M-2X635F-SPLIT-30CM", name: "6.35 Stereo Male to 2 x 6.35 Female (30 CM)", price: "595.00", mrp: "1100.00", stock: 30, isDefault: true },
    { sku: "FDZ-635M-2X635F-SPLIT-300CM", name: "6.35mm - 2 x 6.35mm (300 CM)", price: "999.00", mrp: "1900.00", stock: 30 },
  ],
};

// fdealz 30 cm 6.35mm stereo male to 2 x 3.5mm stereo female audio splitter cable.
// Draft until its photos are uploaded: the listing came without product images.
export const stereo635MaleToDual35FemaleSplitter30cm: SeedProduct = {
  slug: "fdealz-6-35mm-stereo-male-to-2-x-3-5mm-stereo-female-splitter-cable-30cm",
  name: "[ 30 CM Length ] 6.35 Stereo Male to 2 x 3.5mm Stereo Female Cable, 6.35mm (1/4 Inch) Audio Splitter, 1/4 Inch TRS to Dual 1/8 Inch TRS Female for Headphones Speakers Guitars Audio System",
  sku: "FDZ-635M-2X35F-SPLIT-30CM",
  modelNumber: "FDZ-635M-2X35F",
  status: ProductStatus.DRAFT,
  shortDescription:
    "30 cm 6.35mm (1/4 inch) TRS stereo male to dual 3.5mm (1/8 inch) TRS stereo female Y splitter cable with gold-plated connectors, for headphones, speakers, guitars and audio systems.",
  description: [
    "6.35mm (1/4 Inch) audio splitter with a 24K gold-plated connector on the male end and gold-plated female 3.5mm stereo connectors on the other end for high-fidelity audio transmission, delivering an exceptional listening experience for music enthusiasts. 1/4 Inch TRS to Dual 1/8 Inch TRS Female for Headphones, Speakers, Guitars and Audio Systems.",
    "This 6.35mm (1/4 Inch) splitter is designed to withstand wear and tear, ensuring long-lasting durability and a secure audio connection. Robust shielding minimizes external electromagnetic interference, providing a clear and noise-free audio experience.",
    "This versatile splitter works with a variety of audio devices such as home theaters, sound systems, amplifiers and mixers, making it a must-have accessory for your audio setup.",
    "The 6.35mm (1/4 Inch) splitter is simple to install, offering a hassle-free solution for expanding your audio connections. We are dedicated to providing high-quality products and exceptional customer service. If you have any issues during your purchase or usage, we are always here to help.",
    "Package Contents: 1 x 6.35 Stereo Male to 2 x 3.5mm Stereo Female Cable [ 30 CM ]",
  ],
  highlights: [
    "6.35mm (1/4 inch) TRS stereo male to 2 x 3.5mm (1/8 inch) TRS stereo female",
    "24K gold-plated male plug, gold-plated 3.5mm female sockets",
    "Shielded cable for clear, noise-free audio",
    "For headphones, speakers, guitars, amplifiers, mixers and home theaters",
    "Length 30 cm",
  ],
  basePrice: "599.00",
  compareAtPrice: "1199.00",
  discountPercent: "50.00",
  weightKg: "0.050",
  metaTitle: "fdealz 30cm 6.35mm Stereo Male to 2 x 3.5mm Stereo Female Splitter Cable",
  metaDescription:
    "Buy fdealz 30 cm 6.35mm (1/4 inch) TRS stereo male to dual 3.5mm (1/8 inch) TRS female Y splitter cable with gold-plated connectors for headphones, speakers and guitars.",
  metaKeywords:
    "6.35mm to 3.5mm splitter, 1/4 inch to dual 1/8 inch, 6.35mm male to 2 x 3.5mm female, trs y splitter, headphone splitter, fdealz",
  specs: [
    { label: "Connector A", value: "6.35mm (1/4 inch) TRS Stereo Male, 24K Gold-Plated", groupName: "Connectivity" },
    { label: "Connector B", value: "2 x 3.5mm (1/8 inch) TRS Stereo Female, Gold-Plated", groupName: "Connectivity" },
    { label: "Cable Type", value: "Y Splitter, Shielded", groupName: "Connectivity" },
    { label: "Cable Length", value: "30", unit: "cm", groupName: "General" },
    { label: "Compatibility", value: "Headphones, Speakers, Guitars, Home Theaters, Sound Systems, Amplifiers, Mixers", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 x 6.35 Stereo Male to 2 x 3.5mm Stereo Female Cable [ 30 CM ]", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-635M-2X35F-SPLIT-30CM-STD", name: "6.35mm - 2 x 3.5mm (30 CM)", price: "599.00", mrp: "1199.00", stock: 30, isDefault: true },
  ],
};

// fdealz 3.5mm stereo male to XLR male adapter, 1 piece.
const XLR_35_ADAPTER_IMAGES = "/images/products/35mm-stereo-male-to-xlr-male-adapter";

export const stereo35MaleToXlrMaleAdapter: SeedProduct = {
  slug: "fdealz-3-5mm-stereo-trs-male-to-xlr-male-adapter-1-piece",
  name: "[ 1 Piece ] 1/8 inch Stereo TRS to XLR Male Adapter for Speaker Mic Mixer Amplifier (XLR Male to 3.5MM Male), 3.5mm Stereo Male to XLR Male Connector",
  sku: "FDZ-35M-XLRM-ADPT",
  modelNumber: "FDZ-35M-XLRM",
  shortDescription:
    "3.5mm (1/8 inch) TRS stereo male to 3-pin XLR male adapter with a copper nickel plated plug and zinc alloy locking XLR housing, for connecting the stereo output of CD players, phones and laptops to a mixer, amplifier or speaker XLR input.",
  description: [
    "3.5mm TRS Stereo to XLR Adapter: this connector can be used to connect the stereo output of a portable CD player, DVD player and so on to a single XLR line input on the mixing console, mixer or amplifier.",
    "High Compatibility: 3.5mm AUX plug to XLR connector, ideal for connecting to amplifiers, recording equipment, speakers, HI-FI audio systems and mixer boards. Note: used for AUX out to XLR in; it cannot be used from an XLR output to a mic input.",
    "Copper nickel plated 3.5MM plug: for good conductivity and enhanced signal clarity. Ensures stable transmission and provides minimal hum and noise.",
    "Locking design: the XLR end has a lock design, so it connects firmly and stays stable, which solves the problem of frequent cable drops. The XLR plug housing is made of all zinc alloy metal, polished, attractive and durable. The compact size is convenient to carry.",
    "Package Contents: 1 x XLR Male to 3.5MM Stereo Male",
  ],
  highlights: [
    "3.5mm (1/8 inch) TRS stereo male to 3-pin XLR male",
    "For AUX out to XLR in: mixers, amplifiers, speakers, recording equipment",
    "Copper nickel plated 3.5mm plug for low hum and noise",
    "Locking XLR end with zinc alloy metal housing",
    "Compact: 66 mm long, 18 mm wide",
  ],
  basePrice: "599.00",
  compareAtPrice: "950.00",
  discountPercent: "37.00",
  weightKg: "0.030",
  metaTitle: "fdealz 3.5mm Stereo Male to XLR Male Adapter (1 Piece)",
  metaDescription:
    "Buy fdealz 3.5mm (1/8 inch) TRS stereo male to XLR male adapter with locking zinc alloy housing to connect phones, laptops and CD players to mixers, amplifiers and speakers.",
  metaKeywords:
    "3.5mm to xlr male adapter, 1/8 inch trs to xlr, aux to xlr, xlr male to 3.5mm male, xlr adapter, fdealz",
  image: {
    url: `${XLR_35_ADAPTER_IMAGES}/1.png`,
    altText: "fdealz 3.5mm stereo male to XLR male adapter, 66 mm long and 18 mm wide, with a 15 mm 3.5mm plug",
  },
  specs: [
    { label: "Connector A", value: "3.5mm (1/8 inch) TRS Stereo Male, Copper Nickel Plated", groupName: "Connectivity" },
    { label: "Connector B", value: "3-Pin XLR Male, Locking", groupName: "Connectivity" },
    { label: "Signal Direction", value: "AUX Out to XLR In Only", groupName: "Connectivity" },
    { label: "Housing Material", value: "Zinc Alloy Metal", groupName: "Construction" },
    { label: "Length", value: "66", unit: "mm", groupName: "General" },
    { label: "Width", value: "18", unit: "mm", groupName: "General" },
    { label: "3.5mm Plug Length", value: "15", unit: "mm", groupName: "General" },
    { label: "Compatibility", value: "CD Players, DVD Players, Mixers, Amplifiers, Speakers, Recording Equipment, HI-FI Audio Systems", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 x XLR Male to 3.5MM Stereo Male", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-35M-XLRM-ADPT-1PC", name: "3.5MM Male-XLR Male [1 Piece]", price: "599.00", mrp: "950.00", stock: 30, isDefault: true },
  ],
};

// fdealz short high speed HDMI 1.4 cable, flat and round, 27 to 50 cm, 1 or 2 pieces.
const SHORT_HDMI_IMAGES = "/images/products/short-hdmi-cable";

export const shortHdmiCable: SeedProduct = {
  slug: "fdealz-short-high-speed-hdmi-cable-flat-round-27-50cm",
  name: "Short HDMI Cable, Flat / Round, 27 CM to 50 CM Small Length High Speed HDMI Cable - Ultra HD 4K x 2K - HDMI Male to Male - HDMI 1.4 Cable (1 or 2 Pieces)",
  sku: "FDZ-HDMI-SHORT",
  modelNumber: "FDZ-HDMI-MM-14",
  shortDescription:
    "Short high speed HDMI 1.4 male to male cable in flat and round styles, 27 cm to 50 cm, with gold-plated connectors and oxygen-free copper conductors, supporting Ultra HD 4K x 2K, for connecting devices placed next to each other.",
  description: [
    "Flexible & Tangle-resistant Construction: solid, durable patch cable with a good connection that transmits a high fidelity signal to the equipment. Perfect for connecting devices placed next to each other at a short distance.",
    "Minimize Distortion: shielding rejects signal disturbance for quiet operation, and ultra low capacitance gives pure signal transparency. It is wrapped in layers of protective and isolating material to minimize the loss of signal. This high quality HDMI cable connects any HDMI source, such as a 3D player, HDTV or other HDMI device, to an HDMI equipped HDTV or A/V receiver.",
    "Low impedance pure Oxygen-Free Copper: standard HDMI audio / video cable with a solid outside casting, using ultra-pure, oxygen-free copper conductors for low capacitance and pure tone.",
    "Ideal for close-range device connections, with no excess cable clutter. Lightweight, portable cable, suitable for carrying as a mobile accessory.",
    "Wide Application: gold-plated HDMI connectors. Connects computers and other HDMI-enabled devices to TVs, displays, A/V receivers and more. Durable HDMI cable.",
  ],
  highlights: [
    "HDMI 1.4 male to male, Ultra HD 4K x 2K",
    "Short lengths: 27 cm, 30 cm, 47 cm and 50 cm, flat or round",
    "Gold-plated connectors, oxygen-free copper conductors",
    "Shielded for low signal loss and distortion",
    "Single piece or pack of 2",
  ],
  basePrice: "597.00",
  compareAtPrice: "990.00",
  discountPercent: "40.00",
  weightKg: "0.060",
  metaTitle: "fdealz Short HDMI Cable 27-50 CM, Flat / Round, HDMI 1.4 4K",
  metaDescription:
    "Buy fdealz short high speed HDMI 1.4 male to male cables, flat or round, 27 cm to 50 cm, 4K x 2K, with gold-plated connectors. Single piece or pack of 2.",
  metaKeywords:
    "short hdmi cable, 50cm hdmi cable, 30cm hdmi cable, flat hdmi cable, hdmi 1.4 cable, hdmi male to male, fdealz",
  image: {
    url: `${SHORT_HDMI_IMAGES}/10.png`,
    altText: "fdealz short flat HDMI male to male cable with gold-plated connectors",
  },
  gallery: [
    { url: `${SHORT_HDMI_IMAGES}/11.png`, altText: "Flat HDMI cable for set top boxes, TVs, computers, projectors, laptops and game consoles" },
    { url: `${SHORT_HDMI_IMAGES}/12.png`, altText: "High speed flat HDMI M-M cable for PCs, projectors, game consoles, TV boxes, displays and HDTVs" },
    { url: `${SHORT_HDMI_IMAGES}/13.png`, altText: "Gold-plated connectors of the flat HDMI cable, close-up" },
    { url: `${SHORT_HDMI_IMAGES}/14.png`, altText: "Short flat HDMI cable" },
    { url: `${SHORT_HDMI_IMAGES}/15.png`, altText: "Flat HDMI cable with both gold-plated male connectors" },
    { url: `${SHORT_HDMI_IMAGES}/1.png`, altText: "fdealz short round HDMI male to male cables, coiled, with gold-plated connectors" },
    { url: `${SHORT_HDMI_IMAGES}/2.png`, altText: "Gold-plated HDMI male connectors of two short HDMI cables" },
    { url: `${SHORT_HDMI_IMAGES}/3.png`, altText: "HDMI male to male cable connectors, Full HD 1080" },
    { url: `${SHORT_HDMI_IMAGES}/4.png`, altText: "Short round HDMI cable with two gold-plated male connectors" },
    { url: `${SHORT_HDMI_IMAGES}/5.png`, altText: "Close-up of gold-plated HDMI male connectors" },
    {
      url: `${SHORT_HDMI_IMAGES}/6.png`,
      altText: "High speed round HDMI M-M cable for PCs, projectors, game consoles, TV boxes, displays and HDTVs",
    },
    { url: `${SHORT_HDMI_IMAGES}/7.png`, altText: "Pair of round HDMI male to male cables with gold-plated connectors" },
    { url: `${SHORT_HDMI_IMAGES}/8.png`, altText: "Round HDMI cable connectors close-up" },
    { url: `${SHORT_HDMI_IMAGES}/9.png`, altText: "fdealz short round HDMI cable, coiled" },
  ],
  specs: [
    { label: "Connector A", value: "HDMI Type A Male, Gold-Plated", groupName: "Connectivity" },
    { label: "Connector B", value: "HDMI Type A Male, Gold-Plated", groupName: "Connectivity" },
    { label: "HDMI Version", value: "1.4, High Speed", groupName: "Connectivity" },
    { label: "Resolution", value: "Ultra HD 4K x 2K", groupName: "Connectivity" },
    { label: "Conductor", value: "Oxygen-Free Copper", groupName: "Construction" },
    { label: "Cable Shape", value: "Flat or Round, as per the style chosen", groupName: "Construction" },
    { label: "Cable Length", value: "27 cm / 30 cm / 47 cm / 50 cm, as per the style chosen", groupName: "General" },
    { label: "Compatibility", value: "Computers, 3D Players, HDTVs, Displays, A/V Receivers and other HDMI devices", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 or 2 HDMI Cables, as per the style chosen", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-HDMI-50-FLAT-2PC", name: "50 CM / FLAT [ 2 Pieces ]", price: "597.00", mrp: "990.00", stock: 30, isDefault: true },
    { sku: "FDZ-HDMI-50-FLAT-1PC", name: "50 CM / FLAT [ 1 Piece ]", price: "379.00", mrp: "790.00", stock: 30 },
    { sku: "FDZ-HDMI-30-FLAT-1PC", name: "30 CM / FLAT [ 1 Piece ]", price: "399.00", mrp: "790.00", stock: 30 },
    { sku: "FDZ-HDMI-30-FLAT-2PC", name: "30 CM / FLAT [ 2 Pieces ]", price: "599.00", mrp: "990.00", stock: 30 },
    { sku: "FDZ-HDMI-47-ROUND-1PC", name: "47 CM / Round [ 1 Piece ]", price: "305.00", mrp: "790.00", stock: 30 },
    { sku: "FDZ-HDMI-47-ROUND-2PC", name: "47 CM / Round [ 2 Pieces ]", price: "549.00", mrp: "990.00", stock: 30 },
    { sku: "FDZ-HDMI-27-ROUND-2PC", name: "27 CM / Round [ 2 Pieces ]", price: "590.00", mrp: "990.00", stock: 30 },
  ],
};

// fdealz BNC male to dual 4mm banana adapter set: 2 to banana female + 2 to banana male.
const BNC_BANANA_IMAGES = "/images/products/bnc-to-dual-banana-adapter-set";

export const bncToDualBananaAdapterSet4pc: SeedProduct = {
  slug: "fdealz-bnc-male-to-dual-4mm-banana-adapter-set-4-pieces",
  name: "(4 Pieces) 2 × BNC Male to Dual 4mm Banana Female Jack Socket Adapters + 2 × BNC Male to Dual 4mm Banana Male Plug Adapters for Electronic Testing and Measurement Equipment, Complete 4 Piece Adapter Set",
  sku: "FDZ-BNC-BANANA-SET-4PC",
  modelNumber: "FDZ-BNC-2BAN",
  shortDescription:
    "Set of 4 BNC adapters: 2 x BNC male to dual 4mm banana female binding posts and 2 x BNC male to dual 4mm banana male plugs, for oscilloscopes, signal generators, multimeters, radios and other test and measurement equipment.",
  description: [
    "BNC Male Plug to 2 x 4mm Dual Banana Female Jack Socket Binding Post: used for adapting a single BNC plug to a dual banana jack, for example for QRP rigs, odd connections to oscilloscopes and frequency generators, radio antennas, dipole antennas and KX4 radios, and provides isolation for a four terminal network. The binding posts make it easy to connect test leads or additional components, and the double tail hole takes a 5mm banana plug.",
    "BNC Male to Banana Female Dual Binding Posts Adapter: converts from a BNC plug (male pin) to a banana jack (female socket). Connections can be made to the binding posts with spade lugs, banana plugs or wire leads. Withstands high and low temperatures, with electrical insulation.",
    "BNC Male to Banana Male Binding Post RF Coaxial Adapter: keeps both hands free for measurements of controlled voltage. The BNC sleeve is coated to prevent it from starting up. Designed to easily connect your DMM to a BNC test lead. Use this adapter when connecting accessories that have a male BNC output.",
    "Allows hands-free testing in controlled voltage environments (500 Vrms max). The banana plugs are nickel-plated beryllium copper for low contact resistance, and the BNC shell is plated for tarnish resistance. A BNC plug is placed at the end of coaxial cables to link wiring to a piece of electronic equipment, most commonly an audio or visual device.",
    "Package Contents: 2 x BNC Male to Dual 4mm Banana Female Jack Socket Adapter + 2 x BNC Male to Dual 4mm Banana Male Plug Adapter",
  ],
  highlights: [
    "2 x BNC male to dual 4mm banana female binding posts",
    "2 x BNC male to dual 4mm banana male plugs",
    "For oscilloscopes, signal generators, multimeters and radios",
    "Nickel-plated beryllium copper banana plugs, plated BNC shell",
    "Rated 500 Vrms max",
  ],
  basePrice: "1199.00",
  compareAtPrice: "1800.00",
  discountPercent: "33.00",
  weightKg: "0.100",
  metaTitle: "fdealz BNC Male to Dual 4mm Banana Adapter Set (4 Pieces)",
  metaDescription:
    "Buy fdealz set of 4 BNC male to dual 4mm banana adapters: 2 to banana female binding posts and 2 to banana male plugs, for oscilloscopes, signal generators and multimeters.",
  metaKeywords:
    "bnc to banana adapter, bnc male to dual banana, bnc to binding post, 4mm banana adapter, oscilloscope adapter, test equipment adapter, fdealz",
  image: {
    url: `${BNC_BANANA_IMAGES}/1.png`,
    altText: "fdealz BNC male to dual 4mm banana adapter set: 2 banana male and 2 binding post adapters",
  },
  gallery: [
    { url: `${BNC_BANANA_IMAGES}/2.png`, altText: "BNC to binding post adapter with 4mm banana leads and a wire connected" },
    { url: `${BNC_BANANA_IMAGES}/3.png`, altText: "Dimensions of the BNC male to dual banana female binding post adapter, in mm" },
    { url: `${BNC_BANANA_IMAGES}/4.png`, altText: "Two BNC male to dual 4mm banana female binding post adapters" },
    { url: `${BNC_BANANA_IMAGES}/5.png`, altText: "Two BNC male to dual 4mm banana male plug adapters" },
    { url: `${BNC_BANANA_IMAGES}/6.png`, altText: "BNC male to dual 4mm banana male adapter" },
    { url: `${BNC_BANANA_IMAGES}/7.png`, altText: "Dimensions of the BNC male to dual banana male adapter" },
    { url: `${BNC_BANANA_IMAGES}/8.png`, altText: "Close-up of the BNC male connector" },
    { url: `${BNC_BANANA_IMAGES}/9.png`, altText: "BNC male to dual banana male adapter with nickel-plated banana plugs" },
  ],
  specs: [
    { label: "Connector A", value: "BNC Male (4 adapters)", groupName: "Connectivity" },
    { label: "Connector B", value: "2 x Dual 4mm Banana Female Binding Posts, 2 x Dual 4mm Banana Male Plugs", groupName: "Connectivity" },
    { label: "Banana Spacing", value: "19.2", unit: "mm", groupName: "Connectivity" },
    { label: "Voltage Rating", value: "500 Vrms max", groupName: "Electrical" },
    { label: "Banana Plug Material", value: "Nickel-Plated Beryllium Copper", groupName: "Construction" },
    { label: "BNC Shell", value: "Plated, Tarnish Resistant", groupName: "Construction" },
    { label: "Binding Post Adapter Size", value: "38.7 mm tall, BNC 13.3 mm diameter", groupName: "General" },
    { label: "Banana Male Adapter Size", value: "38.5 mm wide, 16.5 mm banana pins, 17.5 mm BNC", groupName: "General" },
    { label: "Compatibility", value: "Oscilloscopes, Signal / Frequency Generators, Multimeters (DMM), QRP Rigs, Radios, Antennas", groupName: "Compatibility" },
    { label: "Package Contents", value: "2 x BNC Male to Dual 4mm Banana Female + 2 x BNC Male to Dual 4mm Banana Male", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-BNC-BANANA-SET-4PC-STD", name: "(BNC M to Banana M) + (BNC M to Banana F)", price: "1199.00", mrp: "1800.00", stock: 30, isDefault: true },
  ],
};

// fdealz 6.35mm (1/4 inch) female to female TRS / TS jack coupler, 1 piece
const COUPLER_635_IMAGES = "/images/products/635-female-to-female-coupler";

export const female635ToFemale635Coupler: SeedProduct = {
  slug: "fdealz-6-35mm-female-to-female-trs-jack-coupler-1-piece",
  name: "[ 1 Piece ] 6.35mm (1/4in) Female to Female 6.35mm (1/4\") TRS Stereo and Mono Jack Adapter Joiner, 6.35 MM to 6.35 MM Female Connector",
  sku: "FDZ-635F-635F-CPLR",
  modelNumber: "FDZ-635F-635F",
  shortDescription:
    "6.35mm (1/4 inch) female to female jack coupler that joins two 1/4 inch cables into one longer cable. Works with TRS stereo and TS mono plugs, for guitar, amplifier, speaker and sound box cables.",
  description: [
    "Extend Cable Length: quickly and easily extend the length of 1/4 inch cables. Simply connect this coupler between two cables to create one convenient longer cable.",
    "Plug and Play: easy to use, designed to plug in easily, with a long service life.",
    "High Quality: this 1/4 inch TRS/TS coupler uses quality conductors and components for convenience, maximum power and clean signal transfer.",
    "Small and Compact: small and light, easy to carry and store. Great for amplifiers, speakers, guitars, sound boxes and more.",
    "Compatible with mono or stereo audio plugs: a 6.35mm (1/4 inch) socket to socket coupler, used to join 2 x 6.35mm jack plugs together or as a gender changer.",
    "Package Contents: 1 x 6.35mm Female to Female Audio Connector",
  ],
  highlights: [
    "6.35mm (1/4 inch) female to 6.35mm female",
    "Joins two 1/4 inch cables into one longer cable",
    "Works with TRS stereo and TS mono plugs",
    "Small, light and ribbed for grip",
    "1 piece",
  ],
  basePrice: "345.00",
  compareAtPrice: "400.00",
  discountPercent: "14.00",
  weightKg: "0.030",
  metaTitle: "fdealz 6.35mm (1/4 inch) Female to Female Jack Coupler, TRS / TS, 1 Piece",
  metaDescription:
    "Buy fdealz 6.35mm (1/4 inch) female to female jack coupler to join two 1/4 inch TRS stereo or TS mono cables, for guitars, amplifiers and speakers.",
  metaKeywords:
    "6.35mm female to female, 1/4 inch coupler, jack joiner, 6.35mm coupler, trs coupler, guitar cable extender, fdealz",
  image: {
    url: `${COUPLER_635_IMAGES}/1.png`,
    altText: "fdealz 6.35mm (1/4 inch) female to female jack coupler",
  },
  gallery: [
    { url: `${COUPLER_635_IMAGES}/2.png`, altText: "6.35mm coupler joining two 1/4 inch mono jack cables" },
    { url: `${COUPLER_635_IMAGES}/3.png`, altText: "6.35mm female socket at the end of the coupler" },
    { url: `${COUPLER_635_IMAGES}/4.png`, altText: "Ribbed grip body of the 6.35mm female to female coupler" },
    { url: `${COUPLER_635_IMAGES}/5.png`, altText: "6.35mm female to female coupler, standing upright" },
  ],
  specs: [
    { label: "Connector A", value: "6.35mm (1/4 inch) Female Jack", groupName: "Connectivity" },
    { label: "Connector B", value: "6.35mm (1/4 inch) Female Jack", groupName: "Connectivity" },
    { label: "Connector Type", value: "6.35mm (1/4 inch) TRS Jack, works with TRS stereo and TS mono plugs", groupName: "Connectivity" },
    { label: "Design", value: "Straight inline coupler / joiner, ribbed grip body", groupName: "General" },
    { label: "Compatibility", value: "Guitars, Amplifiers, Speakers, Sound Boxes, Mixers, Headphones", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 x 6.35mm Female to Female Audio Connector", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-635F-635F-CPLR-STD", name: "6.35mm To 6.35mm F/F", price: "345.00", mrp: "400.00", stock: 30, isDefault: true },
  ],
};

// fdealz 3-pin XLR male to RCA male adapter, 1 piece
const XLR_RCA_IMAGES = "/images/products/xlr-male-to-rca-male-adapter";

export const xlrMaleToRcaMaleAdapter: SeedProduct = {
  slug: "fdealz-xlr-male-to-rca-male-adapter-1-piece",
  name: "[1Piece] XLR Male to RCA Male Adapter, 3-Pin XLR to RCA Audio Connector, RCA to XLR Converter, Microphone Audio Coupler Gender Changer Adapter for Amplifier, Mixer, Speaker, Receiver and Audio Equipment",
  sku: "FDZ-XLRM-RCAM-ADPT",
  modelNumber: "FDZ-XLRM-RCAM",
  shortDescription:
    "3-pin XLR male to RCA (phono) male adapter with a sturdy die-cast metal housing and screw-free design, for connecting players, microphones, guitars, stage lights and mixers between XLR and RCA.",
  description: [
    "Screw Free Design: the RCA male to XLR male converter audio microphone connector adopts a special screw-free design, which is more durable than traditional connectors and does not fall off easily.",
    "Occasion Application: this XLR to phono (RCA) converter is very suitable for XLR audio cable connections of players, microphones, guitars, stage lights, mixers, etc. The connection quality is good.",
    "XLR 3-Pin Male to RCA Male Connector: the RCA male to XLR male adapter has a compact design and a sturdy die-cast housing, designed to turn XLR inputs into (compatible) RCA outputs.",
    "Conductivity and Durability: XLR to RCA microphone connector with high conductivity and super durability. This connector has a long service life, so you can use it with confidence.",
    "Package Contents: 1 x XLR Male to RCA Male Connector",
  ],
  highlights: [
    "3-pin XLR male to RCA (phono) male",
    "Sturdy die-cast metal housing, screw-free design",
    "For players, microphones, guitars, stage lights and mixers",
    "Compact: 2.60 inch (66 mm) long, 0.72 inch (18.3 mm) wide",
    "1 piece",
  ],
  basePrice: "445.00",
  compareAtPrice: "1100.00",
  discountPercent: "60.00",
  weightKg: "0.040",
  metaTitle: "fdealz XLR Male to RCA Male Adapter, 3-Pin XLR to RCA Connector, 1 Piece",
  metaDescription:
    "Buy fdealz 3-pin XLR male to RCA male adapter with die-cast metal housing, an XLR to phono gender changer for amplifiers, mixers, speakers, receivers and microphones.",
  metaKeywords:
    "xlr male to rca male, xlr to rca adapter, rca to xlr converter, xlr to phono, 3 pin xlr adapter, fdealz",
  image: {
    url: `${XLR_RCA_IMAGES}/1.png`,
    altText: "fdealz 3-pin XLR male to RCA male adapter",
  },
  gallery: [
    { url: `${XLR_RCA_IMAGES}/2.png`, altText: "RCA male plug end of the XLR to RCA adapter" },
    { url: `${XLR_RCA_IMAGES}/3.png`, altText: "XLR to RCA adapter with close-ups of the RCA male and 3-pin XLR male ends" },
    { url: `${XLR_RCA_IMAGES}/4.png`, altText: "Dimensions of the XLR to RCA adapter: 2.60 inch long, 0.72 inch wide, 0.54 inch RCA plug" },
  ],
  specs: [
    { label: "Connector A", value: "3-Pin XLR Male", groupName: "Connectivity" },
    { label: "Connector B", value: "RCA (Phono) Male", groupName: "Connectivity" },
    { label: "Housing", value: "Die-cast metal, nickel finish", groupName: "Construction" },
    { label: "Length", value: "66", unit: "mm (2.60 inch)", groupName: "General" },
    { label: "Diameter", value: "18.3", unit: "mm (0.72 inch)", groupName: "General" },
    { label: "RCA Plug Length", value: "13.7", unit: "mm (0.54 inch)", groupName: "General" },
    { label: "Compatibility", value: "Amplifiers, Mixers, Speakers, Receivers, Microphones, Players, Guitars, Stage Lights", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 x XLR Male to RCA Male Connector", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-XLRM-RCAM-ADPT-STD", name: "XLR Male-RCA Male [1 Piece]", price: "445.00", mrp: "1100.00", stock: 30, isDefault: true },
  ],
};

// fdealz 3-pin XLR male to 3-pin XLR male adapter (gender changer), 1 piece.
// The Amazon title says "Male to Female"; the style, bullets and photos are male to male.
const XLR_MM_IMAGES = "/images/products/xlr-male-to-male-adapter";

export const xlrMaleToMaleAdapter: SeedProduct = {
  slug: "fdealz-xlr-3-pin-male-to-male-adapter-1-piece",
  name: "[1 Piece] XLR 3 Pin Male to XLR 3 Pin Male Microphone Adapter, Metal Straight Gender Changer Coupler Connector, Silver XLR Audio Cable Extension Joint Adapter for Microphones, Mixers, Speakers, Professional Audio",
  sku: "FDZ-XLRM-XLRM-ADPT",
  modelNumber: "FDZ-XLRM-XLRM",
  shortDescription:
    "3-pin XLR male to 3-pin XLR male gender changer with an all-metal zinc alloy die-cast nickel-plated housing, to change an XLR input into an XLR output for mixers, microphones, amplifiers, equalizers and speakers.",
  description: [
    "The international standard of audio connectors, reliable transmission of audio frequencies; all-metal construction ensures loss-less signal transmission. Protective shielding for RF and EMI noise elimination.",
    "Great for mixers, microphones, amplifiers, EQ, rack gear, keyboards, guitars, electric pianos, electric drums, etc. The 3-pin XLR male-to-male adapter suits a variety of consoles, amplifiers, equalizers, studio harmonizers, speaker systems, crossovers and other specialized devices that need XLR connections.",
    "High quality, robust and durable all-metal die-cast housing: stable, durable and flexible, works perfectly.",
    "The XLR connector is a high quality metal shielded type with positive locking. The housing is high strength zinc alloy die-cast with nickel plating, and the adapter parts are secured with screws to make it more solid and reliable.",
    "The XLR male-to-male adapter is designed to change an XLR input into an XLR output. It has two connectors: Connection A: 3-pin XLR male; Connection B: 3-pin XLR male.",
    "Packing Contents: 1 x XLR Male to Male Connector",
  ],
  highlights: [
    "3-pin XLR male to 3-pin XLR male gender changer",
    "Changes an XLR input into an XLR output",
    "Zinc alloy die-cast housing, nickel plated, screw secured",
    "Shielded against RF and EMI noise",
    "Pin 1 ground, pin 2 hot, pin 3 cold, wired straight through",
  ],
  basePrice: "399.00",
  compareAtPrice: "900.00",
  discountPercent: "56.00",
  weightKg: "0.040",
  metaTitle: "fdealz XLR 3 Pin Male to Male Adapter, Metal Gender Changer, 1 Piece",
  metaDescription:
    "Buy fdealz 3-pin XLR male to male adapter with zinc alloy die-cast housing, a gender changer for microphones, mixers, amplifiers, equalizers and speakers.",
  metaKeywords:
    "xlr male to male, xlr gender changer, xlr coupler, 3 pin xlr adapter, xlr male adapter, fdealz",
  image: {
    url: `${XLR_MM_IMAGES}/1.png`,
    altText: "fdealz 3-pin XLR male to male adapter",
  },
  gallery: [
    { url: `${XLR_MM_IMAGES}/2.png`, altText: "3-pin XLR male end of the metal gender changer" },
    { url: `${XLR_MM_IMAGES}/3.png`, altText: "XLR male to male adapter for amplifiers, speakers, equalizers, mixing consoles, decoders and CD players" },
    { url: `${XLR_MM_IMAGES}/4.png`, altText: "XLR male to male adapter from three angles" },
    { url: `${XLR_MM_IMAGES}/5.png`, altText: "Wiring of the 3-pin XLR male to male adapter: pin 1 ground, pin 2 hot, pin 3 cold" },
  ],
  specs: [
    { label: "Connector A", value: "3-Pin XLR Male", groupName: "Connectivity" },
    { label: "Connector B", value: "3-Pin XLR Male", groupName: "Connectivity" },
    { label: "Wiring", value: "Straight through: pin 1 ground, pin 2 hot, pin 3 cold", groupName: "Connectivity" },
    { label: "Housing", value: "Zinc alloy die-cast, nickel plated, screw secured", groupName: "Construction" },
    { label: "Shielding", value: "Metal shielded against RF and EMI noise", groupName: "Construction" },
    { label: "Compatibility", value: "Microphones, Mixers, Amplifiers, Equalizers, Speakers, Rack Gear, Keyboards, Electric Pianos and Drums", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 x XLR Male to Male Connector", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-XLRM-XLRM-ADPT-STD", name: "XLR Male - Male [1 Piece]", price: "399.00", mrp: "900.00", stock: 30, isDefault: true },
  ],
};

// fdealz 3-pin XLR female to 3-pin XLR female adapter (gender changer), 1 piece
const XLR_FF_IMAGES = "/images/products/xlr-female-to-female-adapter";

export const xlrFemaleToFemaleAdapter: SeedProduct = {
  slug: "fdealz-xlr-3-pin-female-to-female-adapter-1-piece",
  name: "[ 1 Piece ] XLR 3 Pin Female to Female Adapter, XLR 3-Pin Female to Female Microphone Line Connector, Professional 3-Pole XLR Cable Gender Changer Coupler, Metal Adapter, Silver [ 1 Piece ]",
  sku: "FDZ-XLRF-XLRF-ADPT",
  modelNumber: "FDZ-XLRF-XLRF",
  shortDescription:
    "3-pin XLR female to 3-pin XLR female gender changer coupler with an all-metal die-cast housing and brass-plated nickel contacts, to join two male XLR cables or extend a microphone line.",
  description: [
    "Conversion Type: 3 Pin XLR Female to XLR Female adapter.",
    "Robust and durable all-metal housing. Professional appearance and ingenious design, sturdy die-cast housing, high quality and durable.",
    "The contact material is brass-plated nickel, which ensures low loss of audio transmission and high fidelity of sound quality.",
    "The 3-pin female adapter can be used to extend the audio signal.",
    "Protective shielding for RF and EMI noise elimination.",
    "Package Contents: 1 x Female XLR to Female XLR Connector",
  ],
  highlights: [
    "3-pin XLR female to 3-pin XLR female gender changer",
    "Joins two male XLR ends to extend a line",
    "All-metal die-cast housing with latch locks",
    "Brass-plated nickel contacts, RF / EMI shielded",
    "1 piece",
  ],
  basePrice: "412.00",
  compareAtPrice: "690.00",
  discountPercent: "40.00",
  weightKg: "0.040",
  metaTitle: "fdealz XLR 3 Pin Female to Female Adapter, Metal Gender Changer, 1 Piece",
  metaDescription:
    "Buy fdealz 3-pin XLR female to female adapter with all-metal die-cast housing and brass-plated nickel contacts, a coupler for microphones, mixers, amplifiers and recorders.",
  metaKeywords:
    "xlr female to female, xlr gender changer, xlr coupler, 3 pin xlr female adapter, mic cable joiner, fdealz",
  image: {
    url: `${XLR_FF_IMAGES}/1.png`,
    altText: "fdealz 3-pin XLR female to female adapter",
  },
  gallery: [
    { url: `${XLR_FF_IMAGES}/2.png`, altText: "3-pin XLR female socket of the female to female coupler" },
    { url: `${XLR_FF_IMAGES}/3.png`, altText: "XLR female to female adapter, standing upright" },
    { url: `${XLR_FF_IMAGES}/4.png`, altText: "XLR female to female adapter for amplifiers, sound boxes, mixing consoles, recorders and microphones" },
  ],
  specs: [
    { label: "Connector A", value: "3-Pin XLR Female", groupName: "Connectivity" },
    { label: "Connector B", value: "3-Pin XLR Female", groupName: "Connectivity" },
    { label: "Contacts", value: "Brass-plated nickel", groupName: "Construction" },
    { label: "Housing", value: "All-metal die-cast, with latch locks", groupName: "Construction" },
    { label: "Shielding", value: "Protective shielding against RF and EMI noise", groupName: "Construction" },
    { label: "Compatibility", value: "Microphones, Mixing Consoles, Amplifiers, Sound Boxes, Recorders", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 x Female XLR to Female XLR Connector", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-XLRF-XLRF-ADPT-STD", name: "XLR Female - Female [1 Piece]", price: "412.00", mrp: "690.00", stock: 30, isDefault: true },
  ],
};

// fdealz USB 3.0 90 degree male to female adapters, one up and one down angle, 2 pieces
const USB3_ANGLE_IMAGES = "/images/products/usb3-90-degree-up-down-adapter-2pc";

export const usb3AngleAdapterUpDown2pc: SeedProduct = {
  slug: "fdealz-usb-3-0-90-degree-male-to-female-up-down-adapter-2-pieces",
  name: "[ 2 Pieces ] USB 3.0 Adapter 90 Degree Male to Female Combo Vertical Up and Down Angle Coupler Connector",
  sku: "FDZ-USB3-90-UPDN-2PC",
  modelNumber: "FDZ-USB3-90-UPDN",
  shortDescription:
    "Pair of USB 3.0 male to female 90 degree angle adapters, one up and one down, so cables and pen drives sit flat against laptops, desktops, TVs and wall-mounted devices. Supports 5 Gbps SuperSpeed.",
  description: [
    "Avoid Damage to USB Cables: these adapters keep your cables tight to your laptop or computer so they don't stick out and get damaged or broken.",
    "Save Space: these adapters let you keep using your USB ports without worrying about them being too close to the side of your desk or wall.",
    "Good Quality and Affordable: made of plastic, alloy and brass, with a copper plug, membrane, copper foil and outer mould, so the signal is not disturbed or weakened by the adapter.",
    "USB 3.0 High Speed: SuperSpeed USB 3.0, supports data transfer rates of up to 5 Gbps.",
    "Angle Design, Easy to Extend: the 90-degree elbow design suits places close to corners and small spaces, such as wall-mounted TVs and computer cabinets.",
    "Package Contents: 1 x USB 3.0 Up 90 Angle Adapter Plug Converter and 1 x USB 3.0 Down 90 Angle Adapter Plug Converter",
  ],
  highlights: [
    "USB 3.0 male to female, 90 degree angle",
    "2 pieces: one up angle and one down angle",
    "SuperSpeed data transfer up to 5 Gbps",
    "Keeps cables flat, saves space near walls and desks",
    "For laptops, desktops, smart TVs, set top boxes and hard drives",
  ],
  basePrice: "499.00",
  compareAtPrice: "900.00",
  discountPercent: "45.00",
  weightKg: "0.030",
  metaTitle: "fdealz USB 3.0 90 Degree Male to Female Adapter, Up and Down Angle, 2 Pieces",
  metaDescription:
    "Buy fdealz pack of 2 USB 3.0 90 degree male to female angle adapters (up and down), 5 Gbps, for laptops, desktops, smart TVs and wall-mounted devices.",
  metaKeywords:
    "usb 3.0 90 degree adapter, usb right angle adapter, usb up angle, usb down angle, usb male to female elbow, fdealz",
  image: {
    url: `${USB3_ANGLE_IMAGES}/1.png`,
    altText: "fdealz USB 3.0 90 degree male to female adapters, up and down angle, 2 pieces",
  },
  gallery: [
    { url: `${USB3_ANGLE_IMAGES}/2.png`, altText: "Two USB 3.0 90 degree adapters showing the female ports" },
    { url: `${USB3_ANGLE_IMAGES}/3.png`, altText: "USB 3.0 90 degree adapter plugged into a laptop port" },
    { url: `${USB3_ANGLE_IMAGES}/4.png`, altText: "USB 3.0 90 degree angle design: up and down versions" },
    { url: `${USB3_ANGLE_IMAGES}/5.png`, altText: "Angle design for corners and small spaces such as wall-mounted TVs and computer cabinets" },
    { url: `${USB3_ANGLE_IMAGES}/6.png`, altText: "Works with USB chargers, smart TVs, desktops, laptops, set top boxes, hard drives and DVD players" },
  ],
  specs: [
    { label: "Connector A", value: "USB 3.0 Type-A Male", groupName: "Connectivity" },
    { label: "Connector B", value: "USB 3.0 Type-A Female", groupName: "Connectivity" },
    { label: "Angle", value: "90 degree: 1 x up, 1 x down", groupName: "Connectivity" },
    { label: "Data Rate", value: "Up to 5 Gbps (USB 3.0 SuperSpeed)", groupName: "Performance" },
    { label: "Material", value: "Plastic, alloy and brass; copper plug and copper foil shielding", groupName: "Construction" },
    { label: "Compatibility", value: "Desktops, Laptops, Servers, Smart TVs, Set Top Boxes, Hard Drives, USB Chargers, DVD Players", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 x USB 3.0 Up 90 Degree Adapter + 1 x USB 3.0 Down 90 Degree Adapter", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-USB3-90-UPDN-2PC-STD", name: "[ 2 Pieces ] USB 3.0 M / F Coupler 90°", price: "499.00", mrp: "900.00", stock: 30, isDefault: true },
  ],
};

// fdealz 4mm banana socket binding posts, 2 black + 2 red, 4 pieces
const BINDING_POST_IMAGES = "/images/products/binding-post-4mm-banana-socket-4pc";

export const bindingPost4mmBananaSocket4pc: SeedProduct = {
  slug: "fdealz-speaker-terminal-binding-post-4mm-banana-socket-4-pieces",
  name: "[ 4 Pieces ] Test Probe Audio Speaker Terminal Binding Post Banana Plug Jack Socket Adapter Connector 4mm Panel Mount Banana Socket Plug ; 2 Black, 2 Red",
  sku: "FDZ-BINDPOST-4MM-4PC",
  modelNumber: "FDZ-BINDPOST-4MM",
  shortDescription:
    "Set of 4 panel mount speaker terminal binding posts (2 black, 2 red) with gold-plated threaded studs and 4mm banana sockets, for amplifiers, speakers, mixers, test probes and DIY audio projects.",
  description: [
    "High quality for long lasting service and excellent performance: this banana socket is made of high quality gilded material, with good conductivity, resistance to insertion wear, anti-oxidation and durability.",
    "Temperature resistance and high insulation for safe use: this banana jack socket uses high temperature, high pressure resistant and highly insulating material for safe and stable use.",
    "Easy to install and wire: the screw on the back screws up or down, making the wire easy to install.",
    "Ideal test probe, speaker terminal and binding post banana plug jack socket: maximum signal transmission durability, suitable for 4mm banana plugs and speaker terminals.",
    "Package Contents: 4 x Binding Post (2 Black, 2 Red), each with nuts and washers",
  ],
  highlights: [
    "4 binding posts: 2 black and 2 red",
    "Takes 4mm banana plugs, or bare wire on the post",
    "Gold-plated threaded stud with nuts and washers",
    "High temperature, high insulation body",
    "50 mm tall, 15.7 mm wide, panel mount",
  ],
  basePrice: "390.00",
  compareAtPrice: "600.00",
  discountPercent: "35.00",
  weightKg: "0.060",
  metaTitle: "fdealz Speaker Terminal Binding Post, 4mm Banana Socket, 4 Pieces (2 Black, 2 Red)",
  metaDescription:
    "Buy fdealz set of 4 panel mount speaker terminal binding posts with 4mm banana sockets and gold-plated studs, 2 black and 2 red, for amplifiers, speakers and test probes.",
  metaKeywords:
    "binding post, speaker terminal, 4mm banana socket, banana jack, panel mount binding post, amplifier terminal, fdealz",
  image: {
    url: `${BINDING_POST_IMAGES}/1.png`,
    altText: "fdealz speaker terminal binding posts, 2 black and 2 red, 4 pieces",
  },
  gallery: [
    { url: `${BINDING_POST_IMAGES}/2.png`, altText: "Speaker binding post for banana jack adapter connectors" },
    { url: `${BINDING_POST_IMAGES}/3.png`, altText: "Binding post size: 5 cm tall, 1.57 cm wide" },
    { url: `${BINDING_POST_IMAGES}/4.png`, altText: "4mm banana sockets of the black and red binding posts" },
    { url: `${BINDING_POST_IMAGES}/5.png`, altText: "Black and red binding posts with gold-plated studs" },
    { url: `${BINDING_POST_IMAGES}/6.png`, altText: "Black and red binding posts standing upright" },
    { url: `${BINDING_POST_IMAGES}/7.png`, altText: "Binding posts for DIY projects, amplifiers, mixers and speakers" },
    { url: `${BINDING_POST_IMAGES}/8.png`, altText: "Binding post parts: body, threaded stud, nuts and washers" },
  ],
  specs: [
    { label: "Type", value: "Panel mount speaker terminal binding post", groupName: "Connectivity" },
    { label: "Socket", value: "4mm banana socket", groupName: "Connectivity" },
    { label: "Stud", value: "Gold-plated threaded stud with nuts and washers", groupName: "Construction" },
    { label: "Body", value: "High temperature, high insulation plastic", groupName: "Construction" },
    { label: "Height", value: "50", unit: "mm (1.9 inch)", groupName: "General" },
    { label: "Width", value: "15.7", unit: "mm (0.6 inch)", groupName: "General" },
    { label: "Colour", value: "2 Black, 2 Red", groupName: "General" },
    { label: "Compatibility", value: "Amplifiers, Speakers, Mixers, Test Probes, DIY Audio Projects", groupName: "Compatibility" },
    { label: "Package Contents", value: "4 x Binding Post (2 Black, 2 Red)", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-BINDPOST-4MM-4PC-STD", name: "Binding Post Connector [ 4 Pieces ]", price: "390.00", mrp: "600.00", stock: 30, isDefault: true },
  ],
};

// fdealz 4mm gold plated screw banana plugs, 10 red + 10 black, 20 pieces
const BANANA_20_IMAGES = "/images/products/banana-plug-4mm-gold-20pc";

export const bananaPlug4mmGold20pc: SeedProduct = {
  slug: "fdealz-4mm-gold-plated-banana-plug-speaker-connector-20-pieces",
  name: "[ 20 Pieces ] Gold Plated Banana Audio Connector ; 4mm Audio Speaker Wire Cable Screw Banana Plug Connector Adapter Red 10 Pieces, Black 10 Pieces",
  sku: "FDZ-BANANA-4MM-20PC",
  modelNumber: "FDZ-BANANA-4MM",
  shortDescription:
    "Set of 20 gold-plated 4mm banana plugs (10 red, 10 black) with screw terminals, for speaker wire up to 3 mm diameter. No soldering needed, and they stack with other 4mm banana plugs.",
  description: [
    "Gold plated contacts.",
    "The pin is the standard 4mm diameter, fitted for most speakers worldwide.",
    "The plugs can be stacked with existing 4mm banana plugs.",
    "Compatible with speaker cables up to 3mm diameter. Screw connector fitting, no soldering required.",
    "Package Contents: 20 Pieces Banana plug audio jack connectors (10 Black + 10 Red)",
  ],
  highlights: [
    "20 banana plugs: 10 red and 10 black",
    "Standard 4mm gold-plated pin",
    "Screw terminal, no soldering needed",
    "Takes speaker cable up to 3 mm diameter",
    "Stackable with other 4mm banana plugs",
  ],
  basePrice: "610.00",
  compareAtPrice: "1150.00",
  discountPercent: "47.00",
  weightKg: "0.080",
  metaTitle: "fdealz 4mm Gold Plated Banana Plugs, Screw Type, 20 Pieces (10 Red, 10 Black)",
  metaDescription:
    "Buy fdealz set of 20 gold-plated 4mm screw banana plugs, 10 red and 10 black, for speaker wire up to 3 mm, no soldering, stackable.",
  metaKeywords:
    "banana plug, 4mm banana plug, speaker banana connector, gold plated banana plug, speaker wire plug, fdealz",
  image: {
    url: `${BANANA_20_IMAGES}/7.png`,
    altText: "fdealz 20 gold-plated 4mm banana plugs, 10 red and 10 black",
  },
  gallery: [
    { url: `${BANANA_20_IMAGES}/1.png`, altText: "20 banana plugs laid out in pairs of black and red" },
    { url: `${BANANA_20_IMAGES}/2.png`, altText: "Red and black 4mm banana plugs with gold-plated pins" },
    { url: `${BANANA_20_IMAGES}/3.png`, altText: "Black and red banana plug pair" },
    { url: `${BANANA_20_IMAGES}/4.png`, altText: "Single red 4mm banana plug" },
    { url: `${BANANA_20_IMAGES}/5.png`, altText: "Banana plugs, red and black" },
    { url: `${BANANA_20_IMAGES}/6.png`, altText: "Banana plugs connected to speaker terminals" },
  ],
  specs: [
    { label: "Plug Type", value: "4mm Banana Plug, screw terminal", groupName: "Connectivity" },
    { label: "Contacts", value: "Gold plated", groupName: "Construction" },
    { label: "Cable Size", value: "Speaker cable up to 3 mm diameter", groupName: "Connectivity" },
    { label: "Fitting", value: "Screw connector, no soldering required; stackable", groupName: "Construction" },
    { label: "Colour", value: "10 Red, 10 Black", groupName: "General" },
    { label: "Compatibility", value: "Speakers, Amplifiers, AV Receivers, Binding Posts with 4mm sockets", groupName: "Compatibility" },
    { label: "Package Contents", value: "20 x Banana Plug (10 Black + 10 Red)", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-BANANA-4MM-20PC-STD", name: "[ 20 Pieces ] 4mm Gold Banana Plug", price: "610.00", mrp: "1150.00", stock: 30, isDefault: true },
  ],
};

// fdealz 1 m USB 3.0 + 3.5mm AUX flush mount dash panel extension cable (round)
const FLUSH_USB_AUX_IMAGES = "/images/products/usb3-aux-flush-mount-cable-1m";

export const usb3AuxFlushMountCable1m: SeedProduct = {
  slug: "fdealz-usb-3-0-and-3-5mm-aux-flush-mount-cable-1-meter",
  name: "[ 1 Meter ] USB 3.0 Flush Mount Cable - USB 3.0 and 3.5mm Aux Extention Mount, Flush, Dash, Panel Mount Cable 1/8 AUX for Car Bike Boat Motorcycle Radio Stereo Android Wince GPS",
  sku: "FDZ-USB3-AUX-FLUSH-1M",
  modelNumber: "FDZ-USB3-AUX-FLUSH",
  shortDescription:
    "1 m USB 3.0 and 3.5mm AUX male to female flush mount extension cable with a round panel socket, dust cover and mounting bracket, to bring your car stereo's USB and AUX inputs to the dashboard of a car, bike, boat or motorcycle.",
  description: [
    "USB 3.0 & 3.5mm male to USB 3.0 & 3.5mm AUX female flush mount dash panel extension cable with mounting bracket, designed for cars, boats, motorcycles, bikes, trailers, etc. The USB mount cable gives high data transmission efficiency and fast charging, and the 3.5mm AUX carries audio.",
    "USB 3.0 & 3.5mm AUX: USB 3.0 (high-speed) port, compatible with standard USB devices up to USB 3.0, and also works with USB 2.0 and USB 1.1. The USB male to female socket gives high speed data transfer, power and fast charging. The USB mount replaces the car cigarette lighter, or drill a 28mm - 30mm hole to install this cable.",
    "1 meter extension of the stereo 3.5mm AUX input from the back of the car stereo to the front dashboard. Universal fit for any car stereo, Android or WinCE head unit and DVD / CD media player with 3.5mm AUX and USB inputs. Play music in the car from your phone, MP3 player or iPod with high sound quality.",
    "A USB extension cable and a 3.5mm AUX extension cable combined in one USB mount. Flush mount installation takes up no space: use an existing hole or drill a hole in your dashboard and clip in the socket to flush mount it to your vehicle's dash.",
    "Package: 1 x USB 3.0 & 3.5mm AUX Extension Flush Mount Cable",
  ],
  highlights: [
    "USB 3.0 + 3.5mm AUX male to female, 1 meter",
    "Round flush mount socket with dust cover",
    "Mounting bracket, lock nuts and screws included",
    "Fits a 28 - 30 mm hole or the cigarette lighter socket",
    "For cars, bikes, boats, motorcycles and head units",
  ],
  basePrice: "1399.00",
  compareAtPrice: "2450.00",
  discountPercent: "43.00",
  weightKg: "0.150",
  metaTitle: "fdealz 1m USB 3.0 + 3.5mm AUX Flush Mount Dash Panel Cable for Car, Bike, Boat",
  metaDescription:
    "Buy fdealz 1 meter USB 3.0 and 3.5mm AUX flush mount extension cable with round dash socket, dust cover and bracket, for car stereos, bikes, boats and motorcycles.",
  metaKeywords:
    "usb flush mount cable, usb aux dash mount, car usb aux extension, usb 3.0 panel mount, 3.5mm aux flush mount, fdealz",
  image: {
    url: `${FLUSH_USB_AUX_IMAGES}/1.png`,
    altText: "fdealz 1m USB 3.0 and 3.5mm AUX flush mount cable with bracket, cover, nuts and screws",
  },
  gallery: [
    { url: `${FLUSH_USB_AUX_IMAGES}/2.png`, altText: "USB 3.0 and AUX flush mount cable, coiled" },
    { url: `${FLUSH_USB_AUX_IMAGES}/3.png`, altText: "Round flush mount socket with USB 3.0 port and 3.5mm AUX jack" },
    { url: `${FLUSH_USB_AUX_IMAGES}/4.png`, altText: "USB 3.0 and 3.5mm male plugs of the flush mount cable" },
    { url: `${FLUSH_USB_AUX_IMAGES}/5.png`, altText: "Mounting bracket, dust cover, lock nuts and screws" },
    { url: `${FLUSH_USB_AUX_IMAGES}/6.png`, altText: "Flush mount socket and USB 3.0 and AUX plugs" },
    { url: `${FLUSH_USB_AUX_IMAGES}/7.png`, altText: "Everything in the box: cable, bracket, cover, nuts and screws" },
    { url: `${FLUSH_USB_AUX_IMAGES}/8.png`, altText: "Flush mount socket size: 1.26 inch wide, 1.75 inch tall" },
  ],
  specs: [
    { label: "Connector A", value: "USB 3.0 Type-A Male + 3.5mm Stereo Male", groupName: "Connectivity" },
    { label: "Connector B", value: "USB 3.0 Type-A Female + 3.5mm AUX Female (flush mount)", groupName: "Connectivity" },
    { label: "USB Standard", value: "USB 3.0, backward compatible with USB 2.0 / 1.1", groupName: "Performance" },
    { label: "Cable Length", value: "1", unit: "m", groupName: "General" },
    { label: "Socket Size", value: "32 mm wide x 44.5 mm tall (1.26 x 1.75 inch)", groupName: "General" },
    { label: "Mounting Hole", value: "28 - 30 mm, or the cigarette lighter socket", groupName: "Installation" },
    { label: "Included", value: "Mounting bracket, dust cover, 2 lock nuts, 4 screws", groupName: "Installation" },
    { label: "Compatibility", value: "Cars, Bikes, Boats, Motorcycles, Car Stereos, Android / WinCE Head Units, GPS", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 x USB 3.0 & 3.5mm AUX Extension Flush Mount Cable", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-USB3-AUX-FLUSH-1M-STD", name: "USB 3.0 + 3.5 Aux [ 1 Meter ] Round", price: "1399.00", mrp: "2450.00", stock: 30, isDefault: true },
  ],
};

// fdealz 1 m dual USB 3.0 flush mount dash panel extension cable (round)
const FLUSH_DUAL_USB_IMAGES = "/images/products/dual-usb3-flush-mount-cable-1m";

export const dualUsb3FlushMountCable1m: SeedProduct = {
  slug: "fdealz-dual-usb-3-0-flush-mount-cable-1-meter",
  name: "[ 1 Meter ] USB 3.0 Flush Mount Cable, Dual USB Flush Dash Panel Mount Cable Male to Female Extension Code for Car Truck Boat Motorcycle Dashboard ; Dual USB 3.0",
  sku: "FDZ-DUSB3-FLUSH-1M",
  modelNumber: "FDZ-DUSB3-FLUSH",
  shortDescription:
    "1 m dual USB 3.0 male to dual USB 3.0 female flush mount extension cable with a round waterproof panel socket, dust cover and mounting bracket, for cars, trucks, boats, motorcycles and trailers. Up to 5 Gbps.",
  description: [
    "Super Speed 2 port USB 3.0 extension mount cable for cars, boats, marine, bikes, motorcycles and more: dual USB male to dual USB female dash flush mount waterproof cable, with USB 3.0 data transfer at up to 5 Gbps, 10x faster than a USB 2.0 extension mount cable.",
    "This USB panel flush mount cable is designed for cars: use this 2 USB mount cable to DIY your car, boat, motorcycle, trailer or any other device. Compatible with any stereo with a USB input, and with both USB 1.1 (standard) and USB 2.0 (high-speed).",
    "To install this 2 USB mount cable: use an existing hole (car cigarette lighter) or cut a 28mm - 30mm hole in your dashboard, clip in the adapter socket and fix it with the bracket. This way you can flush mount the cable to your vehicle's, boat's or motorcycle's dash.",
    "Accessories such as the bracket, nuts, flush mount parts and lid / cover are included, so the socket can be mounted on your car's dashboard or another surface.",
    "Package: 1 x Dual USB 3.0 flush mount cable with plugs, 3 foot (1 meter) long. Note: please check the length needed before buying.",
  ],
  highlights: [
    "Dual USB 3.0 male to dual USB 3.0 female, 1 meter",
    "Up to 5 Gbps, works with USB 2.0 and 1.1",
    "Round waterproof flush mount socket with dust cover",
    "Mounting bracket, lock nuts and screws included",
    "Fits a 28 - 30 mm hole or the cigarette lighter socket",
  ],
  basePrice: "1399.00",
  compareAtPrice: "1850.00",
  discountPercent: "24.00",
  weightKg: "0.150",
  metaTitle: "fdealz 1m Dual USB 3.0 Flush Mount Dash Panel Cable for Car, Truck, Boat, Motorcycle",
  metaDescription:
    "Buy fdealz 1 meter dual USB 3.0 flush mount extension cable with round waterproof dash socket, dust cover and bracket, 5 Gbps, for cars, trucks, boats and motorcycles.",
  metaKeywords:
    "dual usb flush mount cable, usb 3.0 dash mount, car usb extension, usb panel mount cable, 2 port usb flush mount, fdealz",
  image: {
    url: `${FLUSH_DUAL_USB_IMAGES}/1.png`,
    altText: "fdealz 1m dual USB 3.0 flush mount cable with bracket, cover, nuts and screws",
  },
  gallery: [
    { url: `${FLUSH_DUAL_USB_IMAGES}/2.png`, altText: "Dual USB 3.0 flush mount cable, coiled" },
    { url: `${FLUSH_DUAL_USB_IMAGES}/3.png`, altText: "Round flush mount socket with two USB 3.0 ports and two USB 3.0 plugs" },
    { url: `${FLUSH_DUAL_USB_IMAGES}/4.png`, altText: "Dual USB 3.0 flush mount socket and cable" },
    { url: `${FLUSH_DUAL_USB_IMAGES}/5.png`, altText: "Everything in the box: cable, bracket, cover, nuts and screws" },
    { url: `${FLUSH_DUAL_USB_IMAGES}/6.png`, altText: "Mounting bracket, dust cover, lock nuts and screws" },
    { url: `${FLUSH_DUAL_USB_IMAGES}/7.png`, altText: "Flush mount socket and two USB 3.0 male plugs" },
  ],
  specs: [
    { label: "Connector A", value: "2 x USB 3.0 Type-A Male", groupName: "Connectivity" },
    { label: "Connector B", value: "2 x USB 3.0 Type-A Female (round flush mount)", groupName: "Connectivity" },
    { label: "Data Rate", value: "Up to 5 Gbps; works with USB 2.0 and 1.1", groupName: "Performance" },
    { label: "Cable Length", value: "1", unit: "m", groupName: "General" },
    { label: "Mounting Hole", value: "28 - 30 mm, or the cigarette lighter socket", groupName: "Installation" },
    { label: "Included", value: "Mounting bracket, dust cover, 2 lock nuts, 4 screws", groupName: "Installation" },
    { label: "Compatibility", value: "Cars, Trucks, Boats, Motorcycles, Trailers, Car Stereos with USB input", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 x Dual USB 3.0 Flush Mount Cable", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-DUSB3-FLUSH-1M-STD", name: "Dual USB 3.0 [ 1 Meter ] Round", price: "1399.00", mrp: "1850.00", stock: 30, isDefault: true },
  ],
};

const FLUSH_DUAL_USB_2M_IMAGES = "/images/products/dual-usb3-flush-mount-cable-2m";

export const dualUsb3FlushMountCable2m: SeedProduct = {
  slug: "fdealz-dual-usb-3-0-flush-mount-cable-2-meter",
  name: "[ 2 Meter USB Panel Flush Mount Cable,Dual USB 3.0 Extension USB Mount, Dash Mount, Flush Mount, Panel Mount Cable, For Car, Motorcycle ; Dual U S B 2 Meters",
  sku: "FDZ-DUSB3-FLUSH-2M",
  modelNumber: "FDZ-DUSB3-FLUSH",
  shortDescription:
    "2 m (6 ft) dual USB 3.0 male to dual USB 3.0 female flush mount extension cable with a round panel socket, dust cover and mounting bracket, for cars, motorcycles, boats and other vehicles.",
  description: [
    "Flush Mount USB Dock Adapter Dashboard Panel 3.0 Port Male to Female Cable ( 6 Feet / 2 Meters ).",
    "Used in car instrument embedded installation USB socket input extension, with bracket.",
    "It can be used in any car device with this appearance. The audio is equipped with USB input.",
    "High Speed USB3.0 extension cable with USB Input for vehicle, marine, bike, motocycle & etc.",
    "Dash Ports Flush Mount Dual USB Extension ; Package Contents: 1 x USB 3.0 Mount Cable ( Dual USB / 2 Meters ).",
  ],
  highlights: [
    "Dual USB 3.0 male to dual USB 3.0 female, 2 meters (6 ft)",
    "High speed USB 3.0",
    "Round flush mount socket with dust cover",
    "Mounting bracket, lock nuts and screws included",
    "For cars, motorcycles, boats and bikes",
  ],
  basePrice: "1499.00",
  compareAtPrice: "2450.00",
  discountPercent: "39.00",
  weightKg: "0.200",
  metaTitle: "fdealz 2m Dual USB 3.0 Flush Mount Dash Panel Cable for Car, Motorcycle, Boat",
  metaDescription:
    "Buy fdealz 2 meter dual USB 3.0 flush mount extension cable with round dash socket, dust cover and bracket, for cars, motorcycles, boats and bikes.",
  metaKeywords:
    "dual usb flush mount cable 2m, usb 3.0 dash mount, car usb extension, usb panel mount cable, 2 port usb flush mount, fdealz",
  image: {
    url: `${FLUSH_DUAL_USB_2M_IMAGES}/1.png`,
    altText: "fdealz 2m dual USB 3.0 flush mount cable with bracket, cover, nuts and screws",
  },
  gallery: [
    { url: `${FLUSH_DUAL_USB_2M_IMAGES}/2.png`, altText: "Round flush mount socket with two USB 3.0 ports and two USB 3.0 plugs" },
    { url: `${FLUSH_DUAL_USB_2M_IMAGES}/3.png`, altText: "Everything in the box: cable, bracket, cover, nuts and screws" },
    { url: `${FLUSH_DUAL_USB_2M_IMAGES}/4.png`, altText: "Dual USB 3.0 flush mount cable, coiled" },
    { url: `${FLUSH_DUAL_USB_2M_IMAGES}/5.png`, altText: "Flush mount socket and two USB 3.0 male plugs" },
  ],
  specs: [
    { label: "Brand", value: "fdealz", groupName: "General" },
    { label: "Connector A", value: "2 x USB 3.0 Type-A Male", groupName: "Connectivity" },
    { label: "Connector B", value: "2 x USB 3.0 Type-A Female (round flush mount)", groupName: "Connectivity" },
    { label: "Cable Type", value: "USB", groupName: "Connectivity" },
    { label: "Special Feature", value: "High Speed", groupName: "Performance" },
    { label: "Cable Length", value: "2", unit: "m", groupName: "General" },
    { label: "Included", value: "Mounting bracket, dust cover, 2 lock nuts, 4 screws", groupName: "Installation" },
    { label: "Compatible Devices", value: "Car, Motorcycle, Boat, Bike", groupName: "Compatibility" },
    { label: "Package Contents", value: "1 x USB 3.0 Mount Cable ( Dual USB / 2 Meters )", groupName: "General" },
  ],
  styles: [
    { sku: "FDZ-DUSB3-FLUSH-2M-STD", name: "Dual USB 3.0 [ 2 Meter ] Round", price: "1499.00", mrp: "2450.00", stock: 30, isDefault: true },
  ],
};

/** Category slugs tried in order: the live store's first, then the seed's */
export const AUDIO_CATEGORY_SLUGS = ["connectors", "audio-cables", "audio-connectors"];
export const CABLES_CATEGORY_SLUGS = ["wires-cables", "cables", "wires-and-cables"];

/**
 * Adds a product once, in the first of the given categories that exists,
 * with the next SKU in the store's FDZ series (e.g. FDZ-007, style
 * FDZ-007-V1). Skipped when a product with its slug already exists or none of
 * the categories exists.
 */
export async function addProductWithNextSku(
  prisma: PrismaClient,
  product: SeedProduct,
  categorySlugs: string[] = AUDIO_CATEGORY_SLUGS
): Promise<"added" | "exists" | "no-category"> {
  if (await prisma.product.findUnique({ where: { slug: product.slug } })) return "exists";

  const category = await findCategoryBySlugs(prisma, categorySlugs);
  if (!category) return "no-category";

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

  const sku = await prisma.$transaction((tx) => nextFreeProductSku(tx));
  await createProductOnce(
    prisma,
    {
      ...product,
      sku,
      styles: product.styles.map((style, i) => ({ ...style, sku: `${sku}-V${i + 1}` })),
    },
    brand.id,
    category.id
  );
  return "added";
}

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
