import { Prisma, ProductStatus } from "@prisma/client";
import { prisma } from "./prisma";
import { syncAllProductPrices } from "../utils/productPrice";
import { orderService } from "../modules/orders/orders.service";
import { linkProductsByCategoryRules, linkRelatedCategories } from "./relatedCategories";
import {
  addProductWithNextSku,
  addSampleProducts,
  AUDIO_CATEGORY_SLUGS,
  CABLES_CATEGORY_SLUGS,
  db9MaleToMale2mCable,
  mono35ToDual635SplitterCable,
  rj45RightAnglePanelExtension30cm,
  stereo635MaleToDual635FemaleSplitter,
  stereo635MaleToDual35FemaleSplitter30cm,
  stereo35MaleToXlrMaleAdapter,
  shortHdmiCable,
  bncToDualBananaAdapterSet4pc,
  female635ToFemale635Coupler,
  xlrMaleToRcaMaleAdapter,
  xlrMaleToMaleAdapter,
  xlrFemaleToFemaleAdapter,
  usb3AngleAdapterUpDown2pc,
  bindingPost4mmBananaSocket4pc,
  bananaPlug4mmGold20pc,
  usb3AuxFlushMountCable1m,
  dualUsb3FlushMountCable1m,
  dualUsb3FlushMountCable2m,
  stereo635ToDualMonoYCable,
  trsStereoSolderPlug5pk,
  usbToXlrMicCable3mBoost,
  xlrFemalePanelSocket4pk,
  type SeedProduct,
} from "./sampleProducts";

const MARKER_KEY = "sample_products_v1_added";

/**
 * Adds the three fdealz sample products once, at server startup. A marker
 * setting records that it ran, so a product later deleted in the admin panel
 * is not created again on the next restart. When the categories are missing
 * it adds nothing and tries again at the next start.
 */
export async function bootstrapSampleProducts(): Promise<void> {
  const marker = await prisma.storeSetting.findUnique({
    where: { key: MARKER_KEY },
  });
  if (marker) return;

  const result = await addSampleProducts(prisma);
  if (result.missing.length > 0) {
    console.warn(
      `[bootstrap] Sample products not added; category not found: ${result.missing.join(", ")}`
    );
    return;
  }

  await prisma.storeSetting.create({
    data: {
      key: MARKER_KEY,
      value: true,
      group: "system",
      description: "fdealz sample products already added; do not add them again",
    },
  });
  console.log(
    `[bootstrap] Sample products: ${result.added.length} added, ${result.skipped.length} already present`
  );
}

