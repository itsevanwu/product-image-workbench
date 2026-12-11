import type { NextConfig } from "next";

const basePath = process.env.WORKBENCH_BASE_PATH;

const nextConfig: NextConfig = {
  ...(basePath ? { basePath, output: "standalone" } : {}),
  cacheComponents: true,
  partialPrefetching: true,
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
