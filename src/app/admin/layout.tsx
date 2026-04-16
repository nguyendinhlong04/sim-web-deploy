import { getSiteConfig } from "@/lib/site-config";
import AdminLayoutShell from "@/components/admin/AdminLayoutShell";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const config = await getSiteConfig();
  const siteName = config.companyName || "Admin";

  return {
    title: `${siteName} - Admin`,
    icons: config.logoUrl
      ? { icon: config.logoUrl, apple: config.logoUrl }
      : undefined,
  };
}

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <AdminLayoutShell>{children}</AdminLayoutShell>;
}
