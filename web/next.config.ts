import type { NextConfig } from 'next'

const apiOrigin = process.env.NASHIVAI_API_ORIGIN || 'http://127.0.0.1:5174'

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: process.cwd(),
  compress: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/api/:path*', destination: `${apiOrigin}/api/:path*` },
        { source: '/admin', destination: `${apiOrigin}/admin` },
        { source: '/admin/:path*', destination: `${apiOrigin}/admin/:path*` },
        { source: '/assets/:path*', destination: `${apiOrigin}/assets/:path*` },
        { source: '/media/:path*', destination: `${apiOrigin}/media/:path*` },
        { source: '/favicon.ico', destination: `${apiOrigin}/favicon.ico` },
      ],
    }
  },
  async headers() {
    return [
      {
        source: '/:path((?!admin|api|assets|media).*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
          },
        ],
      },
    ]
  },
}

export default nextConfig
