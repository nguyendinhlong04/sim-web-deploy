import StructuredData from "./StructuredData";
import { SITE_URL, absoluteUrl } from "@/lib/seo";
import type { SiteConfigProps } from "@/components/layout/Header";

type Props = {
  locale: string;
  siteConfig: SiteConfigProps;
};

/**
 * Site-wide JSON-LD (Organization + WebSite) rendered on every page. Gives
 * search engines a stable entity for the business (used for the knowledge
 * panel / brand result) and links the website to that entity. Category-level
 * ItemList / Breadcrumb markup lives on the individual pages.
 */
export default function SiteStructuredData({ locale, siteConfig }: Props) {
  const name = siteConfig.companyName || "Company";
  const home = absoluteUrl(`/${locale}`);

  const organization: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name,
    url: SITE_URL,
  };
  if (siteConfig.companyDesc) organization.description = siteConfig.companyDesc;
  if (siteConfig.logoUrl) {
    organization.logo = siteConfig.logoUrl;
    organization.image = siteConfig.logoUrl;
  }
  if (siteConfig.companyEmail) organization.email = siteConfig.companyEmail;
  if (siteConfig.companyPhone) {
    organization.contactPoint = {
      "@type": "ContactPoint",
      telephone: siteConfig.companyPhone,
      contactType: "customer service",
      ...(siteConfig.companyEmail ? { email: siteConfig.companyEmail } : {}),
    };
  }
  if (siteConfig.companyAddress) {
    organization.address = {
      "@type": "PostalAddress",
      streetAddress: siteConfig.companyAddress,
    };
  }

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: home,
    name,
    inLanguage: locale,
    publisher: { "@id": `${SITE_URL}/#organization` },
  };

  return (
    <>
      <StructuredData data={organization} />
      <StructuredData data={website} />
    </>
  );
}
