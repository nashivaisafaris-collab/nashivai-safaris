'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Minus, Plus, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { loadAfricaMap, project, unproject, type AfricaMap } from '@/lib/africaMap'

export interface MapPoint { id: string; name: string; lat?: number; lng?: number; country?: string }
type Box = [number, number, number, number]
const OPERATING: Record<string, string> = { tanzania: 'TZA', kenya: 'KEN', rwanda: 'RWA', uganda: 'UGA', botswana: 'BWA', 'south-africa': 'ZAF' }

function boxAround(points: [number, number][], margin: number): Box | null {
  if (!points.length) return null
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1])
  const x = Math.min(...xs) - margin, y = Math.min(...ys) - margin
  return [x, y, Math.max(...xs) + margin - x, Math.max(...ys) + margin - y]
}

/**
 * Africa map for the admin. With `onChange` a click places the point (picker mode).
 * With `onPick` a click on an existing point selects it (overview mode).
 */
export function LocationPicker({ points, value, country, onChange, onPick, highlight, className = 'h-72' }: {
  points: MapPoint[]
  value?: { lat?: number; lng?: number }
  country?: string
  onChange?: (point: { lat: number; lng: number }) => void
  onPick?: (id: string) => void
  highlight?: string
  className?: string
}) {
  const [map, setMap] = useState<AfricaMap | null>(null)
  const [failed, setFailed] = useState(false)
  const [view, setView] = useState<Box | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const drag = useRef<{ x: number; y: number; moved: number; box: Box } | null>(null)

  useEffect(() => { loadAfricaMap().then(setMap).catch(() => setFailed(true)) }, [])

  const projected = useMemo(() => map ? points
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
    .map((p) => ({ ...p, xy: project(map, p.lat!, p.lng!) })) : [], [map, points])
  const hasValue = Number.isFinite(value?.lat) && Number.isFinite(value?.lng)
  const selected = map && hasValue ? project(map, value!.lat!, value!.lng!) : null

  // Frame the saved point, else the country's places, else all of Africa.
  const frame = useMemo<Box | null>(() => {
    if (!map) return null
    if (selected) return boxAround([selected], 900)
    const inCountry = projected.filter((p) => p.country === country).map((p) => p.xy)
    return boxAround(inCountry, 500) || map.view
  }, [map, country, projected.length])
  useEffect(() => { if (frame) setView(frame) }, [frame])
  const wheel = useRef<(e: WheelEvent) => void>(() => {})
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const onWheel = (e: WheelEvent) => { e.preventDefault(); wheel.current(e) }
    svg.addEventListener('wheel', onWheel, { passive: false })
    return () => svg.removeEventListener('wheel', onWheel)
  }, [map, Boolean(view)])
  // Track the element size so the visible area matches its aspect ratio and markers keep a fixed size.
  const [size, setSize] = useState<[number, number]>([600, 320])
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width && height) setSize([width, height])
    })
    ro.observe(svg)
    return () => ro.disconnect()
  }, [map, Boolean(view)])

  if (failed) return <p className="rounded-md border p-3 text-xs text-muted-foreground">The map could not load. Enter the latitude and longitude instead.</p>
  if (!map || !view) return <div className={`${className} animate-pulse rounded-lg border bg-muted`} />

  const aspect = size[0] / size[1]
  const shown: Box = view[2] / view[3] > aspect
    ? [view[0], view[1] - (view[2] / aspect - view[3]) / 2, view[2], view[2] / aspect]
    : [view[0] - (view[3] * aspect - view[2]) / 2, view[1], view[3] * aspect, view[3]]
  const [vx, vy, vw, vh] = shown
  const r = (6 * vw) / size[0]
  const toWorld = (clientX: number, clientY: number) => {
    const svg = svgRef.current!, ctm = svg.getScreenCTM()
    if (!ctm) return null
    const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse())
    return [pt.x, pt.y] as [number, number]
  }
  const zoom = (factor: number, around?: [number, number]) => {
    const [cx, cy] = around || [vx + vw / 2, vy + vh / 2]
    const w = Math.min(map.view[2] * 1.4, Math.max(map.view[2] / 80, vw / factor)), h = (w * vh) / vw
    setView([cx - ((cx - vx) * w) / vw, cy - ((cy - vy) * h) / vh, w, h])
  }
  const op = country ? OPERATING[country] : ''
  const opSet = new Set(Object.values(OPERATING))
  wheel.current = (e) => { const w = toWorld(e.clientX, e.clientY); if (w) zoom(Math.exp(e.deltaY * -0.002), w) }

  return (
    <div className={`relative overflow-hidden rounded-lg border bg-[#e4ebe6] ${className}`}>
      <svg
        ref={svgRef}
        viewBox={shown.join(' ')}
        className={`size-full touch-none select-none ${onChange ? 'cursor-crosshair' : 'cursor-grab'}`}
        role="img"
        aria-label={onChange ? 'Map of Africa. Click to place the destination point.' : 'Map of Africa with destination points'}
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: 0, box: shown } }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d || !svgRef.current) return
          const scale = d.box[2] / svgRef.current.getBoundingClientRect().width
          d.moved = Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y)
          if (d.moved > 4) {
            svgRef.current.setPointerCapture(e.pointerId)
            setView([d.box[0] - (e.clientX - d.x) * scale, d.box[1] - (e.clientY - d.y) * scale, d.box[2], d.box[3]])
          }
        }}
        onPointerUp={(e) => {
          const d = drag.current
          drag.current = null
          if (!d || d.moved > 4) return
          const target = (e.target as Element).closest('[data-point]')
          if (target && onPick) return onPick(target.getAttribute('data-point')!)
          const w = toWorld(e.clientX, e.clientY)
          const point = w && unproject(map, w[0], w[1])
          if (point && onChange) onChange(point)
        }}
      >
        <circle r={map.projection.R} fill="#e4ebe6" />
        <g strokeLinejoin="round">
          {map.countries.map((c) => (
            <path key={c.code} d={c.d} vectorEffect="non-scaling-stroke" strokeWidth={0.8}
              stroke="#c9bda7" fill={c.code === op ? '#f6e2ae' : opSet.has(c.code) ? '#fcf3dc' : c.africa ? '#fffdf8' : '#f1ede4'} />
          ))}
        </g>
        <g fill="#cfdcd8" stroke="#b6c8c2" strokeWidth={0.6}>
          {map.lakes.map((d, i) => <path key={i} d={d} vectorEffect="non-scaling-stroke" />)}
        </g>
        {projected.map((p) => (
          <g key={p.id} data-point={p.id} className={onPick ? 'cursor-pointer' : ''}>
            <circle cx={p.xy[0]} cy={p.xy[1]} r={p.id === highlight ? r * 1.4 : r}
              fill={p.id === highlight ? '#284f3f' : onChange ? '#b8ab96' : '#ca9102'} stroke="#fff" strokeWidth={r * 0.35} />
            <title>{p.name}</title>
          </g>
        ))}
        {selected && (
          <g pointerEvents="none">
            <circle cx={selected[0]} cy={selected[1]} r={r * 2.6} fill="#ca9102" opacity={0.22} />
            <circle cx={selected[0]} cy={selected[1]} r={r * 1.35} fill="#284f3f" stroke="#fff" strokeWidth={r * 0.45} />
          </g>
        )}
      </svg>
      <div className="absolute top-2 right-2 flex flex-col gap-1">
        <Button type="button" size="icon" variant="outline" className="size-7 bg-background" aria-label="Zoom in" onClick={() => zoom(1.8)}><Plus className="size-3.5" /></Button>
        <Button type="button" size="icon" variant="outline" className="size-7 bg-background" aria-label="Zoom out" onClick={() => zoom(1 / 1.8)}><Minus className="size-3.5" /></Button>
        <Button type="button" size="icon" variant="outline" className="size-7 bg-background" aria-label="Show all of Africa" onClick={() => setView(map.view)}><RotateCcw className="size-3.5" /></Button>
      </div>
      <p className="pointer-events-none absolute bottom-1.5 left-2 rounded bg-background/80 px-1.5 text-[10px] text-muted-foreground">
        {onChange ? 'Click to place · scroll to zoom · drag to move' : 'Click a point to edit · scroll to zoom'}
      </p>
    </div>
  )
}
