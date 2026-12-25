'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  ArrowCounterClockwise,
  ArrowRight,
  CalendarBlank,
  CaretDown,
  CaretUp,
  Eye,
  Heart,
  ListBullets,
  MagnifyingGlass,
  Scales,
  SlidersHorizontal,
  SquaresFour,
  X,
} from '@phosphor-icons/react'
import {
  getCountryFlagSrc,
  getCountryName,
  sortCountriesByPriority,
} from '@/lib/africanCountries'
import { assetPath, formatUsd, getStyleShort } from '@/lib/format'
import type { Trip } from '@/lib/types'
import { CustomSelect } from './CustomSelect'
import { TripCard } from './TripCard'
import { useWorkspace } from './WorkspaceContext'

type ViewMode = 'grid' | 'ledger'
type DurationBand = 'any' | 'short' | 'medium' | 'long'
type BudgetBand = 'any' | 'under2000' | 'mid' | 'luxury'
type SortKey = 'recommended' | 'lowest' | 'highest' | 'shortest' | 'longest'

const DURATION_OPTIONS: { id: DurationBand; label: string }[] = [
  { id: 'any', label: 'Any' },
  { id: 'short', label: '1-5d' },
  { id: 'medium', label: '6-8d' },
  { id: 'long', label: '9+d' },
]

const BUDGET_OPTIONS: { id: BudgetBand; label: string }[] = [
  { id: 'any', label: 'Any' },
  { id: 'under2000', label: 'Under $2,000' },
  { id: 'mid', label: '$2,000-$4,500' },
  { id: 'luxury', label: '$4,500+' },
]

