import type { Metadata, Viewport } from 'next'
import './globals.css'

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
  'http://localhost:5173'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Nashivai Safaris · Private African Safaris & Tailor-Made Journeys',
    template: '%s · Nashivai Safaris',
  },
  description:
    'Private tailor-made safaris, Kilimanjaro treks, and Zanzibar beach stays across Tanzania, Kenya, Rwanda, Uganda, Botswana, and South Africa, planned by our team in Arusha.',
  icons: {
    icon: [
      { url: '/assets/lion-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/assets/lion-favicon.png', sizes: '192x192', type: 'image/png' },
      { url: '/favicon.ico' },
    ],
    apple: [{ url: '/assets/lion-180.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    siteName: 'Nashivai Safaris',
    type: 'website',
    images: [{ url: '/media/journey.webp' }],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#fbf9f2',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="preload"
          href="/assets/manrope.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