/** Products added after the first sample set, each with its own run-once marker */
const NEW_PRODUCTS = [
  {
    product: stereo635ToDualMonoYCable,
    marker: "sample_product_635_stereo_y_cable_added",
    label: "6.35mm stereo Y splitter cable",
    categorySlugs: AUDIO_CATEGORY_SLUGS,
  },
  {
    product: mono35ToDual635SplitterCable,
    marker: "sample_product_35mm_mono_splitter_cable_added",
    label: "3.5mm to 2 x mono 6.35mm splitter cable",
    categorySlugs: AUDIO_CATEGORY_SLUGS,
  },
  {
    product: db9MaleToMale2mCable,
    marker: "sample_product_db9_male_to_male_2m_added",
    label: "DB9 male to male 2 m serial cable (pack of 2)",
    categorySlugs: CABLES_CATEGORY_SLUGS,
  },
  {
    product: xlrFemalePanelSocket4pk,
    marker: "sample_product_xlr_female_panel_socket_4pk_added",
    label: "XLR 3-pin female panel mount socket (pack of 4)",
    categorySlugs: AUDIO_CATEGORY_SLUGS,
  },
  {
    product: usbToXlrMicCable3mBoost,
    marker: "sample_product_usb_to_xlr_3m_boost_added",
    label: "USB to XLR microphone cable 3 m",
    categorySlugs: AUDIO_CATEGORY_SLUGS,
  },
  {
    product: trsStereoSolderPlug5pk,
    marker: "sample_product_635_trs_solder_plug_5pk_added",
    label: "6.35mm TRS stereo male solder plug (pack of 5)",
    categorySlugs: AUDIO_CATEGORY_SLUGS,
  },
  {
    // Draft until its photos are uploaded in the admin panel
    product: rj45RightAnglePanelExtension30cm,
    marker: "sample_product_rj45_90_panel_extension_30cm_added",
    label: "30 cm 90 degree RJ45 panel mount extension cable (draft)",
    categorySlugs: CABLES_CATEGORY_SLUGS,
  },
  {
    // Draft until its photos are uploaded in the admin panel
    product: stereo635MaleToDual635FemaleSplitter,
    marker: "sample_product_635_male_to_dual_female_splitter_added",
    label: "6.35mm stereo male to dual 6.35mm female splitter cable, 0.3 m and 3 m (draft)",
    categorySlugs: AUDIO_CATEGORY_SLUGS,
  },
  {
    // Draft until its photos are uploaded in the admin panel
    product: stereo635MaleToDual35FemaleSplitter30cm,
    marker: "sample_product_635_male_to_dual_35_female_splitter_30cm_added",
    label: "30 cm 6.35mm stereo male to 2 x 3.5mm female splitter cable (draft)",
    categorySlugs: AUDIO_CATEGORY_SLUGS,
  },
  {
    product: stereo35MaleToXlrMaleAdapter,
    marker: "sample_product_35mm_male_to_xlr_male_adapter_added",
    label: "3.5mm stereo male to XLR male adapter",
    categorySlugs: AUDIO_CATEGORY_SLUGS,
  },
  {
    product: shortHdmiCable,
    marker: "sample_product_short_hdmi_cable_added",
    label: "short HDMI 1.4 cable, 27-50 cm, flat / round",
    categorySlugs: CABLES_CATEGORY_SLUGS,
  },
  {
    product: bncToDualBananaAdapterSet4pc,
    marker: "sample_product_bnc_to_dual_banana_set_4pc_added",
    label: "BNC male to dual 4mm banana adapter set (4 pieces)",
    categorySlugs: AUDIO_CATEGORY_SLUGS,
  },
  {
    product: female635ToFemale635Coupler,
    marker: "sample_product_635_female_to_female_coupler_added",
    label: "6.35mm female to female jack coupler (1 piece)",
    categorySlugs: AUDIO_CATEGORY_SLUGS,
  },
  {
    product: xlrMaleToRcaMaleAdapter,
    marker: "sample_product_xlr_male_to_rca_male_adapter_added",
    label: "XLR male to RCA male adapter (1 piece)",
    categorySlugs: AUDIO_CATEGORY_SLUGS,
  },
  {
    product: xlrMaleToMaleAdapter,
    marker: "sample_product_xlr_male_to_male_adapter_added",
    label: "XLR 3 pin male to male adapter (1 piece)",
    categorySlugs: AUDIO_CATEGORY_SLUGS,
  },
  {
    product: xlrFemaleToFemaleAdapter,
    marker: "sample_product_xlr_female_to_female_adapter_added",
    label: "XLR 3 pin female to female adapter (1 piece)",
    categorySlugs: AUDIO_CATEGORY_SLUGS,
  },
  {
    product: usb3AngleAdapterUpDown2pc,
    marker: "sample_product_usb3_90_degree_up_down_2pc_added",
    label: "USB 3.0 90 degree up and down adapters (2 pieces)",
    categorySlugs: AUDIO_CATEGORY_SLUGS,
  },
  {
    product: bindingPost4mmBananaSocket4pc,
    marker: "sample_product_binding_post_4mm_4pc_added",
    label: "speaker terminal binding posts, 4mm banana socket (4 pieces)",
    categorySlugs: AUDIO_CATEGORY_SLUGS,
  },
  {
    product: bananaPlug4mmGold20pc,
    marker: "sample_product_banana_plug_4mm_20pc_added",
    label: "4mm gold plated banana plugs (20 pieces)",
    categorySlugs: AUDIO_CATEGORY_SLUGS,
  },
  {
    product: usb3AuxFlushMountCable1m,
    marker: "sample_product_usb3_aux_flush_mount_1m_added",
    label: "1m USB 3.0 + 3.5mm AUX flush mount cable",
    categorySlugs: CABLES_CATEGORY_SLUGS,
  },
  {
    product: dualUsb3FlushMountCable1m,
    marker: "sample_product_dual_usb3_flush_mount_1m_added",
    label: "1m dual USB 3.0 flush mount cable",
    categorySlugs: CABLES_CATEGORY_SLUGS,
  },
  {
    product: dualUsb3FlushMountCable2m,
    marker: "sample_product_dual_usb3_flush_mount_2m_added",
    label: "2m dual USB 3.0 flush mount cable",
    categorySlugs: CABLES_CATEGORY_SLUGS,
  },
];

