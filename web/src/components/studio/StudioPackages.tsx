'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, FloppyDisk, MagnifyingGlass, PencilSimple, X } from '@phosphor-icons/react'
import { COUNTRY_NAMES } from '@/lib/africaMap'
import { assetPath, formatDaysLabel, formatUsd } from '@/lib/format'
import { RELIEF_BOUNDS, SAFARI_ROUTES } from '@/lib/routeMaps'
import type { PackageStatus, Trip } from '@/lib/types'
import { useToast } from '../ToastProvider'

interface StudioPackagesProps {
  trips: Trip[]
  onUpdated: (trip: Trip) => void
  initialEditCode?: string | null
  onClearInitialEdit?: () => void
}

const STYLES = [
  'Camping Safari',
  'Mid-Range Lodge',
  'Luxury Lodge',
  'Great Migration',
  'Photography Safari',
  'Mountain Trek',
  'Day Experience',
]

const STATUS_TABS: { id: 'all' | PackageStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'published', label: 'Published' },
  { id: 'draft', label: 'Draft' },
  { id: 'retired', label: 'Retired' },
]

const COUNTRY_FLAGS: Record<string, string> = {
  tanzania: '/assets/tz.svg',
  kenya: '/assets/ke.svg',
  rwanda: '/assets/rw.svg',
  uganda: '/assets/ug.svg',
  botswana: '/assets/bw.svg',
  'south-africa': '/assets/za.svg',
}

