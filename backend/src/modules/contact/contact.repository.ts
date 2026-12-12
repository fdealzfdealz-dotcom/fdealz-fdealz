import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";

export const contactRepository = {
  create(data: Prisma.ContactMessageCreateInput) {
    return prisma.contactMessage.create({ data });
  },

  findMany(where: Prisma.ContactMessageWhereInput, skip: number, take: number) {
    return Promise.all([
      prisma.contactMessage.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
      }),
      prisma.contactMessage.count({ where }),
    ]);
  },

  update(id: string, data: Prisma.ContactMessageUpdateInput) {
    return prisma.contactMessage.update({ where: { id }, data });
  },

  delete(id: string) {
    return prisma.contactMessage.delete({ where: { id } });
  },
};
