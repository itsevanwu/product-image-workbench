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
    env: { NEXT_PUBLIC_WORKBENCH_BASE_PATH: basePath ?? "" },
    serverExternalPackages: ["pg"],
    cacheComponents: true,
    partialPrefetching: true,
    turbopack: {
      rules: {
        "*.skill.md": { type: "text" },
        "*.css": {
          loaders: ["@tailwindcss/turbopack"],
          as: "*.css",
        },
      },
    },
  };
}