export function StudioPackages({
  trips,
  onUpdated,
  initialEditCode,
  onClearInitialEdit,
}: StudioPackagesProps) {
  const { toast } = useToast()
  const [query, setQuery] = useState('')
  const [country, setCountry] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | PackageStatus>('all')
  const [editing, setEditing] = useState<Trip | null>(null)
  const [saving, setSaving] = useState(false)

  const [title, setTitle] = useState('')
  const [days, setDays] = useState(4)
  const [fromPrice, setFromPrice] = useState('')
  const [style, setStyle] = useState('')
  const [bestTime, setBestTime] = useState('')
  const [intro, setIntro] = useState('')
  const [routeArea, setRouteArea] = useState('')
  const [routeStart, setRouteStart] = useState('')
  const [routeStops, setRouteStops] = useState('')

  const openEditor = (trip: Trip) => {
    setEditing(trip)
    setTitle(trip.title)
    setDays(trip.days)
    setFromPrice(trip.fromPrice !== null ? String(trip.fromPrice) : '')
    setStyle(trip.style)
    setBestTime(trip.bestTime || '')
    setIntro(trip.intro || '')
    const fallbackRoute = SAFARI_ROUTES[trip.id.toUpperCase()]
    setRouteArea(trip.routeMap?.area || fallbackRoute?.[0] || 'north')
    setRouteStart(trip.routeMap?.start || fallbackRoute?.[2] || '')
    setRouteStops(
      trip.routeMap?.points?.length
        ? trip.routeMap.points.join(', ')
        : fallbackRoute?.[1]
          ? fallbackRoute[1].split(' ').join(', ')
          : trip.stops.join(', '),
    )
  }

  useEffect(() => {
    if (!initialEditCode) return
    const match = trips.find((t) => t.id.toUpperCase() === initialEditCode.toUpperCase())
    if (match) {
      openEditor(match)
    }
    onClearInitialEdit?.()
  }, [initialEditCode, trips, onClearInitialEdit])

  useEffect(() => {
    if (!editing) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditing(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editing])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return trips.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (country !== 'all' && t.country !== country) return false
      if (q) {
        const hay = `${t.id} ${t.title} ${t.style} ${t.country} ${t.stops.join(' ')}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [trips, query, country, statusFilter])

  const updateStatus = async (code: string, status: PackageStatus) => {
    try {
      const res = await fetch(`/api/studio/packages/${code}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) throw new Error('Failed')
      const updated = (await res.json()) as Trip
      onUpdated(updated)
      toast({ title: `${code} set to ${status}`, tone: 'success' })
    } catch {
      toast({ title: `Failed to update ${code}`, tone: 'error' })
    }
  }

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing) return
    setSaving(true)
    try {
      const parsedPrice = fromPrice.trim() === '' ? null : Number(fromPrice)
      const parsedPoints = routeStops
        .split(/[,\n]+/)
        .map((s) => s.trim())
        .filter(Boolean)
      const res = await fetch(`/api/studio/packages/${editing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          days: Number(days),
          fromPrice: Number.isFinite(parsedPrice) ? parsedPrice : null,
          style,
          bestTime: bestTime.trim(),
          intro: intro.trim(),
          ...(routeArea && parsedPoints.length > 0
            ? {
                routeMap: {
                  area: routeArea,
                  points: parsedPoints,
                  ...(routeStart.trim() ? { start: routeStart.trim() } : {}),
                },
              }
            : {}),
        }),
      })
      if (!res.ok) throw new Error('Failed')
      const updated = (await res.json()) as Trip
      onUpdated(updated)
      setEditing(null)
      toast({
        title: `Saved changes to ${updated.id}`,
        description: 'Live on the public website.',
        tone: 'success',
      })
    } catch {
      toast({ title: 'Could not save itinerary edits', tone: 'error' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Toolbar: Status Tabs + Search + Country Pills */}
      <div className="space-y-3.5 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div
            role="tablist"
            aria-label="Filter packages by publishing status"
            className="inline-flex flex-wrap items-center gap-1 rounded-[4px] bg-[#EAE4DA]/80 p-1"
          >
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.id
              const count =
                tab.id === 'all'
                  ? trips.length
                  : trips.filter((t) => t.status === tab.id).length
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`tactile inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-[12.5px] ${
                    active
                      ? 'bg-[#FCFBF8] font-medium text-[#262421] shadow-[0_1px_2px_rgba(29,28,25,0.08)]'
                      : 'font-light text-[#5E5850] hover:text-[#262421]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="tabular-nums text-[11px] text-[#867E74]">{count}</span>
                </button>
              )
            })}
          </div>

          <div className="relative w-full md:w-[300px]">
            <MagnifyingGlass
              size={14}
              weight="light"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search packages by code, title, stop..."
              className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/55 pr-8 pl-8.5 text-[13px] font-light text-[#262421] placeholder-[#867E74] outline-none transition-colors duration-150 focus:border-[#B87352] focus:bg-[#FCFBF8]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear package search"
                className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[#867E74] hover:text-[#262421]"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(43,41,38,0.08)] pt-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {['all', 'tanzania', 'kenya', 'rwanda', 'uganda', 'botswana', 'south-africa'].map((c) => {
              const active = country === c
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCountry(c)}
                  className={`tactile inline-flex shrink-0 items-center gap-1.5 rounded-[3px] border px-3 py-1.5 text-[12px] ${
                    active
                      ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                      : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/55 font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:bg-[#FCFBF8]'
                  }`}
                >
                  {c !== 'all' && COUNTRY_FLAGS[c] && (
                    <img
                      src={COUNTRY_FLAGS[c]}
                      alt=""
                      className="h-2.5 w-3.5 rounded-[1px] border border-black/15 object-cover"
                    />
                  )}
                  <span>{c === 'all' ? 'All countries' : COUNTRY_NAMES[c]}</span>
                </button>
              )
            })}
          </div>

          <span className="tabular-nums text-[12px] font-light text-[#867E74]">
            <strong className="font-medium text-[#262421]">{filtered.length}</strong> of{' '}
            <strong className="font-medium text-[#262421]">{trips.length}</strong> packages
          </span>
        </div>
      </div>

      {/* Warm-Paper Packages Table */}
      <div className="overflow-x-auto rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
        <table className="w-full min-w-[820px] border-collapse text-left text-[13.5px]">
          <thead>
            <tr className="border-b border-[rgba(43,41,38,0.12)] text-[12px] font-light text-[#867E74]">
              <th className="px-4 py-3 font-normal">Package</th>
              <th className="px-3 py-3 font-normal">Country</th>
              <th className="px-3 py-3 font-normal">Duration</th>
              <th className="px-3 py-3 font-normal">From rate</th>
              <th className="px-3 py-3 font-normal">Status</th>
              <th className="px-4 py-3 text-right font-normal">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[rgba(43,41,38,0.08)]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-[13.5px] font-light text-[#867E74]">
                  No safaris matched your filter.
                </td>
              </tr>
            ) : (
              filtered.map((trip) => (
                <tr key={trip.id} className="hover:bg-[#F4F1EC]/55">
                  <td className="max-w-[360px] px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={assetPath(trip.pic)}
                        alt={trip.title}
                        loading="lazy"
                        className="h-10 w-12 shrink-0 rounded-[3px] border border-[rgba(43,41,38,0.1)] bg-[#EAE4DA] object-cover"
                      />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => openEditor(trip)}
                          className="block max-w-full truncate text-left font-normal text-[#262421] hover:text-[#B87352]"
                        >
                          <span className="mr-1.5 font-mono text-[11.5px] font-medium text-[#8C4E31]">
                            {trip.id}
                          </span>
                          {trip.title}
                        </button>
                        <p className="truncate text-[11.5px] font-light text-[#867E74]">
                          {trip.stops.length > 0 ? trip.stops.join(' · ') : trip.style}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 font-light text-[#5E5850]">
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      {COUNTRY_FLAGS[trip.country] && (
                        <img
                          src={COUNTRY_FLAGS[trip.country]}
                          alt=""
                          className="h-3 w-4 rounded-[2px] border border-black/10 object-cover"
                        />
                      )}
                      {COUNTRY_NAMES[trip.country] || trip.country}
                    </span>
                  </td>
                  <td className="px-3 py-3 tabular-nums font-light text-[#262421]">
                    {formatDaysLabel(trip.days)}
                  </td>
                  <td className="px-3 py-3 tabular-nums text-[#262421]">
                    {formatUsd(trip.fromPrice)}
                  </td>
                  <td className="px-3 py-3">
                    <select
                      aria-label={`Status for ${trip.id}`}
                      value={trip.status}
                      onChange={(e) => updateStatus(trip.id, e.target.value as PackageStatus)}
                      className={`h-8 rounded-[3px] border px-2.5 text-[12px] outline-none ${
                        trip.status === 'published'
                          ? 'border-[#6B7A5E]/40 bg-[#6B7A5E]/12 text-[#4B5841]'
                          : trip.status === 'draft'
                            ? 'border-[#B87352]/40 bg-[#B87352]/12 text-[#8C4E31]'
                            : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] text-[#867E74]'
                      }`}
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="retired">Retired</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditor(trip)}
                        className="tactile inline-flex items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 py-1.5 text-[12px] text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                      >
                        <PencilSimple size={13} />
                        Edit
                      </button>
                      <Link
                        href={`/safaris/${trip.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tactile inline-flex items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-2.5 py-1.5 text-[12px] text-[#5E5850] hover:border-[#B87352] hover:text-[#B87352]"
                      >
                        <span>View live</span>
                        <ArrowUpRight size={12} />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Interruptible Slide-Over Edit Drawer */}
      <div
        role="dialog"
        aria-modal={Boolean(editing)}
        aria-hidden={!editing}
        aria-label={editing ? `Edit ${editing.id}` : 'Edit package'}
        className={`fixed inset-0 z-[75] flex justify-end ${
          editing ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <div
          data-open={Boolean(editing)}
          onClick={() => setEditing(null)}
          className="sanctuary-backdrop fixed inset-0 bg-[#1D1C19]/45 backdrop-blur-[2px]"
        />
        <form
          onSubmit={saveEdit}
          data-open={Boolean(editing)}
          className="sanctuary-drawer-right relative z-10 flex h-full w-full max-w-[480px] flex-col border-l border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-[rgba(43,41,38,0.12)] px-6 py-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[12px] font-medium text-[#8C4E31]">
                  {editing?.id}
                </span>
                {editing && (
                  <Link
                    href={`/safaris/${editing.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-[11.5px] font-light text-[#5E5850] hover:text-[#B87352]"
                  >
                    <span>View live</span>
                    <ArrowUpRight size={11} />
                  </Link>
                )}
              </div>
              <h2 className="font-editorial text-[26px] font-light text-[#262421]">
                Edit Safari Details
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label="Close drawer"
              className="tactile flex h-9 w-9 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA]"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-10 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 px-3 text-[13.5px] text-[#262421] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">Days</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  required
                  value={days}
                  onChange={(e) => setDays(Number(e.target.value))}
                  className="h-10 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 px-3 tabular-nums text-[13.5px] text-[#262421] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">
                  From Price (USD)
                </label>
                <input
                  type="number"
                  min={0}
                  value={fromPrice}
                  onChange={(e) => setFromPrice(e.target.value)}
                  placeholder="1150"
                  className="h-10 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 px-3 tabular-nums text-[13.5px] text-[#262421] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">
                Travel Style
              </label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                className="h-10 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 px-3 text-[13.5px] text-[#262421] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
              >
                {STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">
                Best Season
              </label>
              <input
                type="text"
                value={bestTime}
                onChange={(e) => setBestTime(e.target.value)}
                className="h-10 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 px-3 text-[13.5px] text-[#262421] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">
                Overview Intro
              </label>
              <textarea
                rows={4}
                value={intro}
                onChange={(e) => setIntro(e.target.value)}
                className="w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 p-3 text-[13.5px] font-light leading-relaxed text-[#262421] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
              />
            </div>

            <div className="space-y-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/65 p-3.5">
              <div className="text-[12px] font-medium text-[#8C4E31]">
                Safari Detail Route Map
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
                  Relief Map Region
                </label>
                <select
                  value={routeArea}
                  onChange={(e) => setRouteArea(e.target.value)}
                  className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-2.5 text-[12.5px] text-[#262421] outline-none focus:border-[#B87352]"
                >
                  {Object.entries(RELIEF_BOUNDS).map(([key, b]) => (
                    <option key={key} value={key}>
                      {b.label} ({key})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
                  Starting Hub (optional, e.g. arusha, nairobi, maun)
                </label>
                <input
                  type="text"
                  value={routeStart}
                  onChange={(e) => setRouteStart(e.target.value)}
                  placeholder="arusha"
                  className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-2.5 text-[12.5px] text-[#262421] outline-none focus:border-[#B87352]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
                  Day-by-Day Map Points (comma-separated park names or keys)
                </label>
                <textarea
                  rows={2}
                  value={routeStops}
                  onChange={(e) => setRouteStops(e.target.value)}
                  placeholder="tarangire, tarangire, crater, arusha"
                  className="w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] p-2.5 text-[12.5px] text-[#262421] outline-none focus:border-[#B87352]"
                />
                <p className="mt-1 text-[11px] font-light text-[#867E74]">
                  Matches any known route point or any reserve added in Destinations.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-6 py-4">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="tactile rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-4 py-2 text-[13px] text-[#5E5850]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="tactile inline-flex items-center gap-1.5 rounded-[3px] bg-[#B87352] px-5 py-2 text-[13px] text-white hover:bg-[#9F5F41] disabled:opacity-60"
            >
              <FloppyDisk size={15} />
              {saving ? 'Saving...' : 'Save live'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
