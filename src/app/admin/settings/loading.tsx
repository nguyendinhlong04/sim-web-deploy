// Instant skeleton while the server component loads site config.
export default function Loading() {
  return (
    <section className="mx-auto max-w-[860px] animate-pulse">
      <div className="h-8 w-48 rounded-[10px] bg-[#EEF0F4]" />
      <div className="mt-6 flex flex-col gap-4 rounded-[18px] border border-[#ECEEF2] bg-white p-[26px]">
        <div className="h-[34px] w-40 rounded-[10px] bg-[#EEF0F4]" />
        <div className="h-[42px] rounded-[11px] bg-[#EEF0F4]" />
        <div className="h-20 rounded-[11px] bg-[#EEF0F4]" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-[42px] rounded-[11px] bg-[#EEF0F4]" />
          <div className="h-[42px] rounded-[11px] bg-[#EEF0F4]" />
        </div>
      </div>
    </section>
  );
}
