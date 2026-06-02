import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

// In serverless environments (Vercel), each function instance should use at
// most 1 connection through PgBouncer to avoid exhausting the pool.
// We inject connection_limit=1&pool_timeout=20 unless the URL already has it.
// Returns undefined when DATABASE_URL isn't set (e.g. during `next build`
// page-data collection) so we fall back to Prisma's lazy env resolution
// instead of throwing on an undefined datasource url at construction time.
function buildDatasourceUrl(): string | undefined {
  const url = process.env.DATABASE_URL;
  if (!url || url.includes("connection_limit")) return undefined;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}connection_limit=1&pool_timeout=20`;
}

const datasourceUrl = buildDatasourceUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ["error", "warn"],
    // Only override the datasource when we actually built an augmented URL;
    // otherwise let Prisma read DATABASE_URL from the schema env() itself.
    ...(datasourceUrl ? { datasources: { db: { url: datasourceUrl } } } : {}),
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
