'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowCounterClockwise,
  ArrowUpRight,
  Check,
  Crosshair,
  GlobeHemisphereEast,
  MagnifyingGlass,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  MapPin,
  Plus,
  Trash,
  X,
} from '@phosphor-icons/react'
import {
  ALL_AFRICAN_COUNTRIES,
  buildDefaultCountryMonths,
  findAfricanCountry,
  getCountryFlagSrc,
  getCountryIso,
  getCountryName,
  type AfricanCountryMeta,
} from '@/lib/africanCountries'
import {
  computeCountryViewBox,
  formatCoords,
  loadAfricaMap,
  projectPoint,
  unprojectPoint,
  type AfricaMapData,
} from '@/lib/africaMap'
import { assetPath, MONTH_FULL, MONTH_SHORT } from '@/lib/format'
import type { Destination, MediaAssetItem, MonthSeason, PicRef, Trip } from '@/lib/types'
import { CustomSelect, type SelectOption } from '../CustomSelect'
import { useToast } from '../ToastProvider'
import { liveSiteUrl, STUDIO_INPUT_CLASS, STUDIO_TEXTAREA_CLASS } from './studioHelpers'
import { type PhotoChoice, StudioPhotoPicker } from './StudioPhotoPicker'
import { StudioTripPicker } from './StudioTripPicker'
import { StudioUnsavedBadge, StudioUnsavedBar } from './StudioUnsavedBar'

interface StudioAtlasEditorProps {
  parks: Destination[]
  countries: Destination[]
  trips: Trip[]
  photoChoices: PhotoChoice[]
  storefrontHref: string
  onUpdated: (dest: Destination) => void
  onCreated?: (dest: Destination) => void
  onDeleted?: (id: string) => void
  onCountryCreated?: (dest: Destination) => void
  onCountryDeleted?: (id: string) => void
  onMediaCreated: (asset: MediaAssetItem) => void
}

interface ViewBox {
  x: number
  y: number
  w: number
  h: number
}

const DEFAULT_VIEWBOX: ViewBox = { x: -1950, y: -1650, w: 7400, h: 8600 }
const MIN_VIEWBOX_W = 280
const MAX_VIEWBOX_W = 9200
const DRAG_THRESHOLD_PX = 5

const SEASON_TONE_OPTIONS: SelectOption[] = [
  { value: 'peak', label: 'Peak', dotClassName: 'bg-[#4B5841]' },
  { value: 'great', label: 'Great', dotClassName: 'bg-[#6B7A5E]' },
  { value: 'good', label: 'Good', dotClassName: 'bg-[#B87352]' },
  { value: 'green', label: 'Green Season', dotClassName: 'bg-[#867E74]' },
]

function clampViewBox(vb: ViewBox): ViewBox {
  const aspect = DEFAULT_VIEWBOX.h / DEFAULT_VIEWBOX.w
  const w = Math.max(MIN_VIEWBOX_W, Math.min(MAX_VIEWBOX_W, vb.w))
  const h = w * aspect
  const minX = DEFAULT_VIEWBOX.x - 1600
  const maxX = DEFAULT_VIEWBOX.x + DEFAULT_VIEWBOX.w + 1600 - w
  const minY = DEFAULT_VIEWBOX.y - 1600
  const maxY = DEFAULT_VIEWBOX.y + DEFAULT_VIEWBOX.h + 1600 - h
  return {
    x: Math.max(minX, Math.min(maxX, vb.x)),
    y: Math.max(minY, Math.min(maxY, vb.y)),
    w,
    h,
  }
}

