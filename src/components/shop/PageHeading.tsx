type Props = { eyebrow?: string; title: string; description?: string };

export default function PageHeading({ eyebrow, title, description }: Props) {
  return (
    <header>
      {eyebrow && (
        <div className="font-mono text-xs uppercase tracking-[.16em] text-accent">
          {eyebrow}
        </div>
      )}
      <h1 className="mt-3 text-[32px] font-semibold leading-[1.15] tracking-[-.03em] text-ink sm:text-[40px]">
        {title}
      </h1>
      {description && (
        <p className="mt-3 max-w-[600px] text-base leading-[1.6] text-ink-2">
          {description}
        </p>
      )}
    </header>
  );
}