/**
 * Adds each new fdealz product once, at server startup, with the next FDZ
 * SKU. Like the other sample products, a marker stops a product coming back
 * after it is deleted in the admin panel.
 */
export async function bootstrapNewProducts(): Promise<void> {
  for (const { product, marker, label, categorySlugs } of NEW_PRODUCTS) {
    if (await prisma.storeSetting.findUnique({ where: { key: marker } })) continue;

    const result = await addProductWithNextSku(prisma, product, categorySlugs);
    if (result === "no-category") {
      console.warn(`[bootstrap] ${label} not added; its category was not found`);
      continue;
    }
    await prisma.storeSetting.create({
      data: {
        key: marker,
        value: true,
        group: "system",
        description: `fdealz ${label} already added; do not add it again`,
      },
    });
    console.log(`[bootstrap] ${label}: ${result}`);
  }
  await bootstrapLatePhotos();
  await bootstrapHdmiOptions();
  await bootstrapPriceSync();
  await bootstrapManufacturerImages();
  await bootstrapContentFill();
  await bootstrapCancelUnpaidOrders();
}

/** Unpaid online orders the store owner asked to cancel, once each */
const ORDERS_TO_CANCEL = [{ marker: "cancel_unpaid_ord_003_v1", orderNumber: "ORD-003" }];

async function bootstrapCancelUnpaidOrders(): Promise<void> {
  for (const { marker, orderNumber } of ORDERS_TO_CANCEL) {
    if (await prisma.storeSetting.findUnique({ where: { key: marker } })) continue;
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      select: { id: true, status: true, paymentStatus: true },
    });
    // Only an order still waiting for payment; a paid one is left alone
    if (
      order &&
      order.status === "PENDING" &&
      (order.paymentStatus === "PENDING" || order.paymentStatus === "FAILED")
    ) {
      try {
        await orderService.cancelOrder(order.id, "Payment was not completed");
        console.log(`[bootstrap] ${orderNumber} cancelled (unpaid)`);
      } catch (err) {
        console.warn(`[bootstrap] could not cancel ${orderNumber}:`, err);
        continue; // try again at the next start
      }
    } else {
      console.log(`[bootstrap] ${orderNumber} not cancelled: ${order ? `${order.status}/${order.paymentStatus}` : "not found"}`);
    }
    await prisma.storeSetting.create({
      data: {
        key: marker,
        value: true,
        group: "system",
        description: `${orderNumber}: unpaid order cancelled once at the owner's request`,
      },
    });
  }
}

type SpecFill = { groupName: string; label: string; value: string; unit?: string };

