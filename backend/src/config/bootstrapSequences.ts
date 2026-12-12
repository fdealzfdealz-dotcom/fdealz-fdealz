import { SEQUENCES, nextSequenceNumber, type SequenceName } from "../utils/sequence";
import { prisma } from "./prisma";

/**
 * Creates the number counters and gives customers who registered before
 * customer numbers existed their number, oldest first. Safe on every restart.
 */
export async function bootstrapSequences(): Promise<void> {
  for (const name of Object.keys(SEQUENCES) as SequenceName[]) {
    await prisma.numberSequence.upsert({
      where: { name },
      update: {},
      create: { name, value: 0 },
    });
  }

  const numbered = await prisma.$transaction(
    async (tx) => {
      // Lock the counter before reading, so a second server process starting at
      // the same time waits here and then finds nothing left to number.
      await tx.$executeRaw`UPDATE number_sequences SET value = value + 0 WHERE name = ${"customer"}`;
      const customers = await tx.user.findMany({
        where: {
          roles: { some: { role: { name: "CUSTOMER" } } },
          OR: [
            { customerProfile: { is: null } },
            { customerProfile: { is: { customerNumber: null } } },
          ],
        },
        orderBy: { createdAt: "asc" },
        select: { id: true },
      });
      for (const { id } of customers) {
        const customerNumber = await nextSequenceNumber("customer", tx);
        await tx.customerProfile.upsert({
          where: { userId: id },
          update: { customerNumber },
          create: { userId: id, customerNumber },
        });
      }
      return customers.length;
    },
    { maxWait: 20_000, timeout: 120_000 }
  );
  if (numbered > 0) {
    console.log(`[bootstrap] Customer numbers given to ${numbered} existing customers`);
  }
}
