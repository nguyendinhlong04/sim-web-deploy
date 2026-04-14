export default function NewsLoading() {
  return (
    <div className="-mx-6 -mt-6 lg:-mx-0 lg:-mt-0">
      {/* Hero skeleton */}
      <div className="aspect-[16/9] animate-pulse bg-gray-200 md:aspect-[21/9]" />

      {/* Category bar skeleton */}
      <div className="border-b border-gray-100 px-6 lg:px-0">
        <div className="mx-auto flex max-w-6xl items-center gap-2 py-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-7 w-16 animate-pulse rounded-full bg-gray-200" />
          ))}
        </div>
      </div>

      {/* Grid skeleton */}
      <div className="mx-auto max-w-6xl px-6 py-10 lg:px-0">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className={`animate-pulse ${i === 1 ? "sm:col-span-2 lg:col-span-2" : ""}`}>
              <div className={`rounded-sm bg-gray-200 ${i === 1 ? "aspect-[2/1]" : "aspect-[4/3]"}`} />
              <div className="mt-4 space-y-2">
                <div className="h-3 w-24 rounded bg-gray-200" />
                <div className="h-5 w-3/4 rounded bg-gray-200" />
                <div className="h-3 w-1/2 rounded bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
