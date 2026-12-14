import { describe, expect, it } from "vitest";
import { planSerialSkus, serialSkuNumber } from "../src/config/bootstrapProductSkus";
import { variantSkuPicker } from "../src/modules/products/products.service";
import { formatSequenceNumber } from "../src/utils/sequence";

describe("product SKU series", () => {
  it("formats product numbers as FDZ-001", () => {
    expect(formatSequenceNumber("product", 1)).toBe("FDZ-001");
    expect(formatSequenceNumber("product", 42)).toBe("FDZ-042");
    expect(formatSequenceNumber("product", 1000)).toBe("FDZ-1000");
  });

  it("renumbers products in the given (oldest-first) order, variants -V1, -V2", () => {
    const plan = planSerialSkus([
      { id: "a", variants: [{ id: "a1" }, { id: "a2" }] },
      { id: "b", variants: [{ id: "b1" }] },
      { id: "c", variants: [] },
    ]);
    expect(plan).toEqual([
      { id: "a", sku: "FDZ-001", variants: [{ id: "a1", sku: "FDZ-001-V1" }, { id: "a2", sku: "FDZ-001-V2" }] },
      { id: "b", sku: "FDZ-002", variants: [{ id: "b1", sku: "FDZ-002-V1" }] },
      { id: "c", sku: "FDZ-003", variants: [] },
    ]);
  });

  it("reads the number of a series SKU only", () => {
    expect(serialSkuNumber("FDZ-012")).toBe(12);
    expect(serialSkuNumber(" FDZ-1000 ")).toBe(1000);
    expect(serialSkuNumber("FDZ-012-V1")).toBe(0);
    expect(serialSkuNumber("FDZ-DB9-MM-2PK")).toBe(0);
    expect(serialSkuNumber("LED-007")).toBe(0);
  });

  it("fills blank variant SKUs with the next free -V number", () => {
    const pick = variantSkuPicker("FDZ-007", ["FDZ-007-V1", "FDZ-007-V3"]);
    expect(pick()).toBe("FDZ-007-V2");
    expect(pick("")).toBe("FDZ-007-V4");
    expect(pick("CUSTOM-1")).toBe("CUSTOM-1");
    expect(pick(undefined)).toBe("FDZ-007-V5");
  });
});
