/** Always offered, even before the first product uses them. */
const DEFAULT_PREFIXES = [
  "ELEC",
  "WIRE",
  "MCB",
  "LED",
  "SWT",
  "EXT",
  "TOOL",
  "CON",
];

/** "LED-007" or its variant "LED-007-V2" -> prefix "LED", number 7. */
const NUMBERED_SKU = /^([A-Z]+(?:-[A-Z]+)*)-(\d{1,6})(?:-V\d+)?$/i;

/** The next free number for every SKU prefix, e.g. LED -> LED-008. */
export function buildNextSkus(
  usedSkus: string[]
): Array<{ prefix: string; sku: string }> {
  const highest = new Map(DEFAULT_PREFIXES.map((prefix) => [prefix, 0]));
  for (const used of usedSkus) {
    const match = NUMBERED_SKU.exec(used.trim());
    if (!match) continue;
    const prefix = match[1].toUpperCase();
    highest.set(prefix, Math.max(highest.get(prefix) ?? 0, Number(match[2])));
  }
  return [...highest].map(([prefix, last]) => ({
    prefix,
    sku: `${prefix}-${String(last + 1).padStart(3, "0")}`,
  }));
}
