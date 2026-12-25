import type { Metadata } from 'next'
import { AboutClient } from '@/components/AboutClient'
import { JsonLd } from '@/components/JsonLd'
import { CARE_QUESTIONS } from '@/lib/aboutData'
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
  SITE_NAME,
  SITE_URL,
} from '@/lib/seo'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildPageMetadata({
  title: 'About Us · Our Story, Team & Responsible Travel',
  description:
    'Founded in Arusha in 2019 with one vehicle, Nashivai Safaris designs private tailor-made safaris across East and Southern Africa guided by local specialists and conservation-first habits.',
  path: '/about',
  image: '/assets/231.webp',
  keywords: [
    'about Nashivai Safaris',
    'Arusha Tanzania safari company',
    'local Tanzanian safari guides',
    'responsible African safari operator',
  ],
})

export default async function AboutPage() {
  const { contact, countries, parks, trips, stays, reviews } = await getCatalogue()

  const aboutPageSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    '@id': `${absoluteUrl('/about')}#about`,
    url: absoluteUrl('/about'),
    name: `About ${SITE_NAME}`,
    description:
      'Founded in Arusha in 2019, Nashivai Safaris designs private safaris across East and Southern Africa with local guides, fair mountain crews, and host-led community visits.',
    mainEntity: { '@id': `${SITE_URL}/#organization` },
  }

  const breadcrumbs = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'About Us', path: '/about' },
  ])

  return (
    <>
      <JsonLd data={[aboutPageSchema, breadcrumbs, buildFaqJsonLd(CARE_QUESTIONS)]} />
      <AboutClient
        contact={contact}
        countries={countries}
        reviews={reviews}
        stats={{
          countriesCount: countries.length,
          parksCount: parks.length,
          tripsCount: trips.length,
          staysCount: stays.length,
        }}
      />
    </>
  )
}
