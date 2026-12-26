'use client'

import { useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  CopySimple,
  MapTrifold,
  Plus,
  Trash,
} from '@phosphor-icons/react'
import {
  buildRoutePointCatalog,
  RELIEF_BOUNDS,
  resolvePointRaw,
  resolveRouteFromConfig,
} from '@/lib/routeMaps'
import type { Destination } from '@/lib/types'
import { CustomSelect, type SelectOption } from '../CustomSelect'
import { SafariRouteMapCanvas } from '../SafariRouteMap'
import { StudioPointPicker } from './StudioPointPicker'

const AREA_OPTIONS: SelectOption[] = [
  { value: 'auto', label: 'Auto-fit relief map (Recommended)', dotClassName: 'bg-[#4B5841]' },
  { value: 'dynamic', label: 'Custom Shaded Relief (Tight Auto-Zoom)', dotClassName: 'bg-[#B87352]' },
  ...Object.entries(RELIEF_BOUNDS).map(([key, bound]) => ({
    value: key,
    label: `${bound.label} (${key})`,
  })),
  { value: 'africa', label: 'Vector Outline Map (Fallback)' },
]

interface StudioRouteMapEditorProps {
  parks: Destination[]
  countryHint?: string
  routeArea: string
  routeStart: string
  routePoints: string[]
  dayTitles?: string[]
  onAreaChange: (area: string) => void
  onStartChange: (start: string) => void
  onPointsChange: (points: string[]) => void
}

