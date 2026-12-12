import { describe, expect, it, vi } from "vitest";
import { formatSequenceNumber, nextSequenceNumber } from "../src/utils/sequence";

function fakeTx(start: number | null) {
  let value = start;
  return {
    $executeRaw: vi.fn(async () => {
      if (value === null) return 0;
      value += 1;
      return 1;
    }),
    numberSequence: {
      create: vi.fn(async () => {
        value = 1;
      }),
      findUniqueOrThrow: vi.fn(async () => ({ name: "order", value })),
    },
  } as never;
}

describe("readable running numbers", () => {
  it("formats with three digits and keeps growing past 999", () => {
    expect(formatSequenceNumber("order", 1)).toBe("ORD-001");
    expect(formatSequenceNumber("customer", 42)).toBe("CUST-042");
    expect(formatSequenceNumber("return", 1000)).toBe("RET-1000");
  });

  it("starts at 001 and continues one by one", async () => {
    const tx = fakeTx(0);
    expect(await nextSequenceNumber("order", tx)).toBe("ORD-001");
    expect(await nextSequenceNumber("order", tx)).toBe("ORD-002");
  });

  it("starts at 001 even when the counter row is missing", async () => {
    const tx = fakeTx(null);
    expect(await nextSequenceNumber("order", tx)).toBe("ORD-001");
    expect(await nextSequenceNumber("order", tx)).toBe("ORD-002");
  });
});
