import type { Prisma, PrismaClient } from "@prisma/client";

/** Category slugs tried in order: the live store's first, then the local seed's */
const CONNECTORS = ["connectors", "audio-cables", "audio-connectors"];
const CABLES = ["wires-cables", "cables", "wires-and-cables"];
const SOCKETS_PLUGS = ["switches-sockets-plugs"];
const ELECTRONICS = ["electronics", "electrical-and-audio"];

/**
 * Every category each fdealz product belongs in, by product slug. A product
 * already in a category keeps that link; the others are added.
 */
const RELATED_CATEGORIES: Record<string, string[][]> = {
  // Audio cables: connectors and cables
  "fdealz-6-35mm-stereo-to-dual-6-35mm-mono-y-splitter-cable-1-5m": [CONNECTORS, CABLES],
  "fdealz-3-5mm-to-2-x-mono-6-35mm-splitter-cable-1-5m": [CONNECTORS, CABLES],
  "fdealz-3-5mm-stereo-female-to-dual-6-35mm-mono-male-y-cable-1-5m": [CONNECTORS, CABLES],
  "fdealz-usb-to-xlr-female-microphone-cable": [CONNECTORS, CABLES],
  "fdealz-usb-to-xlr-microphone-cable-3m": [CONNECTORS, CABLES],
  "fdealz-6-35mm-stereo-male-to-dual-6-35mm-female-audio-splitter-cable": [CONNECTORS, CABLES],
  "fdealz-6-35mm-stereo-male-to-2-x-3-5mm-stereo-female-splitter-cable-30cm": [CONNECTORS, CABLES],
  // Plugs and sockets: connectors and sockets & plugs
  "fdealz-xlr-3-pin-female-panel-mount-socket-pack-of-4": [CONNECTORS, SOCKETS_PLUGS],
  "fdealz-6-35mm-trs-stereo-male-solder-plug-pack-of-5": [CONNECTORS, SOCKETS_PLUGS],
  "fdealz-banana-audio-connector-plug-1-pair-black-red": [CONNECTORS, SOCKETS_PLUGS],
  "fdealz-3-5mm-stereo-trs-male-to-xlr-male-adapter-1-piece": [CONNECTORS, SOCKETS_PLUGS],
  "fdealz-6-35mm-female-to-female-trs-jack-coupler-1-piece": [CONNECTORS, SOCKETS_PLUGS],
  "fdealz-xlr-male-to-rca-male-adapter-1-piece": [CONNECTORS, SOCKETS_PLUGS],
  "fdealz-xlr-3-pin-male-to-male-adapter-1-piece": [CONNECTORS, SOCKETS_PLUGS],
  "fdealz-xlr-3-pin-female-to-female-adapter-1-piece": [CONNECTORS, SOCKETS_PLUGS],
  "fdealz-speaker-terminal-binding-post-4mm-banana-socket-4-pieces": [CONNECTORS, SOCKETS_PLUGS],
  "fdealz-4mm-gold-plated-banana-plug-speaker-connector-20-pieces": [CONNECTORS, SOCKETS_PLUGS],
  "fdealz-usb-3-0-and-3-5mm-aux-flush-mount-cable-1-meter": [CABLES, CONNECTORS],
  "fdealz-dual-usb-3-0-flush-mount-cable-1-meter": [CABLES, CONNECTORS],
  "fdealz-dual-usb-3-0-flush-mount-cable-2-meter": [CABLES, CONNECTORS],
  // Computer adapters: connectors and electronics
  "fdealz-usb-3-0-90-degree-male-to-female-up-down-adapter-2-pieces": [CONNECTORS, ELECTRONICS],
  // Computer and network cables: cables and electronics
  "fdealz-db9-rs232-serial-cable-male-to-male-pack-of-2": [CABLES, ELECTRONICS],
  "fdealz-db9-male-to-male-rs232-serial-cable-2m-pack-of-2": [CABLES, ELECTRONICS],
  "fdealz-30cm-90-degree-rj45-male-to-female-panel-mount-extension-cable": [CABLES, ELECTRONICS],
  "fdealz-short-high-speed-hdmi-cable-flat-round-27-50cm": [CABLES, ELECTRONICS],
  // Test equipment adapters: connectors, electronics and tools & testers
  "fdealz-bnc-male-to-dual-4mm-banana-adapter-set-4-pieces": [CONNECTORS, ELECTRONICS, ["electrical-tools-testers"]],
};

const DONE_KEY = "related_categories_v1";

/**
 * Links each product above to its related categories, once per product: the
 * slugs done are remembered, so a link later removed in the admin panel is not
 * added back. A product that does not exist yet is tried again next time.
 */
