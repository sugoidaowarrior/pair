import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "pbs.twimg.com" }
    ]
  },
  async rewrites() {
    return {
      beforeFiles: [{ source: "/", destination: "/landing.html" }]
    };
  }
};

export default nextConfig;
