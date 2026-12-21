import { resolve } from 'node:path'
import type { NextConfig } from 'next'

const apiOrigin = process.env.NASHIVAI_API_ORIGIN
const isDockerProxy = Boolean(apiOrigin)
const adminHostName = (process.env.NEXT_PUBLIC_ADMIN_HOST || 'admin.nashivaisafaris.com').trim()
const storefrontOrigin = (process.env.NEXT_PUBLIC_SITE_URL || 'https://nashivaisafaris.com').replace(/\/$/, '')
const adminOrigin = `https://${adminHostName}`
const adminHost = { type: 'host' as const, value: adminHostName }

const nextConfig: NextConfig = {
  ...(isDockerProxy
    ? {
        output: 'standalone',
        outputFileTracingRoot: process.cwd(),
      }
    : {
        outputFileTracingRoot: resolve(process.cwd(), '..'),
      }),
  serverExternalPackages: ['express', 'pg'],
  compress: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  async redirects() {
    if (isDockerProxy) return []
    return [
      // Redirect /admin and internal /admin-site paths on public hosts to the dedicated admin subdomain
      { source: '/admin', missing: [adminHost], destination: `${adminOrigin}/dashboard`, permanent: false },
      { source: '/admin/:path*', missing: [adminHost], destination: `${adminOrigin}/:path*`, permanent: false },
      { source: '/admin-site', missing: [adminHost], destination: `${adminOrigin}/dashboard`, permanent: false },
      { source: '/admin-site/:path*', missing: [adminHost], destination: `${adminOrigin}/dashboard`, permanent: false },

      // Normalize legacy /admin/* and old section paths on the admin subdomain itself
      { source: '/admin', has: [adminHost], destination: '/dashboard', permanent: false },
      { source: '/admin/:path*', has: [adminHost], destination: '/:path*', permanent: false },
      { source: '/itineraries', has: [adminHost], destination: '/packages', permanent: false },
      { source: '/lodging', has: [adminHost], destination: '/hubs', permanent: false },
      { source: '/activities', has: [adminHost], destination: '/hubs', permanent: false },
      { source: '/feedback', has: [adminHost], destination: '/website', permanent: false },
      { source: '/files', has: [adminHost], destination: '/website', permanent: false },
      { source: '/translations', has: [adminHost], destination: '/website', permanent: false },
      { source: '/seo', has: [adminHost], destination: '/website', permanent: false },

      // Keep public storefront paths canonical on the main domain
      {
        source: '/:section(safaris|destinations|experiences|guide|journal|map|reviews|plan|contact|saved)',
        has: [adminHost],
        destination: `${storefrontOrigin}/:section`,
        permanent: false,
      },
      {
        source: '/:section(safaris|destinations|experiences|journal)/:rest*',
        has: [adminHost],
        destination: `${storefrontOrigin}/:section/:rest*`,
        permanent: false,
      },
    ]
  },
  async rewrites() {
    if (isDockerProxy) {
      return {
        beforeFiles: [
          { source: '/api/:path*', destination: `${apiOrigin}/api/:path*` },
          { source: '/admin', destination: `${apiOrigin}/admin` },
          { source: '/admin/:path*', destination: `${apiOrigin}/admin/:path*` },
          { source: '/assets/:id(\\d{5,9}).webp', destination: `${apiOrigin}/assets/:id.webp` },
        ],
      }
    }
    return {
      beforeFiles: [
        { source: '/assets/:id(\\d{5,9}).webp', destination: '/api/photographs/:id' },
        { source: '/', has: [adminHost], destination: '/admin-site/index.html' },
        { source: '/index.txt', has: [adminHost], destination: '/admin-site/index.txt' },
        {
          source: '/:section(dashboard|inbox|packages|parks|hubs|media|website)',
          has: [adminHost],
          destination: '/admin-site/:section.html',
        },
        {
          source: '/:section(dashboard|inbox|packages|parks|hubs|media|website).txt',
          has: [adminHost],
          destination: '/admin-site/:section.txt',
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
    const assetHeaders = [
      {
        source: '/assets/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }],
      },
      {
        source: '/media/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }],
      },
    ]
    if (isDockerProxy) return [storefrontHeaders, ...assetHeaders]
    return [
      storefrontHeaders,
      {
        source: '/:path*',
        has: [adminHost],
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
      {
        source: '/admin-static/_next/static/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      ...assetHeaders,
    ]
  },
}

export default nextConfig
