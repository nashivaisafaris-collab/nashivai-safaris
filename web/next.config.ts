import type { NextConfig } from 'next'

const isStandalone = process.env.NASHIVAI_STANDALONE === '1'
const enableSubdomain = process.env.VERCEL === '1' || process.env.ENABLE_ADMIN_SUBDOMAIN === '1'
const adminHostName = (process.env.NEXT_PUBLIC_ADMIN_HOST || 'admin.nashivaisafaris.com').trim()
const storefrontOrigin = (process.env.NEXT_PUBLIC_SITE_URL || 'https://nashivaisafaris.com').replace(
  /\/$/,
  '',
)
const adminOrigin = `https://${adminHostName}`
const adminHost = { type: 'host' as const, value: adminHostName }
const rawPosthogHost = (process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com').replace(
  /\/$/,
  '',
)
const posthogAssetsHost = rawPosthogHost.includes('eu.')
  ? 'https://eu-assets.i.posthog.com'
  : 'https://us-assets.i.posthog.com'

const nextConfig: NextConfig = {
  ...(isStandalone ? { output: 'standalone' } : {}),
  serverExternalPackages: ['pg', 'sharp', 'imapflow', 'mailparser'],
  compress: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  async redirects() {
    if (!enableSubdomain) return []
    return [
      // Redirect /admin and /studio on public hosts to the dedicated admin subdomain
      { source: '/admin', missing: [adminHost], destination: adminOrigin, permanent: false },
      { source: '/admin/:path*', missing: [adminHost], destination: adminOrigin, permanent: false },
      { source: '/studio', missing: [adminHost], destination: adminOrigin, permanent: false },
      { source: '/studio/:path*', missing: [adminHost], destination: adminOrigin, permanent: false },

      // Keep admin subdomain URL clean at root
      { source: '/admin', has: [adminHost], destination: '/', permanent: false },
      { source: '/admin/:path*', has: [adminHost], destination: '/', permanent: false },
      { source: '/studio', has: [adminHost], destination: '/', permanent: false },
      { source: '/studio/:path*', has: [adminHost], destination: '/', permanent: false },

      // Keep public storefront routes canonical on the main domain
      {
        source: '/:section(about|safaris|destinations|calendar|experiences|guide|journal|map|plan|contact)',
        has: [adminHost],
        destination: `${storefrontOrigin}/:section`,
        permanent: false,
      },
      {
        source: '/:section(safaris|destinations|experiences|guide|journal)/:rest*',
        has: [adminHost],
        destination: `${storefrontOrigin}/:section/:rest*`,
        permanent: false,
      },
    ]
  },
  async rewrites() {
    const posthogRewrites = [
      { source: '/ingest/static/:path*', destination: `${posthogAssetsHost}/static/:path*` },
      { source: '/ingest/:path*', destination: `${rawPosthogHost}/:path*` },
    ]
    if (!enableSubdomain) return { beforeFiles: posthogRewrites }
    return {
      beforeFiles: [
        ...posthogRewrites,
        { source: '/', has: [adminHost], destination: '/admin' },
        {
          source: '/:section(dashboard|mail|inbox|homepage|packages|parks|hubs|media|website)',
          has: [adminHost],
          destination: '/admin',
        },
      ],
    }
  },
  async headers() {
    const baseHeaders = [
      {
        source: '/assets/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=2592000, stale-while-revalidate=31536000',
          },
        ],
      },
      {
        source: '/assets/languages/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=300, must-revalidate',
          },
        ],
      },
      {
        source: '/media/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=2592000, stale-while-revalidate=31536000',
          },
        ],
      },
      {
        source: '/admin/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
        ],
      },
      {
        source: '/admin',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
        ],
      },
      {
        source: '/:path((?!api|assets|media|_next|admin|studio).*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'self' https://us.posthog.com https://app.posthog.com",
          },
        ],
      },
    ]

    if (!enableSubdomain) return baseHeaders

    return [
      ...baseHeaders,
      {
        source: '/:path*',
        has: [adminHost],
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
        ],
      },
    ]
  },
}

export default nextConfig
