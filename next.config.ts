import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `npm run check` builds into its own folder so it never disturbs a running dev server.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  /* config options here */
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
