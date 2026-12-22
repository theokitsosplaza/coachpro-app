import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Types are checked in CI (npm run typecheck) before anything is merged.
  // The build skips them because Vercel's fresh Prisma client once inferred
  // types differently from a local one and blocked deploys that were fine.
  typescript: { ignoreBuildErrors: true },
};

export default nextConfig;
