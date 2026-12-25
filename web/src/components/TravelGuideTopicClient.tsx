'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowCounterClockwise,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarBlank,
  CaretDown,
  Check,
  Eye,
  FilePdf,
  Files,
  MagnifyingGlass,
  Phone,
  Tent,
  WhatsappLogo,
  X,
} from '@phosphor-icons/react'
import {
  assetPath,
  formatDaysLabel,
  formatUsd,
  MONTH_FULL,
  MONTH_SHORT,
  seasonToneClasses,
} from '@/lib/format'
import { printPackingListPdf } from '@/lib/printPdf'
import {
  BOOKING_POLICY,
  FAQ_CATEGORY_GROUPS,
  GUIDE_INTROS,
  GUIDE_PAGES,
  isStandardGuideSlug,
  type GuideSlug,
  type GuideTopic,
} from '@/lib/travelGuide'
import type { ContactInfo, FaqItem, MonthSeason, Trip } from '@/lib/types'
import { AfricaIcon } from './AfricaIcon'
import { useWorkspace } from './WorkspaceContext'

const PACKING_STORAGE_KEY = 'nashivai.packing'

interface TravelGuideTopicClientProps {
  slug: GuideSlug
  tanzaniaMonths: MonthSeason[]
  trips: Trip[]
  faq: FaqItem[]
  contact: ContactInfo
}

interface NavSectionItem {
  id: string
  title: string
}

function getHostname(href: string): string {
  try {
    return new URL(href).hostname.replace(/^www\./, '')
  } catch {
    return href
  }
}

function BookingCheckIcon({ kind }: { kind: 'calendar' | 'tent' | 'files' }) {
  if (kind === 'calendar') return <CalendarBlank size={18} weight="light" className="text-[#B87352]" />
  if (kind === 'tent') return <Tent size={18} weight="light" className="text-[#B87352]" />
  return <Files size={18} weight="light" className="text-[#B87352]" />
}

