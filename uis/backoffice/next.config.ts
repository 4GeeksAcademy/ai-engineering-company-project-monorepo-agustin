import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    // Explicit root to avoid monorepo lockfile ambiguity warning
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
  // ── Proxy ───────────────────────────────────────────────────────────────
  // Forward /api/* requests to the Python backend (port 8000).
  // This lets the frontend call itself on the same origin, avoiding CORS
  // issues and the "localhost vs Codespaces" problem entirely.
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:8000/api/:path*",
      },
    ];
  },
};

export default nextConfig;
