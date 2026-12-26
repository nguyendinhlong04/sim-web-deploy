import Link from "next/link";

// Root 404 — reached only outside a valid locale segment (e.g. bad locale
// prefix), so there is no i18n context; Vietnamese first with English line.
export default function RootNotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-page px-4 text-center">
      <div className="font-mono text-xs uppercase tracking-[.16em] text-accent">
        404 · Không tìm thấy
      </div>
      <div className="mt-6 select-none font-mono text-[96px] font-semibold leading-none tracking-[-.04em] text-line sm:text-[140px]">
        404
      </div>
      <h1 className="mt-6 max-w-[560px] text-balance text-3xl font-semibold tracking-[-.03em] text-ink sm:text-4xl">
        Trang này không tồn tại
      </h1>
      <p className="mt-4 max-w-[480px] text-[15px] leading-relaxed text-ink-2">
        Đường dẫn có thể đã đổi hoặc nội dung đã bị gỡ.
        <br />
        <span className="text-ink-3">
          The page you are looking for does not exist.
        </span>
      </p>
      <Link
        href="/"
        className="mt-8 rounded-[13px] bg-accent px-7 py-3.5 text-[14.5px] font-semibold text-white transition-all duration-200 hover:-translate-y-px hover:bg-accent-dark"
      >
        Về trang chủ
      </Link>
    </main>
  );
}
