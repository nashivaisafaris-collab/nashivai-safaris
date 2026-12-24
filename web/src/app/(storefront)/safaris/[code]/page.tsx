import { notFound } from 'next/navigation'
import { SafariDetailClient } from '@/components/SafariDetailClient'
import { getCatalogue, getTripByCode } from '@/lib/store'

export const dynamic = 'force-dynamic'

export default async function SafariDetailPage({
  params,
}: {
  params: Promise<{ code: string }>
}) {
  const { code } = await params
  const trip = getTripByCode(code)
  if (!trip) notFound()

  const { trips, parks } = getCatalogue()
  const relatedTrips = trips
    .filter((t) => t.id !== trip.id && t.country === trip.country)
    .slice(0, 3)

  return <SafariDetailClient trip={trip} parks={parks} relatedTrips={relatedTrips} />
}
