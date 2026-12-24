'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, MagnifyingGlass, PencilSimple, Plus, X } from '@phosphor-icons/react'
import { COUNTRY_NAMES } from '@/lib/africaMap'
import { assetPath, formatDaysLabel, formatUsd } from '@/lib/format'
import type { MediaAssetItem, PackageStatus, Trip } from '@/lib/types'
import { useToast } from '../ToastProvider'
import { liveSiteUrl } from './studioHelpers'
import { StudioPackageDrawer } from './StudioPackageDrawer'
import type { PhotoChoice } from './StudioPhotoPicker'

interface StudioPackagesProps {
  trips: Trip[]
  photoChoices: PhotoChoice[]
  storefrontHref: string
  onCreated: (trip: Trip) => void
  onUpdated: (trip: Trip) => void
  onDeleted: (code: string) => void
  onMediaCreated: (asset: MediaAssetItem) => void
  initialEditCode?: string | null
  onClearInitialEdit?: () => void
}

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
  photoChoices,
  storefrontHref,
  onCreated,
  onUpdated,
  onDeleted,
  onMediaCreated,
  initialEditCode,
  onClearInitialEdit,
}: StudioPackagesProps) {
  const { toast } = useToast()
  const [query, setQuery] = useState('')
  const [country, setCountry] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | PackageStatus>('all')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<Trip | null>(null)

  const openEditor = (trip: Trip) => {
    setEditing(trip)
    setDrawerOpen(true)
  }

  const openCreator = () => {
    setEditing(null)
    setDrawerOpen(true)
  }

  useEffect(() => {
    if (!initialEditCode) return
    const match = trips.find((t) => t.id.toUpperCase() === initialEditCode.toUpperCase())
    if (match) openEditor(match)
    onClearInitialEdit?.()
  }, [initialEditCode, trips, onClearInitialEdit])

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

  return (
    <div className="space-y-5">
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

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 md:w-[270px]">
              <MagnifyingGlass
                size={14}
                weight="light"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search code, title, stop..."
                className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/55 pr-8 pl-8.5 text-[13px] font-light text-[#262421] placeholder-[#867E74] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[#867E74]"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={openCreator}
              className="tactile inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[3px] bg-[#B87352] px-3.5 text-[12.5px] text-white hover:bg-[#9F5F41]"
            >
              <Plus size={14} />
              <span>Add safari</span>
            </button>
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
                      : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/55 font-light text-[#5E5850]'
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
                      <a
                        href={liveSiteUrl(storefrontHref, `/safaris/${trip.id}`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tactile inline-flex items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-2.5 py-1.5 text-[12px] text-[#5E5850] hover:border-[#B87352] hover:text-[#B87352]"
                      >
                        <span>View live</span>
                        <ArrowUpRight size={12} />
                      </a>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <StudioPackageDrawer
        open={drawerOpen}
        editing={editing}
        photoChoices={photoChoices}
        storefrontHref={storefrontHref}
        onClose={() => setDrawerOpen(false)}
        onCreated={onCreated}
        onUpdated={onUpdated}
        onDeleted={onDeleted}
        onMediaCreated={onMediaCreated}
      />
    </div>
  )
}
