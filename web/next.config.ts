import { resolve } from 'node:path'
import type { NextConfig } from 'next'

const apiOrigin = process.env.NASHIVAI_API_ORIGIN
const isDockerProxy = Boolean(apiOrigin)

const nextConfig: NextConfig = {
  ...(isDockerProxy
    ? {
        output: 'standalone',
        outputFileTracingRoot: process.cwd(),
      }
    : {
        outputFileTracingRoot: resolve(process.cwd(), '..'),
        outputFileTracingIncludes: {
          '/**': ['../database/*.json', '../server/*.mjs'],
        },
      }),
  serverExternalPackages: ['express', 'pg'],
  compress: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  async redirects() {
    if (isDockerProxy) return []
    return [
      { source: '/admin', destination: '/admin/dashboard', permanent: false },
      { source: '/admin/itineraries', destination: '/admin/packages', permanent: false },
      { source: '/admin/lodging', destination: '/admin/hubs', permanent: false },
      { source: '/admin/activities', destination: '/admin/hubs', permanent: false },
      { source: '/admin/feedback', destination: '/admin/website', permanent: false },
      { source: '/admin/files', destination: '/admin/website', permanent: false },
      { source: '/admin/translations', destination: '/admin/website', permanent: false },
      { source: '/admin/seo', destination: '/admin/website', permanent: false },
    ]
  },
  async rewrites() {
    if (isDockerProxy) {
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
    }
    return {
      beforeFiles: [
        { source: '/assets/:id(\\d{5,9}).webp', destination: '/api/photographs/:id' },
        {
          source: '/admin/:section(dashboard|inbox|packages|parks|hubs|media|website)',
          destination: '/admin/:section.html',
        },
      ],
    }
  },
  async headers() {
    const storefrontHeaders = {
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
    }
    if (isDockerProxy) return [storefrontHeaders]
    return [
      storefrontHeaders,
      {
        source: '/admin/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
          },
        ],
      },
      {
        source: '/assets/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }],
      },
      {
        source: '/media/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }],
      },
    ]
  },
}

export default nextConfig