/** Products added from the admin panel with some fields left empty */
const CONTENT_FILL: {
  marker: string;
  nameContains: string;
  shortDescription?: string;
  highlights?: string[];
  specs?: SpecFill[];
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
}[] = [
  {
    marker: "content_fill_635_y_splitter_2pc_v1",
    nameContains: "6.35mm Stereo Jack Plug to 2 x Twin 6.35mm Stereo Jack Socket",
    shortDescription:
      "Pack of 2 6.35mm (1/4 inch) stereo jack plug to 2 x 6.35mm stereo jack socket Y splitter adapters: split one stereo output into two, or join two stereo devices to one input.",
    highlights: [
      "6.35mm (1/4\") stereo male to 2 x 6.35mm stereo female",
      "Splits one stereo output into two",
      "Also joins two stereo devices to one input",
      "Corrosion resistant, minimal signal loss",
      "Pack of 2 Y splitter adapters",
    ],
    specs: [
      { groupName: "Connectivity", label: "Connector A", value: "1 x 6.35mm (1/4\") Stereo TRS Male" },
      { groupName: "Connectivity", label: "Connector B", value: "2 x 6.35mm (1/4\") Stereo TRS Female" },
      { groupName: "General", label: "Type", value: "Y Splitter Adapter" },
      { groupName: "Compatibility", label: "Use With", value: "Amplifiers, mixers, headphones, guitars and other audio devices with 6.35mm jacks" },
      { groupName: "General", label: "Package Contents", value: "2 x 6.35mm Y Splitter" },
    ],
    metaTitle: "fdealz 6.35mm Stereo Y Splitter Adapter, 1/4 Male to 2 x 1/4 Female (2 Pieces)",
    metaDescription:
      "Buy fdealz 6.35mm (1/4 inch) stereo jack plug to dual 6.35mm stereo socket Y splitter adapters, pack of 2, to split one stereo output into two.",
    metaKeywords: "6.35mm y splitter, 1/4 inch stereo splitter adapter, 6.35 male to 2 female, jack splitter, fdealz",
  },
  {
    marker: "content_fill_banana_plug_pair_v1",
    nameContains: "1 Pair (2 Pieces: 1 Black + 1 Red) Banana Audio Connector",
    highlights: [
      "24K gold-plated brass, corrosion resistant",
      "Open screw type, no soldering needed",
      "Red / black rings for correct polarity",
      "Takes 8 - 20 AWG speaker wire",
      "1 pair: 1 black + 1 red",
    ],
  },
];

/** Once per entry: fills only the fields that are still empty */
async function bootstrapContentFill(): Promise<void> {
  for (const entry of CONTENT_FILL) {
    if (await prisma.storeSetting.findUnique({ where: { key: entry.marker } })) continue;
    const product = await prisma.product.findFirst({
      where: { name: { contains: entry.nameContains } },
      select: {
        id: true,
        shortDescription: true,
        highlights: true,
        metaTitle: true,
        metaDescription: true,
        metaKeywords: true,
        _count: { select: { specifications: true } },
      },
    });
    if (!product) continue; // not added yet: try again at the next start
    const data: Prisma.ProductUpdateInput = {};
    if (entry.shortDescription && !product.shortDescription) data.shortDescription = entry.shortDescription;
    const hl = product.highlights;
    if (entry.highlights && (!Array.isArray(hl) || hl.length === 0)) data.highlights = entry.highlights;
    if (entry.metaTitle && !product.metaTitle) data.metaTitle = entry.metaTitle;
    if (entry.metaDescription && !product.metaDescription) data.metaDescription = entry.metaDescription;
    if (entry.metaKeywords && !product.metaKeywords) data.metaKeywords = entry.metaKeywords;
    if (entry.specs && product._count.specifications === 0) {
      data.specifications = {
        create: entry.specs.map((s, i) => ({ ...s, sortOrder: i + 1 })),
      };
    }
    if (Object.keys(data).length) {
      await prisma.product.update({ where: { id: product.id }, data });
    }
    await prisma.storeSetting.create({
      data: {
        key: entry.marker,
        value: true,
        group: "system",
        description: "Empty product fields filled once; edit them in the admin panel",
      },
    });
    console.log(`[bootstrap] content filled: ${entry.nameContains}`);
  }
}

const Y_SPLITTER_APLUS = "/images/products/stereo-635-y-splitter-2pc-aplus";

/**
 * "From the manufacturer" pictures for products added in the admin panel,
 * found by a piece of their name. Each is set once, and only when the
 * product has none yet, so pictures changed in the admin panel stay.
 */
