import type { Metadata } from 'next'
import { SafariCalendarClient } from '@/components/SafariCalendarClient'
import { slimTripForListing } from '@/lib/catalogueSlim'
import { getCatalogue } from '@/lib/store'

export const metadata: Metadata = {
  title: 'Safari Calendar · Nashivai Safaris',
  description:
    'Interactive 12-month African safari calendar across Tanzania, Kenya, Rwanda, Uganda, Botswana, and South Africa.',
}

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
