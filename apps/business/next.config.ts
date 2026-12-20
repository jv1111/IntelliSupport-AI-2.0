import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: '/auth/:path*',
        headers: [
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'storage.googleapis.com',
        port: '',
        pathname: '/jvproject_bucket/**',
      },
    ],
  },
  cacheComponents: true,
  devIndicators: false,
  partialPrefetching: true,
  experimental: {
    globalNotFound: true,
  },
};

export default nextConfig;
