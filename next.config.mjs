import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Self-contained server for the Docker image.
  output: "standalone",
  experimental: {
    // Read at run time by the share-image route.
    outputFileTracingIncludes: {
      "/api/og/[group]": [
        "./node_modules/geist/dist/fonts/geist-sans/Geist-SemiBold.ttf",
      ],
      "/api/og/share/[kind]/[locale]/[id]": ["./src/assets/share-fonts/*.ttf"],
    },
  },
  // Addresses of the previous site.
  async redirects() {
    return [
      { source: "/:locale/sim-the", destination: "/:locale/san-pham/sim", permanent: true },
      { source: "/:locale/sim-the/:slug", destination: "/:locale/san-pham/sim", permanent: true },
      { source: "/:locale/dien/details", destination: "/:locale/dien", permanent: true },
      { source: "/:locale/home-wifi", destination: "/:locale/san-pham/home_wifi", permanent: true },
      { source: "/:locale/gio-hang", destination: "/:locale/san-pham", permanent: true },
    ];
  },
  images: {
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    // Keep in step with WIDTHS in src/app/api/image/route.ts.
    imageSizes: [32, 64, 96, 128, 256, 384],
    deviceSizes: [640, 828, 1200, 1920],
  },
};

export default withNextIntl(nextConfig);
