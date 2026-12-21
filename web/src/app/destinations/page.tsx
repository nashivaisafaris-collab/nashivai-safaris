import type { Metadata } from 'next'
import { StorefrontPage } from '@/components/StorefrontPage'
import { buildMeta } from '@/lib/metadata'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildMeta(
  'Destinations',
  'Explore national parks, wildlife reserves, islands, and highland sanctuaries across Tanzania, Kenya, Rwanda, Uganda, Botswana, and South Africa.',
)

export default function DestinationsPage() {
  return <StorefrontPage />
}
