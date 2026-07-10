export default function DienLoading() {
  return (
    <div className="flex flex-col">
      <div className="animate-pulse rounded-[30px] bg-[#0B0F1A]/90 px-6 py-12 sm:px-12 sm:py-14 lg:px-16 lg:py-[72px]">
        <div className="max-w-[640px] space-y-5">
          <div className="h-3.5 w-36 rounded bg-white/15" />
          <div className="h-12 w-2/3 rounded-lg bg-white/15" />
          <div className="h-5 w-1/2 rounded bg-white/10" />
        </div>
      </div>
      <div className="mt-16 space-y-8">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse space-y-4 rounded-[22px] border border-[#ECEEF2] bg-white p-8">
            <div className="h-4 w-32 rounded bg-line-soft" />
            <div className="h-7 w-2/3 rounded bg-line-soft" />
            <div className="h-4 w-full rounded bg-line-soft" />
            <div className="h-40 w-full rounded-[14px] bg-line-soft" />
          </div>
        ))}
      </div>
    </div>
  );
}
