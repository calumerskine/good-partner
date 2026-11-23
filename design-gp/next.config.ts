import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";
import content from "./src/content.json" with { type: "json" };

// The reference pages are plain HTML + scripts, copied to public/ledge by scripts/sync-ledge.mjs.
// Each gets a clean route. Rewrites need a Node host (Vercel, `next start`), not a static export.
const config: NextConfig = {
  // The markdown docs are read from ../docs at build time.
  outputFileTracingRoot: fileURLToPath(new URL("..", import.meta.url)),
  async rewrites() {
    return content.pages.map((p) => ({
      source: p.href,
      destination: "/" + p.src.replace(/^docs\/design\//, ""),
    }));
  },
};

export default config;
