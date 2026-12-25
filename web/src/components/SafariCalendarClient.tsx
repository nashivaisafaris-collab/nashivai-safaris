'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  CloudSun,
  Compass,
  Eye,
  Heart,
  MapPin,
  UsersThree,
} from '@phosphor-icons/react'
import { MONTHLY_SAFARI_BRIEFS } from '@/lib/calendarInsights'
import {
  assetPath,
  formatDaysLabel,
  formatUsd,
  MONTH_FULL,
  MONTH_SHORT,
  seasonToneClasses,
} from '@/lib/format'
import type { Destination, Trip } from '@/lib/types'
import { AfricaIcon } from './AfricaIcon'
import { useWorkspace } from './WorkspaceContext'

const COUNTRY_ORDER = ['tanzania', 'kenya', 'rwanda', 'uganda', 'botswana', 'south-africa'] as const

const FLAG_CODE: Record<string, string> = {
  tanzania: 'tz',
  kenya: 'ke',
  rwanda: 'rw',
  uganda: 'ug',
  botswana: 'bw',
  'south-africa': 'za',
}

function getFlagSrc(countryId: string): string | null {
  const code = FLAG_CODE[countryId]
  return code ? `/assets/${code}.svg` : null
}

function toneRank(tone: string): number {
  if (tone === 'peak') return 0
  if (tone === 'great') return 1
  if (tone === 'good') return 2
  return 3
}

type ToneFilter = 'all' | 'peak' | 'great' | 'good' | 'green'

interface SafariCalendarClientProps {
  countries: Destination[]
  parks: Destination[]
  trips: Trip[]
}

