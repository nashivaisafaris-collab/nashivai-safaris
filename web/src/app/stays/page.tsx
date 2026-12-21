import type { Metadata } from 'next'
import { StorefrontPage } from '@/components/StorefrontPage'
import { buildMeta } from '@/lib/metadata'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildMeta(
  'Where to Stay',
  'Handpicked safari lodges, mobile tented camps, private villas, and adventure camping across East and Southern Africa.',
)

export default function StaysPage() {
  return <StorefrontPage />
}
