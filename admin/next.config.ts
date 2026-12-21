import type { NextConfig } from 'next'

const isExport = process.env.NEXT_EXPORT === '1' || process.env.NODE_ENV === 'production'
const isSubdomainBuild = process.env.ADMIN_SUBDOMAIN === '1' || process.env.VERCEL === '1'
const storefrontOrigin =
  process.env.NEXT_PUBLIC_STOREFRONT_ORIGIN ||
  (isSubdomainBuild ? 'https://nashivaisafaris.com' : '')

const nextConfig: NextConfig = {
  ...(isSubdomainBuild
    ? {
        assetPrefix: '/admin-static',
      }
    : {
        basePath: '/admin',
      }),
  env: {
    NEXT_PUBLIC_STOREFRONT_ORIGIN: storefrontOrigin,
  },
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
