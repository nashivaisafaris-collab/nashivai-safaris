import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ExpeditionPlanner } from '@/components/ExpeditionPlanner'
import { slimTripForListing } from '@/lib/catalogueSlim'
import { buildPageMetadata } from '@/lib/seo'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildPageMetadata({
  title: 'Plan Your Custom Private Safari',
  description:
    'Design a tailor-made African safari with our Arusha specialists. Choose countries, parks, travel month, accommodation style, and receive a bespoke itinerary.',
  path: '/plan',
  image: '/media/posters/hero-tarangire.webp',
})

export default async function PlanPage() {
  const { trips, countries, parks, contact } = await getCatalogue()
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1320px] px-5 py-16 text-[14px] font-light text-[#867E74] sm:px-8 lg:px-10">
          Preparing your trip planner…
        </div>
      }
    >
      <ExpeditionPlanner
        trips={trips.map(slimTripForListing)}
        countries={countries}
        parks={parks}
        contact={contact}
      />
    </Suspense>
  )
}
