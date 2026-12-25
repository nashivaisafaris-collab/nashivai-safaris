import { Suspense } from 'react'
import { ExperiencesClient } from '@/components/ExperiencesClient'
import { slimTripForListing } from '@/lib/catalogueSlim'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export default async function ExperiencesPage() {
  const { experiences, stays, trips } = await getCatalogue()
  return (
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
  )
}
