import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { nextSequenceNumber } from "../../utils/sequence";

type DbClient = Prisma.TransactionClient | typeof prisma;

export const GUEST_PASSWORD_MARKER = "guest-checkout-account";

/**
 * Finds or creates a CUSTOMER user + CustomerProfile for a guest order email,
 * so every customer who places an order appears in Admin > Customers.
 */
export async function ensureCustomerAccount(
  input: {
    email: string;
    fullName?: string | null;
    phone?: string | null;
  },
  db: DbClient = prisma
): Promise<string> {
  const email = input.email.trim().toLowerCase();
  const parts = (input.fullName?.trim() || "Customer").split(/\s+/);
  const firstName = parts[0] || "Customer";
  const lastName = parts.slice(1).join(" ") || null;

  let customerRole = await db.role.findUnique({
    where: { name: "CUSTOMER" },
    select: { id: true },
  });
  if (!customerRole) {
    customerRole = await db.role.create({
      data: { name: "CUSTOMER", description: "Standard customer", isSystem: true },
      select: { id: true },
    });
  }

  const existing = await db.user.findUnique({
    where: { email },
    select: {
      id: true,
      roles: { select: { roleId: true } },
      customerProfile: { select: { id: true } },
    },
  });

  if (existing) {
    const hasCustomerRole = existing.roles.some(
      (r) => r.roleId === customerRole.id
    );
    if (!hasCustomerRole) {
      await db.userRole.create({
        data: { userId: existing.id, roleId: customerRole.id },
      });
    }
    if (!existing.customerProfile) {
      const customerNumber = await nextSequenceNumber("customer", db);
      await db.customerProfile.create({
        data: { userId: existing.id, customerNumber },
      });
    }
    return existing.id;
  }

  const customerNumber = await nextSequenceNumber("customer", db);
  const created = await db.user.create({
    data: {
      email,
      passwordHash: GUEST_PASSWORD_MARKER,
      firstName,
      lastName,
      phone: input.phone?.trim() || null,
      isActive: true,
      emailVerified: false,
      roles: { create: { roleId: customerRole.id } },
      customerProfile: { create: { customerNumber } },
    },
    select: { id: true },
  });

  return created.id;
}
