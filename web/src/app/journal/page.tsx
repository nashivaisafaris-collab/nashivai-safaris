import type { Metadata } from 'next'
import { StorefrontPage } from '@/components/StorefrontPage'
import { buildMeta } from '@/lib/metadata'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildMeta(
  'Travel Journal',
  'Field notes, seasonal wildlife dispatches, and trekker stories from East and Southern Africa.',
)

export default function JournalPage() {
  return <StorefrontPage />
}
