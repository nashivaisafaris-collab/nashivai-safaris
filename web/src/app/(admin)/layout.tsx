import type { Metadata } from 'next'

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
  return <>{children}</>
}
