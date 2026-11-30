import type { NextConfig } from "next";

// O navegador chama /api/... no próprio Next, que repassa ao backend Express.
// Assim não há CORS e o endereço do backend fica só no servidor.
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:3333";

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
};

export default nextConfig;