export function StudioAtlasEditor({
  parks,
  countries,
  trips,
  photoChoices,
  storefrontHref,
  onUpdated,
  onCreated,
  onDeleted,
  onCountryCreated,
  onCountryDeleted,
  onMediaCreated,
}: StudioAtlasEditorProps) {
  const { toast } = useToast()
  const [mode, setMode] = useState<'parks' | 'countries'>('parks')
  const [mapData, setMapData] = useState<AfricaMapData | null>(null)
  const [search, setSearch] = useState('')
  const [mapCountryFilter, setMapCountryFilter] = useState<string>('all')
  const [selectedId, setSelectedId] = useState<string>(parks[0]?.id || '')
  const [addingNew, setAddingNew] = useState(false)
  const [addingCountry, setAddingCountry] = useState(false)
  const [countryPickQuery, setCountryPickQuery] = useState('')
  const [selectedNewCountry, setSelectedNewCountry] = useState<AfricanCountryMeta | null>(null)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [monthIdx, setMonthIdx] = useState(0)
  const [hoveredParkId, setHoveredParkId] = useState<string | null>(null)
  const [editingPin, setEditingPin] = useState(false)

  // Map interactive zoom & pan camera
  const [viewBox, setViewBox] = useState<ViewBox>(DEFAULT_VIEWBOX)
  const [isDragging, setIsDragging] = useState(false)
  const viewBoxRef = useRef<ViewBox>(DEFAULT_VIEWBOX)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const mapStageRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<{
    active: boolean
    pointerId: number
    startX: number
    startY: number
    startVb: ViewBox
    moved: number
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startVb: DEFAULT_VIEWBOX,
    moved: 0,
  })

  const setViewBoxSync = useCallback((next: ViewBox | ((prev: ViewBox) => ViewBox)) => {
    setViewBox((prev) => {
      const resolved = typeof next === 'function' ? next(prev) : next
      const clamped = clampViewBox(resolved)
      viewBoxRef.current = clamped
      return clamped
    })
  }, [])

  const list = mode === 'parks' ? parks : countries
  const selected = useMemo(
    () => list.find((p) => p.id === selectedId) || list[0],
    [list, selectedId],
  )

  const [country, setCountry] = useState(countries[0]?.id || 'tanzania')
  const [name, setName] = useState('')
  const [region, setRegion] = useState('')
  const [highlight, setHighlight] = useState('')
  const [summary, setSummary] = useState('')
  const [notes, setNotes] = useState('')
  const [pic, setPic] = useState<PicRef>(72)
  const [lat, setLat] = useState<number | null>(-2.33)
  const [lng, setLng] = useState<number | null>(34.83)
  const [monthsDraft, setMonthsDraft] = useState<MonthSeason[]>([])

  useEffect(() => {
    loadAfricaMap()
      .then(setMapData)
      .catch(() => {})
  }, [])

  // Active African country options derived dynamically from DB countries
  const activeCountryOptions = useMemo<SelectOption[]>(
    () =>
      countries.map((c) => ({
        value: c.id,
        label: c.name,
        flagSrc: getCountryFlagSrc(c.id, c.flag),
      })),
    [countries],
  )

  const activeCountryIds = useMemo(() => new Set(countries.map((c) => c.id)), [countries])

  const activeIsoSet = useMemo(() => {
    const set = new Set<string>()
    for (const c of countries) {
      const iso = getCountryIso(c.id)
      if (iso) set.add(iso)
    }
    if (addingNew) {
      const iso = getCountryIso(country)
      if (iso) set.add(iso)
    }
    return set
  }, [countries, addingNew, country])

  // Sync form fields when selecting an existing destination
  useEffect(() => {
    setConfirmDelete(false)
    setEditingPin(false)
    if (addingNew || addingCountry || !selected) return
    setCountry(selected.country || countries[0]?.id || 'tanzania')
    setName(selected.name)
    setRegion(selected.region)
    setHighlight(selected.highlight || '')
    setSummary(selected.summary)
    setNotes(selected.notes || '')
    setPic(selected.pic)
    setLat(typeof selected.lat === 'number' ? selected.lat : null)
    setLng(typeof selected.lng === 'number' ? selected.lng : null)
    setMonthsDraft(
      Array.isArray(selected.months)
        ? selected.months.map((m) => ({ ...m, routes: [...m.routes] }))
        : [],
    )
  }, [selected, addingNew, addingCountry, countries])

  // Escape exits pin-reposition mode cleanly
  useEffect(() => {
    if (!editingPin) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditingPin(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editingPin])

  // Non-passive wheel zoom toward cursor on map stage
  useEffect(() => {
    const stage = mapStageRef.current
    if (!stage || mode !== 'parks') return

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const svg = svgRef.current
      if (!svg) return
      const ctm = svg.getScreenCTM()
      if (!ctm) return

      const pt = svg.createSVGPoint()
      pt.x = e.clientX
      pt.y = e.clientY
      const focal = pt.matrixTransform(ctm.inverse())

      const vb = viewBoxRef.current
      const zoomFactor = e.deltaY > 0 ? 1.2 : 1 / 1.2
      const nextW = Math.max(MIN_VIEWBOX_W, Math.min(MAX_VIEWBOX_W, vb.w * zoomFactor))
      const scale = nextW / vb.w
      const nextH = vb.h * scale

      setViewBoxSync({
        x: focal.x - (focal.x - vb.x) * scale,
        y: focal.y - (focal.y - vb.y) * scale,
        w: nextW,
        h: nextH,
      })
    }

    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [mode, setViewBoxSync])

  const zoomBy = useCallback(
    (factor: number) => {
      setViewBoxSync((vb) => {
        const nextW = Math.max(MIN_VIEWBOX_W, Math.min(MAX_VIEWBOX_W, vb.w * factor))
        const aspect = DEFAULT_VIEWBOX.h / DEFAULT_VIEWBOX.w
        const nextH = nextW * aspect
        const cx = vb.x + vb.w / 2
        const cy = vb.y + vb.h / 2
        return { x: cx - nextW / 2, y: cy - nextH / 2, w: nextW, h: nextH }
      })
    },
    [setViewBoxSync],
  )

  const focusOnCountry = useCallback(
    (slug: string) => {
      if (!mapData) return
      if (slug === 'all') {
        setViewBoxSync(DEFAULT_VIEWBOX)
        return
      }
      const iso = getCountryIso(slug)
      const computed = iso ? computeCountryViewBox(mapData, iso, 0.35) : null
      if (computed) {
        const aspect = DEFAULT_VIEWBOX.h / DEFAULT_VIEWBOX.w
        const w = Math.max(computed.width, 950)
        const h = w * aspect
        setViewBoxSync({ x: computed.cx - w / 2, y: computed.cy - h / 2, w, h })
        return
      }
      const meta = findAfricanCountry(slug)
      if (meta) {
        const [px, py] = projectPoint(mapData, meta.lat, meta.lng)
        const w = 1800
        const h = w * (DEFAULT_VIEWBOX.h / DEFAULT_VIEWBOX.w)
        setViewBoxSync({ x: px - w / 2, y: py - h / 2, w, h })
      }
    },
    [mapData, setViewBoxSync],
  )

  const focusOnPin = useCallback(
    (targetLat: number | null, targetLng: number | null) => {
      if (!mapData || targetLat === null || targetLng === null) return
      const [px, py] = projectPoint(mapData, targetLat, targetLng)
      const w = 1500
      const h = w * (DEFAULT_VIEWBOX.h / DEFAULT_VIEWBOX.w)
      setViewBoxSync({ x: px - w / 2, y: py - h / 2, w, h })
    },
    [mapData, setViewBoxSync],
  )

  // Reset ALL fields cleanly when clicking "+ Add new reserve"
  const startNewReserve = () => {
    const defaultCountry =
      mapCountryFilter !== 'all' ? mapCountryFilter : countries[0]?.id || 'tanzania'
    setMode('parks')
    setAddingCountry(false)
    setAddingNew(true)
    setEditingPin(true)
    setConfirmDelete(false)
    setCountry(defaultCountry)
    setName('')
    setRegion('')
    setHighlight('')
    setSummary('')
    setNotes('')
    setPic('')
    setLat(null)
    setLng(null)
    if (mapCountryFilter !== 'all') {
      focusOnCountry(mapCountryFilter)
    } else {
      setViewBoxSync(DEFAULT_VIEWBOX)
    }
  }

  // Open "+ Add country" flow in Countries tab
  const startNewCountry = () => {
    setMode('countries')
    setAddingNew(false)
    setEditingPin(false)
    setAddingCountry(true)
    setConfirmDelete(false)
    setCountryPickQuery('')
    setSelectedNewCountry(null)
    setName('')
    setRegion('')
    setHighlight('')
    setSummary('')
    setNotes('')
    setPic('')
    setLat(null)
    setLng(null)
    setMonthsDraft([])
    setMonthIdx(0)
  }

  const chooseAfricanCountry = (meta: AfricanCountryMeta) => {
    if (activeCountryIds.has(meta.slug)) return
    setSelectedNewCountry(meta)
    setCountry(meta.slug)
    setName(meta.name)
    setRegion(meta.defaultRegion)
    setHighlight(`Private safaris, reserves & lodges across ${meta.name}`)
    setSummary(
      `Tailor-made wildlife journeys, conservation reserves, and boutique safari lodges across ${meta.name}.`,
    )
    setNotes('')
    setPic(72)
    setLat(meta.lat)
    setLng(meta.lng)
    setMonthsDraft(buildDefaultCountryMonths(meta.name))
    setMonthIdx(0)
  }

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase()
    return list.filter((p) => {
      if (mode === 'parks' && mapCountryFilter !== 'all' && p.country !== mapCountryFilter) {
        return false
      }
      if (!q) return true
      return `${p.name} ${p.country} ${getCountryName(p.country)} ${p.region}`
        .toLowerCase()
        .includes(q)
    })
  }, [list, search, mode, mapCountryFilter])

  const filteredAfricanChoices = useMemo(() => {
    const q = countryPickQuery.trim().toLowerCase()
    return ALL_AFRICAN_COUNTRIES.filter((c) => {
      if (!q) return true
      return `${c.name} ${c.slug} ${c.defaultRegion} ${c.iso2} ${c.iso3}`.toLowerCase().includes(q)
    })
  }, [countryPickQuery])

  // Pointer pan + click pin placement on SVG map
  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startVb: { ...viewBoxRef.current },
      moved: 0,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active || !svgRef.current) return
    const dxPx = e.clientX - dragRef.current.startX
    const dyPx = e.clientY - dragRef.current.startY
    const dist = Math.hypot(dxPx, dyPx)
    if (dist > dragRef.current.moved) dragRef.current.moved = dist

    if (dragRef.current.moved >= DRAG_THRESHOLD_PX) {
      if (!isDragging) setIsDragging(true)
      const ctm = svgRef.current.getScreenCTM()
      if (!ctm || ctm.a === 0 || ctm.d === 0) return
      const startVb = dragRef.current.startVb
      setViewBoxSync({
        ...startVb,
        x: startVb.x - dxPx / ctm.a,
        y: startVb.y - dyPx / ctm.d,
      })
    }
  }

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const wasDragging = dragRef.current.moved >= DRAG_THRESHOLD_PX
    const wasActive = dragRef.current.active
    dragRef.current.active = false
    setIsDragging(false)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }

    if (!wasActive || wasDragging || !mapData || !svgRef.current || mode !== 'parks') return

    // Check if user clicked an existing reserve pin while NOT actively placing/moving a pin
    const target = e.target as Element | null
    const pinAttr = target?.closest?.('[data-park-pin]')?.getAttribute('data-park-pin')
    if (pinAttr && !editingPin && !addingNew) {
      setSelectedId(pinAttr)
      return
    }

    // Only update coordinates when explicitly in pin placement/reposition mode
    if (!editingPin) return

    const pt = svgRef.current.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const ctm = svgRef.current.getScreenCTM()
    if (!ctm) return
    const svgPt = pt.matrixTransform(ctm.inverse())
    const unproj = unprojectPoint(mapData, svgPt.x, svgPt.y)
    if (unproj) {
      setLat(unproj.lat)
      setLng(unproj.lng)
      setEditingPin(false)
      toast({
        title: `Pin positioned at ${formatCoords(unproj.lat, unproj.lng)}`,
        tone: 'info',
      })
    }
  }

  const updateActiveMonth = (patch: Partial<MonthSeason>) => {
    setMonthsDraft((prev) => prev.map((m, i) => (i === monthIdx ? { ...m, ...patch } : m)))
  }

  const saveDestination = async (e: React.FormEvent) => {
    e.preventDefault()

    if (addingCountry) {
      if (!selectedNewCountry) {
        toast({ title: 'Choose an African country from the list first', tone: 'warning' })
        return
      }
      if (name.trim().length < 2) {
        toast({ title: 'Enter a country name', tone: 'warning' })
        return
      }
      setSaving(true)
      try {
        const res = await fetch('/api/studio/destinations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'country',
            id: selectedNewCountry.slug,
            country: selectedNewCountry.slug,
            name: name.trim(),
            flag: selectedNewCountry.iso2,
            region: region.trim() || selectedNewCountry.defaultRegion,
            highlight: highlight.trim(),
            summary: summary.trim(),
            notes: notes.trim(),
            pic: pic || 72,
            lat: lat ?? selectedNewCountry.lat,
            lng: lng ?? selectedNewCountry.lng,
            months: monthsDraft.length === 12 ? monthsDraft : buildDefaultCountryMonths(name.trim()),
          }),
        })
        const json = await res.json()
        if (!res.ok) {
          toast({ title: json?.error || 'Could not add country', tone: 'error' })
          return
        }
        const created = json as Destination
        onCountryCreated?.(created)
        setAddingCountry(false)
        setSelectedNewCountry(null)
        setSelectedId(created.id)
        toast({ title: `Added ${created.name} to Nashivai Destinations`, tone: 'success' })
      } catch {
        toast({ title: 'Could not add country', tone: 'error' })
      } finally {
        setSaving(false)
      }
      return
    }

    if (addingNew) {
      if (name.trim().length < 2) {
        toast({ title: 'Enter a reserve name', tone: 'warning' })
        return
      }
      if (lat === null || lng === null || !Number.isFinite(lat) || !Number.isFinite(lng)) {
        toast({
          title: 'Drop a pin on the map first',
          description: 'Zoom into Africa and click where this reserve is located.',
          tone: 'warning',
        })
        return
      }
      setSaving(true)
      try {
        const res = await fetch('/api/studio/destinations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'park',
            name: name.trim(),
            country,
            region: region.trim(),
            summary: summary.trim(),
            notes: notes.trim(),
            pic: pic || 72,
            lat: Number(lat),
            lng: Number(lng),
          }),
        })
        const json = await res.json()
        if (!res.ok) {
          toast({ title: json?.error || 'Could not add reserve', tone: 'error' })
          return
        }
        const created = json as Destination
        onCreated?.(created)
        setAddingNew(false)
        setSelectedId(created.id)
        toast({ title: `Added ${created.name} to Map`, tone: 'success' })
      } catch {
        toast({ title: 'Could not save reserve', tone: 'error' })
      } finally {
        setSaving(false)
      }
      return
    }

    if (!selected) return
    setSaving(true)
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        region: region.trim(),
        summary: summary.trim(),
        notes: notes.trim(),
        pic: pic || 72,
      }
      if (mode === 'parks') {
        payload.country = country
        if (lat !== null && Number.isFinite(lat)) payload.lat = Number(lat)
        if (lng !== null && Number.isFinite(lng)) payload.lng = Number(lng)
      } else {
        payload.highlight = highlight.trim()
        if (monthsDraft.length === 12) payload.months = monthsDraft
      }
      const res = await fetch(`/api/studio/destinations/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error('Failed')
      const updated = (await res.json()) as Destination
      onUpdated(updated)
      setEditingPin(false)
      toast({ title: `Saved ${updated.name} live`, tone: 'success' })
    } catch {
      toast({ title: 'Could not save destination', tone: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const deleteCurrentDestination = async () => {
    if (!selected) return
    try {
      const res = await fetch(`/api/studio/destinations/${selected.id}`, { method: 'DELETE' })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast({ title: json?.error || 'Could not delete destination', tone: 'error' })
        return
      }
      if (mode === 'countries') {
        onCountryDeleted?.(selected.id)
        const nextCountry = countries.find((c) => c.id !== selected.id)
        if (nextCountry) setSelectedId(nextCountry.id)
      } else {
        onDeleted?.(selected.id)
        const nextPark = parks.find((p) => p.id !== selected.id)
        if (nextPark) setSelectedId(nextPark.id)
      }
      setConfirmDelete(false)
      toast({ title: `Removed ${selected.name}`, tone: 'info' })
    } catch {
      toast({ title: 'Could not delete destination', tone: 'error' })
    }
  }

  const isDirty = useMemo(() => {
    if (addingCountry) return Boolean(selectedNewCountry)
    if (addingNew) {
      return Boolean(
        name.trim() ||
          region.trim() ||
          summary.trim() ||
          notes.trim() ||
          lat !== null ||
          lng !== null ||
          pic !== '',
      )
    }
    if (!selected) return false
    const monthsChanged =
      mode === 'countries' &&
      JSON.stringify(monthsDraft) !== JSON.stringify(selected.months || [])
    return (
      name !== selected.name ||
      (mode === 'parks' && country !== selected.country) ||
      region !== selected.region ||
      highlight !== (selected.highlight || '') ||
      summary !== selected.summary ||
      notes !== (selected.notes || '') ||
      String(pic) !== String(selected.pic) ||
      (mode === 'parks' &&
        (lat !== (selected.lat ?? null) || lng !== (selected.lng ?? null))) ||
      monthsChanged
    )
  }, [
    addingCountry,
    selectedNewCountry,
    addingNew,
    selected,
    mode,
    name,
    country,
    region,
    highlight,
    summary,
    notes,
    pic,
    lat,
    lng,
    monthsDraft,
  ])

  const discardChanges = () => {
    setEditingPin(false)
    if (addingCountry) {
      setAddingCountry(false)
      setSelectedNewCountry(null)
    } else if (addingNew) {
      setAddingNew(false)
    } else if (selected) {
      setCountry(selected.country || countries[0]?.id || 'tanzania')
      setName(selected.name)
      setRegion(selected.region)
      setHighlight(selected.highlight || '')
      setSummary(selected.summary)
      setNotes(selected.notes || '')
      setPic(selected.pic)
      setLat(typeof selected.lat === 'number' ? selected.lat : null)
      setLng(typeof selected.lng === 'number' ? selected.lng : null)
      setMonthsDraft(
        Array.isArray(selected.months)
          ? selected.months.map((m) => ({ ...m, routes: [...m.routes] }))
          : [],
      )
    }
    toast({ title: 'Destination changes discarded', tone: 'info' })
  }

  const previewPoint =
    mapData && lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng)
      ? projectPoint(mapData, lat, lng)
      : null
  const activeMonth = monthsDraft[monthIdx]

  // Scale SVG markers inversely with zoom so pins stay crisp at any magnification
  const zoomScale = viewBox.w / 6800
  const zoomLevel = Number((DEFAULT_VIEWBOX.w / viewBox.w).toFixed(1))

  const visibleMapParks = useMemo(() => {
    if (!mapData) return []
    return parks
      .filter((p) => {
        if (typeof p.lat !== 'number' || typeof p.lng !== 'number') return false
        if (mapCountryFilter !== 'all' && p.country !== mapCountryFilter && p.id !== selected?.id) {
          return false
        }
        return true
      })
      .map((p) => {
        const [px, py] = projectPoint(mapData, p.lat!, p.lng!)
        return { park: p, px, py }
      })
  }, [mapData, parks, mapCountryFilter, selected])

  const hoveredParkItem = useMemo(
    () => visibleMapParks.find((p) => p.park.id === hoveredParkId) || null,
    [visibleMapParks, hoveredParkId],
  )

  return (
    <div className="space-y-3.5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[5px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-3.5 py-2.5">
        <div className="inline-flex items-center gap-1 rounded-[4px] bg-[#EAE4DA]/80 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('parks')
              setAddingNew(false)
              setAddingCountry(false)
              setSelectedId(parks[0]?.id || '')
            }}
            className={`tactile rounded-[3px] px-3 py-1.5 text-[12.5px] ${
              mode === 'parks'
                ? 'bg-[#FCFBF8] font-medium text-[#1F1D1A] shadow-[0_1px_2px_rgba(29,28,25,0.08)]'
                : 'font-normal text-[#5E5850]'
            }`}
          >
            Reserves &amp; Map Pins ({parks.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('countries')
              setAddingNew(false)
              setAddingCountry(false)
              setSelectedId(countries[0]?.id || '')
            }}
            className={`tactile rounded-[3px] px-3 py-1.5 text-[12.5px] ${
              mode === 'countries'
                ? 'bg-[#FCFBF8] font-medium text-[#1F1D1A] shadow-[0_1px_2px_rgba(29,28,25,0.08)]'
                : 'font-normal text-[#5E5850]'
            }`}
          >
            Countries &amp; 12-Month Seasons ({countries.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={startNewCountry}
            className="tactile inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC] px-3 text-[12.5px] font-medium text-[#1F1D1A] hover:border-[#B87352] hover:text-[#B87352]"
          >
            <GlobeHemisphereEast size={15} />
            <span>Add country</span>
          </button>
          <button
            type="button"
            onClick={startNewReserve}
            className="tactile inline-flex h-9 items-center gap-1.5 rounded-[4px] bg-[#B87352] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#9F5F41]"
          >
            <Plus size={14} weight="bold" />
            <span>Add new reserve</span>
          </button>
        </div>
      </div>

      {/* Country quick-focus strip when in Parks mode */}
      {mode === 'parks' && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setMapCountryFilter('all')
              focusOnCountry('all')
            }}
            className={`tactile inline-flex shrink-0 items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-[12px] ${
              mapCountryFilter === 'all'
                ? 'border-[#1D1C19] bg-[#1D1C19] font-medium text-[#FCFBF8]'
                : 'border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#5E5850] hover:border-[#B87352]'
            }`}
          >
            <span>All Africa</span>
            <span className="tabular-nums opacity-75">({parks.length})</span>
          </button>
          {countries.map((c) => {
            const flag = getCountryFlagSrc(c.id, c.flag)
            const count = parks.filter((p) => p.country === c.id).length
            const active = mapCountryFilter === c.id
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setMapCountryFilter(c.id)
                  focusOnCountry(c.id)
                  if (addingNew) setCountry(c.id)
                }}
                className={`tactile inline-flex shrink-0 items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-[12px] ${
                  active
                    ? 'border-[#B87352] bg-[#B87352] font-medium text-white'
                    : 'border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#46403A] hover:border-[#B87352]'
                }`}
              >
                {flag && (
                  <img
                    src={flag}
                    alt=""
                    className="h-3 w-4 rounded-[1px] border border-black/15 object-cover"
                  />
                )}
                <span>{c.name}</span>
                <span className="tabular-nums text-[11px] opacity-80">{count}</span>
              </button>
            )
          })}
        </div>
      )}

      <div
        className={`grid gap-4 lg:grid-cols-12 ${
          mode === 'parks'
            ? 'lg:h-[calc(100dvh-188px)] lg:min-h-[650px] lg:max-h-[840px]'
            : 'lg:h-[calc(100dvh-148px)] lg:min-h-[650px] lg:max-h-[860px]'
        }`}
      >
        {/* Left List Column */}
        <div className="flex max-h-[460px] min-h-0 min-w-0 flex-col rounded-[5px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-3 lg:col-span-3 lg:h-full lg:max-h-none">
          <div className="relative mb-2.5 shrink-0">
            <MagnifyingGlass
              size={14}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#635B52]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={mode === 'parks' ? 'Filter reserves…' : 'Filter countries…'}
              className="h-9 w-full rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/65 pr-7 pl-8 text-[12.5px] text-[#1F1D1A] placeholder-[#6E665D] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear filter"
                className="absolute top-1/2 right-2 -translate-y-1/2 p-0.5 text-[#635B52]"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-0.5">
            {filteredList.length === 0 ? (
              <div className="py-8 text-center text-[12.5px] text-[#635B52]">
                No matches found.
              </div>
            ) : (
              filteredList.map((p) => {
                const active = !addingNew && !addingCountry && p.id === selected?.id
                const flag = getCountryFlagSrc(mode === 'countries' ? p.id : p.country, p.flag)
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setAddingNew(false)
                      setAddingCountry(false)
                      setSelectedId(p.id)
                      if (mode === 'parks' && typeof p.lat === 'number' && typeof p.lng === 'number') {
                        focusOnPin(p.lat, p.lng)
                      }
                    }}
                    className={`tactile flex w-full items-center gap-2.5 rounded-[4px] px-2 py-2 text-left ${
                      active
                        ? 'bg-[#EAE4DA] text-[#8C4E31]'
                        : 'text-[#1F1D1A] hover:bg-[#F4F1EC]'
                    }`}
                  >
                    <img
                      src={assetPath(p.pic)}
                      alt={p.name}
                      loading="lazy"
                      className="h-9 w-11 shrink-0 rounded-[3px] border border-[rgba(43,41,38,0.1)] bg-[#EAE4DA] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {flag && (
                          <img
                            src={flag}
                            alt=""
                            className="h-3 w-4 shrink-0 rounded-[1px] border border-black/10 object-cover"
                          />
                        )}
                        <span className="truncate text-[13px] font-medium leading-tight">
                          {p.name}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate tabular-nums text-[11px] text-[#635B52]">
                        {mode === 'parks'
                          ? `${getCountryName(p.country)} · ${formatCoords(p.lat, p.lng)}`
                          : p.region}
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Middle Interactive Map (Parks) OR Add Country Picker / 12-Month Seasons (Countries) */}
        {mode === 'parks' ? (
          <div className="flex min-h-0 min-w-0 flex-col rounded-[5px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA] p-3 lg:col-span-5 lg:h-full">
            <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2 text-[12px]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#46403A]">
                <Crosshair
                  size={14}
                  className={editingPin ? 'text-[#B87352]' : 'text-[#635B52]'}
                />
                {editingPin
                  ? addingNew && lat === null
                    ? 'Zoom in & click map to drop your new reserve pin'
                    : 'Pin move active — click anywhere on the map to set position'
                  : 'Scroll to zoom, drag to pan, click any pin to inspect'}
              </span>
              <span className="tabular-nums font-semibold text-[#8C4E31]">
                {lat !== null && lng !== null ? formatCoords(lat, lng) : 'No pin placed yet'}
              </span>
            </div>

            <div
              ref={mapStageRef}
              className={`relative aspect-[10/11] w-full flex-1 overflow-hidden rounded-[4px] border bg-[#E8E2D7] transition-shadow lg:aspect-auto lg:min-h-0 ${
                editingPin
                  ? 'border-[#B87352] ring-2 ring-[#B87352]/30'
                  : 'border-[rgba(43,41,38,0.14)]'
              }`}
            >
              {mapData ? (
                <svg
                  ref={svgRef}
                  viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={() => {
                    dragRef.current.active = false
                    setIsDragging(false)
                  }}
                  className={`h-full w-full touch-none select-none ${
                    isDragging
                      ? 'cursor-grabbing'
                      : editingPin
                        ? 'cursor-crosshair'
                        : 'cursor-grab'
                  }`}
                >
                  {mapData.countries.map((c) => {
                    const isActiveCountry = activeIsoSet.has(c.code)
                    const isFilteredCountry =
                      mapCountryFilter !== 'all' && getCountryIso(mapCountryFilter) === c.code
                    return (
                      <path
                        key={c.code}
                        d={c.d}
                        fill={
                          isFilteredCountry
                            ? '#D4C7B3'
                            : isActiveCountry
                              ? '#DDD4C5'
                              : '#E6E0D6'
                        }
                        stroke={
                          isFilteredCountry
                            ? '#B87352'
                            : isActiveCountry
                              ? 'rgba(184,115,82,0.52)'
                              : 'rgba(43,41,38,0.14)'
                        }
                        strokeWidth={
                          (isFilteredCountry ? 28 : isActiveCountry ? 20 : 12) *
                          Math.max(0.25, Math.min(1.1, zoomScale))
                        }
                      />
                    )
                  })}
                  {mapData.lakes.map((d, i) => (
                    <path key={i} d={d} fill="#EAE4DA" />
                  ))}

                  {/* Existing reserve pins */}
                  {visibleMapParks.map(({ park, px, py }) => {
                    if (!addingNew && park.id === selected?.id) return null
                    const hovered = hoveredParkId === park.id
                    return (
                      <g
                        key={park.id}
                        data-park-pin={park.id}
                        transform={`translate(${px}, ${py})`}
                        onMouseEnter={() => setHoveredParkId(park.id)}
                        onMouseLeave={() => setHoveredParkId((prev) => (prev === park.id ? null : prev))}
                        className="cursor-pointer"
                      >
                        <circle
                          r={Math.max(22, 110 * zoomScale)}
                          fill="transparent"
                        />
                        <circle
                          r={Math.max(14, (hovered ? 68 : 48) * zoomScale)}
                          fill={hovered ? '#1F1D1A' : '#635B52'}
                          stroke="#FCFBF8"
                          strokeWidth={Math.max(4, 14 * zoomScale)}
                          opacity={hovered ? 1 : 0.8}
                        />
                      </g>
                    )
                  })}

                  {/* Active / New Reserve Pin */}
                  {previewPoint && (
                    <g transform={`translate(${previewPoint[0]}, ${previewPoint[1]})`}>
                      <circle
                        r={Math.max(36, 200 * zoomScale)}
                        fill="rgba(184,115,82,0.22)"
                        stroke="#B87352"
                        strokeWidth={Math.max(6, 22 * zoomScale)}
                      />
                      <circle
                        r={Math.max(18, 80 * zoomScale)}
                        fill="#B87352"
                        stroke="#FCFBF8"
                        strokeWidth={Math.max(5, 20 * zoomScale)}
                      />
                    </g>
                  )}
                </svg>
              ) : (
                <div className="flex h-full items-center justify-center text-[13px] text-[#635B52]">
                  Loading Africa map…
                </div>
              )}

              {/* Hover pin pill */}
              {hoveredParkItem && (
                <div className="pointer-events-none absolute top-3 left-3 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8]/95 px-2.5 py-1 text-[12px] font-medium text-[#1F1D1A] shadow-sm">
                  {hoveredParkItem.park.name}
                  <span className="ml-1.5 font-normal text-[#635B52]">
                    {getCountryName(hoveredParkItem.park.country)}
                  </span>
                </div>
              )}

              {/* Pin placement / move prompt banner */}
              {editingPin && (
                <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between gap-2 rounded-[5px] border border-[#B87352]/45 bg-[#FCFBF8]/96 px-3 py-2 text-[12px] font-medium text-[#8C4E31] shadow-md">
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <MapPin size={15} weight="fill" className="shrink-0 text-[#B87352]" />
                    <span className="truncate">
                      {addingNew && lat === null
                        ? 'Zoom in and click the map to drop the new reserve pin.'
                        : `Click anywhere on the map to move the pin for ${name || 'this reserve'}.`}
                    </span>
                  </span>
                  {(!addingNew || lat !== null) && (
                    <button
                      type="button"
                      onClick={() => setEditingPin(false)}
                      className="tactile shrink-0 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-2 py-0.5 text-[11px] font-medium text-[#46403A] hover:text-[#1F1D1A]"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              )}

              {/* Interactive Map Zoom Controls */}
              <div className="absolute top-3 right-3 flex flex-col gap-1 rounded-[5px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8]/94 p-1 shadow-sm backdrop-blur-sm">
                <button
                  type="button"
                  onClick={() => zoomBy(1 / 1.55)}
                  title="Zoom in"
                  aria-label="Zoom in map"
                  className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] text-[#1F1D1A] hover:bg-[#EAE4DA]"
                >
                  <MagnifyingGlassPlus size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => zoomBy(1.55)}
                  title="Zoom out"
                  aria-label="Zoom out map"
                  className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] text-[#1F1D1A] hover:bg-[#EAE4DA]"
                >
                  <MagnifyingGlassMinus size={14} />
                </button>
                <div className="my-0.5 h-px bg-[rgba(43,41,38,0.12)]" />
                <button
                  type="button"
                  disabled={lat === null || lng === null}
                  onClick={() => focusOnPin(lat, lng)}
                  title="Focus active pin"
                  aria-label="Focus active pin"
                  className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] text-[#B87352] hover:bg-[#EAE4DA] disabled:opacity-35"
                >
                  <Crosshair size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMapCountryFilter('all')
                    setViewBoxSync(DEFAULT_VIEWBOX)
                  }}
                  title="Reset Africa view"
                  aria-label="Reset map view"
                  className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] text-[#46403A] hover:bg-[#EAE4DA]"
                >
                  <ArrowCounterClockwise size={14} />
                </button>
                <div className="pt-0.5 text-center tabular-nums text-[10px] font-medium text-[#635B52]">
                  {zoomLevel}×
                </div>
              </div>
            </div>
          </div>
        ) : addingCountry && !selectedNewCountry ? (
          /* All 55 African Countries Picker */
          <div className="flex max-h-[560px] min-h-0 min-w-0 flex-col rounded-[5px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4 lg:col-span-5 lg:h-full lg:max-h-none">
            <div className="border-b border-[rgba(43,41,38,0.1)] pb-3">
              <h3 className="text-[17px] font-semibold text-[#1F1D1A]">
                Select an African Country ({ALL_AFRICAN_COUNTRIES.length})
              </h3>
              <p className="mt-0.5 text-[12.5px] text-[#635B52]">
                Choose any African nation to add with its official flag, map focus, and 12-month seasonal guide.
              </p>
              <div className="relative mt-3">
                <MagnifyingGlass
                  size={14}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#635B52]"
                />
                <input
                  type="text"
                  value={countryPickQuery}
                  onChange={(e) => setCountryPickQuery(e.target.value)}
                  placeholder="Search Namibia, Zambia, Zimbabwe, Morocco, Madagascar…"
                  className="h-9 w-full rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/70 pr-7 pl-8 text-[13px] text-[#1F1D1A] placeholder-[#6E665D] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
                />
                {countryPickQuery && (
                  <button
                    type="button"
                    onClick={() => setCountryPickQuery('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2 -translate-y-1/2 p-0.5 text-[#635B52]"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-3 flex-1 space-y-1 overflow-y-auto pr-1">
              {filteredAfricanChoices.map((c) => {
                const alreadyAdded = activeCountryIds.has(c.slug)
                return (
                  <button
                    key={c.slug}
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => chooseAfricanCountry(c)}
                    className={`tactile flex w-full items-center justify-between gap-2.5 rounded-[5px] border px-3 py-2 text-left transition-colors ${
                      alreadyAdded
                        ? 'cursor-not-allowed border-transparent bg-[#F4F1EC]/50 opacity-55'
                        : 'border-[rgba(43,41,38,0.1)] bg-[#FCFBF8] hover:border-[#B87352] hover:bg-[#F4F1EC]/70'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <img
                        src={c.flagSrc}
                        alt=""
                        className="h-4.5 w-6.5 shrink-0 rounded-[2px] border border-black/10 object-cover"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-[13.5px] font-medium text-[#1F1D1A]">
                          {c.name}
                        </span>
                        <span className="block truncate text-[11px] text-[#635B52]">
                          {c.defaultRegion} · Code prefix {c.prefix}
                        </span>
                      </span>
                    </span>
                    {alreadyAdded ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#6B7A5E]/14 px-2 py-0.5 text-[11px] font-medium text-[#4B5841]">
                        <Check size={11} weight="bold" />
                        Active
                      </span>
                    ) : (
                      <span className="shrink-0 text-[12px] font-medium text-[#B87352]">
                        Select →
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          /* 12-Month Seasonal Calendar Editor */
          <div className="min-h-0 min-w-0 space-y-3.5 overflow-y-auto rounded-[5px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4 lg:col-span-5 lg:h-full">
            <div className="flex items-start justify-between gap-2 border-b border-[rgba(43,41,38,0.1)] pb-3">
              <div>
                <h3 className="text-[17px] font-semibold text-[#1F1D1A]">
                  12-Month Seasonal Calendar
                </h3>
                <p className="text-[12.5px] text-[#635B52]">
                  Powers the Safari Calendar, Homepage seasons, and country guide.
                </p>
              </div>
              {addingCountry && selectedNewCountry && (
                <button
                  type="button"
                  onClick={() => setSelectedNewCountry(null)}
                  className="tactile shrink-0 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-2.5 py-1 text-[11.5px] font-medium text-[#46403A] hover:border-[#B87352]"
                >
                  Change country
                </button>
              )}
            </div>

            <div className="grid grid-cols-6 gap-1">
              {MONTH_SHORT.map((m, idx) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMonthIdx(idx)}
                  className={`tactile rounded-[4px] py-1.5 text-[12px] ${
                    monthIdx === idx
                      ? 'bg-[#B87352] font-medium text-white'
                      : 'bg-[#F4F1EC] font-normal text-[#46403A] hover:bg-[#EAE4DA]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {activeMonth && (
              <div className="space-y-3 pt-1">
                <div className="text-[13px] font-semibold text-[#8C4E31]">
                  {MONTH_FULL[monthIdx]} in {name || 'Country'}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[12px] font-medium text-[#1F1D1A]">
                      Season Tag
                    </label>
                    <input
                      type="text"
                      value={activeMonth.tag}
                      onChange={(e) => updateActiveMonth({ tag: e.target.value })}
                      className={STUDIO_INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] font-medium text-[#1F1D1A]">
                      Season Tone
                    </label>
                    <CustomSelect
                      size="md"
                      ariaLabel="Season tone"
                      value={activeMonth.tone}
                      options={SEASON_TONE_OPTIONS}
                      onChange={(val) => updateActiveMonth({ tone: val })}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#1F1D1A]">
                    Month Headline
                  </label>
                  <input
                    type="text"
                    value={activeMonth.heading}
                    onChange={(e) => updateActiveMonth({ heading: e.target.value })}
                    className={STUDIO_INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#1F1D1A]">
                    Short Tip (Homepage)
                  </label>
                  <textarea
                    rows={3}
                    value={activeMonth.tip}
                    onChange={(e) => updateActiveMonth({ tip: e.target.value })}
                    className={STUDIO_TEXTAREA_CLASS}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#1F1D1A]">
                    Full Seasonal Notes
                  </label>
                  <textarea
                    rows={3}
                    value={activeMonth.description}
                    onChange={(e) => updateActiveMonth({ description: e.target.value })}
                    className={STUDIO_TEXTAREA_CLASS}
                  />
                </div>

                <StudioTripPicker
                  mode="multi"
                  label="Recommended Safari Routes"
                  trips={trips}
                  values={activeMonth.routes}
                  countryHint={addingCountry ? selectedNewCountry?.slug : selected?.id}
                  emptyMessage="No routes recommended for this month yet."
                  placeholder="Search and add recommended safaris…"
                  onChange={(nextRoutes) => updateActiveMonth({ routes: nextRoutes })}
                />
              </div>
            )}
          </div>
        )}

        {/* Right Details Form */}
        <form
          onSubmit={saveDestination}
          className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-[5px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] lg:col-span-4 lg:h-full"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[rgba(43,41,38,0.1)] px-4.5 py-3">
            <div className="flex min-w-0 items-center gap-2">
              {addingCountry && selectedNewCountry && (
                <img
                  src={selectedNewCountry.flagSrc}
                  alt=""
                  className="h-3.5 w-5 shrink-0 rounded-[2px] border border-black/10 object-cover"
                />
              )}
              {!addingCountry &&
                !addingNew &&
                selected &&
                getCountryFlagSrc(mode === 'countries' ? selected.id : selected.country, selected.flag) && (
                  <img
                    src={
                      getCountryFlagSrc(
                        mode === 'countries' ? selected.id : selected.country,
                        selected.flag,
                      )!
                    }
                    alt=""
                    className="h-3.5 w-5 shrink-0 rounded-[2px] border border-black/10 object-cover"
                  />
                )}
              <h2 className="truncate text-[16.5px] font-semibold tracking-[-0.015em] text-[#1F1D1A]">
                {addingCountry
                  ? selectedNewCountry
                    ? `Add ${selectedNewCountry.name}`
                    : 'Add African Country'
                  : addingNew
                    ? 'New Reserve Details'
                    : mode === 'parks'
                      ? 'Reserve Details & Pin'
                      : `${selected?.name} Details`}
              </h2>
              {!addingNew && !addingCountry && selected && (
                <span className="hidden truncate rounded-[3px] bg-[#F4F1EC] px-1.5 py-0.5 font-mono text-[11px] text-[#8C4E31] xl:inline">
                  {selected.id}
                </span>
              )}
            </div>
            {!addingNew && !addingCountry && selected && (
              <a
                href={liveSiteUrl(storefrontHref, `/destinations/${selected.id}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-0.5 text-[12px] text-[#5E5850] hover:text-[#B87352]"
              >
                <span>View live</span>
                <ArrowUpRight size={11} />
              </a>
            )}
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4.5 py-3.5">
            {addingCountry && !selectedNewCountry ? (
              <div className="rounded-[5px] border border-dashed border-[rgba(43,41,38,0.2)] bg-[#F4F1EC]/50 p-5 text-center text-[13px] text-[#5E5850]">
                Pick any African country on the left to load its flag, map boundaries, and editable 12-month seasonal guide.
              </div>
            ) : (
              <>
                <StudioPhotoPicker
                  label="Cover Photograph"
                  value={pic}
                  onChange={setPic}
                  choices={photoChoices}
                  onUploaded={onMediaCreated}
                  compact
                  placeholder="Choose a cover photograph…"
                />

                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#1F1D1A]">Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={addingNew ? 'e.g. Ruaha National Park' : ''}
                    className={STUDIO_INPUT_CLASS}
                  />
                </div>

                {mode === 'parks' ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="min-w-0">
                      <label className="mb-1 block text-[12px] font-medium text-[#1F1D1A]">
                        Country
                      </label>
                      <CustomSelect
                        size="md"
                        value={country}
                        onChange={(next) => {
                          setCountry(next)
                          if (addingNew) focusOnCountry(next)
                        }}
                        options={activeCountryOptions}
                        ariaLabel="Select country"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="mb-1 block text-[12px] font-medium text-[#1F1D1A]">
                        Region
                      </label>
                      <input
                        type="text"
                        value={region}
                        onChange={(e) => setRegion(e.target.value)}
                        placeholder={addingNew ? 'e.g. Southern Tanzania' : ''}
                        className={STUDIO_INPUT_CLASS}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="mb-1 block text-[12px] font-medium text-[#1F1D1A]">
                        Region
                      </label>
                      <input
                        type="text"
                        value={region}
                        onChange={(e) => setRegion(e.target.value)}
                        className={STUDIO_INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] font-medium text-[#1F1D1A]">
                        Homepage Card Highlight
                      </label>
                      <input
                        type="text"
                        value={highlight}
                        onChange={(e) => setHighlight(e.target.value)}
                        className={STUDIO_INPUT_CLASS}
                      />
                    </div>
                  </>
                )}

                {mode === 'parks' && (
                  <div className="rounded-[5px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/60 p-3">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-[#1F1D1A]">
                        Map Pin Coordinates
                      </span>
                      <div className="flex items-center gap-1.5">
                        {!addingNew &&
                          selected &&
                          (lat !== (selected.lat ?? null) || lng !== (selected.lng ?? null)) && (
                            <button
                              type="button"
                              onClick={() => {
                                setLat(typeof selected.lat === 'number' ? selected.lat : null)
                                setLng(typeof selected.lng === 'number' ? selected.lng : null)
                                setEditingPin(false)
                              }}
                              className="tactile rounded-[3px] px-2 py-0.5 text-[11px] font-medium text-[#635B52] hover:bg-[#EAE4DA] hover:text-[#1F1D1A]"
                            >
                              Reset
                            </button>
                          )}
                        <button
                          type="button"
                          onClick={() => setEditingPin((prev) => !prev)}
                          className={`tactile inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                            editingPin
                              ? 'border-[#B87352] bg-[#B87352] text-white hover:bg-[#9F5F41]'
                              : 'border-[#B87352]/40 bg-[#FCFBF8] text-[#8C4E31] hover:border-[#B87352] hover:bg-[#B87352]/10'
                          }`}
                        >
                          <Crosshair size={13} />
                          <span>
                            {editingPin
                              ? 'Cancel move'
                              : lat === null || lng === null
                                ? 'Place pin on map'
                                : 'Update pin on map'}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="mb-1 block text-[11.5px] font-medium text-[#46403A]">
                          Latitude
                        </label>
                        <input
                          type="number"
                          step="0.001"
                          value={lat === null ? '' : lat}
                          placeholder="e.g. -2.330"
                          onChange={(e) =>
                            setLat(e.target.value === '' ? null : Number(e.target.value))
                          }
                          className={`${STUDIO_INPUT_CLASS} tabular-nums text-[#8C4E31]`}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px] font-medium text-[#46403A]">
                          Longitude
                        </label>
                        <input
                          type="number"
                          step="0.001"
                          value={lng === null ? '' : lng}
                          placeholder="e.g. 34.830"
                          onChange={(e) =>
                            setLng(e.target.value === '' ? null : Number(e.target.value))
                          }
                          className={`${STUDIO_INPUT_CLASS} tabular-nums text-[#8C4E31]`}
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#1F1D1A]">
                    Summary
                  </label>
                  <textarea
                    rows={3}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder={addingNew ? 'Describe the wildlife, scenery, and character…' : ''}
                    className={STUDIO_TEXTAREA_CLASS}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#1F1D1A]">
                    Guide Notes
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={addingNew ? 'Best months, access flights, or camp tips…' : ''}
                    className={STUDIO_TEXTAREA_CLASS}
                  />
                </div>
              </>
            )}
          </div>

          {!(addingCountry && !selectedNewCountry) && (
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/50 px-4.5 py-2.5">
              <StudioUnsavedBadge dirty={isDirty} />

              {!addingNew && !addingCountry && selected && (mode === 'parks' || countries.length > 1) && (
                confirmDelete ? (
                  <div className="ml-auto flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={deleteCurrentDestination}
                      className="tactile rounded-[4px] bg-[#B84A39] px-3 py-1.5 text-[12px] font-medium text-white"
                    >
                      Confirm delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="tactile rounded-[4px] border border-[rgba(43,41,38,0.16)] px-2.5 py-1.5 text-[12px] text-[#46403A]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    aria-label={mode === 'parks' ? 'Delete reserve' : 'Delete country'}
                    className="tactile ml-auto inline-flex items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3 py-1.5 text-[12px] text-[#635B52] hover:border-[#B84A39]/40 hover:text-[#B84A39]"
                  >
                    <Trash size={13} />
                    <span>{mode === 'parks' ? 'Delete reserve' : 'Remove country'}</span>
                  </button>
                )
              )}
            </div>
          )}
        </form>
      </div>

      <StudioUnsavedBar
        dirty={isDirty}
        saving={saving}
        message={
          addingCountry
            ? `New country "${name}" ready to publish`
            : addingNew
              ? 'New reserve ready to publish'
              : `${name || 'Destination'} has unsaved changes`
        }
        saveLabel={
          addingCountry ? 'Publish country' : addingNew ? 'Publish reserve' : 'Save live'
        }
        onCancel={discardChanges}
        onSave={() => {
          const fakeEvt = { preventDefault() {} } as React.FormEvent
          void saveDestination(fakeEvt)
        }}
      />
    </div>
  )
}
