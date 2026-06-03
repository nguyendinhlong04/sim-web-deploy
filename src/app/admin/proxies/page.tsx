import { prisma } from "@/lib/prisma";
import ProxiesClient from "./ProxiesClient";

// Auth enforced by middleware for /admin; safe to read Prisma directly. Fresh.
export const dynamic = "force-dynamic";

export default async function AdminProxiesPage() {
  const proxiesRaw = await prisma.areaProxy.findMany({
    orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
  });
  const initialProxies = JSON.parse(JSON.stringify(proxiesRaw));
  return <ProxiesClient initialProxies={initialProxies} />;
}
