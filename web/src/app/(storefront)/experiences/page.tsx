import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ExperiencesClient } from '@/components/ExperiencesClient'
import { JsonLd } from '@/components/JsonLd'
import { slimTripForListing } from '@/lib/catalogueSlim'
import { buildExperiencesAndStaysJsonLd, buildPageMetadata } from '@/lib/seo'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildPageMetadata({
  title: 'Safari Experiences, Luxury Lodges & Hotels',
  description:
    'Explore hot air balloon safaris, Great Migration crossings, gorilla trekking, and hand-picked luxury lodges, tented camps, and Zanzibar resorts across Africa.',
  path: '/experiences',
  image: '/assets/hotels/four-seasons-serengeti.webp',
  keywords: [
    'Serengeti luxury lodges',
    'Masai Mara tented camps',
    'Zanzibar beach resorts',
    'hot air balloon safari Tanzania',
  ],
})

export default async function ExperiencesPage() {
  const { experiences, stays, trips } = await getCatalogue()
  return (
    <>
      <JsonLd data={buildExperiencesAndStaysJsonLd(experiences, stays)} />
      <Suspense
        fallback={
          <div className="mx-auto max-w-[1320px] px-5 py-12 text-center text-[14px] font-light text-[#867E74]">
            Loading experiences &amp; stays…
          </div>
        }
      >
        <ExperiencesClient
          experiences={experiences}
          stays={stays}
          trips={trips.map(slimTripForListing)}
        />
      </Suspense>
    </>
  )
}
