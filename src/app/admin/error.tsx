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
    <section className="mx-auto flex w-full max-w-[560px] justify-center py-10">
      <div className="w-full rounded-[18px] border border-[#ECEEF2] bg-white p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[13px] bg-[#FDECEC] text-danger">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 9v4M12 17h.01" />
            <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
          </svg>
        </div>
        <p className="mt-5 text-[15.5px] font-semibold text-[#0E1116]">
          Không thể tải dữ liệu
        </p>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-3">
          Máy chủ đang bận hoặc quá tải. Vui lòng thử lại — dữ liệu hiện tại vẫn
          an toàn.
        </p>
        {error.digest && (
          <p className="mt-2 font-mono text-[10.5px] tracking-[.04em] text-[#B0B7C2]">
            {error.digest}
          </p>
        )}
        <div className="mt-6 flex justify-center gap-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-[11px] bg-accent px-[18px] py-[10px] text-[13.5px] font-semibold text-white transition-colors hover:bg-accent-dark"
          >
            Thử lại
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-[11px] border border-[#E2E5EA] bg-white px-[18px] py-[10px] text-[13.5px] font-semibold text-[#3F4754] transition-colors hover:bg-[#F7F8FA]"
          >
            Quay lại
          </button>
        </div>
      </div>
    </section>
  );
}
