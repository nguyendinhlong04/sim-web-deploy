import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Addresses of the previous site.
  async redirects() {
    return [
      { source: "/:locale/sim-the", destination: "/:locale/san-pham/sim", permanent: true },
      { source: "/:locale/sim-the/:slug", destination: "/:locale/san-pham/sim", permanent: true },
      { source: "/:locale/dien/details", destination: "/:locale/dien", permanent: true },
      { source: "/:locale/gio-hang", destination: "/:locale/san-pham", permanent: true },
    ];
  },
  images: {
    // WebP only: AVIF takes much longer to encode, so the first visitor to see
    // an image would wait for it.
    formats: ["image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "storage.googleapis.com",
        pathname: "/**",
      },
    ],
  },
};

export default withNextIntl(nextConfig);
