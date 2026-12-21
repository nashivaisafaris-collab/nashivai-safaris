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
  const hub = cat.experiences.find((e) => e.id === slug.toLowerCase())
  if (!hub) return buildMeta('Experience Not Found')
  return buildMeta(hub.name, hub.summary || hub.notes, hub.pic)
}

export default async function ExperienceDetailPage({ params }: Props) {
  const { slug } = await params
  const cat = await getCatalogue()
  if (!cat.experiences.some((e) => e.id === slug.toLowerCase())) notFound()
  return <StorefrontClient initialCatalogue={cat} />
}
