import { useTranslations } from "next-intl";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { Company } from "@/lib/simcard";

export default function CompanyContacts({ company }: { company: Company }) {
  const t = useTranslations("Pages");
  const rows = [
    company.hotline && {
      Icon: Phone,
      label: t("contactPhoneLabel"),
      value: company.hotline,
      href: `tel:${company.hotline}`,
    },
    company.email && {
      Icon: Mail,
      label: t("contactEmailLabel"),
      value: company.email,
      href: `mailto:${company.email}`,
    },
    ...company.links.map((link) => ({
      Icon: MessageCircle,
      label: link.label,
      value: company.name,
      href: link.url,
    })),
    company.address && {
      Icon: MapPin,
      label: t("contactAddressLabel"),
      value: company.address,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(company.address)}`,
    },
  ].filter((row) => !!row);

  return (
    <ul className="flex flex-col gap-3.5">
      {rows.map(({ Icon, label, value, href }) => (
        <li key={label}>
          <a
            href={href}
            className="flex items-center gap-[15px] rounded-[16px] border border-[#ECEEF2] bg-white p-5 transition-colors hover:border-accent/40"
          >
            <span className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[13px] bg-accent/[.08] text-accent">
              <Icon size={21} strokeWidth={1.7} />
            </span>
            <span className="min-w-0">
              <span className="block font-mono text-[10px] uppercase text-[#9AA3B2]">
                {label}
              </span>
              <span className="mt-[3px] block break-words text-[16px] font-semibold text-ink">
                {value}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
