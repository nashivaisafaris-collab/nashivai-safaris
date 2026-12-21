import type { NextConfig } from 'next'

const isExport = process.env.NEXT_EXPORT === '1' || process.env.NODE_ENV === 'production'

const nextConfig: NextConfig = {
  basePath: '/admin',
  outputFileTracingRoot: process.cwd(),
  images: { unoptimized: true },
  ...(isExport
    ? {
        output: 'export',
      }
    : {
        async rewrites() {
          return [
            { source: '/api/:path*', destination: 'http://127.0.0.1:5173/api/:path*', basePath: false },
            { source: '/assets/:path*', destination: 'http://127.0.0.1:5173/assets/:path*', basePath: false },
          ]
        },
      }),
}

export default nextConfig
