"use client";

// Segment-level error boundary for all /admin pages. When a server component
// (e.g. a form's data fetch) throws — DB busy/overloaded, 503, etc. — this
// renders instead of a blank or half-filled screen, with a retry button.
// Because the form only renders once its data has loaded, a failed load can
// never present an empty form that could be saved over good data.
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    console.error("[admin] segment error:", error);
  }, [error]);

  return (
    <section className="space-y-4">
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-base font-medium text-red-700">Không thể tải dữ liệu</p>
        <p className="mt-1 text-sm text-red-600">
          Máy chủ đang bận hoặc quá tải. Vui lòng thử lại — dữ liệu hiện tại vẫn an toàn.
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Thử lại
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
          >
            Quay lại
          </button>
        </div>
      </div>
    </section>
  );
}
