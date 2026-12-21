import type { Metadata } from 'next'
import { StorefrontPage } from '@/components/StorefrontPage'
import { buildMeta } from '@/lib/metadata'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildMeta(
  'Safari Map',
  'Interactive map of Africa showing every national park, crater, reserve, mountain, and island served by Nashivai Safaris.',
)

export default function SafariMapPage() {
  return <StorefrontPage />
}
