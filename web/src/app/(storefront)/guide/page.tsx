import type { Metadata } from 'next'
import { TravelGuideIndex } from '@/components/TravelGuideIndex'
import { buildPageMetadata } from '@/lib/seo'
import { GUIDE_INTROS } from '@/lib/travelGuide'

export const metadata: Metadata = buildPageMetadata({
  title: 'African Safari Travel Guide · Seasons, Visas, Packing & FAQs',
  description: GUIDE_INTROS.guide.intro,
  path: '/guide',
  image: GUIDE_INTROS.guide.heroPhoto,
})

export const revalidate = 3600

export default function GuidePage() {
  return <TravelGuideIndex />
}
