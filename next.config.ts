import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // CV envoyé via server action (Vercel plafonne de toute façon le corps à ~4,5 Mo)
    serverActions: { bodySizeLimit: "4.5mb" },
  },
};

export default nextConfig;
