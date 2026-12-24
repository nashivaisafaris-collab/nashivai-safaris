import { Suspense } from 'react'
import { ExpeditionPlanner } from '@/components/ExpeditionPlanner'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export default function PlanPage() {
  const { trips, countries, parks, contact } = getCatalogue()
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1320px] px-5 py-16 text-[14px] font-light text-[#867E74] sm:px-8 lg:px-10">
          Preparing your trip planner…
        </div>
      }
    >
      <ExpeditionPlanner trips={trips} countries={countries} parks={parks} contact={contact} />
    </Suspense>
  )
}
