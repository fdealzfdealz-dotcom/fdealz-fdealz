import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";

type DbClient = Prisma.TransactionClient | typeof prisma;

const userWithRbacInclude = {
  roles: {
    include: {
      role: {
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      },
    },
  },
  customerProfile: true,
} as const;

export const authRepository = {
  findUserByEmailWithRbac(email: string, db: DbClient = prisma) {
    return db.user.findUnique({
      where: { email },
      include: userWithRbacInclude,
    });
  },

  findUserByIdWithRbac(id: string, db: DbClient = prisma) {
    return db.user.findUnique({
      where: { id },
      include: userWithRbacInclude,
    });
  },

  findRoleByName(name: string, db: DbClient = prisma) {
    return db.role.findUnique({ where: { name } });
  },

  createCustomerUser(
    data: {
      email: string;
      passwordHash: string;
      firstName: string;
      lastName: string;
      phone?: string;
      customerRoleId: string;
      customerNumber: string;
    },
    db: DbClient = prisma
  ) {
    return db.user.create({
      data: {
        email: data.email,
        passwordHash: data.passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        roles: {
          create: {
            roleId: data.customerRoleId,
          },
        },
        customerProfile: {
          create: { customerNumber: data.customerNumber },
        },
      },
      include: userWithRbacInclude,
    });
  },

  updateLastLogin(userId: string, db: DbClient = prisma) {
    return db.user.update({
      where: { id: userId },
      data: { lastLoginAt: new Date() },
    });
  },

  updatePasswordHash(
    userId: string,
    passwordHash: string,
    db: DbClient = prisma
  ) {
    return db.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  },

  updateUserProfile(
    userId: string,
    data: {
      firstName?: string;
      lastName?: string;
      phone?: string | null;
      companyName?: string | null;
      taxId?: string | null;
      preferredCurrency?: string;
      marketingOptIn?: boolean;
    },
    db: DbClient = prisma
  ) {
    return db.user.update({
      where: { id: userId },
      data: {
        ...(data.firstName !== undefined && { firstName: data.firstName }),
        ...(data.lastName !== undefined && { lastName: data.lastName }),
        ...(data.phone !== undefined && { phone: data.phone }),
        customerProfile: {
          upsert: {
            create: {
              companyName: data.companyName ?? undefined,
              taxId: data.taxId ?? undefined,
              preferredCurrency: data.preferredCurrency ?? "INR",
              marketingOptIn: data.marketingOptIn ?? false,
            },
            update: {
              ...(data.companyName !== undefined && {
                companyName: data.companyName,
              }),
              ...(data.taxId !== undefined && { taxId: data.taxId }),
              ...(data.preferredCurrency !== undefined && {
                preferredCurrency: data.preferredCurrency,
              }),
              ...(data.marketingOptIn !== undefined && {
                marketingOptIn: data.marketingOptIn,
              }),
            },
          },
        },
      },
      include: userWithRbacInclude,
    });
  },

  createRefreshToken(
    data: {
      userId: string;
      tokenHash: string;
      expiresAt: Date;
      ipAddress?: string;
      userAgent?: string;
    },
    db: DbClient = prisma
  ) {
    return db.refreshToken.create({ data });
  },

  findRefreshTokenByHash(tokenHash: string, db: DbClient = prisma) {
    return db.refreshToken.findUnique({ where: { tokenHash } });
  },

  revokeRefreshTokenById(id: string, db: DbClient = prisma) {
    return db.refreshToken.update({
      where: { id },
      data: { revokedAt: new Date() },
    });
  },

  revokeAllUserRefreshTokens(userId: string, db: DbClient = prisma) {
    return db.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },
};
