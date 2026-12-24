'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowUpRight,
  CaretDown,
  MagnifyingGlass,
  Newspaper,
  Phone,
  Question,
  Star,
  X,
} from '@phosphor-icons/react'
import { assetPath } from '@/lib/format'
import type { ContactInfo, FaqItem, Review, StudioPayload } from '@/lib/types'
import { StudioContact } from './StudioContact'
import { StudioReviews } from './StudioReviews'

export type WebsiteTabId = 'contact' | 'journal' | 'reviews' | 'faqs'

interface StudioWebsiteContentProps {
  data: StudioPayload
  initialTab?: WebsiteTabId
  onTabChange?: (tab: WebsiteTabId) => void
  onContactUpdated: (contact: ContactInfo) => void
  onReviewCreated: (rev: Review) => void
  onReviewUpdated: (rev: Review) => void
  onReviewDeleted: (id: string) => void
}

function classifyFaqTopic(question: string): string {
  const q = question.toLowerCase()
  if (
    q.includes('book') ||
    q.includes('deposit') ||
    q.includes('cancel') ||
    q.includes('customise') ||
    q.includes('postpone')
  ) {
    return 'Booking & Deposits'
  }
  if (
    q.includes('kilimanjaro') ||
    q.includes('climb') ||
    q.includes('summit') ||
    q.includes('porter') ||
    q.includes('fit')
  ) {
    return 'Kilimanjaro Climbs'
  }
  if (q.includes('zanzibar') || q.includes('beach')) {
    return 'Zanzibar & Coast'
  }
  if (
    q.includes('visa') ||
    q.includes('currency') ||
    q.includes('time zone') ||
    q.includes('pack') ||
    q.includes('malaria') ||
    q.includes('insurance') ||
    q.includes('covid')
  ) {
    return 'Visas, Health & Essentials'
  }
  return 'Safari Planning'
}

const TOPIC_ORDER = [
  'Booking & Deposits',
  'Safari Planning',
  'Kilimanjaro Climbs',
  'Zanzibar & Coast',
  'Visas, Health & Essentials',
]

