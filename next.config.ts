import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';

const noStoreHeaders = [
  { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, max-age=0' },
  { key: 'Pragma', value: 'no-cache' },
  { key: 'Expires', value: '0' },
];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'i.ytimg.com' },
      { protocol: 'https', hostname: 'img.youtube.com' },
    ],
  },
  ...(isDev
    ? {
        allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '*.local'],
      }
    : {}),
  async headers() {
    return [
      {
        source: '/((?!_next/static|_next/image|resources/|favicon\\.ico).*)',
        headers: noStoreHeaders,
      },
      ...(isDev
        ? [
            {
              source: '/_next/static/:path*',
              headers: noStoreHeaders,
            },
          ]
        : []),
    ];
  },
};

export default nextConfig;
