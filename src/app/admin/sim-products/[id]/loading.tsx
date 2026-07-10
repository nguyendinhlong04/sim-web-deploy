// Streamed instantly while the server component fetches the product, so the
// admin sees a skeleton immediately instead of a blank screen.
export default function Loading() {
  return (
    <section className="space-y-6 animate-pulse">
      <div className="h-8 w-56 rounded bg-gray-200" />
      <div className="rounded-[18px] border border-[#ECEEF2] bg-white p-6 space-y-4">
        <div className="h-5 w-40 rounded bg-gray-200" />
        <div className="flex gap-3">
          <div className="h-24 w-24 rounded-md bg-gray-200" />
          <div className="h-24 w-24 rounded-md bg-gray-200" />
          <div className="h-24 w-24 rounded-md bg-gray-200" />
        </div>
      </div>
      <div className="rounded-[18px] border border-[#ECEEF2] bg-white p-6 space-y-4">
        <div className="h-5 w-40 rounded bg-gray-200" />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="h-10 rounded bg-gray-200" />
          <div className="h-10 rounded bg-gray-200" />
          <div className="h-10 rounded bg-gray-200" />
        </div>
        <div className="h-32 rounded bg-gray-200" />
      </div>
    </section>
  );
}
