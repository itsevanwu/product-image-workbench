import { config } from "dotenv";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function getNextConfig(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    config({ path: ".env.dev", quiet: true });
  }

  const basePath = process.env.WORKBENCH_BASE_PATH;
  return {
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
}
