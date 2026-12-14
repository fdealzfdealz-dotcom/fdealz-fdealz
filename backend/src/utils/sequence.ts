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
