import { Suspense } from 'react'
import { JourneysExplorer } from '@/components/JourneysExplorer'
import { slimTripForListing } from '@/lib/catalogueSlim'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export default async function SafarisPage() {
  const { trips } = await getCatalogue()
  const slimTrips = trips.map(slimTripForListing)
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1320px] px-5 py-16 text-[14px] font-light text-[#867E74] sm:px-8 lg:px-10">
          Loading {slimTrips.length} safaris…
        </div>
      }
    >
      <JourneysExplorer trips={slimTrips} />
    </Suspense>
  )
}
