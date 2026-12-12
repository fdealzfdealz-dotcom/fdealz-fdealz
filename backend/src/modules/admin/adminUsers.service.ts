import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import type { AuthenticatedUser } from "../../types/express";
import { revokeAccessTokens } from "../../utils/accessRevocation";
import { AppError } from "../../utils/AppError";
import { hashPassword } from "../../utils/password";
import { withTransaction } from "../../utils/transaction";
import { adminManagementRepository } from "./adminManagement.repository";

const CUSTOMER = "CUSTOMER";
const SUPER_ADMIN = "SUPER_ADMIN";

export interface CreateStaffDTO {
  email: string;
  firstName: string;
  lastName: string;
  roleId: string;
  password: string;
}

export type UpdateStaffDTO = Partial<CreateStaffDTO> & { isActive?: boolean };

type CustomerUpdate = Parameters<
  typeof adminManagementRepository.updateCustomer
>[1];

async function findUser(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      email: true,
      isActive: true,
      roles: { select: { role: { select: { name: true } } } },
      _count: { select: { orders: true, returnRequests: true } },
    },
  });
  if (!user) return null;
  const roles = user.roles.map((r) => r.role.name);
  return {
    email: user.email,
    isActive: user.isActive,
    orderCount: user._count.orders,
    hasRecords: user._count.orders > 0 || user._count.returnRequests > 0,
    roles,
    isCustomer: roles.includes(CUSTOMER),
    isStaff: roles.some((name) => name !== CUSTOMER),
  };
}

async function findCustomer(id: string) {
  const user = await findUser(id);
  if (!user?.isCustomer) throw new AppError("Customer not found.", 404);
  return user;
}

async function findStaff(id: string) {
  const user = await findUser(id);
  if (!user?.isStaff) throw new AppError("Staff member not found.", 404);
  return user;
}

async function findStaffRole(roleId: string) {
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role || role.name === CUSTOMER) {
    throw new AppError("Choose a valid staff role.", 400);
  }
  return role;
}

/** Only a super admin may create, change or remove a super admin. */
function assertMayManage(actor: AuthenticatedUser, roleNames: string[]): void {
  if (roleNames.includes(SUPER_ADMIN) && !actor.roles.includes(SUPER_ADMIN)) {
    throw new AppError("Only a super admin can manage super admins.", 403);
  }
}

/** The hosting settings restore this account on every restart. */
function isMainAdmin(email: string): boolean {
  return email === process.env.ADMIN_EMAIL?.trim().toLowerCase();
}

function endSessions(userId: string, db: Prisma.TransactionClient) {
  return db.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

function removeStaffRoles(userId: string, db: Prisma.TransactionClient) {
  return db.userRole.deleteMany({
    where: { userId, role: { name: { not: CUSTOMER } } },
  });
}

export const adminUsersService = {
  // Customers
  async updateCustomer(id: string, dto: CustomerUpdate) {
    const customer = await findCustomer(id);
    if (dto.isActive === false && customer.isStaff) {
      throw new AppError(
        "This customer is also a staff member. Use Staff & Roles instead.",
        400
      );
    }
    const updated = await adminManagementRepository.updateCustomer(id, dto);
    if (dto.isActive === false) {
      await endSessions(id, prisma);
      revokeAccessTokens(id);
    }
    return updated;
  },

  async deleteCustomer(id: string) {
    const customer = await findCustomer(id);
    if (customer.isStaff) {
      throw new AppError(
        "This customer is also a staff member. Remove them in Staff & Roles first.",
        400
      );
    }
    if (customer.hasRecords) {
      throw new AppError(
        `This customer has ${customer.orderCount} order(s), and those records must be kept. Deactivate the account instead.`,
        409
      );
    }
    await adminManagementRepository.deleteCustomer(id);
    revokeAccessTokens(id);
  },

  // Staff
  async createStaff(dto: CreateStaffDTO, actor: AuthenticatedUser) {
    const role = await findStaffRole(dto.roleId);
    assertMayManage(actor, [role.name]);
    const { password, ...data } = dto;
    return adminManagementRepository.createStaffUser({
      ...data,
      passwordHash: await hashPassword(password),
    });
  },

  async updateStaff(id: string, dto: UpdateStaffDTO, actor: AuthenticatedUser) {
    const staff = await findStaff(id);
    const { roleId, password, ...profile } = dto;
    const role = roleId ? await findStaffRole(roleId) : null;
    assertMayManage(actor, role ? [...staff.roles, role.name] : staff.roles);

    const roleChanges = role !== null && !staff.roles.includes(role.name);
    const emailChanges = dto.email !== undefined && dto.email !== staff.email;
    const closes = dto.isActive === false && staff.isActive;

    if (id === actor.id && (roleChanges || closes)) {
      throw new AppError(
        "You can't change your own role or deactivate your own account.",
        400
      );
    }
    if (
      isMainAdmin(staff.email) &&
      (roleChanges || closes || emailChanges || password)
    ) {
      throw new AppError(
        "This is the main admin account. Its email, password and role come from the hosting settings (ADMIN_EMAIL and ADMIN_PASSWORD).",
        400
      );
    }

    const passwordHash = password ? await hashPassword(password) : undefined;
    const mustSignInAgain = roleChanges || closes || Boolean(password);
    const updated = await withTransaction(async (tx) => {
      if (role && roleChanges) {
        await removeStaffRoles(id, tx);
        await tx.userRole.create({ data: { userId: id, roleId: role.id } });
      }
      if (mustSignInAgain) await endSessions(id, tx);
      return adminManagementRepository.updateStaffUser(
        id,
        { ...profile, passwordHash },
        tx
      );
    });
    // Not when changing their own password: that would sign them out mid-page
    if (mustSignInAgain && id !== actor.id) revokeAccessTokens(id);
    return updated;
  },

  async deleteStaff(id: string, actor: AuthenticatedUser) {
    const staff = await findStaff(id);
    assertMayManage(actor, staff.roles);
    if (id === actor.id) {
      throw new AppError("You can't delete your own account.", 400);
    }
    if (isMainAdmin(staff.email)) {
      throw new AppError(
        "This is the main admin account from the hosting settings (ADMIN_EMAIL), so it can't be deleted.",
        400
      );
    }

    await withTransaction(async (tx) => {
      // Someone who also shops here keeps their customer account and orders
      if (staff.isCustomer || staff.hasRecords) {
        await removeStaffRoles(id, tx);
        await endSessions(id, tx);
      } else {
        await tx.user.delete({ where: { id } });
      }
    });
    revokeAccessTokens(id);
  },
};
