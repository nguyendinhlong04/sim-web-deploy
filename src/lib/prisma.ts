import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

// In serverless environments (Vercel), each function instance should use at
// most 1 connection through PgBouncer to avoid exhausting the pool.
// During `next build`, however, one process prerenders many pages
// concurrently — a single connection serializes every query (slow when the
// build machine is far from the DB) and overflows the 20s pool timeout
// (P2024, seen on Vercel redeploys without build cache). So the build phase
// gets a few more connections and a longer wait.
// Returns undefined when DATABASE_URL isn't set (e.g. during `next build`
// page-data collection) so we fall back to Prisma's lazy env resolution
// instead of throwing on an undefined datasource url at construction time.
const isBuildPhase =
  process.env.NEXT_PHASE === "phase-production-build" ||
  process.env.CI === "1" ||
  process.env.CI === "true";

function buildDatasourceUrl(): string | undefined {
  const url = process.env.DATABASE_URL;
  if (!url || url.includes("connection_limit")) return undefined;
  const sep = url.includes("?") ? "&" : "?";
  return isBuildPhase
    ? `${url}${sep}connection_limit=5&pool_timeout=60`
    : `${url}${sep}connection_limit=1&pool_timeout=20`;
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
