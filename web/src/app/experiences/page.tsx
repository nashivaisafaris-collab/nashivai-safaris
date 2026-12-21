import type { Metadata } from 'next'
import { StorefrontPage } from '@/components/StorefrontPage'
import { buildMeta } from '@/lib/metadata'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildMeta(
  'Safari Experiences',
  'Great Migration safaris, gorilla trekking, family adventures, Kilimanjaro climbs, honeymoons, photography, and Zanzibar beach stays.',
)

export default function ExperiencesPage() {
  return <StorefrontPage />
}
