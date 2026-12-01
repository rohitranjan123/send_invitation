import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `npm run check` builds into its own folder so it never disturbs a running dev server.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  // Every /api request goes to the Fastify server (src/server), so the browser sees one origin.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${process.env.API_URL ?? "http://127.0.0.1:4000"}/api/:path*` }];
  },
  cacheComponents: true,
  // Native addon (vtracer): load from node_modules, don't bundle.
  serverExternalPackages: ["@neplex/vectorizer"],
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
