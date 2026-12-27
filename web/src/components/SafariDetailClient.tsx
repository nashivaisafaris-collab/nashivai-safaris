'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  Bed,
  CalendarBlank,
  Check,
  ForkKnife,
  Heart,
  Info,
  MapPin,
  Mountains,
  Phone,
  Printer,
  Scales,
  ShareNetwork,
  Users,
  WhatsappLogo,
  X,
} from '@phosphor-icons/react'
import { getCountryFlagSrc, getCountryName } from '@/lib/africanCountries'
import { trackEvent } from '@/lib/analytics'
import { assetPath, estimateTripCost, formatDaysLabel, formatUsd } from '@/lib/format'
import { printSafariItineraryPdf } from '@/lib/printPdf'
import type { Destination, Trip } from '@/lib/types'
import { SafariRouteMap } from './SafariRouteMap'
import { useToast } from './ToastProvider'
import { TripCard } from './TripCard'
import { useWorkspace } from './WorkspaceContext'

type ChapterTab = 'itinerary' | 'inclusions' | 'lodging' | 'logistics'
type GroupSize = 2 | 4 | 6

const GROUP_SIZES: GroupSize[] = [2, 4, 6]

interface SafariDetailClientProps {
  trip: Trip
  parks: Destination[]
  relatedTrips: Trip[]
}

