'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { MapTrifold } from '@phosphor-icons/react'

interface WorldCountryShape {
  code: string
  name: string
  d: string
}

interface WorldMarker {
  code: string
  name: string
  x: number
  y: number
}

interface WorldMapAsset {
  viewBox: [number, number, number, number]
  countries: WorldCountryShape[]
  markers?: WorldMarker[]
}

export interface CountryDensityMetric {
  code?: string
  country: string
  visitors: number
  pageviews?: number
}

interface StudioWorldDensityMapProps {
  countries: CountryDensityMetric[]
  posthogUrl: string
  hoveredCode: string | null
  onHoverCode: (code: string | null) => void
}

const DENSITY_RAMP = ['#ECCFC0', '#DFA98C', '#CD8763', '#B87352', '#8C4E31'] as const
const EMPTY_LAND_FILL = '#EFECE6'

const COUNTRY_NAME_ALIASES: Record<string, string> = {
  'united states': 'US',
  'united states of america': 'US',
  usa: 'US',
  'the netherlands': 'NL',
  netherlands: 'NL',
  czechia: 'CZ',
  'czech republic': 'CZ',
  'united kingdom': 'GB',
  uk: 'GB',
  'great britain': 'GB',
  'south korea': 'KR',
  'republic of korea': 'KR',
  'north korea': 'KP',
  russia: 'RU',
  'russian federation': 'RU',
  vietnam: 'VN',
  'viet nam': 'VN',
  turkiye: 'TR',
  turkey: 'TR',
  'tanzania, united republic of': 'TZ',
  'ivory coast': 'CI',
  "cote d'ivoire": 'CI',
  'dr congo': 'CD',
  'democratic republic of the congo': 'CD',
  'republic of the congo': 'CG',
  eswatini: 'SZ',
  swaziland: 'SZ',
  'north macedonia': 'MK',
  palestine: 'PS',
  taiwan: 'TW',
  'hong kong': 'HK',
  singapore: 'SG',
  'united arab emirates': 'AE',
  uae: 'AE',
}

let worldMapPromise: Promise<WorldMapAsset> | null = null

function loadWorldMap(): Promise<WorldMapAsset> {
  worldMapPromise ??= fetch('/assets/world-map.json').then((res) => {
    if (!res.ok) throw new Error('Failed to load world map')
    return res.json() as Promise<WorldMapAsset>
  })
  worldMapPromise.catch(() => {
    worldMapPromise = null
  })
  return worldMapPromise
}

export function resolveCountryIso(
  metric: { code?: string; country: string },
  nameToIso?: Map<string, string>,
): string {
  const rawCode = (metric.code || '').trim().toUpperCase()
  if (/^[A-Z]{2}$/.test(rawCode)) return rawCode
  const norm = metric.country
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  if (COUNTRY_NAME_ALIASES[norm]) return COUNTRY_NAME_ALIASES[norm]
  if (nameToIso?.has(norm)) return nameToIso.get(norm)!
  return ''
}

function fillForVisitors(visitors: number, maxVisitors: number): string {
  if (visitors <= 0 || maxVisitors <= 0) return EMPTY_LAND_FILL
  const ratio = Math.min(1, Math.max(0, visitors / maxVisitors))
  // Slightly curved ramp so mid-tier countries stay visibly distinct next to the top country
  const curved = Math.pow(ratio, 0.55)
  const idx = Math.min(DENSITY_RAMP.length - 1, Math.floor(curved * DENSITY_RAMP.length))
  return DENSITY_RAMP[idx]
}

