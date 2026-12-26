'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Bed, Compass, ForkKnife, Mountains } from '@phosphor-icons/react'
import {
  loadAfricaMap,
  projectPoint,
  type AfricaMapData,
} from '@/lib/africaMap'
import {
  getRouteTransferNote,
  resolveTripRouteMap,
  type ResolvedRouteMap,
  type RoutePin,
} from '@/lib/routeMaps'
import type { Destination, Trip } from '@/lib/types'

interface CanvasPoint {
  x: number // 0..900
  y: number // 0..600
  name: string
  key: string
}

interface SafariRouteMapCanvasProps {
  resolved: ResolvedRouteMap
  activeIdx: number
  onSelectIdx: (idx: number) => void
  stageLabel?: string
  alt?: string
  compact?: boolean
}

export function SafariRouteMapCanvas({
  resolved,
  activeIdx,
  onSelectIdx,
  stageLabel = 'Day',
  alt = 'Safari route map',
  compact = false,
}: SafariRouteMapCanvasProps) {
  const [africaMap, setAfricaMap] = useState<AfricaMapData | null>(null)
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const isDynamicRelief = Boolean(resolved.imageSrc?.startsWith('/api/relief-map'))
  const isReliefLoading = isDynamicRelief && loadedSrc !== resolved.imageSrc

  useEffect(() => {
    if (!isDynamicRelief || !resolved.imageSrc) return
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoadedSrc(resolved.imageSrc)
    }
  }, [isDynamicRelief, resolved.imageSrc])

  useEffect(() => {
    if (resolved.mode !== 'vector') return
    let active = true
    loadAfricaMap()
      .then((data) => {
        if (active) setAfricaMap(data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [resolved.mode])

  // Compute unified 900x600 canvas coordinates for either Relief or Full-Africa Vector mode
  const projected = useMemo(() => {
    if (resolved.mode === 'relief') {
      return {
        viewBox: null as string | null,
        origin: resolved.origin
          ? { x: resolved.origin.x, y: resolved.origin.y, name: resolved.origin.name, key: resolved.origin.key }
          : null,
        points: resolved.points.map((p): CanvasPoint => ({
          x: p.x,
          y: p.y,
          name: p.name,
          key: p.key,
        })),
      }
    }

    if (!africaMap) {
      return { viewBox: null as string | null, origin: null as CanvasPoint | null, points: [] as CanvasPoint[] }
    }

    const rawOrigin = resolved.origin
      ? { ...resolved.origin, xy: projectPoint(africaMap, resolved.origin.lat, resolved.origin.lng) }
      : null
    const rawPts = resolved.points.map((p) => ({
      ...p,
      xy: projectPoint(africaMap, p.lat, p.lng),
    }))
    const allXY = rawOrigin ? [rawOrigin.xy, ...rawPts.map((p) => p.xy)] : rawPts.map((p) => p.xy)

    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    for (const [wx, wy] of allXY) {
      if (wx < minX) minX = wx
      if (wx > maxX) maxX = wx
      if (wy < minY) minY = wy
      if (wy > maxY) maxY = wy
    }

    const rawSpanX = Math.max(maxX - minX, 720)
    const rawSpanY = Math.max(maxY - minY, 480)
    const padX = Math.max(rawSpanX * 0.28, 220)
    const padY = Math.max(rawSpanY * 0.28, 160)
    let vw = rawSpanX + padX * 2
    let vh = rawSpanY + padY * 2

    // Lock exact 3:2 aspect ratio to match the 900x600 overlay canvas
    if (vw / vh > 1.5) {
      vh = vw / 1.5
    } else {
      vw = vh * 1.5
    }

    const cx = (minX + maxX) / 2
    const cy = (minY + maxY) / 2
    const vx = cx - vw / 2
    const vy = cy - vh / 2

    const toCanvas = (xy: [number, number]) => ({
      x: ((xy[0] - vx) / vw) * 900,
      y: ((xy[1] - vy) / vh) * 600,
    })

    return {
      viewBox: `${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`,
      origin: rawOrigin
        ? { ...toCanvas(rawOrigin.xy), name: rawOrigin.name, key: rawOrigin.key }
        : null,
      points: rawPts.map((p): CanvasPoint => ({
        ...toCanvas(p.xy),
        name: p.name,
        key: p.key,
      })),
    }
  }, [resolved, africaMap])

  const safeIdx = projected.points.length > 0 ? Math.min(activeIdx, projected.points.length - 1) : 0
  const active = projected.points[safeIdx]

  const visibleMarkerIndices = useMemo(() => {
    if (projected.points.length === 0) return new Set<number>()
    const activePoint = projected.points[safeIdx]
    const shown: CanvasPoint[] = activePoint ? [activePoint] : []
    const visible = new Set<number>([safeIdx])
    const minSpacing = compact ? 58 : 72

    projected.points.forEach((pt, idx) => {
      if (idx === safeIdx) return
      if (shown.some((existing) => Math.hypot(existing.x - pt.x, existing.y - pt.y) < minSpacing)) {
        return
      }
      shown.push(pt)
      visible.add(idx)
    })

    return visible
  }, [projected.points, safeIdx, compact])

  const polylinePoints = [projected.origin, ...projected.points]
    .filter((pt): pt is CanvasPoint => Boolean(pt))
    .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(' ')

  const clampedLeftPct = active ? Math.min(80, Math.max(20, active.x / 9)) : 50
  const topPct = active ? active.y / 6 : 50
  const flipLabelBelow = active ? active.y < 145 : false

  return (
    <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA]">
      {resolved.mode === 'relief' && resolved.imageSrc ? (
        <>
          <img
            ref={imgRef}
            src={resolved.imageSrc}
            alt={alt}
            onLoad={() => setLoadedSrc(resolved.imageSrc)}
            onError={() => setLoadedSrc(resolved.imageSrc)}
            className={`h-full w-full object-cover select-none transition-opacity duration-200 ${
              isReliefLoading ? 'opacity-40' : 'opacity-100'
            }`}
          />
          {isReliefLoading ? (
            <span className="pointer-events-none absolute right-2.5 bottom-2.5 z-[6] rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8]/90 px-2 py-0.5 text-[11px] font-medium text-[#5E5850]">
              Rendering relief map...
            </span>
          ) : null}
        </>
      ) : africaMap && projected.viewBox ? (
        <svg
          viewBox={projected.viewBox}
          preserveAspectRatio="none"
          aria-label={alt}
          className="block h-full w-full select-none"
        >
          <rect x={-24000} y={-24000} width={48000} height={48000} fill="#E4DDD0" />
          <g>
            {africaMap.countries.map((c) => (
              <path
                key={c.code}
                d={c.d}
                fill={c.africa ? '#DDD4C5' : '#ECE7DE'}
                stroke={c.africa ? 'rgba(184,115,82,0.45)' : 'rgba(43,41,38,0.16)'}
                strokeWidth={c.africa ? 1.05 : 0.75}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
          <g pointerEvents="none">
            {africaMap.lakes.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="#C7DAE3"
                stroke="rgba(43,41,38,0.16)"
                strokeWidth={0.75}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
        </svg>
      ) : (
        <div className="flex h-full w-full items-center justify-center text-[12.5px] text-[#635B52]">
          Drawing route map...
        </div>
      )}

      {/* Dashed SVG Route Polyline with warm-paper halo */}
      {polylinePoints ? (
        <svg
          viewBox="0 0 900 600"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <polyline
            points={polylinePoints}
            fill="none"
            stroke="rgba(252,251,248,0.88)"
            strokeWidth="6"
            strokeDasharray="8 7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points={polylinePoints}
            fill="none"
            stroke="#262421"
            strokeWidth="3"
            strokeDasharray="8 7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}

      {/* Optional Origin Dot */}
      {projected.origin ? (
        <span
          title={`Start: ${projected.origin.name}`}
          aria-hidden="true"
          style={{
            left: `${projected.origin.x / 9}%`,
            top: `${projected.origin.y / 6}%`,
          }}
          className="pointer-events-none absolute z-[5] h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#FCFBF8] bg-[#B87352] shadow-sm"
        />
      ) : null}

      {/* Numbered Circular Day Markers */}
      {projected.points.map((pt, idx) => {
        if (!visibleMarkerIndices.has(idx)) return null
        const isActive = idx === safeIdx
        return (
          <button
            key={`${pt.key}-${idx}`}
            type="button"
            onClick={() => onSelectIdx(idx)}
            aria-label={`${stageLabel} ${idx + 1}, ${pt.name}`}
            aria-pressed={isActive}
            style={{
              left: `${pt.x / 9}%`,
              top: `${pt.y / 6}%`,
            }}
            className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full tabular-nums font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B87352] ${
              compact ? 'h-6 w-6 text-[11px]' : 'h-7 w-7 text-[12px] sm:h-8 sm:w-8'
            } ${
              isActive
                ? 'z-20 scale-110 border-2 border-[#FCFBF8] bg-[#B87352] text-white shadow-md'
                : 'z-10 border border-[rgba(43,41,38,0.28)] bg-[#FCFBF8] text-[#262421] shadow-sm hover:border-[#B87352] hover:text-[#B87352]'
            }`}
          >
            {idx + 1}
          </button>
        )
      })}

      {/* Floating Active Place Label */}
      {active ? (
        <span
          aria-hidden="true"
          style={{
            left: `${clampedLeftPct}%`,
            top: `${topPct}%`,
            transform: flipLabelBelow
              ? 'translate(-50%, 19px)'
              : 'translate(-50%, calc(-100% - 19px))',
          }}
          className="pointer-events-none absolute z-30 max-w-[54%] truncate whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8]/95 px-2.5 py-1 text-[12px] font-medium text-[#262421] shadow-sm backdrop-blur-[2px]"
        >
          {active.name}
        </span>
      ) : null}
    </div>
  )
}

interface SafariRouteMapProps {
  trip: Trip
  parks: Destination[]
  onJumpToDay: (dayIndex: number) => void
}

function getFallbackLodging(trip: Trip, index: number): { stay: string; meals: string } {
  const night = index + 1
  if (night >= trip.days) return { stay: '', meals: '' }
  if (!Array.isArray(trip.lodging) || trip.lodging.length === 0) return { stay: '', meals: '' }

  const row = trip.lodging.find((item) => {
    if (!Array.isArray(item) || typeof item[0] !== 'string') return false
    const match = item[0].match(/(\d+)(?:\s*[-–]\s*(\d+))?/)
    if (!match) return false
    const start = Number(match[1])
    const end = match[2] ? Number(match[2]) : start
    return night >= start && night <= end
  })

  if (!Array.isArray(row)) return { stay: '', meals: '' }
  const rawStay = (row[1] || '').replace(/^\+\d+\s+Photos\s+/i, '').trim()
  const stay = /no accommodation|end of tour/i.test(rawStay) ? '' : rawStay.split(':')[0].trim()
  const meals = typeof row[2] === 'string' ? row[2].trim() : ''
  return { stay, meals }
}

export function SafariRouteMap({ trip, parks, onJumpToDay }: SafariRouteMapProps) {
  const resolved = useMemo(() => resolveTripRouteMap(trip, parks), [trip, parks])
  const [activeIdx, setActiveIdx] = useState(0)

  const count = resolved?.points.length ?? 0
  const safeIdx = count > 0 ? Math.min(activeIdx, count - 1) : 0

  if (!resolved || resolved.points.length === 0) return null

  const active: RoutePin = resolved.points[safeIdx]
  const fromPin = safeIdx > 0 ? resolved.points[safeIdx - 1] : resolved.origin
  const stageLabel = trip.days === 1 && count > 1 ? 'Stop' : 'Day'
  const stageLower = stageLabel.toLowerCase()

  const rawHeading = trip.route[safeIdx]?.[0] || active.name
  const cleanedHeading =
    rawHeading.replace(/^Day\s+\d+\s*[:–-]?\s*/i, '').trim() || rawHeading

  const dayMeta = trip.dayMeta?.[safeIdx]
  const fallbackLodging = getFallbackLodging(trip, safeIdx)
  const transferLine = getRouteTransferNote(trip, safeIdx, fromPin?.key, active.key)
  const stayLine = dayMeta?.stay?.trim() || fallbackLodging.stay
  const mealsLine = dayMeta?.meals?.trim() || fallbackLodging.meals

  return (
    <section
      aria-label="Interactive safari route map"
      className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 sm:p-6"
    >
      <div className="grid items-center gap-6 md:grid-cols-12">
        {/* Left 7 Cols: Interactive 3:2 Relief or Full-Africa Auto-Zoom Map */}
        <div className="min-w-0 md:col-span-7">
          <SafariRouteMapCanvas
            resolved={resolved}
            activeIdx={safeIdx}
            onSelectIdx={setActiveIdx}
            stageLabel={stageLabel}
            alt={`${trip.title} route map`}
          />
        </div>

        {/* Right 5 Cols: Interactive Day Stepper + Live Route Details */}
        <div className="min-w-0 space-y-4 md:col-span-5">
          <div
            role="group"
            aria-label={`Explore the route by ${stageLower}`}
            className="flex flex-wrap items-center gap-1.5"
          >
            {resolved.points.map((pt, idx) => {
              const isActive = idx === safeIdx
              return (
                <button
                  key={`${pt.key}-step-${idx}`}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`${stageLabel} ${idx + 1}, ${pt.name}`}
                  aria-pressed={isActive}
                  className={`tactile flex h-8 w-8 items-center justify-center rounded-full border tabular-nums text-[12.5px] ${
                    isActive
                      ? 'border-[#B87352] bg-[#B87352] font-medium text-white'
                      : 'border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] font-normal text-[#5E5850] hover:border-[#B87352] hover:text-[#262421]'
                  }`}
                >
                  {idx + 1}
                </button>
              )
            })}
          </div>

          <div aria-live="polite" className="space-y-2.5">
            <p className="tabular-nums text-[12px] font-medium text-[#9F5F41]">
              {stageLabel} {safeIdx + 1} of {count} ·{' '}
              {fromPin && fromPin.name !== active.name
                ? `${fromPin.name} \u2192 ${active.name}`
                : active.name}
            </p>

            <h3 className="font-editorial text-[24px] font-normal leading-snug text-[#262421]">
              {cleanedHeading}
            </h3>

            {transferLine || stayLine || mealsLine ? (
              <dl className="space-y-1.5 pt-0.5 text-[13px] font-light text-[#5E5850]">
                {transferLine ? (
                  <div className="flex items-start gap-2">
                    {transferLine.startsWith('Trek') ? (
                      <Mountains size={14} className="mt-0.5 shrink-0 text-[#B87352]" />
                    ) : (
                      <Compass size={14} className="mt-0.5 shrink-0 text-[#B87352]" />
                    )}
                    <dd className="min-w-0 leading-snug">{transferLine}</dd>
                  </div>
                ) : null}

                {stayLine ? (
                  <div className="flex items-start gap-2">
                    <Bed size={14} className="mt-0.5 shrink-0 text-[#B87352]" />
                    <dd className="min-w-0 leading-snug">
                      <span className="font-normal text-[#262421]">Overnight · </span>
                      <span>{stayLine}</span>
                    </dd>
                  </div>
                ) : null}

                {mealsLine ? (
                  <div className="flex items-start gap-2">
                    <ForkKnife size={14} className="mt-0.5 shrink-0 text-[#B87352]" />
                    <dd className="min-w-0 leading-snug">
                      <span className="font-normal text-[#262421]">Meals · </span>
                      <span>{mealsLine}</span>
                    </dd>
                  </div>
                ) : null}
              </dl>
            ) : null}
          </div>

          {trip.route[safeIdx] ? (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onJumpToDay(safeIdx)}
                className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3.5 py-2 text-[13px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
              >
                <span>
                  Read {stageLower} {safeIdx + 1}
                </span>
                <ArrowRight size={14} />
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <p className="mt-4 text-[12px] font-light text-[#867E74]">
        Approximate areas and connections. Allow extra time for stops and road conditions. For planning only.
      </p>
    </section>
  )
}