const MANUFACTURER_IMAGES: Array<{
  marker: string;
  nameContains: string;
  images: Array<{ url: string; altText: string }>;
}> = [
  {
    marker: "manufacturer_images_635_y_splitter_2pc_added",
    nameContains: "6.35mm Stereo Jack Plug to 2 x Twin 6.35mm Stereo Jack Socket",
    images: [
      { url: `${Y_SPLITTER_APLUS}/1.jpg`, altText: "6.35 mm stereo Y splitter, pack of 2: one plug in, two sockets out" },
      { url: `${Y_SPLITTER_APLUS}/2.jpg`, altText: "One 6.35 mm stereo male plug and two 6.35 mm stereo female sockets, TRS stereo" },
      { url: `${Y_SPLITTER_APLUS}/3.jpg`, altText: "How to connect: plug it in, connect two plugs, check your setup" },
      { url: `${Y_SPLITTER_APLUS}/4.jpg`, altText: "Frequently asked questions about the 6.35 mm stereo Y splitter" },
      { url: `${Y_SPLITTER_APLUS}/5.jpg`, altText: "Pack of two splitters: spare at hand, different setups, compact build" },
      { url: `${Y_SPLITTER_APLUS}/6.jpg`, altText: "A simple passive splitter: what it works with and what it does not do" },
      { url: `${Y_SPLITTER_APLUS}/7.jpg`, altText: "Full specifications of the 6.35 mm stereo Y splitter, 2 pieces in the box" },
    ],
  },
  {
    marker: "manufacturer_images_635_female_coupler_added",
    nameContains: "6.35mm (1/4in) Female to Female 6.35mm",
    images: [
      {
        url: "/images/products/635-female-to-female-coupler-aplus/1.jpg",
        altText: "6.35mm female to female coupler: join two 1/4 inch cables, a socket at each end, TRS or TS, for studio, stage and home",
      },
    ],
  },
  {
    marker: "manufacturer_images_xlr_male_to_male_added",
    nameContains: "XLR 3 Pin Male to XLR 3 Pin Male",
    images: [
      { url: "/images/products/xlr-male-to-male-adapter-aplus/1.jpg", altText: "XLR 3-pin male to male adapter: two male ends, one clean join" },
      { url: "/images/products/xlr-male-to-male-adapter-aplus/2.jpg", altText: "What it does: joins two female XLR ends and changes connector gender" },
      { url: "/images/products/xlr-male-to-male-adapter-aplus/3.jpg", altText: "Straight-through wiring: pin 1 ground, pin 2 hot, pin 3 cold" },
      { url: "/images/products/xlr-male-to-male-adapter-aplus/4.jpg", altText: "Frequently asked questions about the XLR male to male adapter" },
      { url: "/images/products/xlr-male-to-male-adapter-aplus/5.jpg", altText: "Compatible with microphones, mixers, PA systems, speakers, studios and broadcasting" },
      { url: "/images/products/xlr-male-to-male-adapter-aplus/6.jpg", altText: "Compact metal build: 2.5 inch long, 0.73 inch across" },
      { url: "/images/products/xlr-male-to-male-adapter-aplus/7.jpg", altText: "Specifications of the XLR 3-pin male to male adapter, 1 in the box" },
    ],
  },
];

async function bootstrapManufacturerImages(): Promise<void> {
  for (const { marker, nameContains, images } of MANUFACTURER_IMAGES) {
    if (await prisma.storeSetting.findUnique({ where: { key: marker } })) continue;
    const product = await prisma.product.findFirst({
      where: { name: { contains: nameContains } },
      select: { id: true, manufacturerImages: true },
    });
    if (!product) continue; // not added yet: try again at the next start
    const current = product.manufacturerImages;
    if (!Array.isArray(current) || current.length === 0) {
      await prisma.product.update({
        where: { id: product.id },
        data: { manufacturerImages: images },
      });
    }
    await prisma.storeSetting.create({
      data: {
        key: marker,
        value: true,
        group: "system",
        description: "\"From the manufacturer\" pictures added once; edit them in the admin panel",
      },
    });
    console.log(`[bootstrap] manufacturer pictures added: ${nameContains}`);
  }
}

/**
 * Once: lines up prices saved before product and style prices were kept in
 * step, e.g. a product whose card said ₹293 while its only style ("Standard",
 * left at the form's starting ₹499 / ₹699) charged ₹499. One style takes the
 * product's price; with several, the card takes the default style's.
 */
