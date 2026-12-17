import type { Prisma } from "@prisma/client";

/** Every readable running number in the store, with the prefix it is shown with. */
export const SEQUENCES = {
  order: "ORD",
  customer: "CUST",
  return: "RET",
  /** Product SKUs: FDZ-001, FDZ-002...; variants add -V1, -V2 */
  product: "FDZ",
} as const;

export type SequenceName = keyof typeof SEQUENCES;

/**
 * Online orders waiting for payment carry a temporary reference like
 * "PAY-LZ3K9Q-7F2A"; the real ORD number is given only once the payment
 * succeeds, so unpaid checkouts never use up order numbers.
 */
export const UNPAID_ORDER_PREFIX = "PAY-";

export function temporaryOrderReference(): string {
  const time = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, "0");
  return `${UNPAID_ORDER_PREFIX}${time}-${random}`;
}

export function isTemporaryOrderReference(orderNumber: string): boolean {
  return orderNumber.startsWith(UNPAID_ORDER_PREFIX);
}

/** 1 -> "ORD-001", 1000 -> "ORD-1000" */
export function formatSequenceNumber(name: SequenceName, value: number): string {
  return `${SEQUENCES[name]}-${String(value).padStart(3, "0")}`;
}

/**
 * Takes the next number, e.g. "ORD-001".
 *
 * Must be called inside a transaction: the UPDATE locks the counter row until
 * that transaction ends, so two simultaneous orders can never get the same
 * number, and a failed order gives its number back.
 */
export async function nextSequenceNumber(
  name: SequenceName,
  tx: Prisma.TransactionClient
): Promise<string> {
  const updated =
    await tx.$executeRaw`UPDATE number_sequences SET value = value + 1 WHERE name = ${name}`;
  if (updated === 0) {
    // Normally created at startup by bootstrapSequences()
    await tx.numberSequence.create({ data: { name, value: 1 } });
    return formatSequenceNumber(name, 1);
  }
  const row = await tx.numberSequence.findUniqueOrThrow({ where: { name } });
  return formatSequenceNumber(name, row.value);
}
