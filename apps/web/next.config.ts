import type { NextConfig } from "next";

const maxUploadMb = Number(process.env.MAX_UPLOAD_MB ?? "10");

const nextConfig: NextConfig = {
  // Self-contained server bundle for Docker / AWS (ECS, App Runner).
  output: "standalone",
  poweredByHeader: false,
  experimental: {
    serverActions: {
      // Leave headroom above the upload limit for the rest of the form.
      bodySizeLimit: `${maxUploadMb + 2}mb`,
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
