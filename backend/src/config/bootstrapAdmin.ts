import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

/**
 * Ensures the SUPER_ADMIN role, core permissions, and initial admin user exist
 * when ADMIN_EMAIL and ADMIN_PASSWORD are provided in environment variables.
 */
export async function bootstrapAdminUser(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (!email || !password) {
    return;
  }

  const superAdmin = await prisma.role.upsert({
    where: { name: "SUPER_ADMIN" },
    update: {},
    create: {
      name: "SUPER_ADMIN",
      description: "Full system access",
      isSystem: true,
    },
  });

  const permissions = [
    { code: "catalog:read", module: "catalog", description: "View catalog" },
    { code: "catalog:write", module: "catalog", description: "Manage catalog" },
    { code: "inventory:read", module: "inventory", description: "View inventory" },
    { code: "inventory:write", module: "inventory", description: "Manage inventory" },
    { code: "orders:read", module: "orders", description: "View orders" },
    { code: "orders:write", module: "orders", description: "Manage orders" },
    { code: "customers:read", module: "customers", description: "View customers" },
    { code: "marketing:write", module: "marketing", description: "Manage promotions & CMS" },
    { code: "users:read", module: "users", description: "View users" },
    { code: "users:write", module: "users", description: "Manage users" },
    { code: "settings:write", module: "settings", description: "Manage store settings" },
  ];

  for (const perm of permissions) {
    const record = await prisma.permission.upsert({
      where: { code: perm.code },
      update: {},
      create: perm,
    });
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: superAdmin.id,
          permissionId: record.id,
        },
      },
      update: {},
      create: {
        roleId: superAdmin.id,
        permissionId: record.id,
      },
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      isActive: true,
      emailVerified: true,
    },
    create: {
      email,
      passwordHash,
      firstName: "Store",
      lastName: "Admin",
      isActive: true,
      emailVerified: true,
    },
  });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: user.id,
        roleId: superAdmin.id,
      },
    },
    update: {},
    create: {
      userId: user.id,
      roleId: superAdmin.id,
    },
  });

  console.log(`[bootstrap] Admin account ensured for ${email}`);
}
