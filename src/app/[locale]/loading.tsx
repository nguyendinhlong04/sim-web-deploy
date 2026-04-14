export default function HomeLoading() {
  return (
    <div className="flex flex-col gap-12 md:gap-20">
      {/* Hero skeleton */}
      <div className="animate-pulse rounded-3xl bg-gray-200 px-6 py-12 md:py-16">
        <div className="mx-auto max-w-3xl space-y-4 text-center">
          <div className="mx-auto h-10 w-3/4 rounded-lg bg-gray-300" />
          <div className="mx-auto h-5 w-2/3 rounded bg-gray-300" />
          <div className="mx-auto h-12 w-40 rounded-full bg-gray-300" />
        </div>
      </div>

      {/* Services skeleton */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="animate-pulse rounded-2xl border border-gray-200 bg-white p-5">
            <div className="mb-4 h-11 w-11 rounded-xl bg-gray-200" />
            <div className="h-5 w-24 rounded bg-gray-200" />
            <div className="mt-2 h-4 w-full rounded bg-gray-100" />
          </div>
        ))}
      </div>

      {/* Products skeleton */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="animate-pulse overflow-hidden rounded-2xl border border-gray-200 bg-white">
            <div className="aspect-[4/3] bg-gray-200" />
            <div className="space-y-2 p-3">
              <div className="h-3 w-16 rounded bg-gray-200" />
              <div className="h-4 w-full rounded bg-gray-200" />
              <div className="h-4 w-20 rounded bg-gray-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
