import type { Metadata } from 'next'
import localFont from 'next/font/local'

const adminSans = localFont({
  src: [
    {
      path: '../fonts/inter-normal-latin.woff2',
      weight: '400 700',
      style: 'normal',
    },
  ],
  variable: '--font-admin',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Nashivai Admin · Operations & CMS',
  description: 'Private operations dashboard and content management system for Nashivai Safaris.',
  robots: {
    index: false,
    follow: false,
  },
}

export const dynamic = 'force-dynamic'

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <div className={`${adminSans.variable} admin-shell min-h-dvh`}>{children}</div>
}
