export default function SimTheLoading() {
  return (
    <section className="space-y-8">
      <div>
        <div className="h-9 w-32 animate-pulse rounded-lg bg-gray-200" />
        <div className="mt-2 h-5 w-64 animate-pulse rounded bg-gray-100" />
      </div>

      <div className="flex gap-1 rounded-lg border border-gray-200 bg-white p-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-9 w-20 animate-pulse rounded-md bg-gray-100" />
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5 lg:gap-5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
          <div key={i} className="animate-pulse overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="aspect-[4/3] bg-gray-200" />
            <div className="space-y-2 p-3">
              <div className="flex gap-1">
                <div className="h-4 w-12 rounded bg-gray-200" />
                <div className="h-4 w-16 rounded bg-gray-200" />
              </div>
              <div className="h-4 w-full rounded bg-gray-200" />
              <div className="h-5 w-20 rounded bg-gray-200" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
