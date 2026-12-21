import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { StorefrontClient } from '@/components/StorefrontClient'
import { getCatalogue } from '@/lib/catalogue'
import { buildMeta } from '@/lib/metadata'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const cat = await getCatalogue()
  const article = cat.articles.find((a) => a[0].toLowerCase() === id.toLowerCase())
  if (!article) return buildMeta('Article Not Found')
  const excerpt = String(article[2] || '').replace(/\s+/g, ' ').slice(0, 160)
  return buildMeta(article[1], excerpt, article[3])
}

export default async function JournalArticlePage({ params }: Props) {
  const { id } = await params
  const cat = await getCatalogue()
  if (!cat.articles.some((a) => a[0].toLowerCase() === id.toLowerCase())) notFound()
  return <StorefrontClient initialCatalogue={cat} />
}
