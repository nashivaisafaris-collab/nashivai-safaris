import type { Metadata } from 'next'
import { Suspense } from 'react'
import { JourneysExplorer } from '@/components/JourneysExplorer'
import { JsonLd } from '@/components/JsonLd'
import { slimTripForListing } from '@/lib/catalogueSlim'
import { buildPageMetadata, buildTripsCollectionJsonLd } from '@/lib/seo'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildPageMetadata({
  title: 'Private African Safari Itineraries',
  description:
    'Browse private safari itineraries across Tanzania, Kenya, Rwanda, Uganda, Botswana, South Africa, Namibia, Zambia, and Zimbabwe. Compare days, seasons, parks, and indicative USD rates.',
  path: '/safaris',
  image: '/media/posters/hero-serengeti.webp',
  keywords: [
    'Tanzania safari packages',
    'private Serengeti itineraries',
    'African safari routes',
    'luxury safari prices',
  ],
})

export default async function SafarisPage() {
  const { trips } = await getCatalogue()
  const slimTrips = trips.map(slimTripForListing)
  return (
    <>
      <JsonLd data={buildTripsCollectionJsonLd(slimTrips)} />
      <Suspense
        fallback={
          <div className="mx-auto max-w-[1320px] px-5 py-16 text-[14px] font-light text-[#867E74] sm:px-8 lg:px-10">
            Loading {slimTrips.length} safaris…
          </div>
        }
      >
        <JourneysExplorer trips={slimTrips} />
      </Suspense>
    </>
  )
}
