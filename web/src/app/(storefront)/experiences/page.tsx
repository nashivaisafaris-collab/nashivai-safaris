import { ExperiencesClient } from '@/components/ExperiencesClient'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export default function ExperiencesPage() {
  const { experiences, stays, trips } = getCatalogue()
  return <ExperiencesClient experiences={experiences} stays={stays} trips={trips} />
}
