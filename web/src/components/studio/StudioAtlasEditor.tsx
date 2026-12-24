'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Crosshair,
  FloppyDisk,
  MagnifyingGlass,
  Plus,
  Trash,
} from '@phosphor-icons/react'
import {
  COUNTRY_ISO,
  COUNTRY_NAMES,
  formatCoords,
  loadAfricaMap,
  projectPoint,
  unprojectPoint,
  type AfricaMapData,
} from '@/lib/africaMap'
import { assetPath, MONTH_FULL, MONTH_SHORT } from '@/lib/format'
import type { Destination, MediaAssetItem, MonthSeason, PicRef } from '@/lib/types'
import { CustomSelect } from '../CustomSelect'
import { useToast } from '../ToastProvider'
import { liveSiteUrl, STUDIO_INPUT_CLASS, STUDIO_TEXTAREA_CLASS } from './studioHelpers'
import { type PhotoChoice, StudioPhotoPicker } from './StudioPhotoPicker'

interface StudioAtlasEditorProps {
  parks: Destination[]
  countries: Destination[]
  photoChoices: PhotoChoice[]
  storefrontHref: string
  onUpdated: (dest: Destination) => void
  onCreated?: (dest: Destination) => void
  onDeleted?: (id: string) => void
  onMediaCreated: (asset: MediaAssetItem) => void
}

const ACTIVE_ISO = new Set(Object.values(COUNTRY_ISO))

const COUNTRY_OPTIONS = [
  { value: 'tanzania', label: 'Tanzania', flagSrc: '/assets/tz.svg' },
  { value: 'kenya', label: 'Kenya', flagSrc: '/assets/ke.svg' },
  { value: 'rwanda', label: 'Rwanda', flagSrc: '/assets/rw.svg' },
  { value: 'uganda', label: 'Uganda', flagSrc: '/assets/ug.svg' },
  { value: 'botswana', label: 'Botswana', flagSrc: '/assets/bw.svg' },
  { value: 'south-africa', label: 'South Africa', flagSrc: '/assets/za.svg' },
]

