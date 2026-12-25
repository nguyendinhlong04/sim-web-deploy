import StructuredData from "./StructuredData";
import { SITE_URL, absoluteUrl } from "@/lib/seo";
import type { Company } from "@/lib/simcard";

type Props = {
  locale: string;
  company: Company;
};

/**
 * Site-wide JSON-LD (Organization + WebSite) rendered on every page. Gives
 * search engines a stable entity for the business (used for the knowledge
 * panel / brand result) and links the website to that entity. Category-level
 * ItemList / Breadcrumb markup lives on the individual pages.
 */
export default function SiteStructuredData({ locale, company }: Props) {
  const name = company.name;
  const home = absoluteUrl(`/${locale}`);

  const organization: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name,
    url: SITE_URL,
  };
  if (company.logoUrl) {
    organization.logo = company.logoUrl;
    organization.image = company.logoUrl;
  }
  if (company.email) organization.email = company.email;
  if (company.hotline) {
    organization.contactPoint = {
      "@type": "ContactPoint",
      telephone: company.hotline,
      contactType: "customer service",
      ...(company.email ? { email: company.email } : {}),
    };
  }
  if (company.address) {
    organization.address = {
      "@type": "PostalAddress",
      streetAddress: company.address,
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
