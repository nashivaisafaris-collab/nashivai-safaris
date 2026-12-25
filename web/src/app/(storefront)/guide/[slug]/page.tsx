import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/JsonLd'
import { TravelGuideTopicClient } from '@/components/TravelGuideTopicClient'
import { slimTripForListing } from '@/lib/catalogueSlim'
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
} from '@/lib/seo'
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
    return { title: 'Travel Guide' }
  }

  const meta = isStandardGuideSlug(normalized)
    ? GUIDE_PAGES[normalized]
    : GUIDE_INTROS[normalized]

  return buildPageMetadata({
    title: `${meta.title} · Safari Travel Guide`,
    description: meta.intro,
    path: `/guide/${normalized}`,
    image: meta.heroPhoto,
  })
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
  const meta = isStandardGuideSlug(normalized)
    ? GUIDE_PAGES[normalized]
    : GUIDE_INTROS[normalized]

  const schemas: Record<string, unknown>[] = [
    buildBreadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'Travel Guide', path: '/guide' },
      { name: meta.title, path: `/guide/${normalized}` },
    ]),
  ]
  if (normalized === 'faq' && faq.length > 0) {
    schemas.push(buildFaqJsonLd(faq))
  }

  return (
    <>
      <JsonLd data={schemas} />
      <TravelGuideTopicClient
        key={normalized}
        slug={normalized}
        tanzaniaMonths={tanzania?.months || []}
        trips={trips.map(slimTripForListing)}
        faq={faq}
        contact={contact}
      />
    </>
  )
}
