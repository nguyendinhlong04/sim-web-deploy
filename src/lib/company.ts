/**
 * What SimCard does not hand out about the business. The customer app keeps
 * the same values in `src/shared/config/company.ts` and `links.ts`: change both.
 */
export const COMPANY_NAME = "株式会社 LUMINA";
export const COMPANY_SITE = "https://officelumina.com";

export const LEGAL_LINKS = {
  privacy: "https://skymobile.vn/privacy-policy.html",
  terms: "https://skymobile.vn/terms-of-service.html",
  dataDeletion: "https://skymobile.vn/delete-account.html",
} as const;