async function bootstrapPriceSync(): Promise<void> {
  const marker = "product_prices_synced_v1";
  if (await prisma.storeSetting.findUnique({ where: { key: marker } })) return;
  const changed = await syncAllProductPrices(prisma);
  await prisma.storeSetting.create({
    data: {
      key: marker,
      value: true,
      group: "system",
      description: "Product and style prices lined up once; saves keep them in step",
    },
  });
  console.log(`[bootstrap] product prices lined up: ${changed} changed`);
}

/**
 * Once: gives the short HDMI cable's styles separate options (Length, Cable,
 * Pack) parsed from their names, e.g. "50 CM / FLAT [ 2 Pieces ]", so the
 * product page shows a button row per option. Only the options change.
 */
async function bootstrapHdmiOptions(): Promise<void> {
  const marker = "sample_product_short_hdmi_cable_options_added";
  if (await prisma.storeSetting.findUnique({ where: { key: marker } })) return;
  const product = await prisma.product.findUnique({
    where: { slug: shortHdmiCable.slug },
    select: { variants: { select: { id: true, name: true } } },
  });
  if (!product) return; // added later with its options
  for (const v of product.variants) {
    const m = /^(\d+)\s*CM\s*\/\s*(FLAT|ROUND)\s*\[\s*(\d+)\s*Piece/i.exec(v.name);
    if (!m) continue;
    await prisma.productVariant.update({
      where: { id: v.id },
      data: {
        options: {
          Length: `${m[1]} CM`,
          Cable: m[2].toUpperCase() === "FLAT" ? "Flat" : "Round",
          Pack: m[3] === "1" ? "1 Piece" : `${m[3]} Pieces`,
        },
      },
    });
  }
  await prisma.storeSetting.create({
    data: {
      key: marker,
      value: true,
      group: "system",
      description: "Short HDMI cable styles given Length / Cable / Pack options",
    },
  });
}

/**
 * Products first added as drafts without photos, whose photos came later.
 * Once each: if the product still has no images, its photos are added, and a
 * draft is made active. A product given photos in the admin panel is left as it is.
 */
const LATE_PHOTOS: Array<{ product: SeedProduct; marker: string }> = [
  { product: shortHdmiCable, marker: "sample_product_short_hdmi_cable_photos_added" },
];

async function bootstrapLatePhotos(): Promise<void> {
  for (const { product, marker } of LATE_PHOTOS) {
    if (await prisma.storeSetting.findUnique({ where: { key: marker } })) continue;
    const existing = await prisma.product.findUnique({
      where: { slug: product.slug },
      select: { id: true, status: true, _count: { select: { images: true } } },
    });
    if (!existing) continue; // not added yet; it is added with its photos

    if (existing._count.images === 0) {
      const photos = [
        ...(product.image ? [{ ...product.image, isPrimary: true }] : []),
        ...(product.gallery ?? []).map((img) => ({ ...img, isPrimary: false })),
      ];
      await prisma.productImage.createMany({
        data: photos.map((img, i) => ({
          productId: existing.id,
          url: img.url,
          altText: img.altText,
          isPrimary: i === 0,
          sortOrder: i + 1,
        })),
      });
      if (existing.status === ProductStatus.DRAFT) {
        await prisma.product.update({
          where: { id: existing.id },
          data: { status: ProductStatus.ACTIVE },
        });
      }
      console.log(`[bootstrap] ${product.slug}: ${photos.length} photos added`);
    }
    await prisma.storeSetting.create({
      data: {
        key: marker,
        value: true,
        group: "system",
        description: `Photos for ${product.slug} already added; do not add them again`,
      },
    });
  }
}

/**
 * Links the fdealz products to every category they belong in (for example an
 * audio cable in both Connectors and Wires & Cables). Each product is linked
 * once; links removed later in the admin panel stay removed.
 */
export async function bootstrapRelatedCategories(): Promise<void> {
  const added = await linkRelatedCategories(prisma);
  const byRules = await linkProductsByCategoryRules(prisma);
  if (added + byRules > 0) {
    console.log(`[bootstrap] Related categories: ${added + byRules} product links added`);
  }
}
