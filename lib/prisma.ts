import { Prisma, PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// Every buyer-facing query MUST use this select.
// It deliberately leaves out ownerPrice and commission so they can never leak to the public site.
export const publicPropertySelect = {
  id: true,
  slug: true,
  title: true,
  description: true,
  county: true,
  area: true,
  town: true,
  sizeAcres: true,
  titleType: true,
  status: true,
  publicPrice: true,
  latApprox: true,
  lngApprox: true,
  verified: true,
  verifiedAt: true,
  visitReport: true,
  isDemo: true,
  soldAt: true,
  images: {
    orderBy: { sortOrder: "asc" },
    select: { id: true, url: true, caption: true },
  },
} satisfies Prisma.PropertySelect;

export type PublicProperty = Prisma.PropertyGetPayload<{
  select: typeof publicPropertySelect;
}>;
