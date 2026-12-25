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
    <ul className="grid max-w-[760px] gap-3 sm:grid-cols-2">
      {rows.map(({ Icon, label, value, href }) => (
        <li key={label}>
          <a
            href={href}
            className="flex h-full items-center gap-4 rounded-[16px] border border-line bg-surface p-5 transition-colors hover:border-accent"
          >
            <Icon size={21} className="shrink-0 text-accent" />
            <span>
              <span className="block text-[13px] text-ink-2">{label}</span>
              <span className="block text-[15px] font-semibold text-ink">
                {value}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
