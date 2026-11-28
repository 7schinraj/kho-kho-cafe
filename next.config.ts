import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["exceljs"],
  // The PDF code reads fonts and images from disk at request time; make sure Vercel ships them with the function.
  outputFileTracingIncludes: {
    "/api/invoice": ["./assets/fonts/**/*", "./public/logo.png", "./public/upi-qr.png"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
