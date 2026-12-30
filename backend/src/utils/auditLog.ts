import type { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";

export async function recordAdminAudit(params: {
  adminUserId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  changes?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}): Promise<void> {
  if (!params.adminUserId) return;
  try {
    await prisma.adminActivityLog.create({
      data: {
        adminUserId: params.adminUserId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        changes: (params.changes ?? {}) as Prisma.InputJsonValue,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      },
    });
  } catch {
    // Never break business transactions if audit logging fails
  }
}
