/** @type {import('next').NextConfig} */
// Backend manzili. Kompyuterda .env.local dagi BACKEND_URL (localhost), Vercel'da — Render serveri
const BACKEND = process.env.BACKEND_URL || (process.env.VERCEL ? 'https://shoda-shop-api.onrender.com' : 'http://localhost:4000');

const nextConfig = {
  reactStrictMode: true,
  // Cloudflare Tunnel orqali ochilganda dev rejimi ishlashi uchun
  allowedDevOrigins: ['*.trycloudflare.com'],
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${BACKEND}/api/:path*` },
      { source: '/uploads/:path*', destination: `${BACKEND}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
