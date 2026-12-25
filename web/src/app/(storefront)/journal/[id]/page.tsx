import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import { JsonLd } from '@/components/JsonLd'
import { TripCard } from '@/components/TripCard'
import { slimTripForListing } from '@/lib/catalogueSlim'
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
} from '@/lib/seo'
import { getCatalogue } from '@/lib/store'
import { getJournalCoverSrc } from '@/lib/travelGuide'
import type { Article, Trip } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const { articles } = await getCatalogue()
  const article = articles.find((a) => a.id.toUpperCase() === id.toUpperCase())
  if (!article) return { title: 'Story Not Found' }

  const cover = getJournalCoverSrc(article.id, article.pic)
  return buildPageMetadata({
    title: article.title,
    description: article.body.replace(/^##\s+/gm, ''),
    path: `/journal/${article.id}`,
    image: cover,
    type: 'article',
    keywords: [article.category, 'African safari guide', 'Tanzania travel journal'],
  })
}

function getArticleHeroImage(article: Pick<Article, 'id' | 'pic'>): string {
  return getJournalCoverSrc(article.id, article.pic)
}

function pickRelatedTrips(article: Article, trips: Trip[]): Trip[] {
  const categoryLower = article.category.toLowerCase()
  const titleLower = article.title.toLowerCase()

  const matched = trips.filter((t) => {
    if (categoryLower === 'migration' || titleLower.includes('mara river')) {
      return t.style.includes('Migration') || t.stops.includes('Serengeti')
    }
    if (categoryLower === 'mountain') return t.style.includes('Mountain')
    if (categoryLower === 'primates') return t.country === 'rwanda' || t.country === 'uganda'
    if (categoryLower === 'coast') {
      return t.stops.some((s) => s.toLowerCase().includes('zanzibar'))
    }
    if (titleLower.includes('ngorongoro')) {
      return t.stops.some((s) => s.toLowerCase().includes('ngorongoro'))
    }
    if (titleLower.includes('photography')) {
      return t.style.includes('Photography') || t.stops.includes('Serengeti')
    }
    return true
  })

  if (matched.length >= 3) return matched.slice(0, 3)

  const seen = new Set(matched.map((t) => t.id))
  const padded = [...matched]
  for (const trip of trips) {
    if (padded.length >= 3) break
    if (!seen.has(trip.id)) {
      seen.add(trip.id)
      padded.push(trip)
    }
  }
  return padded
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { articles, trips } = await getCatalogue()
  const articleIndex = articles.findIndex((a) => a.id.toUpperCase() === id.toUpperCase())
  if (articleIndex === -1) notFound()

  const article = articles[articleIndex]
  const prevArticle = articleIndex > 0 ? articles[articleIndex - 1] : null
  const nextArticle = articleIndex < articles.length - 1 ? articles[articleIndex + 1] : null

  const blocks = article.body
    .split('\n\n')
    .map((block) => block.trim())
    .filter(Boolean)

  const firstParagraphIndex = blocks.findIndex((block) => !block.startsWith('## '))
  const relatedTrips = pickRelatedTrips(article, trips).map(slimTripForListing)
  const coverSrc = getArticleHeroImage(article)
  const breadcrumbs = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Journal', path: '/journal' },
    { name: article.title, path: `/journal/${article.id}` },
  ])

  return (
    <div className="mx-auto max-w-[1320px] px-5 pt-7 pb-14 sm:px-8 lg:px-10 lg:pt-9">
      <JsonLd data={[buildArticleJsonLd(article, coverSrc), breadcrumbs]} />
      <div className="mx-auto max-w-[68ch]">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-[13px] font-light text-[#867E74]"
        >
          <Link href="/guide" className="tactile text-[#5E5850] hover:text-[#B87352]">
            Travel guide
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/journal" className="tactile text-[#5E5850] hover:text-[#B87352]">
            Travel journal
          </Link>
        </nav>

        <header className="mt-7 border-b border-[rgba(43,41,38,0.12)] pb-8">
          <div className="text-[12.5px] font-light tracking-[0.03em] text-[#867E74]">
            Nashivai Field Notes · {article.category} · {article.readMinutes} min read
          </div>

          <h1 className="mt-3.5 font-editorial text-[38px] font-light leading-[1.09] text-[#262421] sm:text-[50px]">
            {article.title}
          </h1>
        </header>

        <figure className="mt-8 overflow-hidden rounded-[2px] bg-[#EAE4DA]">
          <img
            src={getArticleHeroImage(article)}
            alt={article.title}
            className="aspect-[16/10] w-full object-cover"
          />
        </figure>

        <article className="mt-10 space-y-6">
          {blocks.map((block, index) => {
            if (block.startsWith('## ')) {
              return (
                <h2
                  key={index}
                  className="font-editorial text-[28px] font-light leading-[1.2] text-[#262421] pt-4"
                >
                  {block.slice(3).trim()}
                </h2>
              )
            }

            if (index === firstParagraphIndex) {
              return (
                <p
                  key={index}
                  className="text-[18px] font-light leading-[1.78] text-[#262421] first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-editorial first-letter:text-[54px] first-letter:font-light first-letter:leading-[0.82] first-letter:text-[#B87352]"
                >
                  {block}
                </p>
              )
            }

            return (
              <p
                key={index}
                className="text-[16px] font-light leading-[1.85] text-[#262421]/90"
              >
                {block}
              </p>
            )
          })}
        </article>

        {(prevArticle || nextArticle) && (
          <nav
            aria-label="Adjacent journal articles"
            className="mt-14 grid gap-4 border-t border-[rgba(43,41,38,0.12)] pt-8 sm:grid-cols-2"
          >
            {prevArticle ? (
              <Link
                href={`/journal/${prevArticle.id}`}
                className="tactile hover-hairline group flex flex-col justify-between rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5"
              >
                <span className="inline-flex items-center gap-1.5 text-[12px] font-light tracking-[0.03em] text-[#867E74]">
                  <ArrowLeft size={13} />
                  Previous note · {prevArticle.category}
                </span>
                <span className="mt-2.5 font-editorial text-[21px] font-normal leading-[1.25] text-[#262421] transition-colors group-hover:text-[#B87352]">
                  {prevArticle.title}
                </span>
                <span className="mt-2 text-[12px] font-light text-[#867E74]">
                  {prevArticle.readMinutes} min read
                </span>
              </Link>
            ) : (
              <div className="hidden sm:block" />
            )}

            {nextArticle ? (
              <Link
                href={`/journal/${nextArticle.id}`}
                className="tactile hover-hairline group flex flex-col justify-between rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 sm:text-right"
              >
                <span className="inline-flex items-center gap-1.5 text-[12px] font-light tracking-[0.03em] text-[#867E74] sm:justify-end">
                  Next note · {nextArticle.category}
                  <ArrowRight size={13} />
                </span>
                <span className="mt-2.5 font-editorial text-[21px] font-normal leading-[1.25] text-[#262421] transition-colors group-hover:text-[#B87352]">
                  {nextArticle.title}
                </span>
                <span className="mt-2 text-[12px] font-light text-[#867E74]">
                  {nextArticle.readMinutes} min read
                </span>
              </Link>
            ) : (
              <div className="hidden sm:block" />
            )}
          </nav>
        )}

        <div className="mt-10 rounded-[3px] bg-[#EAE4DA] p-6 sm:p-8">
          <h2 className="font-editorial text-[26px] font-light text-[#262421]">
            Plan with our Nashivai specialists
          </h2>
          <p className="mt-2 text-[14.5px] font-light leading-[1.7] text-[#5E5850]">
            Wildlife movement, gorilla permits, and seasonal camps shift throughout the year. Tell us when you hope to travel and we will align the route with live conditions on the ground.
          </p>
          <Link
            href="/plan"
            className="tactile mt-5 inline-flex items-center gap-2 rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13.5px] text-white hover:bg-[#9F5F41]"
          >
            Plan your trip
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {relatedTrips.length > 0 && (
        <section className="mt-12 border-t border-[rgba(43,41,38,0.12)] pt-9">
          <h2 className="font-editorial text-[30px] font-light text-[#262421] sm:text-[36px]">
            Related Safaris
          </h2>
          <div className="mt-6 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10">
            {relatedTrips.map((t) => (
              <TripCard key={t.id} trip={t} variant="editorial" />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