export function StudioWorldDensityMap({
  countries,
  posthogUrl,
  hoveredCode,
  onHoverCode,
}: StudioWorldDensityMapProps) {
  const [mapData, setMapData] = useState<WorldMapAsset | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let active = true
    loadWorldMap()
      .then((asset) => {
        if (active) setMapData(asset)
      })
      .catch(() => {
        if (active) setLoadFailed(true)
      })
    return () => {
      active = false
    }
  }, [])

  const { nameToIso, codeToName } = useMemo(() => {
    const byName = new Map<string, string>()
    const byCode = new Map<string, string>()
    if (mapData) {
      for (const c of mapData.countries) {
        byName.set(c.name.trim().toLowerCase(), c.code)
        byCode.set(c.code, c.name)
      }
      for (const m of mapData.markers || []) {
        byName.set(m.name.trim().toLowerCase(), m.code)
        byCode.set(m.code, m.name)
      }
    }
    return { nameToIso: byName, codeToName: byCode }
  }, [mapData])

  const { statsByCode, totalVisitors, maxVisitors, activeCountriesCount } = useMemo(() => {
    const map = new Map<string, { code: string; name: string; visitors: number; pageviews: number }>()
    let total = 0
    for (const item of countries) {
      if (item.visitors <= 0) continue
      total += item.visitors
      const iso = resolveCountryIso(item, nameToIso)
      if (!iso) continue
      const existing = map.get(iso)
      if (existing) {
        existing.visitors += item.visitors
        existing.pageviews += item.pageviews || 0
      } else {
        map.set(iso, {
          code: iso,
          name: item.country !== 'Unknown' ? item.country : codeToName.get(iso) || iso,
          visitors: item.visitors,
          pageviews: item.pageviews || 0,
        })
      }
    }
    let maxV = 0
    for (const entry of map.values()) {
      if (entry.visitors > maxV) maxV = entry.visitors
    }
    return {
      statsByCode: map,
      totalVisitors: total,
      maxVisitors: maxV,
      activeCountriesCount: map.size,
    }
  }, [countries, nameToIso, codeToName])

  const hoveredInfo = useMemo(() => {
    if (!hoveredCode) return null
    const stat = statsByCode.get(hoveredCode)
    const name = stat?.name || codeToName.get(hoveredCode) || hoveredCode
    const visitors = stat?.visitors || 0
    const pageviews = stat?.pageviews || 0
    const sharePct =
      totalVisitors > 0 && visitors > 0 ? Math.max(1, Math.round((visitors / totalVisitors) * 100)) : 0
    return { code: hoveredCode, name, visitors, pageviews, sharePct }
  }, [hoveredCode, statsByCode, codeToName, totalVisitors])

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect()
    if (!rect) return
    setPointerPos({
      x: Math.max(12, Math.min(rect.width - 12, e.clientX - rect.left)),
      y: Math.max(12, Math.min(rect.height - 12, e.clientY - rect.top)),
    })
  }

  const visibleMarkers = useMemo(() => {
    if (!mapData?.markers) return []
    return mapData.markers.filter(
      (m) => (statsByCode.get(m.code)?.visitors || 0) > 0 || hoveredCode === m.code,
    )
  }, [mapData, statsByCode, hoveredCode])

  const viewBox = mapData ? mapData.viewBox.join(' ') : '0 0 800 362'

  return (
    <div className="flex h-full flex-col rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-5">
      <div className="flex items-center justify-between gap-2 border-b border-[rgba(43,41,38,0.09)] pb-3">
        <div className="flex items-center gap-2">
          <MapTrifold size={16} className="text-[#B87352]" />
          <h3 className="text-[14.5px] font-semibold text-[#1F1D1A]">Visitor Density Map</h3>
        </div>
        <div className="flex items-center gap-2.5 text-[11.5px]">
          {activeCountriesCount > 0 && (
            <span className="tabular-nums text-[#635B52]">
              {activeCountriesCount} {activeCountriesCount === 1 ? 'country' : 'countries'}
            </span>
          )}
          <a
            href={`${posthogUrl}/web`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#8C4E31] hover:underline"
          >
            PostHog
          </a>
        </div>
      </div>

      <div
        ref={stageRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => {
          setPointerPos(null)
          onHoverCode(null)
        }}
        className="relative mt-3 flex flex-1 items-center justify-center overflow-hidden rounded-[5px] border border-[rgba(43,41,38,0.08)] bg-[#F7F4EF] px-2 py-2.5"
      >
        {loadFailed ? (
          <p className="py-12 text-center text-[12.5px] text-[#635B52]">
            Could not load world map geometry.
          </p>
        ) : !mapData ? (
          <div className="aspect-[800/362] w-full animate-pulse rounded-[4px] bg-[#EFECE6]" />
        ) : (
          <svg
            viewBox={viewBox}
            role="img"
            aria-label="Global visitor density map by country"
            className="block h-auto w-full select-none"
          >
            <g>
              {mapData.countries.map((shape) => {
                const visitors = statsByCode.get(shape.code)?.visitors || 0
                const isHovered = hoveredCode === shape.code
                const fill = fillForVisitors(visitors, maxVisitors)
                return (
                  <path
                    key={shape.code}
                    d={shape.d}
                    fill={fill}
                    stroke={isHovered ? '#1F1D1A' : visitors > 0 ? '#FAF7F2' : '#D9D2C7'}
                    strokeWidth={isHovered ? 1.25 : 0.65}
                    vectorEffect="non-scaling-stroke"
                    className="cursor-pointer transition-colors duration-150"
                    onMouseEnter={() => onHoverCode(shape.code)}
                    onFocus={() => onHoverCode(shape.code)}
                    onBlur={() => onHoverCode(null)}
                  />
                )
              })}
              {visibleMarkers.map((marker) => {
                const visitors = statsByCode.get(marker.code)?.visitors || 0
                const isHovered = hoveredCode === marker.code
                const fill = fillForVisitors(visitors, maxVisitors)
                return (
                  <circle
                    key={marker.code}
                    cx={marker.x}
                    cy={marker.y}
                    r={isHovered ? 5.5 : 4}
                    fill={fill}
                    stroke={isHovered ? '#1F1D1A' : '#FCFBF8'}
                    strokeWidth={1.3}
                    className="cursor-pointer transition-all duration-150"
                    onMouseEnter={() => onHoverCode(marker.code)}
                  />
                )
              })}
            </g>
          </svg>
        )}

        {hoveredInfo && (
          <div
            style={
              pointerPos
                ? {
                    left: pointerPos.x,
                    top: pointerPos.y,
                    transform: `translate(${
                      pointerPos.x > (stageRef.current?.clientWidth || 400) * 0.62 ? '-106%' : '12px'
                    }, ${pointerPos.y < 76 ? '14px' : '-110%'})`,
                  }
                : { right: 10, top: 10 }
            }
            className="pointer-events-none absolute z-20 min-w-[152px] rounded-[5px] border border-[rgba(43,41,38,0.16)] bg-[#1F1D1A]/95 px-2.5 py-2 text-[#FCFBF8] shadow-[0_8px_22px_rgba(29,28,25,0.22)]"
          >
            <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold">
              <span className="truncate">{hoveredInfo.name}</span>
              <span className="rounded-[2px] bg-white/15 px-1 py-0.5 font-mono text-[9.5px] text-[#E6DDD1]">
                {hoveredInfo.code}
              </span>
            </div>
            <div className="mt-1 tabular-nums text-[11px] text-[#E6DDD1]">
              {hoveredInfo.visitors > 0 ? (
                <>
                  <span className="font-semibold text-white">
                    {hoveredInfo.visitors.toLocaleString()}
                  </span>{' '}
                  {hoveredInfo.visitors === 1 ? 'visitor' : 'visitors'} ({hoveredInfo.sharePct}%)
                  {hoveredInfo.pageviews > 0
                    ? ` · ${hoveredInfo.pageviews.toLocaleString()} views`
                    : ''}
                </>
              ) : (
                'No visitors in range'
              )}
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#635B52]">
        <div className="flex items-center gap-2">
          <span className="tabular-nums">0</span>
          <div
            aria-hidden="true"
            className="h-2 w-28 rounded-full border border-[rgba(43,41,38,0.1)]"
            style={{
              background: `linear-gradient(90deg, ${EMPTY_LAND_FILL} 0%, ${DENSITY_RAMP.join(', ')})`,
            }}
          />
          <span className="tabular-nums">
            {maxVisitors > 0 ? `${maxVisitors.toLocaleString()} visitors` : 'No traffic'}
          </span>
        </div>
        <span className="truncate text-[11px] text-[#867E74]">
          {hoveredInfo
            ? `${hoveredInfo.name}: ${hoveredInfo.visitors.toLocaleString()}`
            : 'Hover a country to inspect'}
        </span>
      </div>
    </div>
  )
}
