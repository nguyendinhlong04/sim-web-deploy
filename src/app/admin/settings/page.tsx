import { prisma } from "@/lib/prisma";
import SettingsForm from "./SettingsForm";

// Auth enforced by middleware for /admin; safe to read Prisma directly. Fresh.
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const config = await prisma.siteConfig.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });

  const initialData = {
    companyName: config.companyName ?? "",
    companyDesc: config.companyDesc ?? "",
    companyAddress: config.companyAddress ?? "",
    companyPhone: config.companyPhone ?? "",
    companyEmail: config.companyEmail ?? "",
    logoUrl: config.logoUrl ?? "",
    gcsProjectId: config.gcsProjectId ?? "",
    gcsBucketName: config.gcsBucketName ?? "",
    gcsClientEmail: config.gcsClientEmail ?? "",
    // Never send the real key to the client; mask it like the API GET does.
    gcsPrivateKey: config.gcsPrivateKey ? "****" : "",
  };

  return <SettingsForm initialData={initialData} />;
}
