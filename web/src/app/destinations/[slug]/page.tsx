import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { StorefrontClient } from '@/components/StorefrontClient'
import { getCatalogue } from '@/lib/catalogue'
import { buildMeta } from '@/lib/metadata'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const cat = await getCatalogue()
  const place = cat.destinations.find((d) => d.id === slug.toLowerCase() && d.id !== d.country)
  if (!place) return buildMeta('Destination Not Found')
  return buildMeta(place.name, place.summary || place.notes, place.pic)
}

export default async function DestinationDetailPage({ params }: Props) {
  const { slug } = await params
  const cat = await getCatalogue()
  const exists = cat.destinations.some((d) => d.id === slug.toLowerCase() && d.id !== d.country)
  if (!exists) notFound()
  return <StorefrontClient initialCatalogue={cat} />
}
