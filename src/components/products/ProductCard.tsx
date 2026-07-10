import Link from "next/link";

type ProductCardProps = {
  title: string;
  description: string;
  href: string;
  ctaLabel: string;
};

export default function ProductCard({
  title,
  description,
  href,
  ctaLabel,
}: ProductCardProps) {
  return (
    <div className="rounded-[20px] border border-[#ECEEF2] bg-white p-6 transition-all duration-200 hover:-translate-y-[3px] hover:border-accent/40 hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)]">
      <h3 className="text-[17px] font-semibold tracking-[-.01em] text-ink">{title}</h3>
      <p className="mt-2 text-sm leading-[1.6] text-ink-2">{description}</p>
      <Link
        className="mt-4 inline-flex items-center text-sm font-semibold text-accent transition hover:text-accent-dark"
        href={href}
      >
        {ctaLabel}
      </Link>
    </div>
  );
}