export function SafariCalendarClient({ countries, parks, trips }: SafariCalendarClientProps) {
  const { openQuickPeek, isSaved, toggleSaved } = useWorkspace()

  const orderedCountries = useMemo(() => {
    const rank = (id: string) => {
      const idx = COUNTRY_ORDER.indexOf(id as (typeof COUNTRY_ORDER)[number])
      return idx === -1 ? 99 : idx
    }
    return [...countries].sort((a, b) => rank(a.id) - rank(b.id))
  }, [countries])

  const tripById = useMemo(
    () => new Map(trips.map((t) => [t.id.toUpperCase(), t])),
    [trips],
  )

  const parksByCountry = useMemo(() => {
    const map = new Map<string, Destination[]>()
    for (const p of parks) {
      const list = map.get(p.country) || []
      list.push(p)
      map.set(p.country, list)
    }
    return map
  }, [parks])

  const [selectedMonth, setSelectedMonth] = useState<number>(() => new Date().getMonth())
  const [selectedCountryId, setSelectedCountryId] = useState<string>(
    () => orderedCountries[0]?.id || 'tanzania',
  )
  const [toneFilter, setToneFilter] = useState<ToneFilter>('all')

  const activeCountry =
    orderedCountries.find((c) => c.id === selectedCountryId) || orderedCountries[0]
  const activeMonthDetail = activeCountry?.months?.[selectedMonth]
  const monthlyBrief = MONTHLY_SAFARI_BRIEFS[selectedMonth] || MONTHLY_SAFARI_BRIEFS[0]

  const monthSummary = useMemo(() => {
    let peak = 0
    let great = 0
    let good = 0
    let green = 0
    for (const c of orderedCountries) {
      const tone = c.months?.[selectedMonth]?.tone || 'good'
      if (tone === 'peak') peak += 1
      else if (tone === 'great') great += 1
      else if (tone === 'good') good += 1
      else green += 1
    }
    return { peak, great, good, green }
  }, [orderedCountries, selectedMonth])

  const rankedCountriesForMonth = useMemo(() => {
    return orderedCountries
      .map((country) => ({
        country,
        season: country.months?.[selectedMonth] || country.months?.[0],
        reserves: parksByCountry.get(country.id) || [],
        tripCount: trips.filter((t) => t.country === country.id).length,
      }))
      .filter((entry) => Boolean(entry.season))
      .filter((entry) => toneFilter === 'all' || entry.season?.tone === toneFilter)
      .sort((a, b) => toneRank(a.season!.tone) - toneRank(b.season!.tone))
  }, [orderedCountries, selectedMonth, parksByCountry, trips, toneFilter])

  const matchingSeasonalTrips = useMemo(() => {
    if (!activeCountry) return []
    const picked: Trip[] = []
    const seen = new Set<string>()

    for (const code of activeMonthDetail?.routes || []) {
      const found = tripById.get(code.toUpperCase())
      if (found && !seen.has(found.id.toUpperCase())) {
        seen.add(found.id.toUpperCase())
        picked.push(found)
      }
    }

    if (picked.length < 3) {
      for (const trip of trips) {
        if (picked.length >= 3) break
        if (trip.country === activeCountry.id && !seen.has(trip.id.toUpperCase())) {
          seen.add(trip.id.toUpperCase())
          picked.push(trip)
        }
      }
    }

    return picked.slice(0, 3)
  }, [activeCountry, activeMonthDetail, tripById, trips])

  const activeCountryParks = activeCountry ? (parksByCountry.get(activeCountry.id) || []).slice(0, 6) : []
  const activeCountryFlag = activeCountry ? getFlagSrc(activeCountry.id) : null
  const activeTone = activeMonthDetail ? seasonToneClasses(activeMonthDetail.tone) : null

  const stepMonth = (dir: -1 | 1) => {
    setSelectedMonth((prev) => (prev + dir + 12) % 12)
  }

  return (
    <div className="bg-[#F4F1EC] pb-14 text-[#262421]">
      {/* Compact Single-Row Top Header */}
      <div className="border-b border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-8 lg:px-10">
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="inline-flex items-center gap-2 font-editorial text-[28px] font-light leading-none text-[#262421] sm:text-[34px]">
              <CalendarBlank size={22} weight="light" className="text-[#B87352]" />
              <span>Safari Calendar</span>
            </h1>
            <span className="tabular-nums text-[12.5px] font-light text-[#867E74]">
              12 months · {orderedCountries.length} countries
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/destinations"
              className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3.5 py-2 text-[12.5px] font-normal text-[#262421] hover:border-[#B87352]"
            >
              <span>All {parks.length} reserves</span>
            </Link>
            <Link
              href="/map"
              className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3.5 py-2 text-[12.5px] font-normal text-[#262421] hover:border-[#B87352]"
            >
              <AfricaIcon size={14} className="text-[#B87352]" />
              <span>Map</span>
            </Link>
            <Link
              href={`/plan?month=${encodeURIComponent(MONTH_FULL[selectedMonth])}&country=${activeCountry?.id || 'tanzania'}`}
              className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#B87352] px-4 py-2 text-[12.5px] font-normal text-white hover:bg-[#9F5F41]"
            >
              <span>Plan for {MONTH_SHORT[selectedMonth]}</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>

      {/* Month Ribbon + Monthly Intelligence Strip */}
      <section className="mx-auto max-w-[1320px] px-5 pt-6 sm:px-8 lg:px-10">
        <div className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#1D1C19] text-[#F4F1EC]">
          {/* Month Selector Bar */}
          <div className="flex items-center justify-between gap-2 border-b border-white/12 px-4 py-3 sm:px-5">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              aria-label="Previous month"
              className="tactile flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] border border-white/15 bg-white/[0.04] text-[#DFD8CE] hover:border-[#B87352] hover:text-[#E3A98A]"
            >
              <CaretLeft size={14} />
            </button>

            <div className="no-scrollbar flex flex-1 items-center gap-1 overflow-x-auto sm:grid sm:grid-cols-12">
              {MONTH_SHORT.map((m, idx) => {
                const active = idx === selectedMonth
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSelectedMonth(idx)}
                    className={`tactile shrink-0 rounded-[3px] px-3 py-1.5 text-center text-[12.5px] sm:px-1 ${
                      active
                        ? 'bg-[#B87352] font-normal text-white'
                        : 'font-light text-[#C8C1B6] hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="Next month"
              className="tactile flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] border border-white/15 bg-white/[0.04] text-[#DFD8CE] hover:border-[#B87352] hover:text-[#E3A98A]"
            >
              <CaretRight size={14} />
            </button>
          </div>

          {/* Monthly Snapshot Brief */}
          <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-12 lg:items-center">
            <div className="min-w-0 lg:col-span-4">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-editorial text-[28px] font-light leading-none text-white sm:text-[32px]">
                  {MONTH_FULL[selectedMonth]}
                </h2>
                <span className="tabular-nums rounded-[2px] border border-[#E3A98A]/40 bg-[#B87352]/20 px-2 py-0.5 text-[11px] text-[#E3A98A]">
                  {monthSummary.peak} peak · {monthSummary.great} great
                </span>
              </div>
              <p className="mt-1.5 text-[13.5px] font-light text-[#C8C1B6]">
                {monthlyBrief.headline}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {monthlyBrief.bestFor.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-[2px] border border-white/12 bg-white/[0.05] px-2 py-0.5 text-[11px] font-light text-[#EAE4DA]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:col-span-8">
              <div className="rounded-[3px] border border-white/10 bg-white/[0.03] p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#E3A98A]">
                  <Compass size={13} />
                  <span>Wildlife movement</span>
                </div>
                <p className="mt-1 text-[12.5px] font-light leading-snug text-[#DFD8CE]">
                  {monthlyBrief.migration}
                </p>
              </div>
              <div className="rounded-[3px] border border-white/10 bg-white/[0.03] p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#E3A98A]">
                  <CloudSun size={13} />
                  <span>Weather &amp; rains</span>
                </div>
                <p className="mt-1 text-[12.5px] font-light leading-snug text-[#DFD8CE]">
                  {monthlyBrief.climate}
                </p>
              </div>
              <div className="rounded-[3px] border border-white/10 bg-white/[0.03] p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#E3A98A]">
                  <UsersThree size={13} />
                  <span>Crowds &amp; rates</span>
                </div>
                <p className="mt-1 text-[12.5px] font-light leading-snug text-[#DFD8CE]">
                  {monthlyBrief.crowds}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6 x 12 Interactive Year Matrix */}
      <section className="mx-auto max-w-[1320px] px-5 pt-7 sm:px-8 lg:px-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-editorial text-[26px] font-light leading-tight text-[#262421] sm:text-[30px]">
            Year-at-a-Glance Matrix
          </h2>

          <div className="flex flex-wrap items-center gap-3 text-[12px] font-light text-[#5E5850]">
            {(['peak', 'great', 'good', 'green'] as const).map((toneKey) => {
              const s = seasonToneClasses(toneKey)
              return (
                <span key={toneKey} className="inline-flex items-center gap-1.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${s.dot}`} />
                  <span>{s.label}</span>
                </span>
              )
            })}
          </div>
        </div>

        <div className="mt-3 overflow-x-auto rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/70">
                <th className="w-48 px-4 py-2.5 text-[12px] font-normal text-[#867E74]">Country</th>
                {MONTH_SHORT.map((m, idx) => {
                  const active = idx === selectedMonth
                  return (
                    <th key={m} className="px-1 py-2 text-center font-normal">
                      <button
                        type="button"
                        onClick={() => setSelectedMonth(idx)}
                        className={`tactile w-full whitespace-nowrap rounded-[3px] py-1 text-[12px] ${
                          active
                            ? 'bg-[#B87352] font-normal text-white'
                            : 'font-light text-[#5E5850] hover:bg-[#EAE4DA] hover:text-[#262421]'
                        }`}
                      >
                        {m}
                      </button>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(43,41,38,0.08)]">
              {orderedCountries.map((country) => {
                const flagSrc = getFlagSrc(country.id)
                const isSelectedRow = country.id === activeCountry?.id
                return (
                  <tr
                    key={country.id}
                    className={isSelectedRow ? 'bg-[#EAE4DA]/35' : 'hover:bg-[#F4F1EC]/55'}
                  >
                    <td className="px-4 py-2">
                      <button
                        type="button"
                        onClick={() => setSelectedCountryId(country.id)}
                        className="inline-flex items-center gap-2 text-left font-editorial text-[19px] font-normal text-[#262421] transition-colors hover:text-[#B87352]"
                      >
                        {flagSrc ? (
                          <img
                            src={flagSrc}
                            alt=""
                            aria-hidden="true"
                            className="h-3.5 w-5 shrink-0 rounded-[2px] border border-black/10 object-cover"
                          />
                        ) : null}
                        <span className="whitespace-nowrap">{country.name}</span>
                      </button>
                    </td>
                    {(country.months || []).map((cell, mIdx) => {
                      const tone = seasonToneClasses(cell.tone)
                      const focused = isSelectedRow && mIdx === selectedMonth
                      const inActiveCol = mIdx === selectedMonth
                      return (
                        <td
                          key={mIdx}
                          className={`p-1 ${inActiveCol ? 'bg-[#B87352]/[0.06]' : ''}`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCountryId(country.id)
                              setSelectedMonth(mIdx)
                            }}
                            title={`${country.name} · ${MONTH_FULL[mIdx]}: ${cell.tip}`}
                            className={`tactile flex h-8 w-full items-center justify-center rounded-[2px] border px-1 text-[11px] font-normal ${tone.bg} ${tone.border} ${tone.text} ${
                              focused
                                ? 'ring-2 ring-[#262421] ring-offset-1 ring-offset-[#FCFBF8]'
                                : ''
                            }`}
                          >
                            <span className="truncate">{cell.tag}</span>
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Deep-Dive Country x Month Dossier */}
      {activeCountry && activeMonthDetail && activeTone && (
        <section className="mx-auto max-w-[1320px] px-5 pt-6 sm:px-8 lg:px-10">
          <div className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
            <div className="grid border-b border-[rgba(43,41,38,0.1)] lg:grid-cols-12">
              {/* Country Photo Panel */}
              <div className="relative min-h-[200px] bg-[#1D1C19] lg:col-span-4">
                <img
                  src={assetPath(activeCountry.pic)}
                  alt={activeCountry.name}
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1D1C19]/85 via-[#1D1C19]/20 to-transparent" />
                <div className="absolute right-4 bottom-4 left-4 text-white">
                  <div className="flex items-center gap-2 text-[12px] text-[#E3A98A]">
                    {activeCountryFlag && (
                      <img
                        src={activeCountryFlag}
                        alt=""
                        aria-hidden="true"
                        className="h-3.5 w-5 rounded-[2px] border border-white/25 object-cover"
                      />
                    )}
                    <span>{activeCountry.area || activeCountry.region}</span>
                  </div>
                  <div className="mt-1 font-editorial text-[30px] font-light leading-none">
                    {activeCountry.name} · {MONTH_FULL[selectedMonth]}
                  </div>
                </div>
              </div>

              {/* Seasonal Dossier Copy + Key Reserves */}
              <div className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-8">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-[2px] border px-2.5 py-0.5 text-[11.5px] font-medium ${activeTone.bg} ${activeTone.border} ${activeTone.text}`}
                      >
                        {activeMonthDetail.tag} · {activeTone.label}
                      </span>
                      <span className="text-[12px] font-light text-[#867E74]">
                        {activeCountry.region}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/destinations/${activeCountry.id}`}
                        className="tactile inline-flex items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 py-1.5 text-[12px] text-[#262421] hover:border-[#B87352]"
                      >
                        <span>{activeCountry.name} guide</span>
                      </Link>
                      <Link
                        href={`/plan?country=${activeCountry.id}&month=${encodeURIComponent(MONTH_FULL[selectedMonth])}`}
                        className="tactile inline-flex items-center gap-1 rounded-[3px] bg-[#B87352] px-3.5 py-1.5 text-[12px] text-white hover:bg-[#9F5F41]"
                      >
                        <span>Plan {MONTH_SHORT[selectedMonth]}</span>
                        <ArrowRight size={12} />
                      </Link>
                    </div>
                  </div>

                  <h3 className="mt-2.5 font-editorial text-[26px] font-light leading-tight text-[#262421] sm:text-[30px]">
                    {activeMonthDetail.heading}
                  </h3>
                  <p className="mt-1.5 text-[14px] font-light leading-relaxed text-[#262421]/90">
                    {activeMonthDetail.tip}{' '}
                    {activeMonthDetail.description ? activeMonthDetail.description : ''}
                  </p>
                  {activeCountry.notes && (
                    <p className="mt-2.5 border-l-2 border-[#B87352]/45 pl-3 text-[13px] font-light text-[#5E5850]">
                      {activeCountry.notes}
                    </p>
                  )}
                </div>

                {/* Key Reserves in This Country */}
                {activeCountryParks.length > 0 && (
                  <div className="mt-4 border-t border-[rgba(43,41,38,0.1)] pt-3.5">
                    <div className="mb-2 flex items-center justify-between text-[11.5px]">
                      <span className="font-medium uppercase tracking-[0.05em] text-[#867E74]">
                        Key reserves in {activeCountry.name}
                      </span>
                      <Link
                        href={`/map?country=${activeCountry.id}`}
                        className="text-[#8C4E31] hover:underline"
                      >
                        View all on map
                      </Link>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeCountryParks.map((park) => (
                        <Link
                          key={park.id}
                          href={`/destinations/${park.id}`}
                          className="tactile inline-flex items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] px-2.5 py-1 text-[12px] font-light text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                        >
                          <MapPin size={11} className="text-[#B87352]" />
                          <span>{park.name}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Recommended Safaris for Focused Country + Month */}
            {matchingSeasonalTrips.length > 0 && (
              <div className="p-5">
                <div className="mb-3 flex items-baseline justify-between gap-2">
                  <span className="text-[11.5px] font-medium uppercase tracking-[0.05em] text-[#867E74]">
                    Timed routes · {activeCountry.name} in {MONTH_FULL[selectedMonth]}
                  </span>
                  <Link
                    href={`/safaris?country=${activeCountry.id}`}
                    className="tactile text-[12.5px] text-[#8C4E31] hover:text-[#B87352]"
                  >
                    All {activeCountry.name} safaris →
                  </Link>
                </div>

                <div className="grid gap-3.5 md:grid-cols-3">
                  {matchingSeasonalTrips.map((trip) => {
                    const saved = isSaved(trip.id)
                    return (
                      <article
                        key={trip.id}
                        className="editorial-card flex min-w-0 flex-col justify-between rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/70 p-3.5"
                      >
                        <div className="flex gap-3">
                          <Link
                            href={`/safaris/${trip.id}`}
                            className="h-16 w-22 shrink-0 overflow-hidden rounded-[2px] bg-[#EAE4DA]"
                          >
                            <img
                              src={assetPath(trip.pic)}
                              alt={trip.title}
                              loading="lazy"
                              className="editorial-img h-full w-full object-cover"
                            />
                          </Link>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-[11px] text-[#867E74]">
                              <span className="font-mono font-medium text-[#8C4E31]">{trip.id}</span>
                              <span>·</span>
                              <span className="tabular-nums">{formatDaysLabel(trip.days)}</span>
                            </div>
                            <Link
                              href={`/safaris/${trip.id}`}
                              className="mt-0.5 line-clamp-2 block font-editorial text-[18px] font-normal leading-snug text-[#262421] hover:text-[#B87352]"
                            >
                              {trip.title}
                            </Link>
                            <div className="tabular-nums mt-0.5 text-[12px] text-[#5E5850]">
                              {trip.fromPrice ? `From ${formatUsd(trip.fromPrice)} pp` : 'Tailored'}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[rgba(43,41,38,0.1)] pt-2.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openQuickPeek(trip.id)}
                              className="tactile inline-flex items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-2.5 py-1 text-[11.5px] text-[#262421] hover:border-[#B87352]"
                            >
                              <Eye size={12} />
                              <span>Peek</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleSaved(trip)}
                              className={`tactile inline-flex items-center gap-1 rounded-[3px] border px-2.5 py-1 text-[11.5px] ${
                                saved
                                  ? 'border-[#B87352]/40 bg-[#B87352]/12 font-medium text-[#8C4E31]'
                                  : 'border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#5E5850]'
                              }`}
                            >
                              <Heart
                                size={12}
                                weight={saved ? 'fill' : 'regular'}
                                className={saved ? 'text-[#B87352]' : ''}
                              />
                              <span>{saved ? 'Saved' : 'Save'}</span>
                            </button>
                          </div>

                          <Link
                            href={`/safaris/${trip.id}`}
                            className="tactile inline-flex items-center gap-1 rounded-[3px] bg-[#262421] px-2.5 py-1 text-[11.5px] text-white hover:bg-[#B87352]"
                          >
                            <span>View</span>
                            <ArrowRight size={11} />
                          </Link>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* All 6 Countries Compared in Selected Month */}
      <section className="mx-auto max-w-[1320px] px-5 pt-8 sm:px-8 lg:px-10">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(43,41,38,0.12)] pb-3.5">
          <h2 className="font-editorial text-[26px] font-light leading-tight text-[#262421] sm:text-[32px]">
            Where to Go in {MONTH_FULL[selectedMonth]}
          </h2>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All (6)' },
                { id: 'peak', label: `Peak (${monthSummary.peak})` },
                { id: 'great', label: `Great (${monthSummary.great})` },
                { id: 'good', label: `Good (${monthSummary.good})` },
                { id: 'green', label: `Green (${monthSummary.green})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setToneFilter(opt.id)}
                className={`tactile rounded-[3px] border px-2.5 py-1 text-[12px] ${
                  toneFilter === opt.id
                    ? 'border-[#1D1C19] bg-[#1D1C19] text-white'
                    : 'border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] font-light text-[#5E5850] hover:border-[#B87352]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rankedCountriesForMonth.map(({ country, season, reserves, tripCount }) => {
            if (!season) return null
            const tone = seasonToneClasses(season.tone)
            const flagSrc = getFlagSrc(country.id)
            const isFocused = country.id === activeCountry?.id
            return (
              <article
                key={country.id}
                onClick={() => setSelectedCountryId(country.id)}
                className={`cursor-pointer rounded-[4px] border bg-[#FCFBF8] p-4 transition-colors ${
                  isFocused
                    ? 'border-[#B87352] ring-1 ring-[#B87352]/30'
                    : 'border-[rgba(43,41,38,0.12)] hover:border-[rgba(43,41,38,0.3)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    {flagSrc && (
                      <img
                        src={flagSrc}
                        alt=""
                        aria-hidden="true"
                        className="h-3.5 w-5 shrink-0 rounded-[2px] border border-black/10 object-cover"
                      />
                    )}
                    <h3 className="truncate font-editorial text-[23px] font-normal text-[#262421]">
                      {country.name}
                    </h3>
                  </div>
                  <span
                    className={`shrink-0 rounded-[2px] border px-2 py-0.5 text-[11px] font-medium ${tone.bg} ${tone.border} ${tone.text}`}
                  >
                    {season.tag}
                  </span>
                </div>

                <p className="mt-1.5 text-[13.5px] font-medium text-[#262421]">{season.heading}</p>
                <p className="mt-1 text-[13px] font-light leading-relaxed text-[#5E5850]">
                  {season.tip}
                </p>

                {/* Mini 12-Month Rhythm Dots */}
                <div className="mt-3 flex items-center gap-1" title="12-month seasonal rhythm">
                  {(country.months || []).map((mCell, i) => {
                    const mTone = seasonToneClasses(mCell.tone)
                    return (
                      <span
                        key={i}
                        className={`h-1.5 flex-1 rounded-full ${mTone.dot} ${
                          i === selectedMonth ? 'ring-2 ring-[#262421] ring-offset-1' : 'opacity-65'
                        }`}
                      />
                    )
                  })}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[rgba(43,41,38,0.08)] pt-2.5 text-[12px] font-light text-[#867E74]">
                  <span className="tabular-nums">
                    {reserves.length} reserves · {tripCount} safaris
                  </span>
                  <Link
                    href={`/destinations/${country.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 font-normal text-[#8C4E31] hover:text-[#B87352]"
                  >
                    <span>Guide</span>
                    <ArrowRight size={11} />
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
