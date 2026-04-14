export default function DienLoading() {
  return (
    <div className="flex flex-col">
      <div className="animate-pulse bg-gray-200 px-6 py-16 md:py-24">
        <div className="mx-auto max-w-2xl space-y-4 text-center">
          <div className="mx-auto h-12 w-2/3 rounded-lg bg-gray-300" />
          <div className="mx-auto h-5 w-1/2 rounded bg-gray-300" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-4xl space-y-8 px-6 py-16">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse space-y-4 rounded-2xl border border-gray-200 bg-white p-10">
            <div className="h-5 w-32 rounded bg-gray-200" />
            <div className="h-8 w-2/3 rounded bg-gray-200" />
            <div className="h-4 w-full rounded bg-gray-200" />
            <div className="h-48 w-full rounded-xl bg-gray-200" />
          </div>
        ))}
      </div>
    </div>
  );
}