export function JourneysExplorer({ trips }: { trips: Trip[] }) {
  const searchParams = useSearchParams()
  const {
    catalogue,
    openQuickPeek,
    isSaved,
    isCompared,
    toggleSaved,
    toggleCompare,
    effectiveCompareTrips,
    setCompareOpen,
  } = useWorkspace()

  const paramCountry = searchParams.get('country') || 'all'
  const paramStyle = searchParams.get('style') || 'all'
  const paramQuery = searchParams.get('q') || ''
  const paramMonth = searchParams.get('month') || ''
  const paramGroup = searchParams.get('group') || ''
  const paramPark = searchParams.get('park') || ''
  const paramMaxDays = Number(searchParams.get('maxDays') || 0)

  const orderedCountries = useMemo(
    () => sortCountriesByPriority(catalogue.countries),
    [catalogue.countries],
  )
  const countryById = useMemo(
    () => new Map(orderedCountries.map((c) => [c.id, c])),
    [orderedCountries],
  )
  const countrySlugs = useMemo(() => {
    const ids = orderedCountries.map((c) => c.id)
    for (const t of trips) {
      if (t.country && !ids.includes(t.country)) ids.push(t.country)
    }
    return ids
  }, [orderedCountries, trips])

  const [view, setView] = useState<ViewMode>('grid')
  const [query, setQuery] = useState(paramQuery)
  const [country, setCountry] = useState<string>(
    paramCountry && (paramCountry === 'all' || countrySlugs.includes(paramCountry))
      ? paramCountry
      : 'all',
  )
  const [style, setStyle] = useState<string>(paramStyle || 'all')
  const [parkSlug, setParkSlug] = useState<string>(paramPark)
  const [duration, setDuration] = useState<DurationBand>('any')
  const [budget, setBudget] = useState<BudgetBand>('any')
  const [maxDays, setMaxDays] = useState<number>(
    Number.isFinite(paramMaxDays) && paramMaxDays > 0 ? paramMaxDays : 0,
  )
  const [sortBy, setSortBy] = useState<SortKey>('recommended')
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  useEffect(() => {
    setCountry(
      paramCountry && (paramCountry === 'all' || countrySlugs.includes(paramCountry))
        ? paramCountry
        : 'all',
    )
    setStyle(paramStyle || 'all')
    setQuery(paramQuery)
    setParkSlug(paramPark)
    setMaxDays(Number.isFinite(paramMaxDays) && paramMaxDays > 0 ? paramMaxDays : 0)
  }, [paramCountry, paramStyle, paramQuery, paramPark, paramMaxDays, countrySlugs])

  const matchedPark = useMemo(() => {
    if (!parkSlug) return null
    const lower = parkSlug.toLowerCase()
    return (
      catalogue.parks.find(
        (p) => p.id.toLowerCase() === lower || p.name.toLowerCase() === lower,
      ) || null
    )
  }, [catalogue.parks, parkSlug])

  const availableStyles = useMemo(() => {
    const set = new Set<string>()
    trips.forEach((t) => {
      if (t.style) set.add(t.style)
    })
    return Array.from(set).sort()
  }, [trips])

  const countryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: trips.length }
    trips.forEach((t) => {
      counts[t.country] = (counts[t.country] || 0) + 1
    })
    return counts
  }, [trips])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const parkLower = parkSlug.trim().toLowerCase()
    const parkLinked = new Set((matchedPark?.linkedTrips || []).map((id) => id.toUpperCase()))

    const list = trips.filter((t) => {
      if (country !== 'all' && t.country !== country) return false
      if (style !== 'all' && t.style !== style) return false
      if (maxDays > 0 && t.days > maxDays) return false
      if (duration === 'short' && t.days > 5) return false
      if (duration === 'medium' && (t.days < 6 || t.days > 8)) return false
      if (duration === 'long' && t.days < 9) return false
      if (budget === 'under2000' && (t.fromPrice === null || t.fromPrice >= 2000)) return false
      if (
        budget === 'mid' &&
        (t.fromPrice === null || t.fromPrice < 2000 || t.fromPrice > 4500)
      ) {
        return false
      }
      if (budget === 'luxury' && (t.fromPrice === null || t.fromPrice < 4500)) return false

      if (parkLower) {
        const directMatch = parkLinked.has(t.id.toUpperCase())
        const parkName = (matchedPark?.name || parkLower).toLowerCase()
        const hay = `${t.title} ${t.stops.join(' ')} ${t.intro}`.toLowerCase()
        if (!directMatch && !hay.includes(parkName) && !hay.includes(parkLower)) return false
      }

      if (q) {
        const hay =
          `${t.id} ${t.title} ${t.country} ${getCountryName(t.country)} ${t.style} ${t.type} ${t.stops.join(' ')} ${t.intro}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const sorted = [...list]
    if (sortBy === 'shortest') return sorted.sort((a, b) => a.days - b.days)
    if (sortBy === 'longest') return sorted.sort((a, b) => b.days - a.days)
    if (sortBy === 'lowest') {
      return sorted.sort(
        (a, b) => (a.fromPrice ?? Number.MAX_SAFE_INTEGER) - (b.fromPrice ?? Number.MAX_SAFE_INTEGER),
      )
    }
    if (sortBy === 'highest') {
      return sorted.sort((a, b) => (b.fromPrice ?? 0) - (a.fromPrice ?? 0))
    }
    return sorted
  }, [trips, query, country, style, parkSlug, matchedPark, duration, budget, maxDays, sortBy])

  const activeFilterCount =
    (country !== 'all' ? 1 : 0) +
    (style !== 'all' ? 1 : 0) +
    (duration !== 'any' ? 1 : 0) +
    (budget !== 'any' ? 1 : 0) +
    (query.trim() !== '' ? 1 : 0) +
    (parkSlug !== '' ? 1 : 0) +
    (maxDays > 0 ? 1 : 0)

  const resetFilters = () => {
    setQuery('')
    setCountry('all')
    setStyle('all')
    setParkSlug('')
    setDuration('any')
    setBudget('any')
    setMaxDays(0)
    setSortBy('recommended')
  }

  const headerTitle =
    country !== 'all' ? `${getCountryName(country)} Safaris` : 'All Safaris'
  const headerFlagSrc =
    country !== 'all' ? getCountryFlagSrc(country, countryById.get(country)?.flag) : null

  const sidebarScrollRef = useRef<HTMLDivElement | null>(null)
  const [sidebarCanUp, setSidebarCanUp] = useState(false)
  const [sidebarCanDown, setSidebarCanDown] = useState(false)

  const syncSidebarScroll = useCallback(() => {
    const el = sidebarScrollRef.current
    if (!el) return
    setSidebarCanUp(el.scrollTop > 4)
    setSidebarCanDown(el.scrollTop + el.clientHeight < el.scrollHeight - 4)
  }, [])

  useEffect(() => {
    syncSidebarScroll()
    const el = sidebarScrollRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(syncSidebarScroll)
    ro.observe(el)
    window.addEventListener('resize', syncSidebarScroll)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', syncSidebarScroll)
    }
  }, [syncSidebarScroll, effectiveCompareTrips.length, availableStyles.length])

  const scrollSidebarBy = (delta: number) => {
    sidebarScrollRef.current?.scrollBy({ top: delta, behavior: 'smooth' })
  }

  return (
    <div className="min-h-dvh bg-[#F4F1EC] pb-14 text-[#262421]">
      {/* Compact Single-Row Top Header Bar */}
      <section className="border-b border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
        <div className="mx-auto max-w-[1400px] px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-baseline gap-3">
              <h1 className="inline-flex items-center gap-2.5 font-editorial text-[28px] font-light leading-none text-[#262421] sm:text-[34px]">
                {headerFlagSrc ? (
                  <img
                    src={headerFlagSrc}
                    alt=""
                    className="h-4 w-6 shrink-0 rounded-[2px] border border-black/15 object-cover"
                  />
                ) : null}
                <span>{headerTitle}</span>
              </h1>
              <span className="tabular-nums text-[13px] font-light text-[#867E74]">
                {filtered.length} of {trips.length} {trips.length === 1 ? 'safari' : 'safaris'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Grid / Ledger View Switcher */}
              <div
                role="group"
                aria-label="Choose safaris view mode"
                className="inline-flex rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setView('grid')}
                  aria-pressed={view === 'grid'}
                  className={`tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] px-3 py-1.5 text-[12.5px] ${
                    view === 'grid'
                      ? 'bg-[#B87352] font-normal text-white'
                      : 'font-light text-[#5E5850] hover:text-[#262421]'
                  }`}
                >
                  <SquaresFour size={14} weight={view === 'grid' ? 'fill' : 'regular'} />
                  <span>Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setView('ledger')}
                  aria-pressed={view === 'ledger'}
                  className={`tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] px-3 py-1.5 text-[12.5px] ${
                    view === 'ledger'
                      ? 'bg-[#B87352] font-normal text-white'
                      : 'font-light text-[#5E5850] hover:text-[#262421]'
                  }`}
                >
                  <ListBullets size={14} />
                  <span>Ledger</span>
                </button>
              </div>

              {/* Sort Dropdown */}
              <CustomSelect
                ariaLabel="Sort safaris"
                value={sortBy}
                onChange={(val) => setSortBy(val as SortKey)}
                className="w-[168px]"
                options={[
                  { value: 'recommended', label: 'Curated order' },
                  { value: 'lowest', label: 'Rate: low to high' },
                  { value: 'highest', label: 'Rate: high to low' },
                  { value: 'shortest', label: 'Shortest first' },
                  { value: 'longest', label: 'Longest first' },
                ]}
              />
            </div>
          </div>

          {paramMonth || paramGroup ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {paramMonth ? (
                <div className="inline-flex flex-wrap items-center gap-2 rounded-[3px] border border-[#B87352]/25 bg-[#F4F1EC] px-3 py-1.5 text-[12.5px] font-light text-[#5E5850]">
                  <CalendarBlank size={14} className="shrink-0 text-[#B87352]" />
                  <span>Target travel month: {paramMonth}</span>
                  <Link
                    href={`/plan?month=${encodeURIComponent(paramMonth)}${country !== 'all' ? `&country=${encodeURIComponent(country)}` : ''}${paramGroup ? `&group=${encodeURIComponent(paramGroup)}` : ''}`}
                    className="whitespace-nowrap font-normal text-[#B87352] underline underline-offset-4 hover:text-[#9F5F41]"
                  >
                    Check availability with Nashivai
                  </Link>
                </div>
              ) : null}
              {paramGroup ? (
                <div className="inline-flex flex-wrap items-center gap-2 rounded-[3px] border border-[#B87352]/25 bg-[#F4F1EC] px-3 py-1.5 text-[12.5px] font-light text-[#5E5850]">
                  <span>
                    Travelling as:{' '}
                    <strong className="font-medium text-[#262421]">
                      {paramGroup === 'Private Photographic Group' ? 'Small group (6+)' : paramGroup}
                    </strong>
                  </span>
                  <Link
                    href={`/plan?group=${encodeURIComponent(paramGroup)}${country !== 'all' ? `&country=${encodeURIComponent(country)}` : ''}${style !== 'all' ? `&style=${encodeURIComponent(style)}` : ''}`}
                    className="whitespace-nowrap font-normal text-[#B87352] underline underline-offset-4 hover:text-[#9F5F41]"
                  >
                    Tailor for this party
                  </Link>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      {/* Mobile Collapsible Filter Bar + Horizontal Country Flag Pills (<lg) */}
      <section
        aria-label="Mobile safari filters"
        className="border-b border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] lg:hidden"
      >
        <div className="mx-auto max-w-[1400px] space-y-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <MagnifyingGlass
                size={15}
                weight="light"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search park, route, or code..."
                aria-label="Search safaris"
                className="h-10 w-full rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] pr-8 pl-9 text-[13px] font-light text-[#262421] placeholder-[#867E74] outline-none focus:border-[#B87352]"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-[#867E74] hover:text-[#262421]"
                >
                  <X size={13} />
                </button>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              className={`tactile inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-3.5 text-[12.5px] ${
                mobileFiltersOpen || activeFilterCount > 0
                  ? 'border-[#B87352] bg-[#FCFBF8] font-normal text-[#262421]'
                  : 'border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] font-light text-[#5E5850]'
              }`}
            >
              <SlidersHorizontal size={14} className="text-[#B87352]" />
              <span>Filters</span>
              {activeFilterCount > 0 ? (
                <span className="rounded-full bg-[#B87352] px-1.5 py-0.5 tabular-nums text-[10px] font-medium text-white">
                  {activeFilterCount}
                </span>
              ) : null}
              <CaretDown
                size={12}
                className={`transition-transform duration-200 ${mobileFiltersOpen ? 'rotate-180' : ''}`}
              />
            </button>
          </div>

          {/* Horizontal Country Flag Pills */}
          <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setCountry('all')}
              className={`tactile inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] ${
                country === 'all'
                  ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                  : 'border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] font-light text-[#5E5850]'
              }`}
            >
              <span>All Africa</span>
              <span className={`tabular-nums text-[11px] ${country === 'all' ? 'text-white/85' : 'text-[#867E74]'}`}>
                {trips.length}
              </span>
            </button>
            {countrySlugs.filter((slug) => (countryCounts[slug] || 0) > 0).map((slug) => {
              const active = country === slug
              const flagSrc = getCountryFlagSrc(slug, countryById.get(slug)?.flag)
              return (
                <button
                  key={slug}
                  type="button"
                  onClick={() => setCountry(active ? 'all' : slug)}
                  className={`tactile inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] ${
                    active
                      ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                      : 'border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] font-light text-[#5E5850]'
                  }`}
                >
                  {flagSrc ? (
                    <img
                      src={flagSrc}
                      alt=""
                      className="h-3 w-4 shrink-0 rounded-[2px] border border-black/15 object-cover"
                    />
                  ) : null}
                  <span>{getCountryName(slug)}</span>
                  <span className={`tabular-nums text-[11px] ${active ? 'text-white/85' : 'text-[#867E74]'}`}>
                    {countryCounts[slug]}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Smooth Interruptible Mobile Filter Panel */}
          <div className="accordion-content" data-open={mobileFiltersOpen}>
            <div className="accordion-inner">
              <div className="space-y-4 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4">
                <div>
                  <p className="text-[11.5px] font-medium tracking-[0.03em] text-[#867E74]">
                    Safari style
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setStyle('all')}
                      className={`tactile whitespace-nowrap rounded-full border px-3 py-1 text-[12px] ${
                        style === 'all'
                          ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                          : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] font-light text-[#5E5850]'
                      }`}
                    >
                      All styles
                    </button>
                    {availableStyles.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStyle(style === s ? 'all' : s)}
                        className={`tactile whitespace-nowrap rounded-full border px-3 py-1 text-[12px] ${
                          style === s
                            ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                            : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] font-light text-[#5E5850]'
                        }`}
                      >
                        {getStyleShort(s)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[11.5px] font-medium tracking-[0.03em] text-[#867E74]">
                    Duration
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {DURATION_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDuration(opt.id)}
                        className={`tactile whitespace-nowrap rounded-full border px-3 py-1 tabular-nums text-[12px] ${
                          duration === opt.id
                            ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                            : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] font-light text-[#5E5850]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[11.5px] font-medium tracking-[0.03em] text-[#867E74]">
                    Budget per person
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {BUDGET_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBudget(opt.id)}
                        className={`tactile whitespace-nowrap rounded-full border px-3 py-1 tabular-nums text-[12px] ${
                          budget === opt.id
                            ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                            : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] font-light text-[#5E5850]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {activeFilterCount > 0 ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 py-1.5 text-[12px] font-normal text-[#262421] hover:bg-[#EAE4DA]"
                  >
                    <ArrowCounterClockwise size={13} />
                    <span>Reset filters</span>
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Desktop 2-Column Body: Sticky Filter Sidebar + Results */}
      <section className="mx-auto max-w-[1400px] px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        <div className="lg:grid lg:grid-cols-[268px_minmax(0,1fr)] lg:items-start lg:gap-8">
          {/* Left Sticky Filter Sidebar (Scrollable with hidden scrollbar & directional arrows) */}
          <aside
            aria-label="Safari filters"
            className="hidden min-w-0 lg:sticky lg:top-24 lg:flex lg:max-h-[calc(100dvh-112px)] lg:flex-col"
          >
            <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
              {/* Fixed Sidebar Header + Directional Scroll Controls */}
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[rgba(43,41,38,0.1)] px-5 py-3.5">
                <h2 className="font-editorial text-[22px] font-normal leading-none text-[#262421]">
                  Refine Safaris
                </h2>
                <div className="flex items-center gap-1">
                  {activeFilterCount > 0 ? (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="tactile inline-flex items-center gap-1 whitespace-nowrap rounded-[3px] px-2 py-1 text-[11.5px] font-normal text-[#B87352] hover:bg-[#F4F1EC] hover:text-[#9F5F41]"
                    >
                      <ArrowCounterClockwise size={12} />
                      <span>Reset</span>
                    </button>
                  ) : null}
                  {(sidebarCanUp || sidebarCanDown) && (
                    <div className="inline-flex items-center gap-0.5 rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] p-0.5">
                      <button
                        type="button"
                        onClick={() => scrollSidebarBy(-180)}
                        disabled={!sidebarCanUp}
                        aria-label="Scroll filters up"
                        className="tactile flex h-6 w-6 items-center justify-center rounded-[2px] text-[#262421] hover:bg-[#EAE4DA] disabled:opacity-30"
                      >
                        <CaretUp size={13} weight="bold" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollSidebarBy(180)}
                        disabled={!sidebarCanDown}
                        aria-label="Scroll filters down"
                        className="tactile flex h-6 w-6 items-center justify-center rounded-[2px] text-[#262421] hover:bg-[#EAE4DA] disabled:opacity-30"
                      >
                        <CaretDown size={13} weight="bold" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Scrollable Filter Body (scrollbar hidden) */}
              <div
                ref={sidebarScrollRef}
                onScroll={syncSidebarScroll}
                className="no-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4"
              >
              {/* Search */}
              <div>
                <label
                  htmlFor="explorer-search"
                  className="mb-1.5 block text-[11.5px] font-medium tracking-[0.03em] text-[#867E74]"
                >
                  Search
                </label>
                <div className="relative">
                  <MagnifyingGlass
                    size={14}
                    weight="light"
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
                  />
                  <input
                    id="explorer-search"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Serengeti, gorilla, T22..."
                    className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] pr-8 pl-8 text-[12.5px] font-light text-[#262421] placeholder-[#867E74] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
                  />
                  {query ? (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear search"
                      className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[#867E74] hover:text-[#262421]"
                    >
                      <X size={12} />
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Countries with Flags + Live Counts */}
              <div>
                <p className="mb-2 text-[11.5px] font-medium tracking-[0.03em] text-[#867E74]">
                  Countries
                </p>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setCountry('all')}
                    className={`tactile flex w-full items-center justify-between whitespace-nowrap rounded-[3px] border px-3 py-2 text-[12.5px] ${
                      country === 'all'
                        ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                        : 'border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.24)] hover:bg-[#EAE4DA] hover:text-[#262421]'
                    }`}
                  >
                    <span>All Africa</span>
                    <span className="tabular-nums opacity-85">{trips.length}</span>
                  </button>

                  {countrySlugs.filter((slug) => (countryCounts[slug] || 0) > 0).map((slug) => {
                    const active = country === slug
                    const flagSrc = getCountryFlagSrc(slug, countryById.get(slug)?.flag)
                    return (
                      <button
                        key={slug}
                        type="button"
                        onClick={() => setCountry(active ? 'all' : slug)}
                        className={`tactile flex w-full items-center justify-between whitespace-nowrap rounded-[3px] border px-3 py-2 text-[12.5px] ${
                          active
                            ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                            : 'border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.24)] hover:bg-[#EAE4DA] hover:text-[#262421]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          {flagSrc ? (
                            <img
                              src={flagSrc}
                              alt=""
                              className="h-3.5 w-5 shrink-0 rounded-[2px] border border-black/15 object-cover"
                            />
                          ) : null}
                          <span className="truncate">{getCountryName(slug)}</span>
                        </span>
                        <span className="tabular-nums opacity-85">{countryCounts[slug]}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Safari Style Chips */}
              <div>
                <p className="mb-2 text-[11.5px] font-medium tracking-[0.03em] text-[#867E74]">
                  Safari style
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {availableStyles.map((s) => {
                    const active = style === s
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStyle(active ? 'all' : s)}
                        className={`tactile whitespace-nowrap rounded-full border px-2.5 py-1 text-[11.5px] ${
                          active
                            ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                            : 'border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.26)] hover:bg-[#EAE4DA] hover:text-[#262421]'
                        }`}
                      >
                        {getStyleShort(s)}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Duration Pills */}
              <div>
                <p className="mb-2 text-[11.5px] font-medium tracking-[0.03em] text-[#867E74]">
                  Duration
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {DURATION_OPTIONS.map((opt) => {
                    const active = duration === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDuration(opt.id)}
                        className={`tactile whitespace-nowrap rounded-full border px-3 py-1.5 tabular-nums text-[12px] ${
                          active
                            ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                            : 'border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.26)] hover:bg-[#EAE4DA] hover:text-[#262421]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Budget Pills */}
              <div>
                <p className="mb-2 text-[11.5px] font-medium tracking-[0.03em] text-[#867E74]">
                  Budget per person
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {BUDGET_OPTIONS.map((opt) => {
                    const active = budget === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBudget(opt.id)}
                        className={`tactile whitespace-nowrap rounded-full border px-2.5 py-1.5 tabular-nums text-[11.5px] ${
                          active
                            ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                            : 'border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.26)] hover:bg-[#EAE4DA] hover:text-[#262421]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              </div>
              </div>

              {/* Bottom Scroll Direction Cue when more filters lie below */}
              {sidebarCanDown ? (
                <button
                  type="button"
                  onClick={() => scrollSidebarBy(190)}
                  className="tactile flex shrink-0 items-center justify-center gap-1.5 border-t border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/90 py-2 text-[11.5px] font-normal text-[#5E5850] hover:bg-[#EAE4DA] hover:text-[#262421]"
                >
                  <span>More filters</span>
                  <CaretDown size={12} weight="bold" className="text-[#B87352]" />
                </button>
              ) : sidebarCanUp ? (
                <button
                  type="button"
                  onClick={() => scrollSidebarBy(-400)}
                  className="tactile flex shrink-0 items-center justify-center gap-1.5 border-t border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/90 py-2 text-[11.5px] font-normal text-[#5E5850] hover:bg-[#EAE4DA] hover:text-[#262421]"
                >
                  <CaretUp size={12} weight="bold" className="text-[#B87352]" />
                  <span>Back to top</span>
                </button>
              ) : null}
            </div>

            {/* Subtle Quick Compare Prompt */}
            {effectiveCompareTrips.length >= 2 ? (
              <div className="mt-4 rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#EAE4DA] p-4">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#262421]">
                    <Scales size={14} className="text-[#B87352]" />
                    <span>Ready to compare</span>
                  </span>
                  <span className="tabular-nums text-[#5E5850]">
                    {effectiveCompareTrips.length} routes
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {effectiveCompareTrips.slice(0, 3).map((t) => (
                    <span
                      key={t.id}
                      className="rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-2 py-0.5 tabular-nums text-[11px] text-[#5E5850]"
                    >
                      {t.id}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setCompareOpen(true)}
                  className="tactile mt-3 inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#1D1C19] px-3 py-2 text-[12px] font-normal text-[#FCFBF8] hover:bg-[#2E2C28]"
                >
                  <Scales size={13} />
                  <span>Compare side by side</span>
                </button>
              </div>
            ) : null}
          </aside>

          {/* Main Results Column */}
          <div className="min-w-0">
            {/* Active Filter Chips */}
            {activeFilterCount > 0 ? (
              <div className="mb-5 flex flex-wrap items-center gap-1.5">
                {country !== 'all' ? (
                  <button
                    type="button"
                    onClick={() => setCountry('all')}
                    className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#B87352]/35 bg-[#FCFBF8] px-3 py-1 text-[12px] font-normal text-[#262421] hover:border-[#B87352]"
                  >
                    <span>{getCountryName(country)}</span>
                    <X size={11} className="text-[#B87352]" />
                  </button>
                ) : null}
                {parkSlug ? (
                  <button
                    type="button"
                    onClick={() => setParkSlug('')}
                    className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#B87352]/35 bg-[#FCFBF8] px-3 py-1 text-[12px] font-normal text-[#262421] hover:border-[#B87352]"
                  >
                    <span>Reserve: {matchedPark?.name || parkSlug}</span>
                    <X size={11} className="text-[#B87352]" />
                  </button>
                ) : null}
                {style !== 'all' ? (
                  <button
                    type="button"
                    onClick={() => setStyle('all')}
                    className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#B87352]/35 bg-[#FCFBF8] px-3 py-1 text-[12px] font-normal text-[#262421] hover:border-[#B87352]"
                  >
                    <span>{getStyleShort(style)}</span>
                    <X size={11} className="text-[#B87352]" />
                  </button>
                ) : null}
                {duration !== 'any' ? (
                  <button
                    type="button"
                    onClick={() => setDuration('any')}
                    className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#B87352]/35 bg-[#FCFBF8] px-3 py-1 tabular-nums text-[12px] font-normal text-[#262421] hover:border-[#B87352]"
                  >
                    <span>{DURATION_OPTIONS.find((d) => d.id === duration)?.label}</span>
                    <X size={11} className="text-[#B87352]" />
                  </button>
                ) : null}
                {budget !== 'any' ? (
                  <button
                    type="button"
                    onClick={() => setBudget('any')}
                    className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#B87352]/35 bg-[#FCFBF8] px-3 py-1 tabular-nums text-[12px] font-normal text-[#262421] hover:border-[#B87352]"
                  >
                    <span>{BUDGET_OPTIONS.find((b) => b.id === budget)?.label}</span>
                    <X size={11} className="text-[#B87352]" />
                  </button>
                ) : null}
                {maxDays > 0 ? (
                  <button
                    type="button"
                    onClick={() => setMaxDays(0)}
                    className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#B87352]/35 bg-[#FCFBF8] px-3 py-1 tabular-nums text-[12px] font-normal text-[#262421] hover:border-[#B87352]"
                  >
                    <span>Up to {maxDays}d</span>
                    <X size={11} className="text-[#B87352]" />
                  </button>
                ) : null}
                {query.trim() ? (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#B87352]/35 bg-[#FCFBF8] px-3 py-1 text-[12px] font-normal text-[#262421] hover:border-[#B87352]"
                  >
                    <span>&ldquo;{query.trim()}&rdquo;</span>
                    <X size={11} className="text-[#B87352]" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={resetFilters}
                  className="tactile whitespace-nowrap px-2 py-1 text-[12px] font-normal text-[#B87352] hover:text-[#9F5F41]"
                >
                  Clear all
                </button>
              </div>
            ) : null}

            {filtered.length === 0 ? (
              <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-6 py-16 text-center">
                <h2 className="font-editorial text-[32px] font-light text-[#262421]">
                  No safaris match those filters
                </h2>
                <p className="mx-auto mt-2 max-w-[44ch] text-[14px] font-light leading-relaxed text-[#5E5850]">
                  Try broadening your duration or budget, switching destination, or speak with our Nashivai specialists to shape a private circuit from scratch.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-4 py-2.5 text-[13px] font-normal text-[#262421] hover:bg-[#EAE4DA]"
                  >
                    <ArrowCounterClockwise size={14} />
                    <span>Reset filters</span>
                  </button>
                  <Link
                    href="/plan?new=1"
                    className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13px] font-normal text-white hover:bg-[#9F5F41]"
                  >
                    <span>Plan a custom safari</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            ) : view === 'grid' ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {filtered.map((trip) => (
                  <TripCard key={trip.id} trip={trip} variant="editorial" showCompare />
                ))}
              </div>
            ) : (
              /* Route Ledger View */
              <div className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
                <div className="hidden grid-cols-12 items-center gap-3 border-b border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-4 py-2.5 text-[11.5px] font-medium text-[#867E74] md:grid">
                  <div className="col-span-5">Safari &amp; Stops</div>
                  <div className="col-span-2">Country</div>
                  <div className="col-span-1 text-right">Days</div>
                  <div className="col-span-2 text-right">From Rate</div>
                  <div className="col-span-2 text-right">Actions</div>
                </div>

                <div className="divide-y divide-[rgba(43,41,38,0.1)]">
                  {filtered.map((trip) => {
                    const saved = isSaved(trip.id)
                    const compared = isCompared(trip.id)
                    const flagSrc = getCountryFlagSrc(trip.country, countryById.get(trip.country)?.flag)
                    return (
                      <article
                        key={trip.id}
                        className="grid grid-cols-1 items-center gap-3 px-4 py-3.5 transition-colors hover:bg-[#F4F1EC]/65 md:grid-cols-12"
                      >
                        {/* Thumbnail + Code + Title + Stops */}
                        <div className="flex min-w-0 items-center gap-3.5 md:col-span-5">
                          <Link
                            href={`/safaris/${trip.id}`}
                            className="h-14 w-20 shrink-0 overflow-hidden rounded-[3px] bg-[#EAE4DA]"
                          >
                            <img
                              src={assetPath(trip.pic)}
                              alt={trip.title}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          </Link>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                              <span className="rounded-[2px] bg-[#EAE4DA] px-1.5 py-0.5 tabular-nums font-medium text-[#9F5F41]">
                                {trip.id}
                              </span>
                              <span className="font-light text-[#867E74]">
                                {getStyleShort(trip.style)}
                              </span>
                            </div>
                            <h2 className="mt-0.5 truncate font-editorial text-[20px] font-normal leading-snug text-[#262421]">
                              <Link
                                href={`/safaris/${trip.id}`}
                                className="transition-colors hover:text-[#B87352]"
                              >
                                {trip.title}
                              </Link>
                            </h2>
                            <p className="truncate text-[12px] font-light text-[#867E74]">
                              {trip.stops.length > 0 ? trip.stops.join(' · ') : trip.intro}
                            </p>
                          </div>
                        </div>

                        {/* Country Flag */}
                        <div className="flex items-center gap-2 md:col-span-2">
                          {flagSrc ? (
                            <img
                              src={flagSrc}
                              alt=""
                              className="h-3.5 w-5 shrink-0 rounded-[2px] border border-black/15 object-cover"
                            />
                          ) : null}
                          <span className="truncate text-[12.5px] font-light text-[#5E5850]">
                            {getCountryName(trip.country)}
                          </span>
                        </div>

                        {/* Days */}
                        <div className="flex items-center justify-between md:col-span-1 md:justify-end">
                          <span className="text-[11.5px] font-light text-[#867E74] md:hidden">
                            Duration
                          </span>
                          <span className="tabular-nums text-[13px] font-normal text-[#262421]">
                            {trip.days}d
                          </span>
                        </div>

                        {/* From Rate */}
                        <div className="flex items-center justify-between md:col-span-2 md:justify-end">
                          <span className="text-[11.5px] font-light text-[#867E74] md:hidden">
                            Guide rate
                          </span>
                          <span className="whitespace-nowrap tabular-nums text-[13px] font-medium text-[#262421]">
                            {trip.fromPrice ? (
                              <>
                                <span className="font-light text-[#867E74]">From </span>
                                {formatUsd(trip.fromPrice)}
                                <span className="font-light text-[#867E74]"> pp</span>
                              </>
                            ) : (
                              <span className="font-normal text-[#5E5850]">Tailor-made</span>
                            )}
                          </span>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center justify-end gap-1.5 border-t border-[rgba(43,41,38,0.08)] pt-2.5 md:col-span-2 md:border-t-0 md:pt-0">
                          <button
                            type="button"
                            onClick={() => openQuickPeek(trip.id)}
                            aria-label={`Quick peek ${trip.title}`}
                            title="Quick peek"
                            className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleSaved(trip)}
                            aria-label={saved ? `Remove ${trip.title}` : `Save ${trip.title}`}
                            title={saved ? 'Saved' : 'Save'}
                            className={`tactile flex h-8 w-8 items-center justify-center rounded-[3px] border ${
                              saved
                                ? 'border-[#B87352] bg-[#B87352] text-white'
                                : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] text-[#5E5850] hover:border-[#B87352] hover:text-[#262421]'
                            }`}
                          >
                            <Heart size={14} weight={saved ? 'fill' : 'regular'} />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCompare(trip)}
                            aria-label={compared ? `Remove ${trip.title} from compare` : `Compare ${trip.title}`}
                            title={compared ? 'Comparing' : 'Compare'}
                            className={`tactile flex h-8 w-8 items-center justify-center rounded-[3px] border ${
                              compared
                                ? 'border-[#B87352] bg-[#B87352] text-white'
                                : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] text-[#5E5850] hover:border-[#B87352] hover:text-[#262421]'
                            }`}
                          >
                            <Scales size={14} weight={compared ? 'fill' : 'regular'} />
                          </button>
                          <Link
                            href={`/safaris/${trip.id}`}
                            className="tactile inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-[3px] bg-[#B87352] px-2.5 text-[12px] font-normal text-white hover:bg-[#9F5F41]"
                          >
                            <span>View</span>
                            <ArrowRight size={12} />
                          </Link>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
