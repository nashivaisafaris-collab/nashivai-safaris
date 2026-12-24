import { Suspense } from 'react'
import { JourneysExplorer } from '@/components/JourneysExplorer'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export default function SafarisPage() {
  const { trips } = getCatalogue()
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1320px] px-5 py-16 text-[14px] font-light text-[#867E74] sm:px-8 lg:px-10">
          Loading {trips.length} safaris…
        </div>
      }
    >
      <JourneysExplorer trips={trips} />
    </Suspense>
  )
}
