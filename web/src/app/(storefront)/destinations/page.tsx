import { DestinationsExplorer } from '@/components/DestinationsExplorer'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export default async function DestinationsPage() {
  const { countries, parks } = await getCatalogue()
  return <DestinationsExplorer countries={countries} parks={parks} />
}
