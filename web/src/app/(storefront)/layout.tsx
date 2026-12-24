import { AppShell } from '@/components/AppShell'
import { WorkspaceProvider } from '@/components/WorkspaceContext'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export default function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const catalogue = getCatalogue()

  return (
    <WorkspaceProvider catalogue={catalogue}>
      <AppShell>{children}</AppShell>
    </WorkspaceProvider>
  )
}
