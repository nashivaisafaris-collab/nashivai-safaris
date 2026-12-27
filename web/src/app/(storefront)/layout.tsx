import { AppShell } from '@/components/AppShell'
import { JsonLd } from '@/components/JsonLd'
import { PostHogProvider } from '@/components/PostHogProvider'
import { WorkspaceProvider } from '@/components/WorkspaceContext'
import { toWorkspaceCatalogue } from '@/lib/catalogueSlim'
import { buildOrganizationAndWebsiteJsonLd } from '@/lib/seo'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export default async function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const fullCatalogue = await getCatalogue()
  const catalogue = toWorkspaceCatalogue(fullCatalogue)
  const orgGraph = buildOrganizationAndWebsiteJsonLd(
    fullCatalogue.contact,
    fullCatalogue.countries,
    fullCatalogue.reviews,
  )

  return (
    <PostHogProvider>
      <WorkspaceProvider catalogue={catalogue}>
        <JsonLd data={orgGraph} />
        <AppShell>{children}</AppShell>
      </WorkspaceProvider>
    </PostHogProvider>
  )
}
