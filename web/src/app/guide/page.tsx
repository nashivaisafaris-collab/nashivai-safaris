import type { Metadata } from 'next'
import { StorefrontPage } from '@/components/StorefrontPage'
import { buildMeta } from '@/lib/metadata'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildMeta(
  'Travel Guide',
  'Practical safari advice on seasons, flights, visas, packing lists, mountain equipment, and essentials from our Arusha team.',
)

export default function GuidePage() {
  return <StorefrontPage />
}
