import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function getAccelerateUrl(): string {
  const accelerateUrl = process.env.DATABASE_URL;
  if (!accelerateUrl) {
    throw new Error("Missing DATABASE_URL for Prisma client initialization.");
  }
  return accelerateUrl;
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    accelerateUrl: getAccelerateUrl(),
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