export function SafariDetailClient({ trip, parks, relatedTrips }: SafariDetailClientProps) {
  const { catalogue, isSaved, isCompared, toggleSaved, toggleCompare } = useWorkspace()
  const { toast } = useToast()

  const saved = isSaved(trip.id)
  const compared = isCompared(trip.id)

  const [travellers, setTravellers] = useState<GroupSize>(2)
  const [activeTab, setActiveTab] = useState<ChapterTab>('itinerary')
  const [highlightedDay, setHighlightedDay] = useState<number | null>(null)
  const highlightTimerRef = useRef<number | null>(null)

  useEffect(() => {
    trackEvent('safari_viewed', {
      code: trip.id,
      title: trip.title,
      country: trip.country,
      days: trip.days,
    })
  }, [trip.id, trip.title, trip.country, trip.days])

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current)
      }
    }
  }, [])

  const handleJumpToDay = useCallback((idx: number) => {
    setActiveTab('itinerary')
    setHighlightedDay(idx)
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current)
    }
    window.requestAnimationFrame(() => {
      const target = document.getElementById(`day-${idx + 1}`)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    })
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedDay(null)
    }, 2200)
  }, [])

  const tabTrackRef = useRef<HTMLDivElement | null>(null)
  const tabBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  })

  const tabItems = useMemo(
    () => [
      { id: 'itinerary' as ChapterTab, label: 'Day-by-Day Route', count: trip.route.length },
      { id: 'inclusions' as ChapterTab, label: 'Inclusions' },
      { id: 'lodging' as ChapterTab, label: 'Lodging & Camps' },
      { id: 'logistics' as ChapterTab, label: 'Rates & Logistics' },
    ],
    [trip.route.length],
  )

  const measureTabIndicator = useCallback(() => {
    const activeBtn = tabBtnRefs.current[activeTab]
    if (!activeBtn) return
    setIndicator({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    })
  }, [activeTab])

  useEffect(() => {
    measureTabIndicator()
    const track = tabTrackRef.current
    if (!track || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => measureTabIndicator())
    ro.observe(track)
    return () => ro.disconnect()
  }, [measureTabIndicator, tabItems])

  const estimate = useMemo(() => estimateTripCost(trip, travellers), [trip, travellers])
  const matchedCountry = catalogue.countries.find((c) => c.id === trip.country)
  const countryName = matchedCountry?.name || getCountryName(trip.country)
  const flagSrc = getCountryFlagSrc(trip.country, matchedCountry?.flag)

  const stopLinks = useMemo(() => {
    const map = new Map<string, string>()
    trip.stops.forEach((stop) => {
      const s = stop.toLowerCase()
      const matched = parks.find(
        (p) => p.name.toLowerCase().includes(s) || s.includes(p.name.toLowerCase()),
      )
      if (matched) map.set(stop, matched.id)
    })
    return map
  }, [trip.stops, parks])

  const customizeHref = `/plan?trip=${encodeURIComponent(trip.id)}&country=${encodeURIComponent(trip.country)}&adults=${travellers}`
  const waDigits = (catalogue.contact.whatsapp || '').replace(/\D+/g, '')
  const waHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(
    `Hello Nashivai Safaris, I would like to customize ${trip.id}: ${trip.title} (${formatDaysLabel(trip.days)}) for ${travellers} travellers.`,
  )}`

  const hasStayTable = Boolean(trip.stayTable && trip.stayTable.rows.length > 0)
  const hasLodgingList = Boolean(Array.isArray(trip.lodging) && trip.lodging.length > 0)
  const hasLogistics = Boolean(Array.isArray(trip.logistics) && trip.logistics.length > 0)
  const hasNotes = Boolean(Array.isArray(trip.notes) && trip.notes.length > 0)
  const normalizedTipping = useMemo(() => {
    if (Array.isArray(trip.tipping)) {
      return trip.tipping.map((line) => String(line).trim()).filter(Boolean)
    }
    if (typeof trip.tipping === 'string' && trip.tipping.trim().length > 0) {
      return [trip.tipping.trim()]
    }
    return []
  }, [trip.tipping])

  const handleShare = async () => {
    if (typeof window === 'undefined') return
    const shareUrl = window.location.href
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `${trip.title} | Nashivai Safaris`,
          text: trip.intro,
          url: shareUrl,
        })
        return
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl)
        toast({
          title: 'Safari link copied',
          description: trip.title,
          tone: 'success',
        })
        return
      }
    } catch {
      // User dismissed share sheet or clipboard unavailable
    }
  }

  const handlePrint = () => {
    printSafariItineraryPdf({ trip, contact: catalogue.contact })
  }

  return (
    <div className="min-h-dvh bg-[#F4F1EC] pb-14 text-[#262421] lg:pb-12">
      {/* Split Poster Header Band */}
      <section className="border-b border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
        <div className="mx-auto max-w-[1360px] px-4 pt-5 pb-8 sm:px-6 lg:px-8 lg:pt-7 lg:pb-12">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex flex-wrap items-center gap-2 text-[12.5px] font-light text-[#867E74]"
          >
            <Link
              href="/safaris"
              className="tactile inline-flex items-center gap-1.5 text-[#5E5850] hover:text-[#B87352]"
            >
              <ArrowLeft size={13} />
              <span>All Safaris</span>
            </Link>
            <span className="opacity-50">/</span>
            <Link
              href={`/destinations/${trip.country}`}
              className="tactile text-[#5E5850] hover:text-[#B87352]"
            >
              {countryName}
            </Link>
            <span className="opacity-50">/</span>
            <span className="tabular-nums font-normal text-[#9F5F41]">{trip.id}</span>
          </nav>

          {/* Split Poster Grid: Left 7 Cols Photo + Seasonal Window | Right 5 Cols Editorial Summary */}
          <div className="grid items-start gap-8 lg:grid-cols-12">
            {/* Left 7 Cols: Unobstructed Hero Photo + Seasonal Window Card Below */}
            <div className="min-w-0 space-y-3 lg:col-span-7">
              <div className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA]">
                <img
                  src={assetPath(trip.pic)}
                  alt={trip.title}
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>

              {/* Clean Seasonal Window Bar Directly Below Photo */}
              <div className="flex items-start gap-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-4 py-3 text-[13px] font-light leading-relaxed text-[#5E5850]">
                <CalendarBlank size={16} className="mt-0.5 shrink-0 text-[#B87352]" />
                <div className="min-w-0">
                  <span className="font-medium text-[#262421]">Seasonal Window: </span>
                  <span>
                    {trip.bestTime ||
                      'Year-round private departures, paced around seasonal wildlife movement.'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Identity, Editorial Title, Stats & Utility Actions */}
            <div className="min-w-0 lg:col-span-5">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/destinations/${trip.country}`}
                  className="tactile inline-flex items-center gap-1.5 rounded-full border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] px-3 py-1 text-[12px] font-normal text-[#262421] hover:border-[#B87352]"
                >
                  {flagSrc ? (
                    <img
                      src={flagSrc}
                      alt=""
                      className="h-3 w-4 rounded-[2px] border border-black/15 object-cover"
                    />
                  ) : null}
                  <span>{countryName}</span>
                </Link>
                <span className="rounded-full border border-[#B87352]/25 bg-[#B87352]/10 px-2.5 py-1 tabular-nums text-[11.5px] font-medium text-[#9F5F41]">
                  Code {trip.id}
                </span>
              </div>

              <h1 className="mt-3.5 font-editorial text-[34px] font-light leading-[1.08] text-[#262421] sm:text-[42px]">
                {trip.title}
              </h1>

              <p className="mt-3.5 text-[14.5px] font-light leading-[1.72] text-[#5E5850]">
                {trip.intro}
              </p>

              {/* Key Stats 2x2 Grid */}
              <dl className="mt-5 grid grid-cols-2 gap-2.5">
                <div className="rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] px-3.5 py-2.5">
                  <dt className="text-[11px] font-light text-[#867E74]">Duration</dt>
                  <dd className="mt-0.5 tabular-nums text-[14px] font-medium text-[#262421]">
                    {formatDaysLabel(trip.days)}
                  </dd>
                </div>
                <div className="rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] px-3.5 py-2.5">
                  <dt className="text-[11px] font-light text-[#867E74]">Guide Rate</dt>
                  <dd className="mt-0.5 tabular-nums text-[14px] font-medium text-[#262421]">
                    {trip.fromPrice ? `From ${formatUsd(trip.fromPrice)} pp` : 'Tailor-made'}
                  </dd>
                </div>
                <div className="rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] px-3.5 py-2.5">
                  <dt className="text-[11px] font-light text-[#867E74]">Safari Style</dt>
                  <dd className="mt-0.5 truncate text-[14px] font-normal text-[#262421]">
                    {trip.style}
                  </dd>
                </div>
                <div className="rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] px-3.5 py-2.5">
                  <dt className="text-[11px] font-light text-[#867E74]">Destinations</dt>
                  <dd className="mt-0.5 truncate tabular-nums text-[14px] font-normal text-[#262421]">
                    {trip.stops.length > 0 ? `${trip.stops.length} stops` : countryName}
                  </dd>
                </div>
              </dl>

              {/* Route Stops Chips */}
              {trip.stops.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {trip.stops.map((stop) => {
                    const slug = stopLinks.get(stop)
                    return slug ? (
                      <Link
                        key={stop}
                        href={`/destinations/${slug}`}
                        className="tactile inline-flex items-center gap-1 rounded-full border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-2.5 py-1 text-[11.5px] font-light text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                      >
                        <MapPin size={11} className="text-[#B87352]" />
                        <span>{stop}</span>
                      </Link>
                    ) : (
                      <span
                        key={stop}
                        className="inline-flex items-center gap-1 rounded-full border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] px-2.5 py-1 text-[11.5px] font-light text-[#5E5850]"
                      >
                        <MapPin size={11} className="text-[#867E74]" />
                        <span>{stop}</span>
                      </span>
                    )
                  })}
                </div>
              ) : null}

              {/* Quick Actions: Save, Compare, Share, Print */}
              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[rgba(43,41,38,0.1)] pt-4">
                <button
                  type="button"
                  onClick={() => toggleSaved(trip)}
                  className={`tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border px-3 py-2 text-[12.5px] ${
                    saved
                      ? 'border-[#B87352] bg-[#B87352]/10 font-medium text-[#9F5F41]'
                      : 'border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] font-normal text-[#262421] hover:border-[rgba(43,41,38,0.34)]'
                  }`}
                >
                  <Heart size={14} weight={saved ? 'fill' : 'regular'} className={saved ? 'text-[#B87352]' : ''} />
                  <span>{saved ? 'Saved' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleCompare(trip)}
                  className={`tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border px-3 py-2 text-[12.5px] ${
                    compared
                      ? 'border-[#B87352] bg-[#B87352]/10 font-medium text-[#9F5F41]'
                      : 'border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] font-normal text-[#262421] hover:border-[rgba(43,41,38,0.34)]'
                  }`}
                >
                  <Scales size={14} weight={compared ? 'fill' : 'regular'} className={compared ? 'text-[#B87352]' : ''} />
                  <span>{compared ? 'Comparing' : 'Compare'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3 py-2 text-[12.5px] font-normal text-[#5E5850] hover:border-[rgba(43,41,38,0.34)] hover:text-[#262421]"
                >
                  <ShareNetwork size={14} />
                  <span>Share</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3 py-2 text-[12.5px] font-normal text-[#5E5850] hover:border-[rgba(43,41,38,0.34)] hover:text-[#262421]"
                >
                  <Printer size={14} />
                  <span>Print PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Body */}
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <div className="mt-10 grid items-start gap-10 lg:grid-cols-12">
          {/* Left 8 Cols: Tabbed Chapter Navigation */}
          <div className="min-w-0 space-y-6 lg:col-span-8">
            {/* Sliding Hairline Chapter Tabs */}
            <div className="no-scrollbar max-w-full overflow-x-auto border-b border-[rgba(43,41,38,0.14)]">
              <div
                ref={tabTrackRef}
                role="tablist"
                aria-label="Safari itinerary chapters"
                className="relative inline-flex min-w-max items-center gap-6 sm:gap-8"
              >
                {tabItems.map((item) => {
                  const isActive = item.id === activeTab
                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        tabBtnRefs.current[item.id] = el
                      }}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(item.id)}
                      className={`tactile relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap pb-3.5 text-[14px] ${
                        isActive
                          ? 'font-medium text-[#262421]'
                          : 'font-light text-[#867E74] hover:text-[#262421]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {typeof item.count === 'number' ? (
                        <span
                          className={`rounded-full px-2 py-0.5 tabular-nums text-[11px] font-normal ${
                            isActive
                              ? 'bg-[#B87352]/14 text-[#9F5F41]'
                              : 'bg-[#EAE4DA] text-[#867E74]'
                          }`}
                        >
                          {item.count}
                        </span>
                      ) : null}
                    </button>
                  )
                })}

                <span
                  aria-hidden="true"
                  style={{
                    transform: `translateX(${indicator.left}px)`,
                    width: `${indicator.width}px`,
                    opacity: indicator.ready ? 1 : 0,
                    transition:
                      'transform 240ms var(--ease-in-out), width 240ms var(--ease-in-out), opacity 160ms ease',
                  }}
                  className="pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-[#B87352]"
                />
              </div>
            </div>

            {/* Chapter 1: Day-by-Day Route */}
            {activeTab === 'itinerary' ? (
              <div className="space-y-6">
                <SafariRouteMap
                  trip={trip}
                  parks={catalogue.parks.length > 0 ? catalogue.parks : parks}
                  onJumpToDay={handleJumpToDay}
                />

                {trip.highlights.length > 0 ? (
                  <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 sm:p-6">
                    <h2 className="font-editorial text-[24px] font-light text-[#262421]">
                      Safari Highlights
                    </h2>
                    <ul className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
                      {trip.highlights.map((h) => (
                        <li
                          key={h}
                          className="flex items-start gap-2.5 text-[13.5px] font-light leading-relaxed text-[#5E5850]"
                        >
                          <Check size={14} className="mt-1 shrink-0 text-[#B87352]" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {trip.route.length === 0 ? (
                  <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-6 text-[14px] font-light leading-relaxed text-[#5E5850]">
                    This private route is sequenced day by day with our Nashivai desk once flight times and preferred camps are confirmed.
                  </div>
                ) : (
                  <ol className="relative space-y-4 border-l-[1.5px] border-[#B87352]/40 pl-7 sm:pl-9">
                    {trip.route.map(([dayTitle, paragraphs], idx) => {
                      const meta = trip.dayMeta?.[idx]
                      const cleanedParagraphs = paragraphs.filter((p) => {
                        const lower = p.trim().toLowerCase()
                        if (meta?.stay && lower.startsWith('accommodation:')) return false
                        if (meta?.meals && lower.startsWith('meals:')) return false
                        return true
                      })

                      const isHighlighted = highlightedDay === idx

                      return (
                        <li
                          key={`${dayTitle}-${idx}`}
                          id={`day-${idx + 1}`}
                          className="relative scroll-mt-28"
                        >
                          <span
                            aria-hidden="true"
                            className="absolute top-5 -left-[41px] flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#F4F1EC] bg-[#B87352] tabular-nums text-[11px] font-medium text-white sm:-left-[49px] sm:h-8 sm:w-8"
                          >
                            {String(idx + 1).padStart(2, '0')}
                          </span>

                          <article
                            className={`rounded-[4px] border bg-[#FCFBF8] p-5 transition-colors duration-300 sm:p-6 ${
                              isHighlighted
                                ? 'border-[#B87352] ring-2 ring-[#B87352]/40'
                                : 'border-[rgba(43,41,38,0.12)]'
                            }`}
                          >
                            <div className="tabular-nums text-[11.5px] font-medium tracking-[0.04em] text-[#9F5F41]">
                              Day {String(idx + 1).padStart(2, '0')}
                            </div>
                            <h3 className="mt-1 font-editorial text-[24px] font-normal leading-snug text-[#262421] sm:text-[26px]">
                              {dayTitle.replace(/^Day\s+\d+\s*[:–-]?\s*/i, '')}
                            </h3>

                            <div className="mt-3 space-y-3 text-[14px] font-light leading-[1.72] text-[#5E5850]">
                              {cleanedParagraphs.map((para, pIdx) => (
                                <p key={pIdx}>{para}</p>
                              ))}
                            </div>

                            {meta && (meta.stay || meta.meals || meta.trek) ? (
                              <div className="mt-4 flex flex-wrap gap-2 border-t border-[rgba(43,41,38,0.1)] pt-3.5">
                                {meta.stay ? (
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-3 py-1 text-[12px] font-light text-[#262421]">
                                    <Bed size={13} className="shrink-0 text-[#B87352]" />
                                    <span>{meta.stay}</span>
                                  </span>
                                ) : null}
                                {meta.meals ? (
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-3 py-1 text-[12px] font-light text-[#5E5850]">
                                    <ForkKnife size={13} className="shrink-0 text-[#B87352]" />
                                    <span>{meta.meals}</span>
                                  </span>
                                ) : null}
                                {meta.trek ? (
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B87352]/25 bg-[#B87352]/8 px-3 py-1 tabular-nums text-[12px] font-light text-[#9F5F41]">
                                    <Mountains size={13} className="shrink-0 text-[#B87352]" />
                                    <span>{meta.trek}</span>
                                  </span>
                                ) : null}
                              </div>
                            ) : null}
                          </article>
                        </li>
                      )
                    })}
                  </ol>
                )}
              </div>
            ) : null}

            {/* Chapter 2: Inclusions */}
            {activeTab === 'inclusions' ? (
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-6">
                  <h2 className="font-editorial text-[26px] font-light text-[#262421]">
                    Included
                  </h2>
                  <ul className="mt-4 space-y-2.5 border-t border-[rgba(43,41,38,0.1)] pt-4 text-[13.5px] font-light leading-relaxed text-[#5E5850]">
                    {(trip.includes || []).map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check size={15} className="mt-0.5 shrink-0 text-[#6B7A5E]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-6">
                  <h2 className="font-editorial text-[26px] font-light text-[#262421]">
                    Excluded
                  </h2>
                  <ul className="mt-4 space-y-2.5 border-t border-[rgba(43,41,38,0.1)] pt-4 text-[13.5px] font-light leading-relaxed text-[#5E5850]">
                    {(trip.excludes || []).map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <X size={15} className="mt-0.5 shrink-0 text-[#867E74]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}

            {/* Chapter 3: Lodging & Camps */}
            {activeTab === 'lodging' ? (
              <div className="space-y-5">
                {hasStayTable && trip.stayTable ? (
                  <div className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
                    <div className="border-b border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] px-5 py-3.5">
                      <h2 className="font-editorial text-[24px] font-light text-[#262421]">
                        Selected Camps &amp; Lodges
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[480px] border-collapse text-left text-[13.5px]">
                        <thead>
                          <tr className="border-b border-[rgba(43,41,38,0.12)] text-[12px] text-[#867E74]">
                            {trip.stayTable.headers.map((header) => (
                              <th key={header} className="px-5 py-3 font-normal">
                                {header}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgba(43,41,38,0.08)]">
                          {trip.stayTable.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-[#F4F1EC]/60">
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-5 py-3 text-[13px] ${
                                    cIdx === 0
                                      ? 'tabular-nums font-medium text-[#262421]'
                                      : 'font-light text-[#5E5850]'
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : null}

                {hasLodgingList ? (
                  <div className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
                    <div className="border-b border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] px-5 py-3.5">
                      <h2 className="font-editorial text-[24px] font-light text-[#262421]">
                        Overnight Stays Along This Route
                      </h2>
                    </div>
                    <ul className="divide-y divide-[rgba(43,41,38,0.09)]">
                      {trip.lodging.map((entry, idx) => {
                        if (Array.isArray(entry)) {
                          const colA = entry[0] ? String(entry[0]) : ''
                          const colB = entry[1] ? String(entry[1]) : ''
                          const colC = entry[2] ? String(entry[2]) : ''
                          return (
                            <li
                              key={idx}
                              className="flex flex-wrap items-baseline justify-between gap-3 px-5 py-3.5 text-[13.5px]"
                            >
                              <div className="flex flex-wrap items-baseline gap-2.5">
                                {colA ? (
                                  <span className="rounded-full bg-[#EAE4DA] px-2.5 py-0.5 tabular-nums text-[11.5px] font-normal text-[#9F5F41]">
                                    {colA}
                                  </span>
                                ) : null}
                                <span className="font-normal text-[#262421]">
                                  {colB || colA}
                                </span>
                              </div>
                              {colC ? (
                                <span className="text-[12.5px] font-light text-[#867E74]">
                                  {colC}
                                </span>
                              ) : null}
                            </li>
                          )
                        }
                        return (
                          <li
                            key={idx}
                            className="flex items-center gap-2.5 px-5 py-3.5 text-[13.5px] font-light text-[#262421]"
                          >
                            <Bed size={15} className="shrink-0 text-[#B87352]" />
                            <span>{String(entry)}</span>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ) : null}

                {!hasStayTable && !hasLodgingList ? (
                  <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-6 text-[14px] font-light leading-relaxed text-[#5E5850]">
                    Camps and lodges are matched to your travel dates and preferred style, from seasonal canvas tented camps to quiet timber lodges. Ask our Nashivai desk for live room availability.
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Chapter 4: Rates & Logistics */}
            {activeTab === 'logistics' ? (
              <div className="space-y-5">
                {trip.rates && trip.rates.rows.length > 0 ? (
                  <div className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
                    <div className="border-b border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] px-5 py-3.5">
                      <h2 className="font-editorial text-[24px] font-light text-[#262421]">
                        Seasonal &amp; Group Rates
                      </h2>
                      {trip.rateIntro ? (
                        <p className="mt-1 text-[12.5px] font-light leading-relaxed text-[#5E5850]">
                          {trip.rateIntro}
                        </p>
                      ) : null}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[440px] border-collapse text-left text-[13.5px]">
                        <thead>
                          <tr className="border-b border-[rgba(43,41,38,0.12)] text-[12px] text-[#867E74]">
                            {trip.rates.headers.map((header) => (
                              <th key={header} className="px-5 py-3 font-normal">
                                {header}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgba(43,41,38,0.08)]">
                          {trip.rates.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-[#F4F1EC]/60">
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-5 py-3 tabular-nums text-[13.5px] ${
                                    cell.includes('$')
                                      ? 'font-medium text-[#262421]'
                                      : cIdx === 0
                                        ? 'font-normal text-[#262421]'
                                        : 'font-light text-[#5E5850]'
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-6 text-[14px] font-light leading-relaxed text-[#5E5850]">
                    Tariffs for this route depend on camp availability, internal flights, and park permits. Request a tailored line-item quote from Nashivai.
                  </div>
                )}

                {hasLogistics ? (
                  <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-6">
                    <h3 className="font-editorial text-[24px] font-light text-[#262421]">
                      Logistics &amp; Field Access
                    </h3>
                    <div className="mt-4 space-y-3">
                      {trip.logistics.map((entry, idx) =>
                        typeof entry === 'string' ? (
                          <p
                            key={idx}
                            className="flex items-start gap-2.5 text-[13.5px] font-light leading-[1.7] text-[#5E5850]"
                          >
                            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#B87352]" />
                            <span>{entry}</span>
                          </p>
                        ) : (
                          <div
                            key={idx}
                            className="rounded-[3px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] p-4"
                          >
                            {entry.title ? (
                              <h4 className="text-[13px] font-medium text-[#262421]">
                                {entry.title}
                              </h4>
                            ) : null}
                            <p className="mt-1 text-[13.5px] font-light leading-[1.68] text-[#5E5850]">
                              {entry.body}
                            </p>
                          </div>
                        ),
                      )}
                    </div>
                  </div>
                ) : null}

                {normalizedTipping.length > 0 ? (
                  <div className="flex items-start gap-3.5 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-6">
                    <Info size={18} className="mt-0.5 shrink-0 text-[#B87352]" />
                    <div className="min-w-0">
                      <h3 className="font-editorial text-[22px] font-light text-[#262421]">
                        Guiding &amp; Camp Crew Tipping
                      </h3>
                      {normalizedTipping.length === 1 ? (
                        <p className="mt-1.5 text-[13.5px] font-light leading-[1.7] text-[#5E5850]">
                          {normalizedTipping[0]}
                        </p>
                      ) : (
                        <ul className="mt-2 space-y-1.5 text-[13.5px] font-light leading-[1.7] text-[#5E5850]">
                          {normalizedTipping.map((line, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#B87352]" />
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                ) : null}

                {hasNotes ? (
                  <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-6">
                    <h3 className="font-editorial text-[22px] font-light text-[#262421]">
                      Practical Field Notes
                    </h3>
                    <ul className="mt-3 space-y-2 text-[13.5px] font-light leading-relaxed text-[#5E5850]">
                      {trip.notes.map((note, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#B87352]" />
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Right Sticky Sidebar: Private Group Rate Estimator */}
          <aside className="min-w-0 lg:sticky lg:top-24 lg:col-span-4">
            <div className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8]">
              {/* Deep Acacia Dusk Header */}
              <div className="bg-[#1D1C19] px-6 py-5 text-[#F4F1EC]">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-light tracking-[0.03em] text-[#C8C1B6]">
                    Private Group Estimator
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/8 px-2.5 py-0.5 tabular-nums text-[11px] font-normal text-[#E3A98A]">
                    {trip.id}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-editorial tabular-nums text-[36px] font-light leading-none text-[#FCFBF8]">
                    {estimate.perPerson !== null ? formatUsd(estimate.perPerson) : 'Tailor-made'}
                  </span>
                  {estimate.perPerson !== null ? (
                    <span className="text-[12.5px] font-light text-[#C8C1B6]">per traveller</span>
                  ) : null}
                </div>

                <p className="mt-1.5 text-[12px] font-light text-[#A8A095]">
                  {formatDaysLabel(trip.days)} · Private 4x4 cruiser &amp; dedicated guide
                </p>
              </div>

              {/* 2 / 4 / 6 Travellers Selector */}
              <div className="border-b border-[rgba(43,41,38,0.1)] px-6 py-5">
                <div className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="inline-flex items-center gap-1.5 font-normal text-[#262421]">
                    <Users size={15} className="text-[#B87352]" />
                    <span>Travellers</span>
                  </span>
                  <span className="truncate text-[11.5px] font-light text-[#867E74]">
                    {estimate.basisLabel}
                  </span>
                </div>

                <div
                  role="group"
                  aria-label="Select traveller group size"
                  className="mt-3 grid grid-cols-3 gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA] p-1"
                >
                  {GROUP_SIZES.map((size) => {
                    const active = travellers === size
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setTravellers(size)}
                        aria-pressed={active}
                        className={`tactile whitespace-nowrap rounded-[3px] py-2 tabular-nums text-[12.5px] ${
                          active
                            ? 'bg-[#B87352] font-normal text-white'
                            : 'font-light text-[#5E5850] hover:text-[#262421]'
                        }`}
                      >
                        {size} Guests
                      </button>
                    )
                  })}
                </div>

                <div className="mt-4 space-y-2 rounded-[3px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] p-3.5 text-[12.5px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-light text-[#867E74]">Per person</span>
                    <span className="tabular-nums font-normal text-[#262421]">
                      {estimate.perPerson !== null ? formatUsd(estimate.perPerson) : 'On request'}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2 border-t border-[rgba(43,41,38,0.1)] pt-2">
                    <span className="font-light text-[#5E5850]">
                      Total ({travellers} travellers)
                    </span>
                    <span className="font-editorial tabular-nums text-[22px] font-normal leading-none text-[#262421]">
                      {estimate.total !== null ? formatUsd(estimate.total) : 'Tailor-made'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2.5 p-6">
                <Link
                  href={customizeHref}
                  className="tactile inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-5 py-3 text-[13.5px] font-normal text-white hover:bg-[#9F5F41]"
                >
                  <span>Customize this safari</span>
                  <ArrowRight size={14} />
                </Link>

                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="tactile inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-4 py-2.5 text-[13px] font-normal text-[#262421] hover:border-[#B87352] hover:bg-[#EAE4DA]"
                >
                  <WhatsappLogo size={16} className="text-[#6B7A5E]" />
                  <span>WhatsApp Nashivai</span>
                </a>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => toggleSaved(trip)}
                    className={`tactile inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] border px-3 py-2 text-[12.5px] ${
                      saved
                        ? 'border-[#B87352]/45 bg-[#B87352]/10 font-medium text-[#9F5F41]'
                        : 'border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] font-normal text-[#262421] hover:bg-[#F4F1EC]'
                    }`}
                  >
                    <Heart size={14} weight={saved ? 'fill' : 'regular'} className={saved ? 'text-[#B87352]' : ''} />
                    <span>{saved ? 'Saved' : 'Save'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCompare(trip)}
                    className={`tactile inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] border px-3 py-2 text-[12.5px] ${
                      compared
                        ? 'border-[#B87352]/45 bg-[#B87352]/10 font-medium text-[#9F5F41]'
                        : 'border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] font-normal text-[#262421] hover:bg-[#F4F1EC]'
                    }`}
                  >
                    <Scales size={14} weight={compared ? 'fill' : 'regular'} className={compared ? 'text-[#B87352]' : ''} />
                    <span>{compared ? 'Comparing' : 'Compare'}</span>
                  </button>
                </div>

                {catalogue.contact.phone ? (
                  <a
                    href={`tel:${catalogue.contact.phone.replace(/\s+/g, '')}`}
                    className="tactile inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] py-1.5 tabular-nums text-[12.5px] font-light text-[#5E5850] hover:text-[#262421]"
                  >
                    <Phone size={13} className="text-[#B87352]" />
                    <span>{catalogue.contact.phone}</span>
                  </a>
                ) : null}

                <p className="text-center text-[11.5px] font-light leading-relaxed text-[#867E74]">
                  No booking fees. Camp space confirmed directly from Nashivai within 24 hours.
                </p>
              </div>
            </div>
          </aside>
        </div>

        {/* Related Safaris */}
        {relatedTrips.length > 0 ? (
          <section className="mt-10 border-t border-[rgba(43,41,38,0.12)] pt-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-editorial text-[30px] font-light leading-tight text-[#262421] sm:text-[36px]">
                  Related Safaris in {countryName}
                </h2>
              </div>
              <Link
                href={`/safaris?country=${encodeURIComponent(trip.country)}`}
                className="tactile inline-flex items-center gap-1.5 whitespace-nowrap text-[13.5px] font-normal text-[#B87352] hover:text-[#9F5F41]"
              >
                <span>All {countryName} safaris</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedTrips.slice(0, 3).map((rel) => (
                <TripCard key={rel.id} trip={rel} variant="editorial" showCompare />
              ))}
            </div>
          </section>
        ) : null}
      </div>

      {/* Contextual Sticky Mobile CTA Bar (<lg) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[rgba(43,41,38,0.14)] bg-[#FCFBF8]/96 px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-light text-[#867E74]">From per person</div>
            <div className="font-editorial tabular-nums text-[24px] font-normal leading-tight text-[#262421]">
              {estimate.perPerson !== null ? formatUsd(estimate.perPerson) : 'Tailor-made'}
            </div>
          </div>
          <Link
            href={customizeHref}
            className="tactile inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#B87352] px-4 py-2.5 text-[13px] font-normal text-white hover:bg-[#9F5F41]"
          >
            <span>Customize this safari</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </div>
  )
}
