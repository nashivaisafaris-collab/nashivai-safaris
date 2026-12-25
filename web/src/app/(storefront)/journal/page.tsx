import type { Metadata } from 'next'
import { JournalClient } from '@/components/JournalClient'
import { JsonLd } from '@/components/JsonLd'
import { buildFaqJsonLd, buildPageMetadata } from '@/lib/seo'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildPageMetadata({
  title: 'Safari Field Journal, Planning Notes & Guest Voices',
  description:
    'First-hand African safari field notes, migration timing insights, Kilimanjaro prep, frequently asked questions, and guest reviews from Nashivai Safaris.',
  path: '/journal',
  image: '/media/posters/hero-mara.webp',
})

export default async function JournalPage() {
  const { articles, faq, reviews } = await getCatalogue()
  return (
    <>
      {faq.length > 0 && <JsonLd data={buildFaqJsonLd(faq)} />}
      <JournalClient articles={articles} faq={faq} reviews={reviews} />
    </>
  )
}
