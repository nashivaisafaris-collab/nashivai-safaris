'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Eye, Heart } from '@phosphor-icons/react'
import { COUNTRY_NAMES } from '@/lib/africaMap'
import {
  assetPath,
  formatDaysLabel,
  formatUsd,
  MONTH_FULL,
  MONTH_SHORT,
  seasonToneDuskClasses,
} from '@/lib/format'
import type { Destination, Trip } from '@/lib/types'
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

function tonePriority(tone: string): number {
  if (tone === 'peak') return 0
  if (tone === 'great') return 1
  if (tone === 'good') return 2
  return 3
}

interface HomeSeasonalDuskProps {
  countries: Destination[]
  trips?: Trip[]
}

export function HomeSeasonalDusk({ countries, trips }: HomeSeasonalDuskProps) {
  const { catalogue, openQuickPeek, isSaved, toggleSaved } = useWorkspace()
  const allTrips = trips ?? catalogue.trips

  const [monthIdx, setMonthIdx] = useState<number>(() => new Date().getMonth())
  const [focusedCountryId, setFocusedCountryId] = useState<string>('')

  const orderedCountries = useMemo(() => {
    const rank = (id: string) => {
      const idx = COUNTRY_ORDER.indexOf(id as (typeof COUNTRY_ORDER)[number])
      return idx === -1 ? 99 : idx
    }
    return [...countries].sort((a, b) => rank(a.id) - rank(b.id))
  }, [countries])

  const tripMap = useMemo(
    () => new Map(allTrips.map((t) => [t.id.toUpperCase(), t])),
    [allTrips],
  )

  const featuredSeasonalTrips = useMemo(() => {
    const picked: Trip[] = []
    const seen = new Set<string>()

    const addTrip = (trip: Trip | undefined) => {
      if (!trip) return
      const up = trip.id.toUpperCase()
      if (seen.has(up)) return
      seen.add(up)
      picked.push(trip)
    }

    const sortedEntries = orderedCountries
      .map((country) => ({
        country,
        season: country.months?.[monthIdx] || country.months?.[0],
      }))
      .filter((item) => Boolean(item.season))
      .sort((a, b) => {
        if (focusedCountryId) {
          if (a.country.id === focusedCountryId) return -1
          if (b.country.id === focusedCountryId) return 1
        }
        return tonePriority(a.season!.tone) - tonePriority(b.season!.tone)
      })

    for (const entry of sortedEntries) {
      if (picked.length >= 3) break
      for (const code of entry.season?.routes || []) {
        if (picked.length >= 3) break
        addTrip(tripMap.get(code.toUpperCase()))
      }
    }

    if (picked.length < 3) {
      for (const entry of sortedEntries) {
        if (picked.length >= 3) break
        const fallback = allTrips.find(
          (t) => t.country === entry.country.id && !seen.has(t.id.toUpperCase()),
        )
        addTrip(fallback)
      }
    }

    return picked.slice(0, 3)
  }, [orderedCountries, monthIdx, focusedCountryId, tripMap, allTrips])

  return (
    <section className="bg-[#1D1C19] py-20 text-[#F4F1EC] lg:py-28">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-[600px]">
            <h2 className="font-editorial text-[36px] font-light leading-[1.08] text-[#F4F1EC] sm:text-[48px]">
              When the wilderness moves
            </h2>
            <p className="mt-3 text-[15px] font-light leading-relaxed text-[#C8C1B6]">
              Rains, calving plains, river crossings, and Delta floodwaters follow their own calendar. Choose a month to see where Africa comes alive in{' '}
              <span className="text-[#F4F1EC]">{MONTH_FULL[monthIdx]}</span>.
            </p>
          </div>

          <Link
            href="/destinations"
            className="tactile inline-flex items-center gap-2 whitespace-nowrap text-[13.5px] font-light text-[#E3A98A] hover:text-white"
          >
            <span>Full 12-month calendar</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {/* Desktop 12-month ribbon with GPU sliding active pill */}
        <div className="mt-10 hidden md:block">
          <div className="relative grid grid-cols-12 border-y border-white/14 py-1.5">
            <div
              aria-hidden="true"
              style={{
                width: 'calc(100% / 12)',
                transform: `translateX(${monthIdx * 100}%)`,
                transition: 'transform 240ms var(--ease-out)',
              }}
              className="pointer-events-none absolute inset-y-1.5 left-0 rounded-[3px] bg-[#B87352]"
            />
            {MONTH_SHORT.map((m, idx) => {
              const active = idx === monthIdx
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMonthIdx(idx)}
                  className={`tactile relative z-10 whitespace-nowrap py-2.5 text-center text-[13px] tracking-[0.03em] transition-colors ${
                    active ? 'font-normal text-white' : 'font-light text-[#C8C1B6] hover:text-white'
                  }`}
                >
                  {m}
                </button>
              )
            })}
          </div>
        </div>

        {/* Mobile scrollable 12-month ribbon */}
        <div className="mt-8 flex items-center gap-1.5 overflow-x-auto border-y border-white/14 py-2.5 no-scrollbar md:hidden">
          {MONTH_SHORT.map((m, idx) => {
            const active = idx === monthIdx
            return (
              <button
                key={m}
                type="button"
                onClick={() => setMonthIdx(idx)}
                className={`tactile shrink-0 whitespace-nowrap rounded-[3px] px-3.5 py-2 text-[13px] ${
                  active
                    ? 'bg-[#B87352] font-normal text-white'
                    : 'font-light text-[#C8C1B6] hover:text-white'
                }`}
              >
                {m}
              </button>
            )
          })}
        </div>

        {/* Live 6-country seasonal movement spread */}
        <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {orderedCountries.map((country) => {
            const m = country.months?.[monthIdx] || country.months?.[0]
            if (!m) return null
            const tone = seasonToneDuskClasses(m.tone)
            const flagSrc = getFlagSrc(country.id)
            const isFocused = focusedCountryId === country.id

            return (
              <div
                key={country.id}
                onClick={() =>
                  setFocusedCountryId((prev) => (prev === country.id ? '' : country.id))
                }
                className={`group flex cursor-pointer flex-col justify-between border-t pt-6 transition-colors ${
                  isFocused ? 'border-[#E3A98A]' : 'border-white/14 hover:border-white/30'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {flagSrc ? (
                        <img
                          src={flagSrc}
                          alt=""
                          aria-hidden="true"
                          className="h-3.5 w-5 shrink-0 rounded-[2px] border border-white/25 object-cover"
                        />
                      ) : null}
                      <h3 className="truncate font-editorial text-[28px] font-light text-[#F4F1EC] transition-colors group-hover:text-[#E3A98A]">
                        {country.name}
                      </h3>
                    </div>
                    <span
                      className={`shrink-0 whitespace-nowrap rounded-[2px] border px-2.5 py-0.5 text-[11px] font-light tracking-[0.02em] ${tone.bg} ${tone.border} ${tone.text}`}
                    >
                      {m.tag}
                    </span>
                  </div>

                  <p className="mt-2 text-[14.5px] font-normal text-[#EAE4DA]">{m.heading}</p>
                  <p className="mt-2 text-[13.5px] font-light leading-[1.68] text-[#B8B0A4]">
                    {m.tip}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <Link
                    href={`/destinations/${country.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="tactile inline-flex items-center gap-1.5 whitespace-nowrap text-[12.5px] font-light text-[#E3A98A] hover:text-white"
                  >
                    <span>Explore {country.name}</span>
                    <ArrowRight
                      size={13}
                      className="transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  </Link>

                  <span className="text-[11px] font-light text-[#8E867B]">
                    {isFocused ? 'Showing routes below' : 'Filter routes'}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Featured Seasonal Safaris with Quick Peek */}
        {featuredSeasonalTrips.length > 0 && (
          <div className="mt-14 border-t border-white/14 pt-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h3 className="font-editorial text-[26px] font-light text-[#F4F1EC] sm:text-[32px]">
                  Safaris timed for {MONTH_FULL[monthIdx]}
                  {focusedCountryId ? ` in ${COUNTRY_NAMES[focusedCountryId] || focusedCountryId}` : ''}
                </h3>
                <p className="mt-1 text-[13.5px] font-light text-[#B8B0A4]">
                  Preview day-by-day outlines right here or save them for your Nashivai brief.
                </p>
              </div>

              <div className="flex items-center gap-3">
                {focusedCountryId && (
                  <button
                    type="button"
                    onClick={() => setFocusedCountryId('')}
                    className="tactile whitespace-nowrap text-[12.5px] font-light text-[#C8C1B6] underline decoration-white/25 underline-offset-4 hover:text-white"
                  >
                    Show all countries
                  </button>
                )}
                <Link
                  href={`/plan?month=${encodeURIComponent(MONTH_FULL[monthIdx])}${focusedCountryId ? `&country=${focusedCountryId}` : ''}`}
                  className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#B87352] px-4 py-2 text-[12.5px] font-normal text-white hover:bg-[#9F5F41]"
                >
                  <span>Plan for {MONTH_SHORT[monthIdx]}</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            <div className="mt-7 grid gap-5 md:grid-cols-3">
              {featuredSeasonalTrips.map((trip) => {
                const saved = isSaved(trip.id)
                const flagSrc = getFlagSrc(trip.country)
                return (
                  <article
                    key={trip.id}
                    className="editorial-card flex min-w-0 flex-col overflow-hidden rounded-[4px] border border-white/12 bg-[#272521]"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-[#1D1C19]">
                      <Link href={`/safaris/${trip.id}`} className="block h-full w-full">
                        <img
                          src={assetPath(trip.pic)}
                          alt={trip.title}
                          loading="lazy"
                          className="editorial-img h-full w-full object-cover"
                        />
                      </Link>

                      <span className="tabular-nums absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-[3px] bg-[#1D1C19]/80 px-2.5 py-1 text-[11px] font-light text-[#F4F1EC] backdrop-blur-xs">
                        {flagSrc ? (
                          <img
                            src={flagSrc}
                            alt=""
                            aria-hidden="true"
                            className="h-3 w-4 rounded-[1px] border border-white/25 object-cover"
                          />
                        ) : null}
                        <span>
                          {COUNTRY_NAMES[trip.country] || trip.country} · {formatDaysLabel(trip.days)}
                        </span>
                      </span>

                      <button
                        type="button"
                        onClick={() => toggleSaved(trip)}
                        aria-label={saved ? `Remove ${trip.title} from shortlist` : `Save ${trip.title}`}
                        className={`tactile absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-xs ${
                          saved
                            ? 'border-[#B87352] bg-[#B87352] text-white'
                            : 'border-white/20 bg-[#1D1C19]/75 text-white hover:border-white/45'
                        }`}
                      >
                        <Heart size={14} weight={saved ? 'fill' : 'regular'} />
                      </button>
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <span className="font-light text-[#E3A98A]">{trip.style}</span>
                        <span className="tabular-nums text-[#B8B0A4]">{trip.id}</span>
                      </div>

                      <h4 className="mt-1.5 font-editorial text-[22px] font-normal leading-[1.18] text-[#F4F1EC]">
                        <Link
                          href={`/safaris/${trip.id}`}
                          className="transition-colors hover:text-[#E3A98A]"
                        >
                          {trip.title}
                        </Link>
                      </h4>

                      <p className="mt-1.5 line-clamp-2 flex-1 text-[12.5px] font-light leading-relaxed text-[#B8B0A4]">
                        {trip.stops.length > 0 ? trip.stops.slice(0, 4).join(' · ') : trip.intro}
                      </p>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3.5">
                        <span className="tabular-nums text-[13px] font-normal text-[#F4F1EC]">
                          {trip.fromPrice ? `From ${formatUsd(trip.fromPrice)} pp` : 'Tailored'}
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openQuickPeek(trip.id)}
                            className="tactile inline-flex items-center gap-1 whitespace-nowrap rounded-[3px] border border-white/18 bg-white/[0.05] px-2.5 py-1.5 text-[11.5px] font-light text-[#F4F1EC] hover:border-[#E3A98A] hover:text-[#E3A98A]"
                          >
                            <Eye size={13} />
                            <span>Quick peek</span>
                          </button>
                          <Link
                            href={`/safaris/${trip.id}`}
                            className="tactile inline-flex items-center gap-1 whitespace-nowrap rounded-[3px] bg-[#B87352] px-3 py-1.5 text-[11.5px] font-normal text-white hover:bg-[#9F5F41]"
                          >
                            <span>View</span>
                            <ArrowRight size={12} />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
