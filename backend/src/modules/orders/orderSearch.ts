import type { Prisma } from "@prisma/client";

/**
 * Orders matching a typed search term, checked letter by letter as the admin
 * types: order number, customer name, email and phone, for registered
 * customers and guests (whose name is only in the shipping address).
 */
export function orderSearchFilter(term: string): Prisma.OrderWhereInput {
  const conditions: Prisma.OrderWhereInput[] = [
    { orderNumber: { contains: term } },
    { guestEmail: { contains: term } },
    { guestPhone: { contains: term } },
    { user: { email: { contains: term } } },
    { user: { firstName: { contains: term } } },
    { user: { lastName: { contains: term } } },
    { user: { phone: { contains: term } } },
    { shippingAddressSnapshot: { path: "$.fullName", string_contains: term } },
  ];

  // "Sravani Pa" -> first name contains "Sravani" and last name contains "Pa"
  const words = term.split(/\s+/).filter(Boolean);
  if (words.length > 1) {
    const [first, ...rest] = words;
    conditions.push({
      user: {
        firstName: { contains: first },
        lastName: { contains: rest.join(" ") },
      },
    });
  }

  return { OR: conditions };
}