export function StudioAtlasEditor({
  parks,
  countries,
  photoChoices,
  storefrontHref,
  onUpdated,
  onCreated,
  onDeleted,
  onMediaCreated,
}: StudioAtlasEditorProps) {
  const { toast } = useToast()
  const [mode, setMode] = useState<'parks' | 'countries'>('parks')
  const [mapData, setMapData] = useState<AfricaMapData | null>(null)
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string>(parks[0]?.id || '')
  const [addingNew, setAddingNew] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [monthIdx, setMonthIdx] = useState(0)

  const list = mode === 'parks' ? parks : countries
  const selected = useMemo(
    () => list.find((p) => p.id === selectedId) || list[0],
    [list, selectedId],
  )

  const [country, setCountry] = useState('tanzania')
  const [name, setName] = useState('')
  const [region, setRegion] = useState('')
  const [highlight, setHighlight] = useState('')
  const [summary, setSummary] = useState('')
  const [notes, setNotes] = useState('')
  const [pic, setPic] = useState<PicRef>(72)
  const [lat, setLat] = useState<number>(-2.5)
  const [lng, setLng] = useState<number>(35.5)
  const [monthsDraft, setMonthsDraft] = useState<MonthSeason[]>([])

  const svgRef = useRef<SVGSVGElement | null>(null)

  useEffect(() => {
    loadAfricaMap()
      .then(setMapData)
      .catch(() => {})
  }, [])

  useEffect(() => {
    setConfirmDelete(false)
    if (addingNew || !selected) return
    setCountry(selected.country || 'tanzania')
    setName(selected.name)
    setRegion(selected.region)
    setHighlight(selected.highlight || '')
    setSummary(selected.summary)
    setNotes(selected.notes || '')
    setPic(selected.pic)
    setLat(selected.lat ?? 0)
    setLng(selected.lng ?? 0)
    setMonthsDraft(
      Array.isArray(selected.months) ? selected.months.map((m) => ({ ...m, routes: [...m.routes] })) : [],
    )
  }, [selected, addingNew])

  const startNewLocation = () => {
    setMode('parks')
    setAddingNew(true)
    setCountry('tanzania')
    setName('')
    setRegion('')
    setHighlight('')
    setSummary('')
    setNotes('')
    setPic(72)
    setLat(-3.2)
    setLng(35.8)
  }

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return list
    return list.filter((p) =>
      `${p.name} ${p.country} ${p.region}`.toLowerCase().includes(q),
    )
  }, [list, search])

  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!mapData || !svgRef.current || mode !== 'parks') return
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
    }
  }

  const updateActiveMonth = (patch: Partial<MonthSeason>) => {
    setMonthsDraft((prev) => prev.map((m, i) => (i === monthIdx ? { ...m, ...patch } : m)))
  }

  const saveDestination = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!addingNew && !selected) return
    setSaving(true)
    try {
      if (addingNew) {
        const res = await fetch('/api/studio/destinations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            country,
            region: region.trim(),
            summary: summary.trim(),
            notes: notes.trim(),
            pic,
            lat: Number(lat),
            lng: Number(lng),
          }),
        })
        if (!res.ok) throw new Error('Failed')
        const created = (await res.json()) as Destination
        onCreated?.(created)
        setAddingNew(false)
        setSelectedId(created.id)
        toast({ title: `Added ${created.name} to Map`, tone: 'success' })
      } else if (selected) {
        const payload: Record<string, unknown> = {
          name: name.trim(),
          region: region.trim(),
          summary: summary.trim(),
          notes: notes.trim(),
          pic,
        }
        if (mode === 'parks') {
          payload.lat = Number(lat)
          payload.lng = Number(lng)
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
        toast({ title: `Saved ${updated.name} live`, tone: 'success' })
      }
    } catch {
      toast({ title: 'Could not save destination', tone: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const deleteCurrentPark = async () => {
    if (!selected || mode !== 'parks') return
    try {
      const res = await fetch(`/api/studio/destinations/${selected.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed')
      onDeleted?.(selected.id)
      setConfirmDelete(false)
      toast({ title: `Removed ${selected.name}`, tone: 'info' })
    } catch {
      toast({ title: 'Could not delete reserve', tone: 'error' })
    }
  }

  const previewPoint = mapData ? projectPoint(mapData, lat, lng) : null
  const activeMonth = monthsDraft[monthIdx]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-3">
        <div className="inline-flex items-center gap-1 rounded-[4px] bg-[#EAE4DA]/80 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('parks')
              setAddingNew(false)
              setSelectedId(parks[0]?.id || '')
            }}
            className={`tactile rounded-[3px] px-3 py-1.5 text-[12.5px] ${
              mode === 'parks'
                ? 'bg-[#FCFBF8] font-medium text-[#262421] shadow-[0_1px_2px_rgba(29,28,25,0.08)]'
                : 'font-light text-[#5E5850]'
            }`}
          >
            Reserves &amp; Map Pins ({parks.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('countries')
              setAddingNew(false)
              setSelectedId(countries[0]?.id || '')
            }}
            className={`tactile rounded-[3px] px-3 py-1.5 text-[12.5px] ${
              mode === 'countries'
                ? 'bg-[#FCFBF8] font-medium text-[#262421] shadow-[0_1px_2px_rgba(29,28,25,0.08)]'
                : 'font-light text-[#5E5850]'
            }`}
          >
            Countries &amp; 12-Month Seasons ({countries.length})
          </button>
        </div>

        <button
          type="button"
          onClick={startNewLocation}
          className="tactile inline-flex h-9 items-center gap-1.5 rounded-[3px] bg-[#B87352] px-3.5 text-[12.5px] text-white hover:bg-[#9F5F41]"
        >
          <Plus size={14} />
          <span>Add new reserve</span>
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Picker */}
        <div className="flex max-h-[680px] min-w-0 flex-col rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-3 lg:col-span-3">
          <div className="relative mb-2.5">
            <MagnifyingGlass
              size={14}
              weight="light"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={mode === 'parks' ? 'Filter reserves...' : 'Filter countries...'}
              className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/55 pr-2 pl-8 text-[12.5px] text-[#262421] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
            />
          </div>
          <div className="flex-1 space-y-1 overflow-y-auto pr-0.5">
            {filteredList.map((p) => {
              const active = !addingNew && p.id === selected?.id
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setAddingNew(false)
                    setSelectedId(p.id)
                  }}
                  className={`tactile flex w-full items-center gap-2.5 rounded-[4px] px-2 py-2 text-left ${
                    active ? 'bg-[#EAE4DA] text-[#8C4E31]' : 'text-[#262421] hover:bg-[#F4F1EC]'
                  }`}
                >
                  <img
                    src={assetPath(p.pic)}
                    alt={p.name}
                    loading="lazy"
                    className="h-9 w-11 shrink-0 rounded-[3px] border border-[rgba(43,41,38,0.1)] bg-[#EAE4DA] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium leading-tight">{p.name}</div>
                    <div className="mt-0.5 truncate tabular-nums text-[11px] font-light text-[#867E74]">
                      {mode === 'parks'
                        ? `${COUNTRY_NAMES[p.country] || p.country} · ${formatCoords(p.lat, p.lng)}`
                        : p.region}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Middle Map (Parks) OR Seasonal Calendar Editor (Countries) */}
        {mode === 'parks' ? (
          <div className="flex min-w-0 flex-col rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA] p-4 lg:col-span-5">
            <div className="mb-2.5 flex items-center justify-between gap-2 text-[12px] text-[#5E5850]">
              <span className="inline-flex items-center gap-1.5">
                <Crosshair size={14} className="text-[#B87352]" />
                Click anywhere on Africa to reposition pin
              </span>
              <span className="tabular-nums font-medium text-[#8C4E31]">
                {formatCoords(lat, lng)}
              </span>
            </div>

            <div className="aspect-[10/11] w-full flex-1 overflow-hidden rounded-[3px] border border-[rgba(43,41,38,0.1)] bg-[#EAE4DA]">
              {mapData ? (
                <svg
                  ref={svgRef}
                  viewBox="-1400 -2400 6600 8400"
                  onClick={handleMapClick}
                  className="h-full w-full cursor-crosshair select-none"
                >
                  {mapData.countries.map((c) => {
                    const isSafari = ACTIVE_ISO.has(c.code)
                    return (
                      <path
                        key={c.code}
                        d={c.d}
                        fill={isSafari ? '#DDD4C5' : '#E6E0D6'}
                        stroke={isSafari ? 'rgba(184,115,82,0.52)' : 'rgba(43,41,38,0.12)'}
                        strokeWidth={isSafari ? 28 : 14}
                      />
                    )
                  })}
                  {mapData.lakes.map((d, i) => (
                    <path key={i} d={d} fill="#EAE4DA" />
                  ))}
                  {parks.map((p) => {
                    if (typeof p.lat !== 'number' || typeof p.lng !== 'number') return null
                    if (!addingNew && p.id === selected?.id) return null
                    const [px, py] = projectPoint(mapData, p.lat, p.lng)
                    return <circle key={p.id} cx={px} cy={py} r="48" fill="#867E74" opacity="0.65" />
                  })}
                  {previewPoint && (
                    <g transform={`translate(${previewPoint[0]}, ${previewPoint[1]})`}>
                      <circle
                        r="210"
                        fill="rgba(184,115,82,0.22)"
                        stroke="#B87352"
                        strokeWidth="26"
                      />
                      <circle r="85" fill="#B87352" stroke="#FCFBF8" strokeWidth="24" />
                    </g>
                  )}
                </svg>
              ) : (
                <div className="flex h-full items-center justify-center text-[13px] font-light text-[#867E74]">
                  Loading map...
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="min-w-0 space-y-4 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 lg:col-span-5">
            <div className="border-b border-[rgba(43,41,38,0.1)] pb-3">
              <h3 className="font-editorial text-[24px] font-light text-[#262421]">
                12-Month Seasonal Calendar
              </h3>
              <p className="text-[12px] font-light text-[#5E5850]">
                Powers &ldquo;When the wilderness moves&rdquo; on the homepage and the country guide.
              </p>
            </div>

            <div className="grid grid-cols-6 gap-1">
              {MONTH_SHORT.map((m, idx) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMonthIdx(idx)}
                  className={`tactile rounded-[3px] py-1.5 text-[12px] ${
                    monthIdx === idx
                      ? 'bg-[#B87352] font-medium text-white'
                      : 'bg-[#F4F1EC] font-light text-[#5E5850] hover:bg-[#EAE4DA]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {activeMonth && (
              <div className="space-y-3 pt-1">
                <div className="text-[12.5px] font-medium text-[#8C4E31]">
                  {MONTH_FULL[monthIdx]} in {name}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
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
                    <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
                      Season Tone
                    </label>
                    <select
                      value={activeMonth.tone}
                      onChange={(e) => updateActiveMonth({ tone: e.target.value })}
                      className={STUDIO_INPUT_CLASS}
                    >
                      <option value="peak">Peak</option>
                      <option value="great">Great</option>
                      <option value="good">Good</option>
                      <option value="green">Green Season</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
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
                  <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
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
                  <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
                    Full Seasonal Notes
                  </label>
                  <textarea
                    rows={3}
                    value={activeMonth.description}
                    onChange={(e) => updateActiveMonth({ description: e.target.value })}
                    className={STUDIO_TEXTAREA_CLASS}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
                    Recommended Route Codes (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={activeMonth.routes.join(', ')}
                    onChange={(e) =>
                      updateActiveMonth({
                        routes: e.target.value
                          .split(/[,\s]+/)
                          .map((r) => r.trim().toUpperCase())
                          .filter(Boolean),
                      })
                    }
                    className={STUDIO_INPUT_CLASS}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Right Form */}
        <form
          onSubmit={saveDestination}
          className="min-w-0 space-y-4 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 lg:col-span-4"
        >
          <div className="border-b border-[rgba(43,41,38,0.1)] pb-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11.5px] font-medium text-[#8C4E31]">
                {addingNew ? 'New Map Pin' : selected?.id}
              </span>
              {!addingNew && selected && (
                <a
                  href={liveSiteUrl(storefrontHref, `/destinations/${selected.id}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-[11.5px] font-light text-[#5E5850] hover:text-[#B87352]"
                >
                  <span>View live</span>
                  <ArrowUpRight size={11} />
                </a>
              )}
            </div>
            <h2 className="mt-0.5 font-editorial text-[26px] font-light text-[#262421]">
              {addingNew
                ? 'Drop & Publish Reserve'
                : mode === 'parks'
                  ? 'Reserve Details & Pin'
                  : `${selected?.name} Details`}
            </h2>
          </div>

          <StudioPhotoPicker
            label="Cover Photograph"
            value={pic}
            onChange={setPic}
            choices={photoChoices}
            onUploaded={onMediaCreated}
            compact
          />

          {addingNew && (
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#262421]">Country</label>
              <CustomSelect
                value={country}
                onChange={setCountry}
                options={COUNTRY_OPTIONS}
                ariaLabel="Select country"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#262421]">Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={STUDIO_INPUT_CLASS}
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#262421]">Region</label>
            <input
              type="text"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className={STUDIO_INPUT_CLASS}
            />
          </div>

          {mode === 'countries' && (
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                Homepage Card Highlight
              </label>
              <input
                type="text"
                value={highlight}
                onChange={(e) => setHighlight(e.target.value)}
                className={STUDIO_INPUT_CLASS}
              />
            </div>
          )}

          {mode === 'parks' && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#262421]">Latitude</label>
                <input
                  type="number"
                  step="0.001"
                  value={lat}
                  onChange={(e) => setLat(Number(e.target.value))}
                  className={`${STUDIO_INPUT_CLASS} tabular-nums text-[#8C4E31]`}
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#262421]">Longitude</label>
                <input
                  type="number"
                  step="0.001"
                  value={lng}
                  onChange={(e) => setLng(Number(e.target.value))}
                  className={`${STUDIO_INPUT_CLASS} tabular-nums text-[#8C4E31]`}
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#262421]">Summary</label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className={STUDIO_TEXTAREA_CLASS}
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#262421]">Guide Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={STUDIO_TEXTAREA_CLASS}
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="tactile inline-flex flex-1 items-center justify-center gap-1.5 rounded-[3px] bg-[#B87352] px-4 py-2.5 text-[13px] text-white hover:bg-[#9F5F41] disabled:opacity-60"
            >
              <FloppyDisk size={15} />
              <span>{saving ? 'Saving...' : addingNew ? 'Publish reserve' : 'Save live'}</span>
            </button>

            {mode === 'parks' && !addingNew && selected && (
              confirmDelete ? (
                <button
                  type="button"
                  onClick={deleteCurrentPark}
                  className="tactile rounded-[3px] bg-[#B84A39] px-3 py-2.5 text-[12.5px] text-white"
                >
                  Confirm
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label="Delete reserve"
                  className="tactile flex h-10 w-10 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.16)] text-[#867E74] hover:border-[#B84A39]/40 hover:text-[#B84A39]"
                >
                  <Trash size={15} />
                </button>
              )
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
