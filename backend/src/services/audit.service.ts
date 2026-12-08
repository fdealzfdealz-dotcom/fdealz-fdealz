import type { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";

export interface AdminAuditInput {
  adminUserId: string;
  action: string;
  entityType: string;
  entityId?: string;
  changes?: Prisma.InputJsonValue;
  ipAddress?: string;
  userAgent?: string;
}

export async function logAdminActivity(input: AdminAuditInput): Promise<void> {
  await prisma.adminActivityLog.create({
    data: {
      adminUserId: input.adminUserId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      changes: input.changes,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    },
  });
}
