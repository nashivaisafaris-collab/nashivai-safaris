import { JournalClient } from '@/components/JournalClient'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export default function JournalPage() {
  const { articles, faq, reviews } = getCatalogue()
  return <JournalClient articles={articles} faq={faq} reviews={reviews} />
}
