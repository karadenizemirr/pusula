import type { NextConfig } from "next";
import path from "node:path";
const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  images: { remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }], formats: ["image/avif", "image/webp"], qualities: [75, 90] },
  poweredByHeader: false,
};
export default nextConfig;
