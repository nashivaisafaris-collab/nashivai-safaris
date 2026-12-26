import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { ToastProvider } from '@/components/ToastProvider'
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from '@/lib/seo'
import './globals.css'

const cormorant = localFont({
  src: [
    {
      path: './fonts/cormorant-normal-latin.woff2',
      weight: '300 700',
      style: 'normal',
    },
    {
      path: './fonts/cormorant-italic-latin.woff2',
      weight: '300 700',
      style: 'italic',
    },
  ],
  variable: '--font-serif',
  display: 'swap',
})

const jost = localFont({
  src: [
    {
      path: './fonts/jost-normal-latin.woff2',
      weight: '300 700',
      style: 'normal',
    },
  ],
  variable: '--font-sans',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} · Private African Safaris from Arusha, Tanzania`,
    template: `%s · ${SITE_NAME}`,
  },
  description:
    'Unhurried private safaris, Great Migration routes, Kilimanjaro climbs, gorilla trekking, and Zanzibar retreats guided by Nashivai Safaris across East & Southern Africa.',
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  keywords: [
    'Tanzania safari',
    'private African safari',
    'Serengeti Great Migration safari',
    'Ngorongoro Crater tour',
    'Arusha safari operator',
    'Kilimanjaro trek',
    'Zanzibar beach and safari',
    'Kenya Masai Mara safari',
    'Rwanda gorilla trekking',
    'Uganda gorilla safari',
    'Botswana Okavango Delta safari',
    'South Africa Kruger safari',
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} · Private African Safaris`,
    description:
      'Tailor-made private safaris across Tanzania, Kenya, Rwanda, Uganda, Botswana, South Africa, Namibia, Zambia, and Zimbabwe guided from Arusha.',
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1600,
        height: 900,
        alt: 'Nashivai Safaris across the Serengeti Plains',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} · Private African Safaris`,
    description:
      'Tailor-made private safaris across Tanzania, Kenya, Rwanda, Uganda, Botswana, South Africa, Namibia, Zambia, and Zimbabwe.',
    images: [DEFAULT_OG_IMAGE],
  },
  icons: {
    icon: '/assets/lion-favicon.png',
    apple: '/assets/lion-favicon.png',
  },
  alternates: {
    canonical: SITE_URL,
    types: {
      'text/markdown': `${SITE_URL}/llms.txt`,
    },
  },
}

export const viewport: Viewport = {
  themeColor: '#F4F1EC',
  width: 'device-width',
  initialScale: 1,
}

export const dynamic = 'force-dynamic'

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jost.variable}`}>
      <body className="min-h-dvh bg-[#F4F1EC] text-[#262421] antialiased selection:bg-[#B87352]/20 selection:text-[#262421]">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  )
}
