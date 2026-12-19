import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Explicitly set tracing root to the repo root (silences dual-lockfile warning
  // and allows Next.js/Vercel to trace ../runs/*.json cleanly).
  outputFileTracingRoot: path.join(import.meta.dirname, ".."),
  outputFileTracingIncludes: {
    "/**": ["../runs/*.json"],
  },
};

export default nextConfig;
