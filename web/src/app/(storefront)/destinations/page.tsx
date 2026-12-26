import type { Metadata } from 'next'
import { DestinationsExplorer } from '@/components/DestinationsExplorer'
import { buildPageMetadata } from '@/lib/seo'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildPageMetadata({
  title: 'African Safari Destinations, Parks & Reserves',
  description:
    'Explore mapped national parks, wildlife reserves, and safari countries across Tanzania, Kenya, Rwanda, Uganda, Botswana, South Africa, Namibia, Zambia, and Zimbabwe.',
  path: '/destinations',
  image: '/assets/243.webp',
  keywords: [
    'Serengeti National Park',
    'Ngorongoro Crater',
    'Masai Mara',
    'Okavango Delta',
    'African safari destinations',
  ],
})

export default async function DestinationsPage() {
  const { countries, parks } = await getCatalogue()
  return <DestinationsExplorer countries={countries} parks={parks} />
}
