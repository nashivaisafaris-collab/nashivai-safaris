import type { Metadata } from 'next'
import { TravelGuideIndex } from '@/components/TravelGuideIndex'
import { GUIDE_INTROS } from '@/lib/travelGuide'

export const metadata: Metadata = {
  title: 'Travel Guide · Nashivai Safaris',
  description: GUIDE_INTROS.guide.intro,
}

export default function GuidePage() {
  return <TravelGuideIndex />
}
