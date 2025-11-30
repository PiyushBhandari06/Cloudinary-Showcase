import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  server: {
    maxRequestBodySize: 200 * 1024 * 1024, // 200MB
  },
  middlewareClientMaxBodySize: "200mb", // still required
};

export default nextConfig;
