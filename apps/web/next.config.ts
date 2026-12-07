import type { NextConfig } from 'next';
const buildDirectory=process.env.NEXT_BUILD_DIR||'.next';
if(buildDirectory!=='.next'&&!/^\.next\/(build|qa)-[a-z0-9-]+$/.test(buildDirectory))throw new Error('Diretório de compilação inválido.');
const config: NextConfig = {
  distDir:buildDirectory,
  poweredByHeader: false,
  async rewrites() { return [{ source: '/api/v1/:path*', destination: `${process.env.API_INTERNAL_URL || 'http://127.0.0.1:3001'}/api/v1/:path*` }]; },
  async headers() { return [{ source: '/:path*', headers: [
    { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'no-referrer' }, { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  ] }]; },
};
export default config;
