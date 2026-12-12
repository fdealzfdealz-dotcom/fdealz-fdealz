import { describe, expect, it } from "vitest";
import { buildNextSkus } from "../src/modules/products/nextSku";

const next = (used: string[]) =>
  Object.fromEntries(buildNextSkus(used).map((o) => [o.prefix, o.sku]));

describe("buildNextSkus", () => {
  it("starts every default prefix at 001", () => {
    expect(next([]).ELEC).toBe("ELEC-001");
  });

  it("continues after the highest number, counting variants and gaps", () => {
    const skus = next([
      "ELEC-001",
      "elec-009-V2",
      "ELEC-003",
      "LED-099",
      "LED-100",
    ]);
    expect(skus.ELEC).toBe("ELEC-010");
    expect(skus.LED).toBe("LED-101");
  });

  it("offers prefixes already used in the store and ignores other SKUs", () => {
    const skus = next(["FDZ-BNP-004", "FDZ-BNP-1PR-BR"]);
    expect(skus["FDZ-BNP"]).toBe("FDZ-BNP-005");
    expect(Object.keys(skus)).toHaveLength(9);
  });
});
