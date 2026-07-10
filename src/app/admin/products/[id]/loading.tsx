// Instant skeleton while the server component fetches product + categories.
export default function Loading() {
  return (
    <div className="mx-auto max-w-4xl animate-pulse">
      <div className="mb-6 h-8 w-56 rounded bg-gray-200" />
      <div className="mb-6 h-9 w-full max-w-md rounded bg-gray-200" />
      <div className="space-y-6">
        <div className="rounded-[18px] border border-[#ECEEF2] bg-white p-6 space-y-4">
          <div className="h-5 w-40 rounded bg-gray-200" />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-10 rounded bg-gray-200 md:col-span-2" />
            <div className="h-10 rounded bg-gray-200" />
            <div className="h-10 rounded bg-gray-200" />
          </div>
        </div>
        <div className="rounded-[18px] border border-[#ECEEF2] bg-white p-6">
          <div className="h-32 rounded bg-gray-200" />
        </div>
      </div>
    </div>
  );
}
