'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, CaretDown, MagnifyingGlass, X } from '@phosphor-icons/react'
import { getJournalCoverSrc, GUIDE_INTROS } from '@/lib/travelGuide'
import type { Article, FaqItem, Review } from '@/lib/types'

interface JournalClientProps {
  articles: Article[]
  faq: FaqItem[]
  reviews: Review[]
}

export function JournalClient({ articles, faq, reviews }: JournalClientProps) {
  const [category, setCategory] = useState('All')
  const [storyQuery, setStoryQuery] = useState('')
  const [faqQuery, setFaqQuery] = useState('')
  const [openFaq, setOpenFaq] = useState<Record<number, boolean>>({ 0: true })

  const categories = useMemo(() => {
    const set = new Set<string>()
    articles.forEach((a) => set.add(a.category))
    return ['All', ...Array.from(set)]
  }, [articles])

  const normalizedStoryQuery = storyQuery.trim().toLowerCase()

  const filteredArticles = useMemo(() => {
    return articles.filter((a) => {
      if (category !== 'All' && a.category !== category) return false
      if (!normalizedStoryQuery) return true
      return (
        a.title.toLowerCase().includes(normalizedStoryQuery) ||
        a.body.toLowerCase().includes(normalizedStoryQuery) ||
        a.category.toLowerCase().includes(normalizedStoryQuery)
      )
    })
  }, [articles, category, normalizedStoryQuery])

  const filteredFaq = useMemo(() => {
    const q = faqQuery.trim().toLowerCase()
    if (!q) return faq
    return faq.filter(
      (item) => item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q),
    )
  }, [faq, faqQuery])

  const [leadArticle, ...restArticles] = filteredArticles
  const hero = GUIDE_INTROS.journal

  return (
    <div className="mx-auto max-w-[1320px] px-5 pt-10 pb-24 sm:px-8 lg:px-10 lg:pt-14">
      {/* Split Travel Guide Style Hero */}
      <section className="grid items-center gap-8 border-b border-[rgba(43,41,38,0.12)] pb-12 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 lg:col-span-6">
          <Link
            href="/guide"
            className="tactile inline-flex items-center gap-1.5 text-[13px] font-light text-[#5E5850] hover:text-[#B87352]"
          >
            <ArrowLeft size={14} />
            <span>Travel guide</span>
          </Link>

          <h1 className="mt-4 font-editorial text-[42px] font-light leading-[1.06] text-[#262421] sm:text-[54px]">
            {hero.title}
          </h1>
          <p className="mt-4 max-w-[52ch] text-[15.5px] font-light leading-[1.72] text-[#5E5850]">
            {hero.intro}
          </p>

          {/* Live Story Search */}
          <div className="mt-6 max-w-[440px]">
            <div className="relative">
              <MagnifyingGlass
                size={16}
                weight="light"
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#867E74]"
              />
              <input
                type="search"
                value={storyQuery}
                onChange={(e) => setStoryQuery(e.target.value)}
                placeholder="Search stories by topic or place..."
                aria-label="Search the travel journal"
                className="h-11 w-full rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] pr-9 pl-10 text-[14px] font-light text-[#262421] placeholder-[#867E74] outline-none focus:border-[#B87352]"
              />
              {storyQuery && (
                <button
                  type="button"
                  onClick={() => setStoryQuery('')}
                  aria-label="Clear story search"
                  className="tactile absolute top-1/2 right-2.5 -translate-y-1/2 rounded-[3px] p-1 text-[#867E74] hover:text-[#262421]"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            {normalizedStoryQuery && (
              <p
                role="status"
                className="mt-2 tabular-nums text-[12.5px] font-light text-[#867E74]"
              >
                {filteredArticles.length > 0
                  ? `${filteredArticles.length} ${filteredArticles.length === 1 ? 'story' : 'stories'} matching "${storyQuery.trim()}"`
                  : 'No stories matched. Try another topic or clear your search.'}
              </p>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13.5px] font-light text-[#5E5850]">
            <a href="#faq" className="hover:text-[#B87352]">
              Questions ({faq.length})
            </a>
            <a href="#reviews" className="hover:text-[#B87352]">
              Guest voices ({reviews.length})
            </a>
            <Link href="/guide/faq" className="hover:text-[#B87352]">
              Full FAQ guide
            </Link>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-6">
          <div className="aspect-[16/10] w-full overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA]">
            <img
              src={hero.heroPhoto}
              alt={hero.photoAlt}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Category Tabs */}
      <div className="mt-8 flex items-center gap-6 overflow-x-auto pb-1 no-scrollbar">
        {categories.map((cat) => {
          const active = category === cat
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`tactile shrink-0 text-[13.5px] ${
                active
                  ? 'font-medium text-[#B87352] underline decoration-[#B87352]/60 underline-offset-4'
                  : 'font-light text-[#5E5850] hover:text-[#262421]'
              }`}
            >
              {cat}
            </button>
          )
        })}
      </div>

      {/* Empty Search State */}
      {filteredArticles.length === 0 && (
        <div className="mt-10 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-8 text-center">
          <p className="text-[15px] font-light text-[#5E5850]">
            No field stories matched your current search and topic filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setStoryQuery('')
              setCategory('All')
            }}
            className="tactile mt-4 inline-flex items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-4 py-2 text-[13px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
          >
            Show all stories
          </button>
        </div>
      )}

      {/* Lead Magazine Essay */}
      {leadArticle && (
        <section className="mt-10">
          <Link
            href={`/journal/${leadArticle.id}`}
            className="editorial-card group grid items-center gap-8 lg:grid-cols-12 lg:gap-12"
          >
            <div className="min-w-0 lg:col-span-7">
              <div className="aspect-[16/10] w-full overflow-hidden rounded-[4px] bg-[#EAE4DA]">
                <img
                  src={getJournalCoverSrc(leadArticle.id, leadArticle.pic)}
                  alt={leadArticle.title}
                  className="editorial-img h-full w-full object-cover"
                />
              </div>
            </div>
            <div className="min-w-0 lg:col-span-5">
              <div className="text-[12.5px] font-light text-[#867E74]">
                {leadArticle.category} · {leadArticle.readMinutes} min read
              </div>
              <h2 className="mt-2.5 font-editorial text-[34px] font-light leading-[1.12] text-[#262421] transition-colors group-hover:text-[#B87352] sm:text-[42px]">
                {leadArticle.title}
              </h2>
              <p className="mt-4 line-clamp-4 max-w-[48ch] text-[15px] font-light leading-[1.72] text-[#5E5850]">
                {leadArticle.body}
              </p>
              <span className="mt-6 inline-flex items-center gap-1.5 text-[13.5px] text-[#B87352]">
                Read essay
                <ArrowRight size={14} />
              </span>
            </div>
          </Link>
        </section>
      )}

      {/* Remaining Photography-Led Stories */}
      {restArticles.length > 0 && (
        <section className="mt-16 grid gap-x-8 gap-y-12 border-t border-[rgba(43,41,38,0.12)] pt-14 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10">
          {restArticles.map((article) => (
            <Link
              key={article.id}
              href={`/journal/${article.id}`}
              className="editorial-card group flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden rounded-[4px] bg-[#EAE4DA]">
                <img
                  src={getJournalCoverSrc(article.id, article.pic)}
                  alt={article.title}
                  loading="lazy"
                  className="editorial-img h-full w-full object-cover"
                />
              </div>
              <div className="mt-4 text-[12px] font-light text-[#867E74]">
                {article.category} · {article.readMinutes} min read
              </div>
              <h2 className="mt-1.5 font-editorial text-[24px] font-normal leading-[1.2] text-[#262421] transition-colors group-hover:text-[#B87352]">
                {article.title}
              </h2>
              <p className="mt-2 line-clamp-3 flex-1 text-[14px] font-light leading-relaxed text-[#5E5850]">
                {article.body}
              </p>
            </Link>
          ))}
        </section>
      )}

      {/* Calm Hairline FAQ Accordion */}
      <section id="faq" className="mt-24 scroll-mt-24 border-t border-[rgba(43,41,38,0.12)] pt-16">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-[540px]">
            <h2 className="font-editorial text-[36px] font-light text-[#262421] sm:text-[44px]">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-[14.5px] font-light text-[#5E5850]">
              Visas, luggage weights, park fees, family travel, and what to expect in camp.
            </p>
          </div>

          <div className="relative w-full sm:w-[300px]">
            <MagnifyingGlass
              size={15}
              weight="light"
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#867E74]"
            />
            <input
              type="text"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder={`Search ${faq.length} answers…`}
              aria-label="Search frequently asked questions"
              className="h-10 w-full rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] pr-8 pl-9 text-[13.5px] font-light text-[#262421] placeholder-[#867E74] outline-none focus:border-[#B87352]"
            />
            {faqQuery && (
              <button
                type="button"
                onClick={() => setFaqQuery('')}
                aria-label="Clear FAQ search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-[#867E74] hover:text-[#262421]"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        <div className="mt-8 divide-y divide-[rgba(43,41,38,0.12)] border-y border-[rgba(43,41,38,0.12)]">
          {filteredFaq.length === 0 ? (
            <div className="py-10 text-center text-[14.5px] font-light text-[#5E5850]">
              No questions matched “{faqQuery}”.
            </div>
          ) : (
            filteredFaq.map((item, idx) => {
              const open = Boolean(openFaq[idx])
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenFaq((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                    className="flex w-full items-center justify-between gap-6 py-5 text-left"
                  >
                    <span className="font-editorial text-[22px] font-normal leading-snug text-[#262421] sm:text-[24px]">
                      {item.q}
                    </span>
                    <CaretDown
                      size={16}
                      weight="light"
                      className={`shrink-0 text-[#867E74] transition-transform duration-240 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                        open ? 'rotate-180 text-[#B87352]' : ''
                      }`}
                    />
                  </button>
                  <div className="accordion-content" data-open={open}>
                    <div className="accordion-inner">
                      <p className="max-w-[66ch] pb-6 text-[14.5px] font-light leading-[1.75] text-[#5E5850]">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </section>

      {/* Unboxed Guest Voices */}
      <section
        id="reviews"
        className="mt-24 scroll-mt-24 border-t border-[rgba(43,41,38,0.12)] pt-16"
      >
        <h2 className="font-editorial text-[36px] font-light text-[#262421] sm:text-[44px]">
          Guest Voices
        </h2>
        <p className="mt-2 text-[14.5px] font-light text-[#5E5850]">
          Notes shared by travellers after returning home from East and Southern Africa.
        </p>

        <div className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-2">
          {reviews.map((rev) => (
            <blockquote
              key={rev.id}
              className="flex flex-col justify-between border-t border-[rgba(43,41,38,0.12)] pt-6"
            >
              <p className="font-editorial text-[23px] font-light italic leading-[1.45] text-[#262421]">
                “{rev.quote}”
              </p>
              <footer className="mt-5 text-[13.5px] font-light text-[#5E5850]">
                <span className="font-normal text-[#262421]">{rev.guestName}</span>
                {rev.country ? <span> · {rev.country}</span> : null}
                <div className="mt-0.5 text-[12.5px] text-[#867E74]">
                  {rev.tripTitle} {rev.travelDate ? `· ${rev.travelDate}` : ''}
                </div>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>
    </div>
  )
}
