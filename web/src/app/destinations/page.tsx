import { DestinationsExplorer } from '@/components/DestinationsExplorer'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export default function DestinationsPage() {
  const { countries, parks } = getCatalogue()
  return <DestinationsExplorer countries={countries} parks={parks} />
}
