'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CalendarBlank, MagnifyingGlass, MapPin } from '@phosphor-icons/react'
import { COUNTRY_NAMES } from '@/lib/africaMap'
import { assetPath } from '@/lib/format'
import type { Destination } from '@/lib/types'
import { AfricaIcon } from './AfricaIcon'
import { CustomSelect } from './CustomSelect'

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
  const orderedCountries = useMemo(() => {
    const rank = (id: string) => {
      const idx = COUNTRY_ORDER.indexOf(id as (typeof COUNTRY_ORDER)[number])
      return idx === -1 ? 99 : idx
    }
    return [...countries].sort((a, b) => rank(a.id) - rank(b.id))
  }, [countries])

  const [parkCountry, setParkCountry] = useState<string>('all')
  const [parkQuery, setParkQuery] = useState<string>('')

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

  return (
    <div className="bg-[#F4F1EC] pb-14 text-[#262421]">
      {/* Compact Header Starting Directly at All Mapped Reserves */}
      <div className="border-b border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
        <div className="mx-auto max-w-[1320px] px-5 py-4 sm:px-8 lg:px-10">
          <div className="flex flex-col justify-between gap-3.5 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="font-editorial text-[30px] font-light leading-none text-[#262421] sm:text-[36px]">
                All {parks.length} Mapped Reserves
              </h1>
              <span className="tabular-nums text-[12.5px] font-light text-[#867E74]">
                {filteredParks.length} shown · 6 countries
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-full sm:w-[220px]">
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
                  className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/55 pr-3 pl-9 text-[13px] font-light text-[#262421] placeholder-[#867E74] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
                />
              </div>

              <CustomSelect
                ariaLabel="Filter reserves by country"
                value={parkCountry}
                onChange={setParkCountry}
                className="w-full sm:w-[190px]"
                options={[
                  { value: 'all', label: 'All 6 countries' },
                  ...orderedCountries.map((c) => ({
                    value: c.id,
                    label: c.name,
                    flagSrc: getFlagSrc(c.id),
                  })),
                ]}
              />

              <Link
                href="/calendar"
                className="tactile inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3.5 text-[12.5px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
              >
                <CalendarBlank size={14} className="text-[#B87352]" />
                <span>Calendar</span>
              </Link>

              <Link
                href="/map"
                className="tactile inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#B87352] px-3.5 text-[12.5px] font-normal text-white hover:bg-[#9F5F41]"
              >
                <AfricaIcon size={14} />
                <span>Map</span>
                <ArrowRight size={12} />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Mapped Reserves Directory */}
      <section className="mx-auto max-w-[1320px] px-5 pt-7 sm:px-8 lg:px-10">
        {filteredParks.length === 0 ? (
          <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-6 py-10 text-center">
            <p className="font-editorial text-[24px] font-light text-[#262421]">
              No reserves matched that search
            </p>
            <button
              type="button"
              onClick={() => {
                setParkCountry('all')
                setParkQuery('')
              }}
              className="tactile mt-3 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-4 py-2 text-[13px] font-normal text-[#262421] hover:border-[#B87352]"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="space-y-9">
            {orderedCountries.map((country) => {
              const countryParks = parksByCountry.get(country.id)
              if (!countryParks || countryParks.length === 0) return null
              const countryFlag = getFlagSrc(country.id)

              return (
                <div key={country.id}>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(43,41,38,0.1)] pb-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                      {countryFlag ? (
                        <img
                          src={countryFlag}
                          alt=""
                          aria-hidden="true"
                          className="h-4 w-6 shrink-0 rounded-[2px] border border-black/10 object-cover"
                        />
                      ) : null}
                      <h2 className="font-editorial text-[28px] font-light leading-none text-[#262421]">
                        <Link
                          href={`/destinations/${country.id}`}
                          className="transition-colors hover:text-[#B87352]"
                        >
                          {country.name}
                        </Link>
                      </h2>
                      <span className="tabular-nums rounded-[2px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-2 py-0.5 text-[11.5px] font-normal text-[#5E5850]">
                        {countryParks.length} {countryParks.length === 1 ? 'reserve' : 'reserves'}
                      </span>
                      {country.region && (
                        <span className="hidden text-[12.5px] font-light text-[#867E74] sm:inline">
                          · {country.region}
                        </span>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Link
                        href={`/map?country=${country.id}`}
                        className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3 py-1.5 text-[12px] font-normal text-[#262421] hover:border-[#B87352]"
                      >
                        <AfricaIcon size={13} className="text-[#B87352]" />
                        <span>View on map</span>
                      </Link>
                      <Link
                        href={`/destinations/${country.id}`}
                        className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#B87352] px-3 py-1.5 text-[12px] font-normal text-white hover:bg-[#9F5F41]"
                      >
                        <span>{country.name} guide</span>
                        <ArrowRight size={12} />
                      </Link>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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

                            <p className="mt-2.5 line-clamp-2 text-[13px] font-light leading-relaxed text-[#5E5850]">
                              {park.summary}
                            </p>
                          </div>

                          <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-[rgba(43,41,38,0.08)] pt-2.5 text-[12px]">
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
