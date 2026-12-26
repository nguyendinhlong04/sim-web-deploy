"use client";

// Replaces the root layout when it crashes — must render its own <html>/<body>.
// Global CSS may not load in this state, so styles are inline.
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="vi">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          background: "#F4F6FB",
          color: "#101B33",
          fontFamily: "system-ui, sans-serif",
          padding: "24px",
        }}
      >
        <div
          style={{
            fontSize: 12,
            letterSpacing: ".16em",
            textTransform: "uppercase",
            color: "#E4483B",
            fontFamily: "monospace",
          }}
        >
          Lỗi hệ thống
        </div>
        <h1
          style={{
            margin: "20px 0 0",
            fontSize: 30,
            fontWeight: 600,
            letterSpacing: "-.02em",
          }}
        >
          Đã có lỗi xảy ra
        </h1>
        <p
          style={{
            margin: "14px 0 0",
            maxWidth: 460,
            fontSize: 15,
            lineHeight: 1.6,
            color: "#5B6883",
          }}
        >
          Máy chủ đang gặp sự cố tạm thời. Vui lòng thử lại sau ít phút.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          style={{
            marginTop: 28,
            border: "none",
            cursor: "pointer",
            background: "#1E63D0",
            color: "#fff",
            fontSize: 14.5,
            fontWeight: 600,
            padding: "14px 28px",
            borderRadius: 13,
          }}
        >
          Thử lại
        </button>
      </body>
    </html>
  );
}
