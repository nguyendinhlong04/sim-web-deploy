export default function PageHeading({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <header className="max-w-[640px]">
      <h1 className="text-balance text-[30px] font-semibold leading-[1.12] tracking-[-.03em] text-ink sm:text-[40px]">
        {title}
      </h1>
      {description && (
        <p className="mt-3 text-base leading-relaxed text-ink-2">{description}</p>
      )}
    </header>
  );
}
