import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../../"),
  // Startup migrations read the generated SQL from disk. Include the folder in
  // the standalone output so a container image does not need the source tree.
  outputFileTracingIncludes: {
    "/**/*": ["./drizzle/**/*"],
  },
};

export default nextConfig;
