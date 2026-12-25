import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/JsonLd'
import { SafariDetailClient } from '@/components/SafariDetailClient'
import { getCountryName } from '@/lib/africanCountries'
import { slimTripForListing } from '@/lib/catalogueSlim'
import { formatDaysLabel, formatUsd } from '@/lib/format'
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildTouristTripJsonLd,
} from '@/lib/seo'
import { getCatalogue, getTripByCode } from '@/lib/store'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>
}): Promise<Metadata> {
  const { code } = await params
  const trip = await getTripByCode(code)
  if (!trip) return { title: 'Safari Not Found' }

  const countryName = getCountryName(trip.country)
  const priceText = trip.fromPrice ? ` From ${formatUsd(trip.fromPrice)} pp.` : ''
  const stopsText = trip.stops.length > 0 ? ` Stops: ${trip.stops.slice(0, 5).join(', ')}.` : ''
  const desc =
    trip.intro ||
    `${formatDaysLabel(trip.days)} ${trip.style} in ${countryName}.${priceText}${stopsText}`

  const hasDaysInTitle = /\b\d+\s*[- ]?days?\b/i.test(trip.title)
  return buildPageMetadata({
    title: hasDaysInTitle ? trip.title : `${trip.title} (${formatDaysLabel(trip.days)})`,
    description: `${desc}${priceText && !desc.includes('$') ? priceText : ''}`,
    path: `/safaris/${trip.id}`,
    image: trip.pic,
    keywords: [
      trip.title,
      `${countryName} safari`,
      trip.style,
      ...trip.stops.slice(0, 6),
    ],
  })
}

export default async function SafariDetailPage({
  params,
}: {
  params: Promise<{ code: string }>
}) {
  const { code } = await params
  const trip = await getTripByCode(code)
  if (!trip) notFound()

  const { trips, parks } = await getCatalogue()
  const relatedTrips = trips
    .filter((t) => t.id !== trip.id && t.country === trip.country)
    .slice(0, 3)
    .map(slimTripForListing)

  const countryName = getCountryName(trip.country)
  const breadcrumbs = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Safaris', path: '/safaris' },
    { name: countryName, path: `/destinations/${trip.country}` },
    { name: trip.title, path: `/safaris/${trip.id}` },
  ])

  return (
    <>
      <JsonLd data={[buildTouristTripJsonLd(trip), breadcrumbs]} />
      <SafariDetailClient trip={trip} parks={parks} relatedTrips={relatedTrips} />
    </>
  )
}
