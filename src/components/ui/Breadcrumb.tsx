import Link from "next/link";

type Props = { items: { label: string; href?: string }[] };

export default function Breadcrumb({ items }: Props) {
  return (
    <nav className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11.5px] text-[#A6AEBB]">
      {items.map(({ label, href }, i) => (
        <span key={label} className="contents">
          {i > 0 && <span aria-hidden>/</span>}
          {href ? (
            <Link href={href} className="transition-colors hover:text-ink-2">
              {label}
            </Link>
          ) : (
            <span className="line-clamp-1 text-ink-2">{label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
