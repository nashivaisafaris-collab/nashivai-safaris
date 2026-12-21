import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { StorefrontPage } from '@/components/StorefrontPage'
import { GUIDE_TITLES, buildMeta } from '@/lib/metadata'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const info = GUIDE_TITLES[slug.toLowerCase()]
  if (!info) return buildMeta('Guide Not Found')
  return buildMeta(info[0], info[1])
}

export default async function GuideDetailPage({ params }: Props) {
  const { slug } = await params
  if (!Object.hasOwn(GUIDE_TITLES, slug.toLowerCase())) notFound()
  return <StorefrontPage />
}
