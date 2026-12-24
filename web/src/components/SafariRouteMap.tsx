'use client'

import { useMemo, useState } from 'react'
import { ArrowRight, Bed, Compass, ForkKnife, Mountains } from '@phosphor-icons/react'
import {
  getRouteTransferNote,
  resolveTripRouteMap,
  type RoutePin,
} from '@/lib/routeMaps'
import type { Destination, Trip } from '@/lib/types'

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

  const visibleMarkerIndices = useMemo(() => {
    if (!resolved || resolved.points.length === 0) return new Set<number>()
    const activePoint = resolved.points[safeIdx]
    const shown: RoutePin[] = activePoint ? [activePoint] : []
    const visible = new Set<number>([safeIdx])

    resolved.points.forEach((pt, idx) => {
      if (idx === safeIdx) return
      if (shown.some((existing) => Math.hypot(existing.x - pt.x, existing.y - pt.y) < 75)) {
        return
      }
      shown.push(pt)
      visible.add(idx)
    })

    return visible
  }, [resolved, safeIdx])

  if (!resolved || resolved.points.length === 0) return null

  const active = resolved.points[safeIdx]
  const fromPin = safeIdx > 0 ? resolved.points[safeIdx - 1] : resolved.origin
  const stageLabel = trip.days === 1 && count > 1 ? 'Stop' : 'Day'
  const stageLower = stageLabel.toLowerCase()

  const polylinePoints = [resolved.origin, ...resolved.points]
    .filter((pt): pt is RoutePin => Boolean(pt))
    .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(' ')

  const rawHeading = trip.route[safeIdx]?.[0] || active.name
  const cleanedHeading =
    rawHeading.replace(/^Day\s+\d+\s*[:–-]?\s*/i, '').trim() || rawHeading

  const dayMeta = trip.dayMeta?.[safeIdx]
  const fallbackLodging = getFallbackLodging(trip, safeIdx)
  const transferLine = getRouteTransferNote(trip, safeIdx, fromPin?.key, active.key)
  const stayLine = dayMeta?.stay?.trim() || fallbackLodging.stay
  const mealsLine = dayMeta?.meals?.trim() || fallbackLodging.meals

  const clampedLeftPct = Math.min(80, Math.max(20, active.x / 9))
  const topPct = active.y / 6
  const flipLabelBelow = active.y < 145

  return (
    <section
      aria-label="Interactive safari route map"
      className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 sm:p-6"
    >
      <div className="grid items-center gap-6 md:grid-cols-12">
        {/* Left 7 Cols: Interactive 3:2 Relief Map */}
        <div className="min-w-0 md:col-span-7">
          <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA]">
            <img
              src={resolved.imageSrc}
              alt={`${trip.title} route map`}
              className="h-full w-full object-cover select-none"
            />

            {/* Dashed SVG Route Polyline with subtle warm-paper halo */}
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

            {/* Optional Origin Dot */}
            {resolved.origin ? (
              <span
                title={`Start: ${resolved.origin.name}`}
                aria-hidden="true"
                style={{
                  left: `${resolved.origin.x / 9}%`,
                  top: `${resolved.origin.y / 6}%`,
                }}
                className="pointer-events-none absolute z-[5] h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#FCFBF8] bg-[#B87352] shadow-sm"
              />
            ) : null}

            {/* Numbered Circular Day Markers */}
            {resolved.points.map((pt, idx) => {
              if (!visibleMarkerIndices.has(idx)) return null
              const isActive = idx === safeIdx
              return (
                <button
                  key={`${pt.key}-${idx}`}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`${stageLabel} ${idx + 1}, ${pt.name}`}
                  aria-pressed={isActive}
                  style={{
                    left: `${pt.x / 9}%`,
                    top: `${pt.y / 6}%`,
                  }}
                  className={`absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full tabular-nums text-[12px] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B87352] sm:h-8 sm:w-8 ${
                    isActive
                      ? 'z-20 scale-110 border-2 border-[#FCFBF8] bg-[#B87352] text-white shadow-md'
                      : 'z-10 border border-[rgba(43,41,38,0.28)] bg-[#FCFBF8] text-[#262421] shadow-sm hover:border-[#B87352] hover:text-[#B87352]'
                  }`}
                >
                  {idx + 1}
                </button>
              )
            })}

            {/* Floating Active Place Label (auto-flips below near top edge, clamped horizontally) */}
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
          </div>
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
