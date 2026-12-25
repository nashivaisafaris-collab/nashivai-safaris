import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { TravelGuideTopicClient } from '@/components/TravelGuideTopicClient'
import { slimTripForListing } from '@/lib/catalogueSlim'
import { getCatalogue } from '@/lib/store'
import {
  GUIDE_INTROS,
  GUIDE_PAGES,
  isGuideSlug,
  isStandardGuideSlug,
} from '@/lib/travelGuide'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const normalized = slug.toLowerCase()
  if (!isGuideSlug(normalized)) {
    return { title: 'Travel Guide · Nashivai Safaris' }
  }

  const meta = isStandardGuideSlug(normalized)
    ? GUIDE_PAGES[normalized]
    : GUIDE_INTROS[normalized]

  return {
    title: `${meta.title} · Travel Guide · Nashivai Safaris`,
    description: meta.intro,
  }
}

export default async function GuideTopicPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const normalized = slug.toLowerCase()
  if (!isGuideSlug(normalized)) {
    notFound()
  }

  const { countries, trips, faq, contact } = await getCatalogue()
  const tanzania = countries.find((c) => c.id === 'tanzania')

  return (
    <TravelGuideTopicClient
      key={normalized}
      slug={normalized}
      tanzaniaMonths={tanzania?.months || []}
      trips={trips.map(slimTripForListing)}
      faq={faq}
      contact={contact}
    />
  )
}
