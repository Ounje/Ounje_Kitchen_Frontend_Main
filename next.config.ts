import type { NextConfig } from "next";
import path from "path";

const projectRoot = path.resolve(__dirname);

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  // Basic hardening for every page: no framing (clickjacking), no MIME
  // sniffing, and no full URLs leaked to other sites.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  turbopack: {},
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  webpack(config, { dev, isServer }) {
    if (dev && !isServer) {
      // Fix: Next.js 16 next-devtools resolves paths with wrong casing on Windows,
      // causing duplicate React instances and the "layout router not mounted" invariant.
      // Force webpack to deduplicate modules by content hash instead of path string.
      config.snapshot = {
        ...config.snapshot,
        module: { timestamp: true, hash: true },
        resolve: { timestamp: true, hash: true },
      };

      // Ensure node_modules always resolves from the correct-cased project root
      config.resolve = {
        ...config.resolve,
        modules: [path.join(projectRoot, "node_modules"), "node_modules"],
      };
    }
    return config;
  },
};

export default nextConfig;
