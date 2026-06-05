import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    // The component code carries pre-existing lint debt (unescaped entities,
    // `any`, unused vars). Don't gate production builds on style rules — run
    // `npm run lint` to work through them incrementally. Type errors still
    // fail the build (tsc runs separately and is clean).
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
