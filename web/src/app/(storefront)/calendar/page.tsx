import type { Metadata } from 'next'
import { SafariCalendarClient } from '@/components/SafariCalendarClient'
import { slimTripForListing } from '@/lib/catalogueSlim'
import { buildPageMetadata } from '@/lib/seo'
import { getCatalogue } from '@/lib/store'

export const metadata: Metadata = buildPageMetadata({
  title: '12-Month African Safari Calendar & Migration Seasons',
  description:
    'Interactive 12-month safari calendar showing peak wildlife seasons, Great Migration crossings, calving months, and weather across Tanzania, Kenya, Rwanda, Uganda, Botswana, South Africa, Namibia, Zambia, and Zimbabwe.',
  path: '/calendar',
  image: '/assets/travel/seasons-small.webp',
  keywords: [
    'best time to visit Serengeti',
    'Great Migration calendar',
    'African safari seasons month by month',
  ],
})

export const dynamic = 'force-dynamic'

export default async function CalendarPage() {
  const { countries, parks, trips } = await getCatalogue()
  return (
    <SafariCalendarClient
      countries={countries}
      parks={parks}
      trips={trips.map(slimTripForListing)}
    />
  )
}
