import type { Metadata } from 'next'
import { StorefrontPage } from '@/components/StorefrontPage'
import { buildMeta } from '@/lib/metadata'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildMeta(
  'Safari Packages',
  'Browse private wildlife safaris, Great Migration routes, Kilimanjaro climbs, and Zanzibar beach holidays across East and Southern Africa.',
)

export default function SafarisPage() {
  return <StorefrontPage />
}