export function StudioWebsiteContent({
  data,
  initialTab = 'contact',
  onTabChange,
  onContactUpdated,
  onReviewCreated,
  onReviewUpdated,
  onReviewDeleted,
}: StudioWebsiteContentProps) {
  const [tab, setTab] = useState<WebsiteTabId>(initialTab)
  const [storyQuery, setStoryQuery] = useState('')
  const [storyCategory, setStoryCategory] = useState('All')
  const [faqQuery, setFaqQuery] = useState('')
  const [faqTopic, setFaqTopic] = useState('All')
  const [openFaqKey, setOpenFaqKey] = useState<string | null>(null)

  useEffect(() => {
    setTab(initialTab)
  }, [initialTab])

  const selectTab = (next: WebsiteTabId) => {
    setTab(next)
    onTabChange?.(next)
  }

  const storyCategories = useMemo(() => {
    const set = new Set<string>()
    data.articles.forEach((a) => set.add(a.category))
    return ['All', ...Array.from(set)]
  }, [data.articles])

  const filteredStories = useMemo(() => {
    const q = storyQuery.trim().toLowerCase()
    return data.articles.filter((a) => {
      if (storyCategory !== 'All' && a.category !== storyCategory) return false
      if (!q) return true
      return `${a.id} ${a.title} ${a.category} ${a.body}`.toLowerCase().includes(q)
    })
  }, [data.articles, storyCategory, storyQuery])

  const groupedFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase()
    const map = new Map<string, FaqItem[]>()
    for (const item of data.faq) {
      const topic = classifyFaqTopic(item.q)
      if (faqTopic !== 'All' && topic !== faqTopic) continue
      if (q && !item.q.toLowerCase().includes(q) && !item.a.toLowerCase().includes(q)) continue
      const list = map.get(topic) || []
      list.push(item)
      map.set(topic, list)
    }
    return TOPIC_ORDER.filter((t) => map.has(t)).map((t) => ({
      topic: t,
      items: map.get(t) || [],
    }))
  }, [data.faq, faqQuery, faqTopic])

  const totalMatchedFaqs = useMemo(
    () => groupedFaqs.reduce((acc, g) => acc + g.items.length, 0),
    [groupedFaqs],
  )

  const TABS: { id: WebsiteTabId; label: string; count?: number; icon: typeof Phone }[] = [
    { id: 'contact', label: 'Contact', icon: Phone },
    { id: 'journal', label: 'Journal', count: data.articles.length, icon: Newspaper },
    { id: 'reviews', label: 'Reviews', count: data.allReviews.length, icon: Star },
    { id: 'faqs', label: 'FAQs', count: data.faq.length, icon: Question },
  ]

  return (
    <div className="space-y-6">
      {/* Workspace Tabs */}
      <div
        role="tablist"
        aria-label="Site and content sections"
        className="flex flex-wrap items-center gap-1.5 border-b border-[rgba(43,41,38,0.12)] pb-3"
      >
        {TABS.map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectTab(item.id)}
              className={`tactile inline-flex items-center gap-2 rounded-[4px] border px-3.5 py-2 text-[13px] ${
                active
                  ? 'border-[#1D1C19] bg-[#1D1C19] font-normal text-[#FCFBF8]'
                  : 'border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.28)] hover:text-[#262421]'
              }`}
            >
              <Icon
                size={15}
                weight={active ? 'regular' : 'light'}
                className={active ? 'text-[#E3A98A]' : 'text-[#867E74]'}
              />
              <span>{item.label}</span>
              {typeof item.count === 'number' && (
                <span
                  className={`rounded-full px-1.5 py-0.5 tabular-nums text-[10.5px] leading-none ${
                    active
                      ? 'bg-white/15 text-[#F4F1EC]'
                      : 'bg-[#EAE4DA] text-[#5E5850]'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Contact Tab */}
      {tab === 'contact' && (
        <StudioContact contact={data.contact} onUpdated={onContactUpdated} />
      )}

      {/* Journal Stories Tab */}
      {tab === 'journal' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <MagnifyingGlass
                size={14}
                weight="light"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
              />
              <input
                type="text"
                value={storyQuery}
                onChange={(e) => setStoryQuery(e.target.value)}
                placeholder="Search journal stories..."
                className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/55 pr-8 pl-8.5 text-[13px] font-light text-[#262421] placeholder-[#867E74] outline-none transition-colors duration-150 focus:border-[#B87352] focus:bg-[#FCFBF8]"
              />
              {storyQuery && (
                <button
                  type="button"
                  onClick={() => setStoryQuery('')}
                  aria-label="Clear story search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[#867E74] hover:text-[#262421]"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {storyCategories.map((cat) => {
                const active = storyCategory === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setStoryCategory(cat)}
                    className={`tactile rounded-[3px] border px-2.5 py-1 text-[12px] ${
                      active
                        ? 'border-[#B87352] bg-[#B87352] text-white'
                        : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/60 font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)]'
                    }`}
                  >
                    {cat}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="overflow-x-auto rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
            <table className="w-full min-w-[680px] border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-[rgba(43,41,38,0.12)] text-[12px] font-light text-[#867E74]">
                  <th className="px-4 py-3 font-normal">Story</th>
                  <th className="px-3 py-3 font-normal">Category</th>
                  <th className="px-3 py-3 font-normal">Reading time</th>
                  <th className="px-4 py-3 text-right font-normal">Public link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(43,41,38,0.08)]">
                {filteredStories.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-[13.5px] font-light text-[#867E74]">
                      No stories matched your filter.
                    </td>
                  </tr>
                ) : (
                  filteredStories.map((article) => (
                    <tr key={article.id} className="hover:bg-[#F4F1EC]/55">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={assetPath(article.pic)}
                            alt={article.title}
                            loading="lazy"
                            className="h-10 w-14 shrink-0 rounded-[3px] border border-[rgba(43,41,38,0.1)] bg-[#EAE4DA] object-cover"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11.5px] font-medium text-[#8C4E31]">
                                {article.id}
                              </span>
                              <span className="truncate font-normal text-[#262421]">
                                {article.title}
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-1 max-w-[460px] text-[12px] font-light text-[#5E5850]">
                              {article.body}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] px-2 py-0.5 text-[11.5px] font-light text-[#5E5850]">
                          {article.category}
                        </span>
                      </td>
                      <td className="px-3 py-3 tabular-nums text-[12.5px] font-light text-[#5E5850]">
                        {article.readMinutes} min read
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/journal/${article.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tactile inline-flex items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] px-3 py-1.5 text-[12px] text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                        >
                          <span>Read</span>
                          <ArrowUpRight size={13} />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reviews Tab */}
      {tab === 'reviews' && (
        <StudioReviews
          reviews={data.allReviews}
          onCreated={onReviewCreated}
          onUpdated={onReviewUpdated}
          onDeleted={onReviewDeleted}
        />
      )}

      {/* FAQs Tab */}
      {tab === 'faqs' && (
        <div className="space-y-5">
          <div className="space-y-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 sm:max-w-md">
                <MagnifyingGlass
                  size={14}
                  weight="light"
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
                />
                <input
                  type="text"
                  value={faqQuery}
                  onChange={(e) => setFaqQuery(e.target.value)}
                  placeholder={`Search all ${data.faq.length} FAQs...`}
                  className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/55 pr-8 pl-8.5 text-[13px] font-light text-[#262421] placeholder-[#867E74] outline-none transition-colors duration-150 focus:border-[#B87352] focus:bg-[#FCFBF8]"
                />
                {faqQuery && (
                  <button
                    type="button"
                    onClick={() => setFaqQuery('')}
                    aria-label="Clear FAQ search"
                    className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[#867E74] hover:text-[#262421]"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <span className="tabular-nums text-[12px] font-light text-[#867E74]">
                  {totalMatchedFaqs} of {data.faq.length} questions
                </span>
                <Link
                  href="/guide/faq"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tactile inline-flex h-9 items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 text-[12.5px] text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                >
                  <span>View live FAQ</span>
                  <ArrowUpRight size={13} />
                </Link>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {['All', ...TOPIC_ORDER].map((topic) => {
                const active = faqTopic === topic
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setFaqTopic(topic)}
                    className={`tactile rounded-[3px] border px-2.5 py-1 text-[12px] ${
                      active
                        ? 'border-[#B87352] bg-[#B87352] text-white'
                        : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/60 font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)]'
                    }`}
                  >
                    {topic}
                  </button>
                )
              })}
            </div>
          </div>

          {groupedFaqs.length === 0 ? (
            <div className="rounded-[4px] border border-dashed border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-6 py-12 text-center text-[13.5px] font-light text-[#867E74]">
              No FAQs matched &ldquo;{faqQuery}&rdquo;.
            </div>
          ) : (
            <div className="space-y-4">
              {groupedFaqs.map((group) => (
                <section
                  key={group.topic}
                  className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]"
                >
                  <div className="flex items-center justify-between border-b border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/60 px-5 py-3">
                    <h3 className="font-editorial text-[21px] font-light text-[#262421]">
                      {group.topic}
                    </h3>
                    <span className="tabular-nums text-[11.5px] font-light text-[#867E74]">
                      {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  <div className="divide-y divide-[rgba(43,41,38,0.08)]">
                    {group.items.map((item) => {
                      const open = openFaqKey === item.q
                      return (
                        <div key={item.q}>
                          <button
                            type="button"
                            aria-expanded={open}
                            onClick={() => setOpenFaqKey((prev) => (prev === item.q ? null : item.q))}
                            className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-[#F4F1EC]/40"
                          >
                            <span className="text-[14px] font-normal text-[#262421]">{item.q}</span>
                            <CaretDown
                              size={14}
                              className={`shrink-0 text-[#867E74] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                                open ? 'rotate-180 text-[#B87352]' : ''
                              }`}
                            />
                          </button>
                          <div className="accordion-content" data-open={open}>
                            <div className="accordion-inner">
                              <p className="px-5 pb-4 text-[13.5px] font-light leading-relaxed text-[#5E5850]">
                                {item.a}
                              </p>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
