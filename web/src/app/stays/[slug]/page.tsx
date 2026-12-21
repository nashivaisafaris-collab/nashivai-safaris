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
  const stay = cat.stays.find((s) => s.id === slug.toLowerCase())
  if (!stay) return buildMeta('Accommodation Not Found')
  return buildMeta(stay.name, stay.summary || stay.notes, stay.pic)
}

export default async function StayDetailPage({ params }: Props) {
  const { slug } = await params
  const cat = await getCatalogue()
  if (!cat.stays.some((s) => s.id === slug.toLowerCase())) notFound()
  return <StorefrontClient initialCatalogue={cat} />
}
