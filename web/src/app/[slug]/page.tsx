import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { StorefrontClient } from '@/components/StorefrontClient'
import { getCatalogue } from '@/lib/catalogue'
import { STATIC_SLUGS, buildMeta, slugExists } from '@/lib/metadata'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const key = slug.toLowerCase()
  if (Object.hasOwn(STATIC_SLUGS, key)) {
    const [title, desc] = STATIC_SLUGS[key]
    const ogImage = key === 'team' ? 'large/232' : key === 'responsible' ? 'responsible/wildlife' : undefined
    return buildMeta(title, desc, ogImage)
  }
  const cat = await getCatalogue()
  const country = cat.destinations.find((d) => d.id === key && d.country === key)
  if (!country) return buildMeta('Page Not Found')
  return buildMeta(country.name, country.summary || country.notes, country.pic)
}

export default async function TopLevelSlugPage({ params }: Props) {
  const { slug } = await params
  const key = slug.toLowerCase()
  const cat = await getCatalogue()
  if (!slugExists(key, cat)) notFound()
  return <StorefrontClient initialCatalogue={cat} />
}
