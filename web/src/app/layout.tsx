import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { AppShell } from '@/components/AppShell'
import { ToastProvider } from '@/components/ToastProvider'
import { WorkspaceProvider } from '@/components/WorkspaceContext'
import { getCatalogue } from '@/lib/store'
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
  title: 'Nashivai Safaris · Private African Safaris',
  description:
    'Unhurried private safaris guided by Nashivai across Tanzania, Kenya, Rwanda, Uganda, Botswana, and South Africa.',
  icons: {
    icon: '/assets/lion-favicon.png',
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
  const catalogue = getCatalogue()

  return (
    <html lang="en" className={`${cormorant.variable} ${jost.variable}`}>
      <body className="min-h-dvh bg-[#F4F1EC] text-[#262421] antialiased selection:bg-[#B87352]/20 selection:text-[#262421]">
        <ToastProvider>
          <WorkspaceProvider catalogue={catalogue}>
            <AppShell>{children}</AppShell>
          </WorkspaceProvider>
        </ToastProvider>
      </body>
    </html>
  )
}
