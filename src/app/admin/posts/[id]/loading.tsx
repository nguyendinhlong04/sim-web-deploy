// Instant skeleton while the server component fetches the post.
export default function Loading() {
  return (
    <section className="space-y-5 animate-pulse">
      <div className="h-8 w-48 rounded bg-gray-200" />
      <div className="h-9 w-full max-w-sm rounded bg-gray-200" />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <div className="h-16 rounded-lg bg-gray-200" />
          <div className="h-20 rounded-lg bg-gray-200" />
          <div className="h-96 rounded-lg bg-gray-200" />
        </div>
        <div className="space-y-4">
          <div className="h-40 rounded-lg bg-gray-200" />
          <div className="h-24 rounded-lg bg-gray-200" />
          <div className="h-24 rounded-lg bg-gray-200" />
        </div>
      </div>
    </section>
  );
}