export async function linkRelatedCategories(prisma: PrismaClient): Promise<number> {
  const setting = await prisma.storeSetting.findUnique({ where: { key: DONE_KEY } });
  const done = new Set<string>(Array.isArray(setting?.value) ? (setting.value as string[]) : []);

  const pending = Object.keys(RELATED_CATEGORIES).filter((slug) => !done.has(slug));
  if (pending.length === 0) return 0;

  const categories = await prisma.category.findMany({ select: { id: true, slug: true } });
  const categoryIdBySlug = new Map(categories.map((c) => [c.slug, c.id]));
  const firstExisting = (slugs: string[]) =>
    slugs.map((s) => categoryIdBySlug.get(s)).find((id): id is string => Boolean(id));

  let linksAdded = 0;
  for (const slug of pending) {
    const product = await prisma.product.findUnique({
      where: { slug },
      select: { id: true, categories: { select: { categoryId: true } } },
    });
    if (!product) continue;

    const linked = new Set(product.categories.map((c) => c.categoryId));
    const hasPrimary = product.categories.length > 0;
    const toAdd: Prisma.ProductCategoryCreateManyInput[] = [];
    for (const candidates of RELATED_CATEGORIES[slug]) {
      const categoryId = firstExisting(candidates);
      if (!categoryId || linked.has(categoryId)) continue;
      linked.add(categoryId);
      toAdd.push({
        productId: product.id,
        categoryId,
        isPrimary: !hasPrimary && toAdd.length === 0,
        sortOrder: linked.size,
      });
    }
    if (toAdd.length > 0) {
      const result = await prisma.productCategory.createMany({ data: toAdd, skipDuplicates: true });
      linksAdded += result.count;
    }
    done.add(slug);
  }

  await prisma.storeSetting.upsert({
    where: { key: DONE_KEY },
    update: { value: [...done] },
    create: {
      key: DONE_KEY,
      value: [...done],
      group: "system",
      description: "fdealz products already linked to their related categories",
    },
  });
  return linksAdded;
}

/**
 * Which categories a product belongs in, by words in its name. A product
 * goes in every category whose words it matches, not just one. Each rule
 * lists candidate category slugs; the first that exists is used.
 */
const CATEGORY_RULES: Array<{ match: RegExp; slugs: string[] }> = [
  { match: /\bcables?\b|\bwires?\b|\bcords?\b/i, slugs: CABLES },
  {
    match: /connector|\bplugs?\b|\bjacks?\b|adapt(?:e|o)r|\bsockets?\b|splitter|\bxlr\b|\brca\b|banana|terminal/i,
    slugs: CONNECTORS,
  },
  { match: /\bswitch(?:es)?\b|\bsockets?\b|\bplugs?\b/i, slugs: SOCKETS_PLUGS },
  {
    match: /\bhdmi\b|\busb\b|\brj45\b|ethernet|\bdb9\b|\bserial\b|rs232|\bvga\b|\bnetwork\b|capacitor|\bpcb\b|resistor/i,
    slugs: ELECTRONICS,
  },
  { match: /capacitor/i, slugs: ["capacitors", "super-capacitors"] },
  { match: /\bled\b|\bbulbs?\b|tube ?lights?|\bbatten\b/i, slugs: ["led-bulbs-tube-lights"] },
  {
    match: /extension board|power strip|spike guard|surge protector|\bmulti ?plug\b/i,
    slugs: ["extension-boards"],
  },
  {
    match: /tester|multimeter|pliers?|screwdriver|crimp|stripper|soldering iron|tool kit/i,
    slugs: ["electrical-tools-testers"],
  },
  { match: /\bmcbs?\b|circuit breaker|\brccb\b/i, slugs: ["mcbs-circuit-breakers"] },
];

const RULES_DONE_KEY = "category_rules_v1";

/**
 * Adds each product to every category its name matches (see CATEGORY_RULES),
 * once per product: products already handled are remembered, so links removed
 * in the admin panel are not added back. Products added later are handled at
 * the next startup. Returns the number of links added.
 */
export async function linkProductsByCategoryRules(prisma: PrismaClient): Promise<number> {
  const setting = await prisma.storeSetting.findUnique({ where: { key: RULES_DONE_KEY } });
  const done = new Set<string>(Array.isArray(setting?.value) ? (setting.value as string[]) : []);

  const products = await prisma.product.findMany({
    select: { id: true, name: true, categories: { select: { categoryId: true } } },
  });
  const pending = products.filter((p) => !done.has(p.id));
  if (pending.length === 0) return 0;

  const categories = await prisma.category.findMany({ select: { id: true, slug: true } });
  const categoryIdBySlug = new Map(categories.map((c) => [c.slug, c.id]));

  const toAdd: Prisma.ProductCategoryCreateManyInput[] = [];
  for (const product of pending) {
    const linked = new Set(product.categories.map((c) => c.categoryId));
    const hadCategories = linked.size > 0;
    for (const rule of CATEGORY_RULES) {
      if (!rule.match.test(product.name)) continue;
      const categoryId = rule.slugs.map((s) => categoryIdBySlug.get(s)).find(Boolean);
      if (!categoryId || linked.has(categoryId)) continue;
      linked.add(categoryId);
      toAdd.push({
        productId: product.id,
        categoryId,
        isPrimary: !hadCategories && linked.size === 1,
        sortOrder: linked.size,
      });
    }
    done.add(product.id);
  }

  let linksAdded = 0;
  if (toAdd.length > 0) {
    const result = await prisma.productCategory.createMany({ data: toAdd, skipDuplicates: true });
    linksAdded = result.count;
  }

  await prisma.storeSetting.upsert({
    where: { key: RULES_DONE_KEY },
    update: { value: [...done] },
    create: {
      key: RULES_DONE_KEY,
      value: [...done],
      group: "system",
      description: "Products already added to the categories their names match",
    },
  });
  return linksAdded;
}