function TanzaniaMonthExplorer({
  months,
  trips,
}: {
  months: MonthSeason[]
  trips: Trip[]
}) {
  const { openQuickPeek } = useWorkspace()
  const [monthIdx, setMonthIdx] = useState<number>(() => new Date().getMonth())

  const tripById = useMemo(
    () => new Map(trips.map((t) => [t.id.toUpperCase(), t])),
    [trips],
  )

  const current = months[monthIdx] || months[0]
  if (!current) return null

  const tone = seasonToneClasses(current.tone)
  const linkedTrips = current.routes
    .map((code) => tripById.get(code.toUpperCase()))
    .filter((t): t is Trip => Boolean(t))
    .slice(0, 3)

  return (
    <div className="mt-6 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA]/75 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] font-medium tracking-[0.06em] uppercase text-[#5E5850]">
          Tanzania by month
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-0.5 text-[12px] font-normal ${tone.bg} ${tone.border} ${tone.text}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
          <span>
            {MONTH_FULL[monthIdx]} · {current.tag}
          </span>
        </span>
      </div>

      {/* 12-Month Selector */}
      <div
        role="group"
        aria-label="Preview Tanzania wildlife by month"
        className="mt-4 grid grid-cols-4 gap-1.5 sm:grid-cols-6 xl:grid-cols-12"
      >
        {months.map((m, idx) => {
          const mTone = seasonToneClasses(m.tone)
          const active = idx === monthIdx
          return (
            <button
              key={MONTH_SHORT[idx]}
              type="button"
              aria-pressed={active}
              aria-label={MONTH_FULL[idx]}
              onClick={() => setMonthIdx(idx)}
              className={`tactile flex flex-col items-center rounded-[3px] border px-1.5 py-2 text-center transition-colors ${
                active
                  ? 'border-[#B87352] bg-[#B87352] text-white'
                  : `${mTone.bg} ${mTone.border} ${mTone.text} hover:border-[rgba(43,41,38,0.3)]`
              }`}
            >
              <span className="text-[12px] font-medium leading-tight">{MONTH_SHORT[idx]}</span>
              <span className="mt-0.5 max-w-full truncate text-[10px] font-light opacity-90">
                {m.tag}
              </span>
            </button>
          )
        })}
      </div>

      {/* Live Monthly Wildlife Card */}
      <div
        aria-live="polite"
        className="mt-5 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center gap-2 text-[12px] font-light text-[#867E74]">
          <span className="font-normal text-[#8C4E31]">Tanzania in {MONTH_FULL[monthIdx]}</span>
          <span>·</span>
          <span>{tone.label}</span>
        </div>

        <h3 className="mt-2 font-editorial text-[26px] font-light leading-[1.18] text-[#262421] sm:text-[30px]">
          {current.heading}
        </h3>
        <p className="mt-2.5 max-w-[62ch] text-[14.5px] font-light leading-[1.72] text-[#5E5850]">
          {current.tip}
        </p>
        {current.description && (
          <p className="mt-2 max-w-[62ch] text-[14px] font-light leading-[1.7] text-[#867E74]">
            {current.description}
          </p>
        )}

        {linkedTrips.length > 0 && (
          <div className="mt-5 border-t border-[rgba(43,41,38,0.1)] pt-5">
            <div className="text-[12px] font-medium tracking-[0.04em] text-[#867E74]">
              Suggested safaris for {MONTH_FULL[monthIdx]}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {linkedTrips.map((trip) => (
                <div
                  key={trip.id}
                  className="flex min-w-0 flex-col justify-between rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/75 p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <Link
                      href={`/safaris/${trip.id}`}
                      className="h-14 w-18 shrink-0 overflow-hidden rounded-[3px] bg-[#EAE4DA]"
                    >
                      <img
                        src={assetPath(trip.pic)}
                        alt={trip.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="tabular-nums text-[11px] font-light text-[#867E74]">
                        {trip.id} · {formatDaysLabel(trip.days)}
                      </div>
                      <Link
                        href={`/safaris/${trip.id}`}
                        className="mt-0.5 block font-editorial text-[19px] font-normal leading-[1.2] text-[#262421] transition-colors hover:text-[#B87352]"
                      >
                        {trip.title}
                      </Link>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[rgba(43,41,38,0.08)] pt-2.5">
                    <span className="tabular-nums text-[12px] font-normal text-[#5E5850]">
                      {trip.fromPrice ? `From ${formatUsd(trip.fromPrice)} pp` : 'Tailored'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openQuickPeek(trip.id)}
                        className="tactile inline-flex items-center gap-1 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-2.5 py-1 text-[11.5px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                      >
                        <Eye size={12} />
                        <span>Quick peek</span>
                      </button>
                      <Link
                        href={`/safaris/${trip.id}`}
                        className="tactile inline-flex items-center gap-1 whitespace-nowrap rounded-[3px] bg-[#B87352] px-2.5 py-1 text-[11.5px] font-normal text-white hover:bg-[#9F5F41]"
                      >
                        <span>View</span>
                        <ArrowRight size={11} />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <p className="mt-3 text-[12px] font-light text-[#867E74]">
        Wildlife sightings vary. Exploring months will not change your trip dates.
      </p>
    </div>
  )
}

function FaqAccordionList({
  items,
  openMap,
  onToggle,
  forceOpenOnSearch,
}: {
  items: { key: string; q: string; a: string }[]
  openMap: Record<string, boolean>
  onToggle: (key: string) => void
  forceOpenOnSearch?: boolean
}) {
  return (
    <div className="mt-5 divide-y divide-[rgba(43,41,38,0.12)] border-y border-[rgba(43,41,38,0.12)]">
      {items.map((item) => {
        const isOpen =
          openMap[item.key] !== undefined ? openMap[item.key] : Boolean(forceOpenOnSearch)
        return (
          <div key={item.key}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => onToggle(item.key)}
              className="flex w-full items-center justify-between gap-6 py-4 text-left"
            >
              <span className="font-editorial text-[21px] font-normal leading-snug text-[#262421] sm:text-[23px]">
                {item.q}
              </span>
              <CaretDown
                size={16}
                weight="light"
                className={`shrink-0 text-[#867E74] transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-[#B87352]' : ''
                }`}
              />
            </button>
            <div className="accordion-content" data-open={isOpen}>
              <div className="accordion-inner">
                <p className="max-w-[64ch] pb-5 text-[14.5px] font-light leading-[1.75] text-[#5E5850]">
                  {item.a}
                </p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function TravelGuideTopicClient({
  slug,
  tanzaniaMonths,
  trips,
  faq,
  contact,
}: TravelGuideTopicClientProps) {
  const standardPage = isStandardGuideSlug(slug) ? GUIDE_PAGES[slug] : null

  // Packing checklist state (persisted in sessionStorage)
  const [packedItems, setPackedItems] = useState<string[]>([])
  const [packingHydrated, setPackingHydrated] = useState(false)

  // FAQ search + accordion state
  const [faqQuery, setFaqQuery] = useState('')
  const [openFaqMap, setOpenFaqMap] = useState<Record<string, boolean>>({
    'faq-0': true,
    'booking-faq-1': true,
  })

  // Sticky jump rail active section
  const [activeSectionId, setActiveSectionId] = useState<string>('topic-0')

  const totalPackingItems = useMemo(() => {
    if (slug !== 'packing') return 0
    return GUIDE_PAGES.packing.topics.reduce((sum, topic) => sum + (topic.items?.length || 0), 0)
  }, [slug])

  useEffect(() => {
    if (slug !== 'packing') return
    try {
      const raw = sessionStorage.getItem(PACKING_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          setPackedItems(parsed.filter((item): item is string => typeof item === 'string'))
        }
      }
    } catch {
      // List works normally when sessionStorage is unavailable.
    }
    setPackingHydrated(true)
  }, [slug])

  useEffect(() => {
    if (slug !== 'packing' || !packingHydrated) return
    try {
      sessionStorage.setItem(PACKING_STORAGE_KEY, JSON.stringify(packedItems))
    } catch {
      // Keep the current in-memory checklist state.
    }
  }, [slug, packingHydrated, packedItems])

  const packedSet = useMemo(() => new Set(packedItems), [packedItems])

  const togglePackingItem = (item: string) => {
    setPackedItems((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
    )
  }

  const resetPackingList = () => {
    setPackedItems([])
  }

  // Booking-related FAQ entries matching production's regex
  const bookingRelatedFaq = useMemo(() => {
    if (slug !== 'booking') return []
    return faq
      .map((item, idx) => ({ key: `booking-faq-${idx}`, ...item }))
      .filter((item) => /deposit|cancel|postpon|reschedul/i.test(item.q))
  }, [slug, faq])

  // Categorized FAQ groups with live search filtering
  const normalizedFaqQuery = faqQuery.trim().toLowerCase()

  const faqSections = useMemo(() => {
    if (slug !== 'faq') return []
    return FAQ_CATEGORY_GROUPS.map((group, groupIdx) => {
      const slice = faq.slice(group.start, group.end).map((item, offset) => ({
        key: `faq-${group.start + offset}`,
        ...item,
      }))
      const filtered = normalizedFaqQuery
        ? slice.filter(
            (item) =>
              item.q.toLowerCase().includes(normalizedFaqQuery) ||
              item.a.toLowerCase().includes(normalizedFaqQuery),
          )
        : slice
      return {
        id: `topic-${groupIdx}`,
        title: group.title,
        items: filtered,
      }
    }).filter((section) => section.items.length > 0)
  }, [slug, faq, normalizedFaqQuery])

  const faqMatchCount = useMemo(
    () => faqSections.reduce((sum, sec) => sum + sec.items.length, 0),
    [faqSections],
  )

  // Compute left-rail navigation sections for the current slug
  const navSections: NavSectionItem[] = useMemo(() => {
    if (slug === 'faq') {
      return faqSections.map((sec) => ({ id: sec.id, title: sec.title }))
    }
    if (slug === 'booking') {
      const base: NavSectionItem[] = [
        { id: 'topic-0', title: BOOKING_POLICY.paymentTitle },
        { id: 'topic-1', title: BOOKING_POLICY.changesTitle },
      ]
      if (bookingRelatedFaq.length > 0) {
        base.push({ id: 'topic-2', title: 'Booking questions' })
      }
      return base
    }
    if (standardPage) {
      return standardPage.topics.map((topic, idx) => ({
        id: `topic-${idx}`,
        title: topic.title,
      }))
    }
    return []
  }, [slug, faqSections, bookingRelatedFaq.length, standardPage])

  // Track active section while scrolling
  useEffect(() => {
    if (navSections.length === 0) return
    setActiveSectionId(navSections[0].id)

    if (typeof IntersectionObserver === 'undefined') return
    const elements = navSections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el))
    if (elements.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]?.target.id) {
          setActiveSectionId(visible[0].target.id)
        }
      },
      { rootMargin: '-20% 0px -62% 0px', threshold: 0.05 },
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [navSections])

  const heroMeta = useMemo(() => {
    if (slug === 'booking') return GUIDE_INTROS.booking
    if (slug === 'faq') return GUIDE_INTROS.faq
    return GUIDE_PAGES[slug]
  }, [slug])

  const nextPage = standardPage ? GUIDE_PAGES[standardPage.nextSlug] : null
  const packedPercent =
    totalPackingItems > 0 ? Math.round((packedItems.length / totalPackingItems) * 100) : 0

  const toggleFaqKey = (key: string) => {
    setOpenFaqMap((prev) => {
      const current = prev[key] !== undefined ? prev[key] : Boolean(normalizedFaqQuery)
      return { ...prev, [key]: !current }
    })
  }

  return (
    <div className="mx-auto max-w-[1320px] px-5 pt-7 pb-14 sm:px-8 lg:px-10 lg:pt-9">
      {/* Split Hero */}
      <section className="grid items-center gap-7 border-b border-[rgba(43,41,38,0.12)] pb-8 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 lg:col-span-6">
          <Link
            href="/guide"
            className="tactile inline-flex items-center gap-1.5 text-[13px] font-light text-[#5E5850] hover:text-[#B87352]"
          >
            <ArrowLeft size={14} />
            <span>Travel guide</span>
          </Link>

          <h1 className="mt-4 font-editorial text-[40px] font-light leading-[1.06] text-[#262421] sm:text-[52px]">
            {heroMeta.title}
          </h1>
          <p className="mt-4 max-w-[52ch] text-[15.5px] font-light leading-[1.72] text-[#5E5850]">
            {heroMeta.intro}
          </p>

          {/* Contextual Hero Control */}
          <div className="mt-7">
            {slug === 'packing' && (
              <div className="max-w-[460px] rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <output
                    aria-live="polite"
                    className="tabular-nums text-[13.5px] font-medium text-[#262421]"
                  >
                    {packedItems.length} of {totalPackingItems} packed
                  </output>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        printPackingListPdf({
                          topics: GUIDE_PAGES.packing.topics,
                          packedItems,
                          contact,
                        })
                      }
                      className="tactile inline-flex items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3 py-1.5 text-[12px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                    >
                      <FilePdf size={13} className="text-[#B87352]" />
                      <span>Print PDF</span>
                    </button>
                    <button
                      type="button"
                      disabled={packedItems.length === 0}
                      onClick={resetPackingList}
                      className="tactile inline-flex items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 py-1.5 text-[12px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <ArrowCounterClockwise size={13} />
                      <span>Reset list</span>
                    </button>
                  </div>
                </div>
                <div
                  aria-hidden="true"
                  className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#EAE4DA]"
                >
                  <div
                    style={{ width: `${packedPercent}%` }}
                    className="h-full rounded-full bg-[#B87352] transition-[width] duration-200"
                  />
                </div>
              </div>
            )}

            {slug === 'faq' && (
              <div className="max-w-[440px]">
                <div className="relative">
                  <MagnifyingGlass
                    size={16}
                    weight="light"
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#867E74]"
                  />
                  <input
                    type="search"
                    value={faqQuery}
                    onChange={(e) => setFaqQuery(e.target.value)}
                    placeholder="Search questions and answers..."
                    aria-label="Search questions and answers"
                    className="h-11 w-full rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] pr-9 pl-10 text-[14px] font-light text-[#262421] placeholder-[#867E74] outline-none focus:border-[#B87352]"
                  />
                  {faqQuery && (
                    <button
                      type="button"
                      onClick={() => setFaqQuery('')}
                      aria-label="Clear search"
                      className="tactile absolute top-1/2 right-2.5 -translate-y-1/2 rounded-[3px] p-1 text-[#867E74] hover:text-[#262421]"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
                <p
                  role="status"
                  className="mt-2 min-h-[18px] tabular-nums text-[12.5px] font-light text-[#867E74]"
                >
                  {normalizedFaqQuery
                    ? faqMatchCount > 0
                      ? `${faqMatchCount} ${faqMatchCount === 1 ? 'result' : 'results'}`
                      : 'No matches. Try a different word or clear your search.'
                    : `${faq.length} answers across ${FAQ_CATEGORY_GROUPS.length} topics`}
                </p>
              </div>
            )}

            {slug === 'booking' && (
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/contact"
                  className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13.5px] font-normal text-white hover:bg-[#9F5F41]"
                >
                  <span>Ask about a booking</span>
                  <ArrowRight size={14} />
                </Link>
                <a
                  href="#topic-0"
                  onClick={() => setActiveSectionId('topic-0')}
                  className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-4 py-2.5 text-[13.5px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                >
                  <span>Read the policy</span>
                  <CaretDown size={14} />
                </a>
              </div>
            )}

            {nextPage && (
              <Link
                href={`/guide/${nextPage.slug}`}
                className="tactile inline-flex items-center gap-2 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-4 py-2.5 text-[13.5px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
              >
                <span className="font-light text-[#867E74]">Next:</span>
                <span>{nextPage.title}</span>
                <ArrowRight size={14} className="text-[#B87352]" />
              </Link>
            )}
          </div>
        </div>

        <div className="min-w-0 lg:col-span-6">
          <div className="aspect-[16/10] w-full overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA]">
            <img
              src={heroMeta.heroPhoto}
              alt={heroMeta.photoAlt}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 2-Column Editorial Reading Layout */}
      <div className="mt-12 grid items-start gap-10 lg:mt-14 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-14">
        {/* Sticky Left Jump Navigation Rail */}
        {navSections.length > 0 && (
          <aside className="min-w-0 lg:sticky lg:top-24">
            <h2 className="text-[11.5px] font-medium tracking-[0.08em] uppercase text-[#867E74]">
              On this page
            </h2>
            <nav
              aria-label="On this page"
              className="mt-3 flex gap-2 overflow-x-auto pb-2 no-scrollbar lg:flex-col lg:gap-0.5 lg:overflow-visible lg:border-l lg:border-[rgba(43,41,38,0.12)] lg:pb-0"
            >
              {navSections.map((section) => {
                const active = activeSectionId === section.id
                return (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    onClick={() => setActiveSectionId(section.id)}
                    className={`tactile shrink-0 rounded-[3px] border px-3 py-1.5 text-[13px] transition-colors lg:rounded-none lg:border-0 lg:border-l-2 lg:px-4 lg:py-2 ${
                      active
                        ? 'border-[#B87352] bg-[#FCFBF8] font-medium text-[#8C4E31] lg:-ml-px lg:bg-transparent lg:text-[#B87352]'
                        : 'border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]/65 font-light text-[#5E5850] hover:text-[#262421] lg:border-transparent lg:bg-transparent'
                    }`}
                  >
                    {section.title}
                  </a>
                )
              })}
            </nav>
          </aside>
        )}

        {/* Right Main Editorial Column */}
        <div className={`min-w-0 ${navSections.length === 0 ? 'lg:col-span-2' : ''}`}>
          {/* Standard Guide Topics (including seasons & packing) */}
          {standardPage && (
            <div className="space-y-12">
              {standardPage.topics.map((topic: GuideTopic, idx: number) => {
                const sectionId = `topic-${idx}`
                const sectionItems = topic.items || []
                const sectionPackedCount =
                  slug === 'packing'
                    ? sectionItems.filter((item) => packedSet.has(item)).length
                    : 0

                return (
                  <section
                    key={topic.title}
                    id={sectionId}
                    className="scroll-mt-28 border-t border-[rgba(43,41,38,0.12)] pt-8 first:border-t-0 first:pt-0"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <h2 className="font-editorial text-[30px] font-light leading-[1.15] text-[#262421] sm:text-[34px]">
                        {topic.title}
                      </h2>
                      {slug === 'packing' && sectionItems.length > 0 && (
                        <span className="tabular-nums text-[12.5px] font-light text-[#867E74]">
                          {sectionPackedCount} of {sectionItems.length} packed
                        </span>
                      )}
                    </div>

                    <p className="mt-3 max-w-[65ch] text-[15.5px] font-light leading-[1.78] text-[#5E5850]">
                      {topic.text}
                    </p>

                    {/* Official External Source Link Card */}
                    {topic.source && (
                      <div className="mt-5 max-w-[460px]">
                        <a
                          href={topic.source.href}
                          target="_blank"
                          rel="noreferrer"
                          className="tactile group flex items-center justify-between gap-4 rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-4 py-3.5 hover:border-[#B87352]"
                        >
                          <span className="min-w-0">
                            <span className="block text-[14px] font-normal text-[#262421] transition-colors group-hover:text-[#B87352]">
                              {topic.source.label}
                            </span>
                            <span className="mt-0.5 block truncate text-[12px] font-light text-[#867E74]">
                              {getHostname(topic.source.href)} · Official resource
                            </span>
                          </span>
                          <ArrowUpRight
                            size={16}
                            weight="light"
                            className="shrink-0 text-[#867E74] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#B87352]"
                          />
                        </a>
                      </div>
                    )}

                    {/* Seasons: Interactive 12-Month Tanzania Explorer inside Topic 0 */}
                    {slug === 'seasons' && idx === 0 && tanzaniaMonths.length > 0 && (
                      <TanzaniaMonthExplorer months={tanzaniaMonths} trips={trips} />
                    )}

                    {/* Packing: Interactive Session-Persisted Checkboxes */}
                    {slug === 'packing' && sectionItems.length > 0 && (
                      <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                        {sectionItems.map((item) => {
                          const checked = packedSet.has(item)
                          return (
                            <label
                              key={item}
                              className={`tactile flex cursor-pointer items-start gap-3 rounded-[4px] border px-4 py-3.5 transition-colors ${
                                checked
                                  ? 'border-[#B87352]/45 bg-[#B87352]/[0.07]'
                                  : 'border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] hover:border-[rgba(43,41,38,0.26)]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => togglePackingItem(item)}
                                className="sr-only"
                              />
                              <span
                                aria-hidden="true"
                                className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-[3px] border transition-colors ${
                                  checked
                                    ? 'border-[#B87352] bg-[#B87352] text-white'
                                    : 'border-[rgba(43,41,38,0.28)] bg-white text-transparent'
                                }`}
                              >
                                <Check size={11} weight="bold" />
                              </span>
                              <span
                                className={`text-[14px] font-light leading-snug transition-colors ${
                                  checked ? 'text-[#867E74] line-through' : 'text-[#262421]'
                                }`}
                              >
                                {item}
                              </span>
                            </label>
                          )
                        })}
                      </div>
                    )}
                  </section>
                )
              })}
            </div>
          )}

          {/* FAQ Categorized Accordions */}
          {slug === 'faq' && (
            <>
              {faqSections.length === 0 ? (
                <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-8 text-center">
                  <p className="text-[15px] font-light text-[#5E5850]">
                    No questions matched &ldquo;{faqQuery}&rdquo;. Try a different word or browse all categories.
                  </p>
                  <button
                    type="button"
                    onClick={() => setFaqQuery('')}
                    className="tactile mt-4 inline-flex items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-4 py-2 text-[13px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                <div className="space-y-12">
                  {faqSections.map((section) => (
                    <section
                      key={section.id}
                      id={section.id}
                      className="scroll-mt-28 border-t border-[rgba(43,41,38,0.12)] pt-8 first:border-t-0 first:pt-0"
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <h2 className="font-editorial text-[30px] font-light leading-[1.15] text-[#262421] sm:text-[34px]">
                          {section.title}
                        </h2>
                        <span className="tabular-nums text-[12.5px] font-light text-[#867E74]">
                          {section.items.length}{' '}
                          {section.items.length === 1 ? 'question' : 'questions'}
                        </span>
                      </div>

                      <FaqAccordionList
                        items={section.items}
                        openMap={openFaqMap}
                        onToggle={toggleFaqKey}
                        forceOpenOnSearch={Boolean(normalizedFaqQuery)}
                      />
                    </section>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Booking & Cancellation Guide */}
          {slug === 'booking' && (
            <div className="space-y-12">
              <section id="topic-0" className="scroll-mt-28">
                <h2 className="font-editorial text-[30px] font-light leading-[1.15] text-[#262421] sm:text-[34px]">
                  {BOOKING_POLICY.paymentTitle}
                </h2>
                <p className="mt-3 max-w-[65ch] text-[15.5px] font-light leading-[1.78] text-[#5E5850]">
                  {BOOKING_POLICY.paymentText}
                </p>

                <ul className="mt-6 grid gap-3 sm:grid-cols-3">
                  {BOOKING_POLICY.paymentChecks.map((check) => (
                    <li
                      key={check.text}
                      className="flex flex-col gap-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-[3px] bg-[#EAE4DA]/80">
                        <BookingCheckIcon kind={check.icon} />
                      </span>
                      <span className="text-[14px] font-light leading-[1.6] text-[#262421]">
                        {check.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              <section
                id="topic-1"
                className="scroll-mt-28 border-t border-[rgba(43,41,38,0.12)] pt-8"
              >
                <h2 className="font-editorial text-[30px] font-light leading-[1.15] text-[#262421] sm:text-[34px]">
                  {BOOKING_POLICY.changesTitle}
                </h2>
                <p className="mt-3 max-w-[65ch] text-[15.5px] font-light leading-[1.78] text-[#5E5850]">
                  {BOOKING_POLICY.changesText}
                </p>
                <p className="mt-3 max-w-[65ch] text-[15px] font-light leading-[1.76] text-[#5E5850]">
                  {BOOKING_POLICY.changesNote}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4 sm:p-5">
                  <Link
                    href="/contact"
                    className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-4 py-2.5 text-[13px] font-normal text-white hover:bg-[#9F5F41]"
                  >
                    <span>Write to the Nashivai team</span>
                    <ArrowRight size={13} />
                  </Link>
                  <a
                    href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                    className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-4 py-2.5 tabular-nums text-[13px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                  >
                    <Phone size={15} weight="light" className="text-[#B87352]" />
                    <span>{contact.phone}</span>
                  </a>
                  {contact.whatsapp && (
                    <a
                      href={`https://wa.me/${contact.whatsapp}`}
                      target="_blank"
                      rel="noreferrer"
                      className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-4 py-2.5 text-[13px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                    >
                      <WhatsappLogo size={15} weight="light" className="text-[#B87352]" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>
              </section>

              {bookingRelatedFaq.length > 0 && (
                <section
                  id="topic-2"
                  className="scroll-mt-28 border-t border-[rgba(43,41,38,0.12)] pt-8"
                >
                  <h2 className="font-editorial text-[30px] font-light leading-[1.15] text-[#262421] sm:text-[34px]">
                    Booking questions
                  </h2>
                  <FaqAccordionList
                    items={bookingRelatedFaq}
                    openMap={openFaqMap}
                    onToggle={toggleFaqKey}
                  />
                </section>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Cross-Links Bar */}
      <nav
        aria-label="Continue exploring"
        className="mt-10 grid gap-3 border-t border-[rgba(43,41,38,0.12)] pt-7 sm:grid-cols-3"
      >
        <Link
          href={slug === 'faq' ? '/guide/booking' : '/guide/faq'}
          className="tactile group flex items-center justify-between gap-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-5 py-4 hover:border-[#B87352]"
        >
          <div>
            <div className="text-[11.5px] font-light text-[#867E74]">Travel guide</div>
            <div className="mt-0.5 font-editorial text-[22px] font-normal text-[#262421] transition-colors group-hover:text-[#B87352]">
              {slug === 'faq' ? 'Booking & cancellation' : 'Common questions'}
            </div>
          </div>
          <ArrowRight
            size={16}
            className="shrink-0 text-[#867E74] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#B87352]"
          />
        </Link>

        <Link
          href="/safaris"
          className="tactile group flex items-center justify-between gap-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-5 py-4 hover:border-[#B87352]"
        >
          <div>
            <div className="text-[11.5px] font-light text-[#867E74]">Private itineraries</div>
            <div className="mt-0.5 font-editorial text-[22px] font-normal text-[#262421] transition-colors group-hover:text-[#B87352]">
              Browse safaris
            </div>
          </div>
          <ArrowRight
            size={16}
            className="shrink-0 text-[#867E74] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#B87352]"
          />
        </Link>

        <Link
          href="/contact"
          className="tactile group flex items-center justify-between gap-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-5 py-4 hover:border-[#B87352]"
        >
          <div>
            <div className="text-[11.5px] font-light text-[#867E74]">Nashivai specialists</div>
            <div className="mt-0.5 font-editorial text-[22px] font-normal text-[#262421] transition-colors group-hover:text-[#B87352]">
              Talk to our team
            </div>
          </div>
          <ArrowRight
            size={16}
            className="shrink-0 text-[#867E74] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#B87352]"
          />
        </Link>
      </nav>

      {/* Closing Invitation Card */}
      <section className="mt-10 flex flex-col items-start justify-between gap-6 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-7 sm:flex-row sm:items-center sm:p-10">
        <div className="max-w-[560px]">
          <h2 className="font-editorial text-[30px] font-light leading-[1.15] text-[#262421] sm:text-[36px]">
            Plan a safari around your dates
          </h2>
          <p className="mt-2 text-[14.5px] font-light leading-relaxed text-[#5E5850]">
            Tell us when you hope to travel and the places you want to experience. Our Nashivai specialists reply personally within 24 hours.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <Link
            href="/plan"
            className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-6 py-3 text-[13.5px] font-normal text-white hover:bg-[#9F5F41]"
          >
            <span>Plan your trip</span>
            <ArrowRight size={14} />
          </Link>
          <Link
            href="/map"
            className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-5 py-3 text-[13.5px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
          >
            <AfricaIcon size={15} className="text-[#B87352]" />
            <span>Explore the map</span>
          </Link>
        </div>
      </section>
    </div>
  )
}
