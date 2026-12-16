import { prisma } from "./prisma";
import { linkRelatedCategories } from "./relatedCategories";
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
  stereo635ToDualMonoYCable,
  trsStereoSolderPlug5pk,
  usbToXlrMicCable3mBoost,
  xlrFemalePanelSocket4pk,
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
    // Draft until its photos are uploaded in the admin panel
    product: shortHdmiCable,
    marker: "sample_product_short_hdmi_cable_added",
    label: "short HDMI 1.4 cable, 27-50 cm, flat / round (draft)",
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
}

/**
 * Links the fdealz products to every category they belong in (for example an
 * audio cable in both Connectors and Wires & Cables). Each product is linked
 * once; links removed later in the admin panel stay removed.
 */
export async function bootstrapRelatedCategories(): Promise<void> {
  const added = await linkRelatedCategories(prisma);
  if (added > 0) console.log(`[bootstrap] Related categories: ${added} product links added`);
}
