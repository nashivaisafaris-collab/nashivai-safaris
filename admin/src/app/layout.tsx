import type { Metadata } from 'next'
import './globals.css'
import { StudioShell } from '@/components/admin/StudioShell'

export const metadata: Metadata = {
  title: 'Studio · Nashivai Safaris',
  description: 'Nashivai Safaris operations & content studio',
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: '/assets/lion-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/assets/lion-favicon.png', sizes: '256x256', type: 'image/png' },
    ],
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <StudioShell>{children}</StudioShell>
      </body>
    </html>
  )
}
