import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Camera stays off: the sketch preview uses a file picker, not the camera API.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // libSQL ships a native driver for local files; keep it out of the bundle.
  serverExternalPackages: ["@libsql/client", "libsql", "@sparticuz/chromium", "puppeteer-core"],
  // The PDF generator needs the packaged Chromium binary on Vercel.
  outputFileTracingIncludes: { "/api/admin/orders/[ref]/pdf": ["./node_modules/@sparticuz/chromium/bin/**"] },
  images: { formats: ["image/avif", "image/webp"] },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
