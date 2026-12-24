'use client'

import { useMemo, useRef } from 'react'
import Link from 'next/link'
import { ArrowRight, CaretLeft, CaretRight } from '@phosphor-icons/react'
import { assetPath, MONTH_SHORT } from '@/lib/format'
import type { Destination, Trip } from '@/lib/types'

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

function getPeakWindowLabel(country: Destination): string {
  const months = country.months || []
  let indices = months.map((m, i) => (m.tone === 'peak' ? i : -1)).filter((i) => i >= 0)
  if (indices.length === 0) {
    indices = months.map((m, i) => (m.tone === 'great' ? i : -1)).filter((i) => i >= 0)
  }
  if (indices.length === 0) return 'Year-round'

  const ranges: [number, number][] = []
  let start = indices[0]
  let prev = indices[0]
  for (let i = 1; i < indices.length; i++) {
    if (indices[i] === prev + 1) {
      prev = indices[i]
    } else {
      ranges.push([start, prev])
      start = indices[i]
      prev = indices[i]
    }
  }
  ranges.push([start, prev])

  return ranges
    .slice(0, 2)
    .map(([s, e]) => (s === e ? MONTH_SHORT[s] : `${MONTH_SHORT[s]} to ${MONTH_SHORT[e]}`))
    .join(', ')
}

interface HomeCountryStripProps {
  countries: Destination[]
  parks: Destination[]
  trips: Trip[]
}

export function HomeCountryStrip({ countries, parks, trips }: HomeCountryStripProps) {
  const trackRef = useRef<HTMLDivElement | null>(null)

  const orderedCountries = useMemo(() => {
    const rank = (id: string) => {
      const idx = COUNTRY_ORDER.indexOf(id as (typeof COUNTRY_ORDER)[number])
      return idx === -1 ? 99 : idx
    }
    return [...countries].sort((a, b) => rank(a.id) - rank(b.id))
  }, [countries])

  const counts = useMemo(() => {
    const parkCounts: Record<string, number> = {}
    const tripCounts: Record<string, number> = {}
    parks.forEach((p) => {
      parkCounts[p.country] = (parkCounts[p.country] || 0) + 1
    })
    trips.forEach((t) => {
      tripCounts[t.country] = (tripCounts[t.country] || 0) + 1
    })
    return { parkCounts, tripCounts }
  }, [parks, trips])

  const scrollStrip = (dir: 'prev' | 'next') => {
    const el = trackRef.current
    if (!el) return
    const step = Math.max(300, Math.round(el.clientWidth * 0.65))
    el.scrollBy({
      left: dir === 'next' ? step : -step,
      behavior: 'smooth',
    })
  }

  return (
    <section
      aria-label="Six safari countries"
      className="bg-[#F4F1EC] py-16 lg:py-22"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-[580px]">
            <h2 className="font-editorial text-[34px] font-light leading-[1.08] text-[#262421] sm:text-[44px]">
              Six countries, distinct landscapes
            </h2>
            <p className="mt-2.5 text-[15px] font-light leading-relaxed text-[#5E5850]">
              From volcanic crater floors and open savanna river crossings to misty bamboo ridges and calm delta channels.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-1.5 lg:flex">
              <button
                type="button"
                onClick={() => scrollStrip('prev')}
                aria-label="Scroll countries left"
                className="tactile flex h-9 w-9 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
              >
                <CaretLeft size={15} weight="regular" />
              </button>
              <button
                type="button"
                onClick={() => scrollStrip('next')}
                aria-label="Scroll countries right"
                className="tactile flex h-9 w-9 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
              >
                <CaretRight size={15} weight="regular" />
              </button>
            </div>

            <Link
              href="/destinations"
              className="tactile inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-4 text-[13px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
            >
              <span>All destinations</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        <div
          ref={trackRef}
          className="no-scrollbar mt-8 -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0"
        >
          {orderedCountries.map((country) => {
            const flagSrc = getFlagSrc(country.id)
            const reserveCount = counts.parkCounts[country.id] || 0
            const safariCount = counts.tripCounts[country.id] || 0
            const peakLabel = getPeakWindowLabel(country)

            return (
              <Link
                key={country.id}
                href={`/destinations/${country.id}`}
                className="editorial-card tactile group relative flex aspect-[3/4] w-[76vw] max-w-[300px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#1D1C19] p-5 sm:w-[276px] lg:w-[288px]"
              >
                <img
                  src={assetPath(country.pic)}
                  alt={`${country.name} safari landscape`}
                  loading="lazy"
                  className="editorial-img absolute inset-0 h-full w-full object-cover"
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1D1C19]/92 via-[#1D1C19]/28 to-[#1D1C19]/22"
                />

                {/* Top row: flag + counts */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="tabular-nums rounded-[3px] border border-white/18 bg-[#1D1C19]/70 px-2.5 py-1 text-[11px] font-light text-[#F4F1EC] backdrop-blur-xs">
                    {reserveCount} reserves · {safariCount} {safariCount === 1 ? 'safari' : 'safaris'}
                  </span>

                  {flagSrc ? (
                    <img
                      src={flagSrc}
                      alt=""
                      aria-hidden="true"
                      className="h-4 w-6 shrink-0 rounded-[2px] border border-white/30 object-cover shadow-xs"
                    />
                  ) : null}
                </div>

                {/* Bottom country editorial details */}
                <div className="relative z-10 min-w-0">
                  <span className="inline-block rounded-[2px] border border-[#E3A98A]/35 bg-[#1D1C19]/70 px-2 py-0.5 text-[11px] font-light text-[#E3A98A] backdrop-blur-xs">
                    Peak: {peakLabel}
                  </span>

                  <h3 className="mt-2.5 font-editorial text-[32px] font-light leading-[1.04] text-white">
                    {country.name}
                  </h3>

                  <p className="mt-1.5 line-clamp-2 text-[12.5px] font-light leading-relaxed text-white/80">
                    {country.highlight || country.region}
                  </p>

                  <span className="mt-3.5 inline-flex items-center gap-1.5 text-[12.5px] font-light text-[#E3A98A] transition-colors group-hover:text-white">
                    <span>Explore {country.name}</span>
                    <ArrowRight
                      size={13}
                      className="transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
