'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Crosshair, FloppyDisk, MagnifyingGlass, Plus } from '@phosphor-icons/react'
import {
  COUNTRY_ISO,
  COUNTRY_NAMES,
  formatCoords,
  loadAfricaMap,
  projectPoint,
  unprojectPoint,
  type AfricaMapData,
} from '@/lib/africaMap'
import { assetPath } from '@/lib/format'
import type { Destination } from '@/lib/types'
import { CustomSelect } from '../CustomSelect'
import { useToast } from '../ToastProvider'

interface StudioAtlasEditorProps {
  parks: Destination[]
  onUpdated: (dest: Destination) => void
  onCreated?: (dest: Destination) => void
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

export function StudioAtlasEditor({ parks, onUpdated, onCreated }: StudioAtlasEditorProps) {
  const { toast } = useToast()
  const [mapData, setMapData] = useState<AfricaMapData | null>(null)
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string>(parks[0]?.id || '')
  const [addingNew, setAddingNew] = useState(false)
  const [saving, setSaving] = useState(false)

  const selected = useMemo(
    () => parks.find((p) => p.id === selectedId) || parks[0],
    [parks, selectedId],
  )

  const [country, setCountry] = useState('tanzania')
  const [name, setName] = useState('')
  const [region, setRegion] = useState('')
  const [summary, setSummary] = useState('')
  const [notes, setNotes] = useState('')
  const [lat, setLat] = useState<number>(-2.5)
  const [lng, setLng] = useState<number>(35.5)

  const svgRef = useRef<SVGSVGElement | null>(null)

  useEffect(() => {
    loadAfricaMap()
      .then(setMapData)
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (addingNew || !selected) return
    setCountry(selected.country || 'tanzania')
    setName(selected.name)
    setRegion(selected.region)
    setSummary(selected.summary)
    setNotes(selected.notes || '')
    setLat(selected.lat ?? 0)
    setLng(selected.lng ?? 0)
  }, [selected, addingNew])

  const startNewLocation = () => {
    setAddingNew(true)
    setCountry('tanzania')
    setName('')
    setRegion('')
    setSummary('')
    setNotes('')
    setLat(-3.2)
    setLng(35.8)
  }

  const filteredParks = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return parks
    return parks.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q) ||
        p.region.toLowerCase().includes(q),
    )
  }, [parks, search])

  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!mapData || !svgRef.current) return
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

  const savePin = async (e: React.FormEvent) => {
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
            lat: Number(lat),
            lng: Number(lng),
          }),
        })
        if (!res.ok) throw new Error('Failed')
        const created = (await res.json()) as Destination
        onCreated?.(created)
        setAddingNew(false)
        setSelectedId(created.id)
        toast({
          title: `Added ${created.name} to Map`,
          description: formatCoords(created.lat, created.lng),
          tone: 'success',
        })
      } else if (selected) {
        const res = await fetch(`/api/studio/destinations/${selected.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            region: region.trim(),
            summary: summary.trim(),
            notes: notes.trim(),
            lat: Number(lat),
            lng: Number(lng),
          }),
        })
        if (!res.ok) throw new Error('Failed')
        const updated = (await res.json()) as Destination
        onUpdated(updated)
        toast({
          title: `Updated ${updated.name} pin`,
          description: formatCoords(updated.lat, updated.lng),
          tone: 'success',
        })
      }
    } catch {
      toast({ title: 'Could not save map pin', tone: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const previewPoint = mapData ? projectPoint(mapData, lat, lng) : null

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Left Park Picker with Reserve Thumbnails */}
      <div className="min-w-0 flex max-h-[650px] flex-col rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-3 lg:col-span-3">
        <button
          type="button"
          onClick={startNewLocation}
          className={`tactile mb-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-[3px] px-3 py-2 text-[12.5px] font-normal ${
            addingNew
              ? 'bg-[#1D1C19] text-white'
              : 'bg-[#B87352] text-white hover:bg-[#9F5F41]'
          }`}
        >
          <Plus size={14} />
          Add new location
        </button>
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
            placeholder="Filter reserves..."
            className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/55 pr-2 pl-8 text-[12.5px] text-[#262421] placeholder-[#867E74] outline-none transition-colors duration-150 focus:border-[#B87352] focus:bg-[#FCFBF8]"
          />
        </div>
        <div className="flex-1 space-y-1 overflow-y-auto pr-0.5">
          {filteredParks.map((p) => {
            const active = !addingNew && p.id === selected?.id
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setAddingNew(false)
                  setSelectedId(p.id)
                }}
                className={`tactile flex w-full items-center gap-2.5 rounded-[4px] px-2 py-2 text-left transition-colors duration-150 ${
                  active
                    ? 'bg-[#EAE4DA] text-[#8C4E31]'
                    : 'text-[#262421] hover:bg-[#F4F1EC]'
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
                    {COUNTRY_NAMES[p.country]} · {formatCoords(p.lat, p.lng)}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Middle Warm-Linen Interactive Click-to-Plot Map */}
      <div className="min-w-0 flex flex-col rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA] p-4 lg:col-span-5">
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

      {/* Right Coordinate & Copy Form */}
      <form
        onSubmit={savePin}
        className="min-w-0 space-y-4 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 lg:col-span-4"
      >
        <div className="border-b border-[rgba(43,41,38,0.1)] pb-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11.5px] font-medium text-[#8C4E31]">
              {addingNew ? 'New Map Pin' : selected?.id}
            </span>
            {!addingNew && selected && (
              <Link
                href={`/destinations/${selected.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-[11.5px] font-light text-[#5E5850] hover:text-[#B87352]"
              >
                <span>View live</span>
                <ArrowUpRight size={11} />
              </Link>
            )}
          </div>
          <h2 className="mt-0.5 font-editorial text-[26px] font-light text-[#262421]">
            {addingNew ? 'Drop & Publish Location' : 'Pin Coordinates & Notes'}
          </h2>
        </div>

        {!addingNew && selected && (
          <div className="overflow-hidden rounded-[3px] border border-[rgba(43,41,38,0.1)] bg-[#EAE4DA]">
            <img
              src={assetPath(selected.pic)}
              alt={selected.name}
              className="aspect-[16/7] w-full object-cover"
            />
          </div>
        )}

        {addingNew && (
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#262421]">Country</label>
            <CustomSelect
              value={country}
              onChange={setCountry}
              options={COUNTRY_OPTIONS}
              ariaLabel="Select country for new location"
            />
          </div>
        )}

        <div>
          <label className="mb-1 block text-[12px] font-medium text-[#262421]">Reserve Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 px-3 text-[13px] text-[#262421] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
          />
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-medium text-[#262421]">Region</label>
          <input
            type="text"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 px-3 text-[13px] text-[#262421] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#262421]">Latitude</label>
            <input
              type="number"
              step="0.001"
              value={lat}
              onChange={(e) => setLat(Number(e.target.value))}
              className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 px-2.5 tabular-nums text-[13px] text-[#8C4E31] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#262421]">Longitude</label>
            <input
              type="number"
              step="0.001"
              value={lng}
              onChange={(e) => setLng(Number(e.target.value))}
              className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 px-2.5 tabular-nums text-[13px] text-[#8C4E31] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-medium text-[#262421]">Summary</label>
          <textarea
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 p-2.5 text-[13px] font-light text-[#262421] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
          />
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-medium text-[#262421]">Guide Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 p-2.5 text-[13px] font-light text-[#262421] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="tactile inline-flex w-full items-center justify-center gap-1.5 rounded-[3px] bg-[#B87352] px-4 py-2.5 text-[13px] text-white hover:bg-[#9F5F41] disabled:opacity-60"
        >
          <FloppyDisk size={15} />
          {saving ? 'Saving...' : addingNew ? 'Publish location to Map' : 'Save map coordinates'}
        </button>
      </form>
    </div>
  )
}
