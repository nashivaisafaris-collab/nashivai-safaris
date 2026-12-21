import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { StorefrontClient } from '@/components/StorefrontClient'
import { getCatalogue } from '@/lib/catalogue'
import { buildMeta } from '@/lib/metadata'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ code: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params
  const cat = await getCatalogue()
  const trip = cat.trips[code.toUpperCase()]
  if (!trip) return buildMeta('Safari Not Found')
  const desc =
    trip.intro ||
    `${trip.days}-day ${trip.type.toLowerCase()} itinerary in ${trip.country || 'Africa'} crafted by Nashivai Safaris.`
  return buildMeta(trip.title, desc, trip.pic)
}

export default async function SafariDetailPage({ params }: Props) {
  const { code } = await params
  const cat = await getCatalogue()
  if (!cat.trips[code.toUpperCase()]) notFound()
  return <StorefrontClient initialCatalogue={cat} />
}
