'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Eye, MapPin } from '@phosphor-icons/react'
import {
  computeCountryViewBox,
  formatCoords,
  loadAfricaMap,
  projectPoint,
  type AfricaMapData,
} from '@/lib/africaMap'
import {
  getCountryFlagSrc,
  getCountryIso,
  getCountryName,
  sortCountriesByPriority,
} from '@/lib/africanCountries'
import { assetPath, formatDaysLabel, formatUsd } from '@/lib/format'
import type { Destination, Trip } from '@/lib/types'
import { AfricaIcon } from './AfricaIcon'
import { useWorkspace } from './WorkspaceContext'

const FEATURED_PARK_IDS = [
  'serengeti',
  'ngorongoro',
  'zanzibar',
  'maasai-mara',
  'volcanoes',
  'bwindi',
  'okavango-delta',
  'greater-kruger',
]

const ZOOM_VIEWS: Record<string, { viewBox: string; width: number }> = {
  all: { viewBox: '-1950 -1350 7200 9450', width: 7200 },
  tanzania: { viewBox: '1050 -350 3200 3200', width: 3200 },
  kenya: { viewBox: '1350 -1550 3000 3000', width: 3000 },
  rwanda: { viewBox: '800 -600 1950 1950', width: 1950 },
  uganda: { viewBox: '900 -1700 2600 2600', width: 2600 },
  botswana: { viewBox: '-850 2150 3100 3100', width: 3100 },
  'south-africa': { viewBox: '-1650 3850 4200 4100', width: 4200 },
}

interface HomeAtlasPreviewProps {
  countries?: Destination[]
  parks: Destination[]
  trips: Trip[]
}

