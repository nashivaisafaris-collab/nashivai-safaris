import type { Metadata } from 'next'
import { SafariCalendarClient } from '@/components/SafariCalendarClient'
import { getCatalogue } from '@/lib/store'

export const metadata: Metadata = {
  title: 'Safari Calendar · Nashivai Safaris',
  description:
    'Interactive 12-month African safari calendar across Tanzania, Kenya, Rwanda, Uganda, Botswana, and South Africa.',
}

export const dynamic = 'force-dynamic'

export default function CalendarPage() {
  const { countries, parks, trips } = getCatalogue()
  return <SafariCalendarClient countries={countries} parks={parks} trips={trips} />
}
