'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Eye, Heart, MagnifyingGlass, MapPin } from '@phosphor-icons/react'
import { COUNTRY_NAMES } from '@/lib/africaMap'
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
import { CustomSelect } from './CustomSelect'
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

interface DestinationsExplorerProps {
  countries: Destination[]
  parks: Destination[]
}

export function DestinationsExplorer({ countries, parks }: DestinationsExplorerProps) {
  const { catalogue, openQuickPeek, isSaved, toggleSaved } = useWorkspace()

  const orderedCountries = useMemo(() => {
    const rank = (id: string) => {
      const idx = COUNTRY_ORDER.indexOf(id as (typeof COUNTRY_ORDER)[number])
      return idx === -1 ? 99 : idx
    }
    return [...countries].sort((a, b) => rank(a.id) - rank(b.id))
  }, [countries])

  const tripById = useMemo(
    () => new Map(catalogue.trips.map((t) => [t.id.toUpperCase(), t])),
    [catalogue.trips],
  )

  const [selectedMonth, setSelectedMonth] = useState<number>(() => new Date().getMonth())
  const [selectedCountryId, setSelectedCountryId] = useState<string>(
    () => orderedCountries[0]?.id || 'tanzania',
  )
  const [parkCountry, setParkCountry] = useState<string>('all')
  const [parkQuery, setParkQuery] = useState<string>('')

  const activeCountry =
    orderedCountries.find((c) => c.id === selectedCountryId) || orderedCountries[0]
  const activeMonthDetail = activeCountry?.months?.[selectedMonth]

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
      for (const trip of catalogue.trips) {
        if (picked.length >= 3) break
        if (trip.country === activeCountry.id && !seen.has(trip.id.toUpperCase())) {
          seen.add(trip.id.toUpperCase())
          picked.push(trip)
        }
      }
    }

    return picked.slice(0, 3)
  }, [activeCountry, activeMonthDetail, tripById, catalogue.trips])

  const filteredParks = useMemo(() => {
    const q = parkQuery.trim().toLowerCase()
    return parks.filter((p) => {
      if (parkCountry !== 'all' && p.country !== parkCountry) return false
      if (q) {
        const hay = `${p.name} ${p.region} ${COUNTRY_NAMES[p.country] || p.country} ${p.summary}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [parks, parkCountry, parkQuery])

  const parksByCountry = useMemo(() => {
    const grouped = new Map<string, Destination[]>()
    for (const c of orderedCountries) {
      const list = filteredParks.filter((p) => p.country === c.id)
      if (list.length > 0) grouped.set(c.id, list)
    }
    return grouped
  }, [orderedCountries, filteredParks])

  const activeCountryFlag = activeCountry ? getFlagSrc(activeCountry.id) : null

  return (
    <div className="bg-[#F4F1EC] pb-24 text-[#262421]">
      {/* Compact Single-Row Top Header */}
      <div className="border-b border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8 lg:px-10">
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="font-editorial text-[30px] font-light leading-none text-[#262421] sm:text-[36px]">
              Destinations &amp; Seasons
            </h1>
            <span className="tabular-nums text-[12.5px] font-light text-[#867E74]">
              6 countries · {parks.length} mapped reserves
            </span>
          </div>

          <Link
            href="/map"
            className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-4 py-2 text-[13px] font-normal text-white hover:bg-[#9F5F41]"
          >
            <AfricaIcon size={15} />
            <span>Open map</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      {/* 6x12 Wildlife Season Calendar */}
      <section className="mx-auto max-w-[1320px] px-5 pt-10 sm:px-8 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-[30px] font-light leading-tight text-[#262421] sm:text-[36px]">
              12-Month Wildlife Calendar
            </h2>
            <p className="mt-1 text-[14px] font-light text-[#5E5850]">
              Select any country and month to read field conditions and preview matching routes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[12px] font-light text-[#5E5850]">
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

        <div className="mt-5 overflow-x-auto rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/70">
                <th className="w-48 px-4 py-3 text-[12px] font-normal text-[#867E74]">Country</th>
                {MONTH_SHORT.map((m, idx) => {
                  const active = idx === selectedMonth
                  return (
                    <th key={m} className="px-1 py-2 text-center font-normal">
                      <button
                        type="button"
                        onClick={() => setSelectedMonth(idx)}
                        className={`tactile w-full whitespace-nowrap rounded-[3px] py-1.5 text-[12px] ${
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
                return (
                  <tr key={country.id} className="hover:bg-[#F4F1EC]/55">
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/destinations/${country.id}`}
                        className="inline-flex items-center gap-2.5 font-editorial text-[20px] font-normal text-[#262421] transition-colors hover:text-[#B87352]"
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
                      </Link>
                    </td>
                    {(country.months || []).map((cell, mIdx) => {
                      const tone = seasonToneClasses(cell.tone)
                      const focused =
                        country.id === activeCountry?.id && mIdx === selectedMonth
                      return (
                        <td key={mIdx} className="p-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCountryId(country.id)
                              setSelectedMonth(mIdx)
                            }}
                            title={`${country.name} · ${MONTH_FULL[mIdx]}: ${cell.tip}`}
                            className={`tactile flex h-8 w-full items-center justify-center rounded-[2px] border px-1 text-[11px] font-normal ${tone.bg} ${tone.border} ${tone.text} ${
                              focused
                                ? 'ring-1 ring-[#262421] ring-offset-1 ring-offset-[#FCFBF8]'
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

        {/* Interactive Matching Seasonal Routes Card immediately below calendar */}
        {activeCountry && activeMonthDetail && (
          <div className="mt-5 overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
            <div className="flex flex-col gap-4 border-b border-[rgba(43,41,38,0.1)] bg-[#EAE4DA]/65 p-5 sm:p-6 md:flex-row md:items-start md:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                  {activeCountryFlag ? (
                    <img
                      src={activeCountryFlag}
                      alt=""
                      aria-hidden="true"
                      className="h-3.5 w-5 rounded-[2px] border border-black/10 object-cover"
                    />
                  ) : null}
                  <span className="font-normal text-[#262421]">{activeCountry.name}</span>
                  <span className="text-[#867E74]">·</span>
                  <span className="font-normal text-[#8C4E31]">{MONTH_FULL[selectedMonth]}</span>
                  <span className="rounded-[2px] border border-[#B87352]/30 bg-[#B87352]/10 px-2 py-0.5 text-[11px] text-[#8C4E31]">
                    {activeMonthDetail.tag}
                  </span>
                </div>
                <h3 className="mt-1.5 font-editorial text-[26px] font-light leading-tight text-[#262421]">
                  {activeMonthDetail.heading}
                </h3>
                <p className="mt-1.5 max-w-[70ch] text-[14px] font-light leading-relaxed text-[#5E5850]">
                  {activeMonthDetail.tip}{' '}
                  {activeMonthDetail.description ? activeMonthDetail.description : ''}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                <Link
                  href={`/plan?country=${activeCountry.id}&month=${encodeURIComponent(MONTH_FULL[selectedMonth])}`}
                  className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#B87352] px-4 py-2 text-[13px] font-normal text-white hover:bg-[#9F5F41]"
                >
                  <span>Plan for {MONTH_SHORT[selectedMonth]}</span>
                  <ArrowRight size={13} />
                </Link>
                <Link
                  href={`/destinations/${activeCountry.id}`}
                  className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-4 py-2 text-[13px] font-normal text-[#262421] hover:border-[#B87352]"
                >
                  <span>{activeCountry.name} guide</span>
                </Link>
              </div>
            </div>

            {/* Matching Recommended Seasonal Routes */}
            {matchingSeasonalTrips.length > 0 && (
              <div className="p-5 sm:p-6">
                <div className="mb-3.5 flex items-baseline justify-between gap-2">
                  <span className="text-[12px] font-medium tracking-[0.04em] uppercase text-[#867E74]">
                    Recommended safaris for {activeCountry.name} in {MONTH_FULL[selectedMonth]}
                  </span>
                  <Link
                    href={`/safaris?country=${activeCountry.id}`}
                    className="tactile whitespace-nowrap text-[12.5px] font-normal text-[#8C4E31] hover:text-[#B87352]"
                  >
                    All {activeCountry.name} safaris
                  </Link>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  {matchingSeasonalTrips.map((trip) => {
                    const saved = isSaved(trip.id)
                    return (
                      <article
                        key={trip.id}
                        className="editorial-card flex min-w-0 flex-col justify-between rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/70 p-3.5"
                      >
                        <div>
                          <div className="flex gap-3.5">
                            <Link
                              href={`/safaris/${trip.id}`}
                              className="h-18 w-22 shrink-0 overflow-hidden rounded-[2px] bg-[#EAE4DA]"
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
                                <span className="tabular-nums font-medium text-[#8C4E31]">
                                  {trip.id}
                                </span>
                                <span>·</span>
                                <span className="tabular-nums">{formatDaysLabel(trip.days)}</span>
                              </div>
                              <Link
                                href={`/safaris/${trip.id}`}
                                className="mt-0.5 line-clamp-2 block font-editorial text-[19px] font-normal leading-snug text-[#262421] transition-colors hover:text-[#B87352]"
                              >
                                {trip.title}
                              </Link>
                              <div className="tabular-nums mt-1 text-[12px] font-normal text-[#5E5850]">
                                {trip.fromPrice ? `From ${formatUsd(trip.fromPrice)} pp` : 'Tailored'}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[rgba(43,41,38,0.1)] pt-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openQuickPeek(trip.id)}
                              className="tactile inline-flex items-center gap-1 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-2.5 py-1 text-[11.5px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                            >
                              <Eye size={13} />
                              <span>Quick peek</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleSaved(trip)}
                              aria-label={
                                saved ? `Remove ${trip.title} from shortlist` : `Save ${trip.title}`
                              }
                              className={`tactile inline-flex items-center gap-1 whitespace-nowrap rounded-[3px] border px-2.5 py-1 text-[11.5px] ${
                                saved
                                  ? 'border-[#B87352]/40 bg-[#B87352]/12 font-medium text-[#8C4E31]'
                                  : 'border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] font-normal text-[#5E5850] hover:border-[#B87352] hover:text-[#262421]'
                              }`}
                            >
                              <Heart
                                size={13}
                                weight={saved ? 'fill' : 'regular'}
                                className={saved ? 'text-[#B87352]' : ''}
                              />
                              <span>{saved ? 'Saved' : 'Save'}</span>
                            </button>
                          </div>

                          <Link
                            href={`/safaris/${trip.id}`}
                            className="tactile inline-flex items-center gap-1 whitespace-nowrap rounded-[3px] bg-[#262421] px-2.5 py-1 text-[11.5px] font-normal text-white hover:bg-[#B87352]"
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
        )}
      </section>

      {/* 61 Mapped Reserves Directory */}
      <section className="mx-auto mt-16 max-w-[1320px] border-t border-[rgba(43,41,38,0.12)] px-5 pt-14 sm:px-8 lg:px-10">
        <div className="flex flex-col justify-between gap-4 border-b border-[rgba(43,41,38,0.12)] pb-6 md:flex-row md:items-end">
          <div className="min-w-0">
            <h2 className="font-editorial text-[34px] font-light leading-tight text-[#262421] sm:text-[42px]">
              All {parks.length} Mapped Reserves
            </h2>
            <p className="mt-1.5 text-[14.5px] font-light text-[#5E5850]">
              National parks, private conservancies, volcanic forests, and Indian Ocean islands.{' '}
              <span className="tabular-nums text-[#867E74]">({filteredParks.length} shown)</span>
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-[240px]">
              <MagnifyingGlass
                size={15}
                weight="light"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
              />
              <input
                type="search"
                value={parkQuery}
                onChange={(e) => setParkQuery(e.target.value)}
                placeholder="Search reserves..."
                aria-label="Search reserves directory"
                className="h-10 w-full rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] pr-3 pl-9 text-[13.5px] font-light text-[#262421] placeholder-[#867E74] outline-none focus:border-[#B87352]"
              />
            </div>

            <CustomSelect
              ariaLabel="Filter reserves by country"
              value={parkCountry}
              onChange={setParkCountry}
              className="w-full sm:w-[205px]"
              options={[
                { value: 'all', label: 'All 6 countries' },
                ...orderedCountries.map((c) => ({
                  value: c.id,
                  label: c.name,
                  flagSrc: getFlagSrc(c.id),
                })),
              ]}
            />
          </div>
        </div>

        {filteredParks.length === 0 ? (
          <div className="mt-12 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-6 py-12 text-center">
            <p className="font-editorial text-[26px] font-light text-[#262421]">
              No reserves matched that search
            </p>
            <button
              type="button"
              onClick={() => {
                setParkCountry('all')
                setParkQuery('')
              }}
              className="tactile mt-4 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-4 py-2 text-[13px] font-normal text-[#262421] hover:border-[#B87352]"
            >
              Reset directory filters
            </button>
          </div>
        ) : (
          <div className="mt-10 space-y-14">
            {orderedCountries.map((country) => {
              const countryParks = parksByCountry.get(country.id)
              if (!countryParks || countryParks.length === 0) return null
              const countryFlag = getFlagSrc(country.id)

              return (
                <div key={country.id}>
                  <div className="flex flex-col justify-between gap-4 border-b border-[rgba(43,41,38,0.1)] pb-5 md:flex-row md:items-end">
                    <div className="min-w-0 max-w-[660px]">
                      <div className="flex flex-wrap items-center gap-2.5">
                        {countryFlag ? (
                          <img
                            src={countryFlag}
                            alt=""
                            aria-hidden="true"
                            className="h-4 w-6 shrink-0 rounded-[2px] border border-black/10 object-cover"
                          />
                        ) : null}
                        <h3 className="font-editorial text-[30px] font-light leading-none text-[#262421]">
                          <Link
                            href={`/destinations/${country.id}`}
                            className="transition-colors hover:text-[#B87352]"
                          >
                            {country.name}
                          </Link>
                        </h3>
                        <span className="tabular-nums rounded-[2px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-2.5 py-0.5 text-[11.5px] font-normal text-[#5E5850]">
                          {countryParks.length} {countryParks.length === 1 ? 'reserve' : 'reserves'}
                        </span>
                      </div>
                      <p className="mt-2 text-[14px] font-light leading-relaxed text-[#5E5850]">
                        {country.summary}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                      <Link
                        href={`/map?country=${country.id}`}
                        className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3.5 py-2 text-[12.5px] font-normal text-[#262421] hover:border-[#B87352]"
                      >
                        <AfricaIcon size={14} className="text-[#B87352]" />
                        <span>View on map</span>
                      </Link>
                      <Link
                        href={`/destinations/${country.id}`}
                        className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#B87352] px-3.5 py-2 text-[12.5px] font-normal text-white hover:bg-[#9F5F41]"
                      >
                        <span>{country.name} guide</span>
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {countryParks.map((park) => {
                      const flagSrc = getFlagSrc(park.country)
                      return (
                        <article
                          key={park.id}
                          className="editorial-card group flex flex-col justify-between rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4 transition-colors hover:border-[rgba(43,41,38,0.28)]"
                        >
                          <div>
                            <div className="flex gap-3.5">
                              <Link
                                href={`/destinations/${park.id}`}
                                className="h-20 w-24 shrink-0 overflow-hidden rounded-[2px] bg-[#EAE4DA]"
                              >
                                <img
                                  src={assetPath(park.pic)}
                                  alt={park.name}
                                  loading="lazy"
                                  className="editorial-img h-full w-full object-cover"
                                />
                              </Link>
                              <div className="min-w-0 flex-1">
                                <Link
                                  href={`/destinations/${park.country}`}
                                  className="inline-flex items-center gap-1.5 text-[11.5px] font-light text-[#867E74] hover:text-[#B87352]"
                                >
                                  {flagSrc ? (
                                    <img
                                      src={flagSrc}
                                      alt=""
                                      aria-hidden="true"
                                      className="h-2.5 w-3.5 shrink-0 rounded-[1px] border border-black/10 object-cover"
                                    />
                                  ) : null}
                                  <span className="truncate">
                                    {COUNTRY_NAMES[park.country] || park.country} · {park.region}
                                  </span>
                                </Link>
                                <Link
                                  href={`/destinations/${park.id}`}
                                  className="mt-1 block font-editorial text-[22px] font-normal leading-snug text-[#262421] transition-colors group-hover:text-[#B87352]"
                                >
                                  {park.name}
                                </Link>
                              </div>
                            </div>

                            <p className="mt-3 line-clamp-2 text-[13px] font-light leading-relaxed text-[#5E5850]">
                              {park.summary}
                            </p>
                          </div>

                          <div className="mt-4 flex items-center justify-between gap-3 border-t border-[rgba(43,41,38,0.08)] pt-3 text-[12px]">
                            <Link
                              href={`/map?park=${park.id}`}
                              className="tactile inline-flex items-center gap-1 whitespace-nowrap text-[#5E5850] hover:text-[#B87352]"
                            >
                              <MapPin size={13} className="text-[#B87352]" />
                              <span>View on map</span>
                            </Link>
                            <Link
                              href={`/destinations/${park.country}`}
                              className="tactile inline-flex items-center gap-1 whitespace-nowrap text-[#262421] hover:text-[#B87352]"
                            >
                              <span>{COUNTRY_NAMES[park.country] || park.country}</span>
                              <ArrowRight size={12} />
                            </Link>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