export function StudioRouteMapEditor({
  parks,
  countryHint,
  routeArea,
  routeStart,
  routePoints,
  dayTitles = [],
  onAreaChange,
  onStartChange,
  onPointsChange,
}: StudioRouteMapEditorProps) {
  const [previewIdx, setPreviewIdx] = useState(0)
  const [addValue, setAddValue] = useState('')

  const catalog = useMemo(() => buildRoutePointCatalog(parks), [parks])

  const startHubCountry = useMemo(() => {
    const clean = routeStart.trim()
    if (!clean) return ''
    const lower = clean.toLowerCase()
    const direct = catalog.find((c) => c.key.toLowerCase() === lower)
    if (direct) return direct.country
    const resolved = resolvePointRaw(clean, parks)
    if (!resolved) return ''
    const byMatch = catalog.find(
      (c) =>
        c.key.toLowerCase() === resolved.key.toLowerCase() ||
        c.name.toLowerCase() === resolved.name.toLowerCase(),
    )
    return byMatch?.country || ''
  }, [routeStart, catalog, parks])

  const dayCountryHint = startHubCountry || countryHint || ''

  const resolvedPreview = useMemo(
    () =>
      resolveRouteFromConfig(
        {
          area: routeArea || 'auto',
          points: routePoints,
          start: routeStart || undefined,
        },
        parks,
      ),
    [routeArea, routePoints, routeStart, parks],
  )

  const updatePoint = (idx: number, key: string) => {
    onPointsChange(routePoints.map((p, i) => (i === idx ? key : p)))
    setPreviewIdx(idx)
  }

  const addPoint = (key: string) => {
    if (!key) return
    const next = [...routePoints, key]
    onPointsChange(next)
    setPreviewIdx(next.length - 1)
    setAddValue('')
  }

  const duplicatePoint = (idx: number) => {
    const target = routePoints[idx]
    if (!target) return
    const next = [...routePoints]
    next.splice(idx + 1, 0, target)
    onPointsChange(next)
    setPreviewIdx(idx + 1)
  }

  const movePoint = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= routePoints.length) return
    const next = [...routePoints]
    const [moved] = next.splice(idx, 1)
    next.splice(target, 0, moved)
    onPointsChange(next)
    setPreviewIdx(target)
  }

  const removePoint = (idx: number) => {
    const next = routePoints.filter((_, i) => i !== idx)
    onPointsChange(next)
    setPreviewIdx((prev) => Math.max(0, Math.min(prev, next.length - 1)))
  }

  return (
    <div className="space-y-4">
      {/* Live Interactive Route Map Preview */}
      <div className="space-y-2.5 rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/70 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#1F1D1A]">
            <MapTrifold size={15} className="text-[#B87352]" />
            <span>Live Route Preview</span>
          </div>
          {resolvedPreview ? (
            <span className="rounded-full border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-2.5 py-0.5 text-[11px] font-medium text-[#46403A]">
              {routeArea === 'auto' ? 'Auto · ' : ''}
              {resolvedPreview.areaLabel}
            </span>
          ) : null}
        </div>

        {resolvedPreview ? (
          <SafariRouteMapCanvas
            resolved={resolvedPreview}
            activeIdx={previewIdx}
            onSelectIdx={setPreviewIdx}
            compact
            alt="Live route map preview"
          />
        ) : (
          <div className="flex aspect-[3/2] items-center justify-center rounded-[4px] border border-dashed border-[rgba(43,41,38,0.2)] bg-[#FCFBF8] px-6 text-center text-[12.5px] text-[#635B52]">
            Add at least one destination stop below to preview the exact route map.
          </div>
        )}
      </div>

      {/* Framing Mode + Starting Hub */}
      <div className="space-y-3 rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-4">
        <div>
          <label className="mb-1 block text-[12px] font-medium text-[#1F1D1A]">
            Map Framing
          </label>
          <CustomSelect
            size="md"
            ariaLabel="Map framing mode"
            value={routeArea || 'auto'}
            options={AREA_OPTIONS}
            onChange={onAreaChange}
          />
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-medium text-[#1F1D1A]">
            Starting Hub (optional)
          </label>
          <StudioPointPicker
            value={routeStart}
            catalog={catalog}
            parks={parks}
            onChange={onStartChange}
            allowClear
            preferKind="hub"
            countryHint={countryHint}
            placeholder="No separate starting hub"
            ariaLabel="Starting hub"
          />
        </div>
      </div>

      {/* Ordered Day-by-Day Route Stops */}
      <div className="space-y-2.5 rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] font-semibold text-[#1F1D1A]">
            Day-by-Day Route Stops ({routePoints.length})
          </span>
          <span className="text-[11.5px] text-[#635B52]">
            {catalog.length} mapped locations available
          </span>
        </div>

        {routePoints.length > 0 && (
          <div className="space-y-2">
            {routePoints.map((pointKey, idx) => {
              const isSelected = previewIdx === idx
              const dayHint = dayTitles[idx]
                ?.replace(/^Day\s+\d+\s*[:–·-]?\s*/i, '')
                .trim()
              return (
                <div
                  key={`${idx}-${pointKey}`}
                  className={`rounded-[5px] border p-2 transition-colors ${
                    isSelected
                      ? 'border-[#B87352]/45 bg-[#B87352]/[0.05]'
                      : 'border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/45'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewIdx(idx)}
                      title="Highlight on map preview"
                      className={`tactile flex h-7 w-7 shrink-0 items-center justify-center rounded-full tabular-nums text-[11.5px] font-semibold ${
                        isSelected
                          ? 'bg-[#B87352] text-white'
                          : 'border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] text-[#1F1D1A] hover:border-[#B87352]'
                      }`}
                    >
                      {idx + 1}
                    </button>

                    <StudioPointPicker
                      size="sm"
                      value={pointKey}
                      catalog={catalog}
                      parks={parks}
                      onChange={(key) => updatePoint(idx, key)}
                      preferKind="reserve"
                      countryHint={dayCountryHint}
                      ariaLabel={`Day ${idx + 1} stop`}
                      className="min-w-0 flex-1"
                    />

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => duplicatePoint(idx)}
                        title="Add another day at this stop"
                        aria-label={`Duplicate day ${idx + 1} stop`}
                        className="tactile flex h-7 w-7 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#46403A] hover:border-[#B87352] hover:text-[#B87352]"
                      >
                        <CopySimple size={12} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => movePoint(idx, -1)}
                        aria-label={`Move day ${idx + 1} up`}
                        className="tactile flex h-7 w-7 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#46403A] hover:border-[#B87352] disabled:opacity-35"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === routePoints.length - 1}
                        onClick={() => movePoint(idx, 1)}
                        aria-label={`Move day ${idx + 1} down`}
                        className="tactile flex h-7 w-7 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#46403A] hover:border-[#B87352] disabled:opacity-35"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removePoint(idx)}
                        aria-label={`Remove day ${idx + 1} stop`}
                        className="tactile flex h-7 w-7 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#635B52] hover:border-[#B84A39]/40 hover:text-[#B84A39]"
                      >
                        <Trash size={12} />
                      </button>
                    </div>
                  </div>
                  {dayHint && (
                    <div className="mt-1 truncate pl-8.5 text-[11px] text-[#635B52]">
                      Itinerary: {dayHint}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Add Next Day Stop */}
        <div className="flex items-center gap-2 border-t border-[rgba(43,41,38,0.1)] pt-2.5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-[#EAE4DA] text-[#46403A]">
            <Plus size={14} weight="bold" />
          </span>
          <StudioPointPicker
            size="sm"
            value={addValue}
            catalog={catalog}
            parks={parks}
            onChange={addPoint}
            preferKind="reserve"
            countryHint={dayCountryHint}
            placeholder={`Add Day ${routePoints.length + 1} destination...`}
            ariaLabel="Add day stop"
            className="min-w-0 flex-1"
          />
        </div>
      </div>
    </div>
  )
}
