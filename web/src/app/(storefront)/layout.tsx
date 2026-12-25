import { AppShell } from '@/components/AppShell'
import { WorkspaceProvider } from '@/components/WorkspaceContext'
import { toWorkspaceCatalogue } from '@/lib/catalogueSlim'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export default async function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const catalogue = toWorkspaceCatalogue(await getCatalogue())

  return (
    <WorkspaceProvider catalogue={catalogue}>
      <AppShell>{children}</AppShell>
    </WorkspaceProvider>
  )
}