export function HomeAtlasPreview({ countries, parks, trips }: HomeAtlasPreviewProps) {
  const router = useRouter()
  const { catalogue, openQuickPeek } = useWorkspace()
  const [mapData, setMapData] = useState<AfricaMapData | null>(null)
  const [focusCountry, setFocusCountry] = useState<string>('all')
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null)

  const orderedCountries = useMemo(
    () => sortCountriesByPriority(countries ?? catalogue.countries),
    [countries, catalogue.countries],
  )

  const activeIsoToSlug = useMemo(() => {
    const map: Record<string, string> = {}
    for (const c of orderedCountries) {
      const iso = getCountryIso(c.id)
      if (iso) map[iso] = c.id
    }
    return map
  }, [orderedCountries])

  const featured = useMemo(() => {
    const byId = new Map(parks.map((p) => [p.id, p]))
    return FEATURED_PARK_IDS.map((id) => byId.get(id)).filter((p): p is Destination => Boolean(p))
  }, [parks])

  const [selectedId, setSelectedId] = useState<string>(featured[0]?.id || parks[0]?.id || 'serengeti')

  useEffect(() => {
    let active = true
    loadAfricaMap()
      .then((d) => {
        if (active) setMapData(d)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const projectedParks = useMemo(() => {
    if (!mapData) return []
    return parks
      .filter((p) => typeof p.lat === 'number' && typeof p.lng === 'number')
      .map((park) => {
        const [x, y] = projectPoint(mapData, park.lat!, park.lng!)
        return { park, x, y }
      })
  }, [mapData, parks])

  const selected = useMemo(
    () => parks.find((p) => p.id === selectedId) || featured[0] || parks[0] || null,
    [parks, selectedId, featured],
  )

  const previewTrips = useMemo(() => {
    if (!selected) return []
    const byId = new Map(trips.map((t) => [t.id.toUpperCase(), t]))
    const linked = (selected.linkedTrips || [])
      .map((code) => byId.get(code.toUpperCase()))
      .filter((t): t is Trip => Boolean(t))
    if (linked.length >= 2) return linked.slice(0, 2)
    const fallback = trips.filter(
      (t) => t.country === selected.country && !linked.some((l) => l.id === t.id),
    )
    return [...linked, ...fallback].slice(0, 2)
  }, [selected, trips])

  const activeZoom = useMemo(() => {
    if (ZOOM_VIEWS[focusCountry]) return ZOOM_VIEWS[focusCountry]
    if (mapData && focusCountry !== 'all') {
      const iso = getCountryIso(focusCountry)
      if (iso) {
        const vb = computeCountryViewBox(mapData, iso)
        if (vb) return { viewBox: vb.viewBox, width: vb.width }
      }
    }
    return ZOOM_VIEWS.all
  }, [focusCountry, mapData])
  const scale = activeZoom.width / 7200

  const handleCountryFocus = (slug: string) => {
    setFocusCountry(slug)
    if (slug !== 'all') {
      const countryFeatured = featured.find((p) => p.country === slug)
      const firstCountryPark = countryFeatured || parks.find((p) => p.country === slug)
      if (firstCountryPark) setSelectedId(firstCountryPark.id)
    }
  }

  const nonSelectedPins = useMemo(
    () => projectedParks.filter((p) => p.park.id !== selected?.id),
    [projectedParks, selected?.id],
  )
  const selectedPin = useMemo(
    () => projectedParks.find((p) => p.park.id === selected?.id) || null,
    [projectedParks, selected?.id],
  )

  const selectedCountry = selected ? orderedCountries.find((c) => c.id === selected.country) : null
  const selectedFlag = selected ? getCountryFlagSrc(selected.country, selectedCountry?.flag) : null
  const mapHref = focusCountry !== 'all' ? `/map?country=${focusCountry}` : '/map'

  return (
    <section className="bg-[#EAE4DA] py-8 lg:py-9">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-[580px]">
            <h2 className="font-editorial text-[30px] font-light leading-[1.1] text-[#262421] sm:text-[36px]">
              Across Africa&apos;s Great Reserves
            </h2>
            <p className="mt-1 text-[13.5px] font-light text-[#5E5850]">
              {`${parks.length} mapped reserves across ${orderedCountries.length} safari ${
                orderedCountries.length === 1 ? 'country' : 'countries'
              }.`}
            </p>
          </div>

          <Link
            href={mapHref}
            className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-4 py-2 text-[13px] font-normal text-white hover:bg-[#9F5F41]"
          >
            <AfricaIcon size={15} />
            <span>Open full map</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {/* Country quick-zoom pills with flags */}
        <div
          role="group"
          aria-label="Zoom map to country"
          className="mt-3.5 flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            onClick={() => handleCountryFocus('all')}
            aria-pressed={focusCountry === 'all'}
            className={`tactile whitespace-nowrap rounded-[3px] border px-3.5 py-1.5 text-[12.5px] ${
              focusCountry === 'all'
                ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                : 'border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:text-[#262421]'
            }`}
          >
            All {orderedCountries.length} countries
          </button>

          {orderedCountries.map((country) => {
            const active = focusCountry === country.id
            const flagSrc = getCountryFlagSrc(country.id, country.flag)
            return (
              <button
                key={country.id}
                type="button"
                onClick={() => handleCountryFocus(country.id)}
                aria-pressed={active}
                className={`tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] border px-3.5 py-1.5 text-[12.5px] ${
                  active
                    ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                    : 'border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:text-[#262421]'
                }`}
              >
                {flagSrc ? (
                  <img
                    src={flagSrc}
                    alt=""
                    aria-hidden="true"
                    className="h-3 w-4.5 shrink-0 rounded-[1px] border border-black/10 object-cover"
                  />
                ) : null}
                <span>{country.name}</span>
              </button>
            )
          })}
        </div>

        <div className="mt-4 grid items-start gap-7 lg:grid-cols-12 lg:gap-9">
          {/* Left: Tightly Framed 6-Country Warm Linen Cartographic Africa SVG */}
          <div className="min-w-0 lg:col-span-7">
            <div className="relative overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#E5DFD4]">
              <div className="aspect-[11/10] w-full sm:aspect-[16/11]">
                {mapData ? (
                  <svg
                    viewBox={activeZoom.viewBox}
                    className="h-full w-full select-none"
                    role="img"
                    aria-label="Interactive map of East and Southern African safari regions"
                  >
                    {mapData.countries.map((c) => {
                      const slug = activeIsoToSlug[c.code]
                      const isSafari = Boolean(slug)
                      const isFocused = slug && focusCountry === slug
                      const isHovered = slug && hoveredSlug === slug

                      const fill = isFocused
                        ? '#D1BFA9'
                        : isHovered
                          ? '#D7C8B5'
                          : isSafari
                            ? '#DDD4C5'
                            : '#ECE6DC'

                      const stroke = isFocused
                        ? '#B87352'
                        : isHovered
                          ? '#9F5F41'
                          : isSafari
                            ? 'rgba(184,115,82,0.56)'
                            : 'rgba(43,41,38,0.12)'

                      return (
                        <path
                          key={c.code}
                          d={c.d}
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={(isFocused ? 30 : isSafari ? 20 : 12) * scale}
                          onMouseEnter={() => {
                            if (slug) setHoveredSlug(slug)
                          }}
                          onMouseLeave={() => {
                            if (slug) setHoveredSlug((prev) => (prev === slug ? null : prev))
                          }}
                          onClick={() => {
                            if (slug) router.push(`/map?country=${slug}`)
                          }}
                          className={isSafari ? 'cursor-pointer' : undefined}
                        >
                          <title>
                            {isSafari ? `${c.name} (Click to open on Safari Map)` : c.name}
                          </title>
                        </path>
                      )
                    })}

                    {mapData.lakes.map((d, i) => (
                      <path
                        key={i}
                        d={d}
                        fill="#EAE4DA"
                        stroke="rgba(43,41,38,0.16)"
                        strokeWidth={10 * scale}
                        pointerEvents="none"
                      />
                    ))}

                    {nonSelectedPins.map(({ park, x, y }) => {
                      const inFocus = focusCountry === 'all' || park.country === focusCountry
                      return (
                        <g
                          key={park.id}
                          transform={`translate(${x}, ${y})`}
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedId(park.id)
                          }}
                          className="cursor-pointer"
                        >
                          <circle r={170 * scale} fill="transparent" />
                          <circle
                            r={64 * scale}
                            fill="#5E5850"
                            fillOpacity={inFocus ? 0.9 : 0.34}
                            stroke="#FCFBF8"
                            strokeWidth={18 * scale}
                          />
                          <title>
                            {park.name} ({getCountryName(park.country)})
                          </title>
                        </g>
                      )
                    })}

                    {selectedPin && (
                      <g
                        transform={`translate(${selectedPin.x}, ${selectedPin.y})`}
                        onClick={(e) => {
                          e.stopPropagation()
                          router.push(`/map?park=${selectedPin.park.id}`)
                        }}
                        className="cursor-pointer"
                      >
                        <circle
                          r={230 * scale}
                          fill="rgba(184, 115, 82, 0.18)"
                          stroke="#B87352"
                          strokeWidth={22 * scale}
                        />
                        <circle
                          r={98 * scale}
                          fill="#B87352"
                          stroke="#FCFBF8"
                          strokeWidth={26 * scale}
                        />
                        <text
                          x={165 * scale}
                          y={44 * scale}
                          fill="#262421"
                          fontSize={195 * scale}
                          fontWeight="500"
                          style={{
                            paintOrder: 'stroke',
                            stroke: '#EAE4DA',
                            strokeWidth: 70 * scale,
                          }}
                        >
                          {selectedPin.park.name}
                        </text>
                        <title>{selectedPin.park.name} (Click to inspect on full map)</title>
                      </g>
                    )}
                  </svg>
                ) : (
                  <div className="flex h-full items-center justify-center text-[14px] font-light text-[#867E74]">
                    Drawing map…
                  </div>
                )}
              </div>

              {selected && (
                <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8]/94 px-3 py-1.5 text-[12px] text-[#262421] backdrop-blur-sm">
                    <span className="h-2 w-2 rounded-full bg-[#B87352]" />
                    <span className="font-normal">{selected.name}</span>
                    <span className="tabular-nums hidden text-[#867E74] sm:inline">
                      · {formatCoords(selected.lat, selected.lng)}
                    </span>
                  </div>
                  <span className="hidden rounded-[3px] border border-[rgba(43,41,38,0.1)] bg-[#FCFBF8]/88 px-2.5 py-1 text-[11px] font-light text-[#5E5850] backdrop-blur-sm sm:inline">
                    Tap any reserve pin to preview
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right: Selected Region Editorial Story & Quick Peek Safaris */}
          <div className="min-w-0 lg:col-span-5">
            {selected && (
              <div>
                <div className="overflow-hidden rounded-[3px] bg-[#DFD7CA]">
                  <img
                    src={assetPath(selected.pic)}
                    alt={selected.name}
                    className="aspect-[16/9] w-full object-cover"
                  />
                </div>

                <div className="mt-3 flex items-center gap-2 text-[12px] font-light tracking-[0.03em] text-[#867E74]">
                  {selectedFlag ? (
                    <img
                      src={selectedFlag}
                      alt=""
                      aria-hidden="true"
                      className="h-3.5 w-5 shrink-0 rounded-[2px] border border-black/10 object-cover"
                    />
                  ) : null}
                  <span>
                    {getCountryName(selected.country)} · {selected.region}
                  </span>
                </div>

                <h3 className="mt-1 font-editorial text-[28px] font-light leading-tight text-[#262421]">
                  {selected.name}
                </h3>

                <p className="mt-1.5 max-w-[46ch] text-[14px] font-light leading-[1.6] text-[#5E5850]">
                  {selected.summary}
                </p>

                {previewTrips.length > 0 && (
                  <div className="mt-3 divide-y divide-[rgba(43,41,38,0.12)] border-y border-[rgba(43,41,38,0.12)]">
                    {previewTrips.map((trip) => (
                      <div
                        key={trip.id}
                        className="flex items-center justify-between gap-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-[11.5px] text-[#867E74]">
                            <span className="tabular-nums font-medium text-[#8C4E31]">
                              {trip.id}
                            </span>
                            <span>·</span>
                            <span className="tabular-nums">{formatDaysLabel(trip.days)}</span>
                            <span>·</span>
                            <span className="tabular-nums text-[#262421]">
                              From {formatUsd(trip.fromPrice)}
                            </span>
                          </div>
                          <Link
                            href={`/safaris/${trip.id}`}
                            className="mt-0.5 block truncate font-editorial text-[19px] font-normal text-[#262421] transition-colors hover:text-[#B87352]"
                          >
                            {trip.title}
                          </Link>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openQuickPeek(trip.id)}
                            aria-label={`Quick peek ${trip.title}`}
                            className="tactile inline-flex items-center gap-1 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-2.5 py-1.5 text-[11.5px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                          >
                            <Eye size={13} />
                            <span>Peek</span>
                          </button>
                          <Link
                            href={`/safaris/${trip.id}`}
                            aria-label={`Open ${trip.title}`}
                            className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] bg-[#262421] text-white hover:bg-[#B87352]"
                          >
                            <ArrowRight size={12} />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3.5 flex flex-wrap items-center gap-5 text-[13px]">
                  <Link
                    href={`/destinations/${selected.id}`}
                    className="tactile inline-flex items-center gap-1.5 whitespace-nowrap text-[#262421] hover:text-[#B87352]"
                  >
                    <span>Explore {selected.name}</span>
                    <ArrowRight size={14} />
                  </Link>
                  <Link
                    href={`/map?park=${selected.id}`}
                    className="tactile inline-flex items-center gap-1 whitespace-nowrap text-[#5E5850] hover:text-[#B87352]"
                  >
                    <MapPin size={13} />
                    <span>Inspect on full map</span>
                  </Link>
                </div>
              </div>
            )}

            {/* Quiet switcher for featured iconic reserves */}
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-[rgba(43,41,38,0.12)] pt-3.5">
              {featured.map((park) => {
                const active = park.id === selected?.id
                return (
                  <button
                    key={park.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(park.id)
                      setFocusCountry('all')
                    }}
                    className={`tactile text-[13px] ${
                      active
                        ? 'font-medium text-[#B87352] underline decoration-[#B87352]/60 underline-offset-4'
                        : 'font-light text-[#5E5850] hover:text-[#262421]'
                    }`}
                  >
                    {park.name}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
