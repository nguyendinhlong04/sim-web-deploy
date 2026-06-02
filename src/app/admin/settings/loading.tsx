// Instant skeleton while the server component loads site config.
export default function Loading() {
  return (
    <section className="space-y-6 animate-pulse">
      <div className="h-8 w-48 rounded bg-gray-200" />
      <div className="rounded-lg border border-gray-200 bg-white p-6 space-y-4">
        <div className="h-5 w-40 rounded bg-gray-200" />
        <div className="h-10 rounded bg-gray-200" />
        <div className="h-20 rounded bg-gray-200" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-10 rounded bg-gray-200" />
          <div className="h-10 rounded bg-gray-200" />
        </div>
      </div>
    </section>
  );
}
