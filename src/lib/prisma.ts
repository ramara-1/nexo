import { PrismaClient } from "@prisma/client";

const SCHEMA_GEN = "nexo-postgres-2";
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaSchema?: string;
};

if (globalForPrisma.prismaSchema !== SCHEMA_GEN) {
  globalForPrisma.prisma = undefined;
}

function databaseUrl() {
  const url = process.env.DATABASE_URL ?? "";
  if (!url) return url;
  const join = url.includes("?") ? "&" : "?";
  if (url.includes("connection_limit=") || url.includes("pool_timeout=")) return url;
  return `${url}${join}connection_limit=10&pool_timeout=20`;
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    datasources: { db: { url: databaseUrl() } },
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaSchema = SCHEMA_GEN;
}
