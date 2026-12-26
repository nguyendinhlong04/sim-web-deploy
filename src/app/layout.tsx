import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
// From npm, not next/font/google: Google's font server sometimes answers in a
// form that makes `next build` fail.
import "@fontsource-variable/noto-sans-jp";
import "./globals.css";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
