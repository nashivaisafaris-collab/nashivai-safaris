'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, MagnifyingGlass, PencilSimple, Plus, X } from '@phosphor-icons/react'
import { getCountryFlagSrc, getCountryName } from '@/lib/africanCountries'
import { assetPath, formatDaysLabel, formatUsd } from '@/lib/format'
import type { Destination, MediaAssetItem, PackageStatus, Trip } from '@/lib/types'
import { CustomSelect, type SelectOption } from '../CustomSelect'
import { useToast } from '../ToastProvider'
import { liveSiteUrl } from './studioHelpers'
import { StudioPackageDrawer } from './StudioPackageDrawer'
import type { PhotoChoice } from './StudioPhotoPicker'
import { StudioUnsavedBar } from './StudioUnsavedBar'

const STATUS_SELECT_OPTIONS: SelectOption[] = [
  { value: 'published', label: 'Published', dotClassName: 'bg-[#4B5841]' },
  { value: 'draft', label: 'Draft', dotClassName: 'bg-[#B87352]' },
  { value: 'retired', label: 'Retired', dotClassName: 'bg-[#867E74]' },
]

interface StudioPackagesProps {
  trips: Trip[]
  countries: Destination[]
  parks: Destination[]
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

export function StudioPackages({
  trips,
  countries,
  parks,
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
  const [pendingStatuses, setPendingStatuses] = useState<Record<string, PackageStatus>>({})
  const [savingStatuses, setSavingStatuses] = useState(false)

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

  const pendingEntries = useMemo(
    () =>
      Object.entries(pendingStatuses).filter(([code, nextStatus]) => {
        const orig = trips.find((t) => t.id === code)
        return orig && orig.status !== nextStatus
      }),
    [pendingStatuses, trips],
  )

  const stageStatus = (code: string, nextStatus: PackageStatus) => {
    const orig = trips.find((t) => t.id === code)
    setPendingStatuses((prev) => {
      if (orig && orig.status === nextStatus) {
        const copy = { ...prev }
        delete copy[code]
        return copy
      }
      return { ...prev, [code]: nextStatus }
    })
  }

  const discardStatuses = () => {
    setPendingStatuses({})
    toast({ title: 'Status changes cancelled', tone: 'info' })
  }

  const savePendingStatuses = async () => {
    if (pendingEntries.length === 0) return
    setSavingStatuses(true)
    try {
      const results = await Promise.all(
        pendingEntries.map(async ([code, status]) => {
          const res = await fetch(`/api/studio/packages/${code}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status }),
          })
          if (!res.ok) throw new Error(code)
          return (await res.json()) as Trip
        }),
      )
      results.forEach((updated) => onUpdated(updated))
      setPendingStatuses({})
      toast({
        title: `Updated ${results.length} ${results.length === 1 ? 'package' : 'packages'} live`,
        tone: 'success',
      })
    } catch {
      toast({ title: 'Failed to save package status changes', tone: 'error' })
    } finally {
      setSavingStatuses(false)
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
            <button
              type="button"
              onClick={() => setCountry('all')}
              className={`tactile inline-flex shrink-0 items-center gap-1.5 rounded-[3px] border px-3 py-1.5 text-[12px] ${
                country === 'all'
                  ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                  : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/55 font-light text-[#5E5850]'
              }`}
            >
              <span>All countries</span>
            </button>
            {countries.map((c) => {
              const active = country === c.id
              const flag = getCountryFlagSrc(c.id, c.flag)
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCountry(c.id)}
                  className={`tactile inline-flex shrink-0 items-center gap-1.5 rounded-[3px] border px-3 py-1.5 text-[12px] ${
                    active
                      ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                      : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/55 font-light text-[#5E5850]'
                  }`}
                >
                  {flag && (
                    <img
                      src={flag}
                      alt=""
                      className="h-2.5 w-3.5 rounded-[1px] border border-black/15 object-cover"
                    />
                  )}
                  <span>{c.name}</span>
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
              filtered.map((trip) => {
                const effectiveStatus = pendingStatuses[trip.id] ?? trip.status
                const rowDirty = effectiveStatus !== trip.status
                return (
                <tr
                  key={trip.id}
                  className={rowDirty ? 'bg-[#B87352]/[0.06]' : 'hover:bg-[#F4F1EC]/55'}
                >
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
                      {getCountryFlagSrc(trip.country) && (
                        <img
                          src={getCountryFlagSrc(trip.country)!}
                          alt=""
                          className="h-3 w-4 rounded-[2px] border border-black/10 object-cover"
                        />
                      )}
                      {getCountryName(trip.country)}
                    </span>
                  </td>
                  <td className="px-3 py-3 tabular-nums font-light text-[#262421]">
                    {formatDaysLabel(trip.days)}
                  </td>
                  <td className="px-3 py-3 tabular-nums text-[#262421]">
                    {formatUsd(trip.fromPrice)}
                  </td>
                  <td className="px-3 py-3">
                    <CustomSelect
                      size="sm"
                      ariaLabel={`Status for ${trip.id}`}
                      value={effectiveStatus}
                      options={STATUS_SELECT_OPTIONS}
                      onChange={(next) => stageStatus(trip.id, next as PackageStatus)}
                      className="w-[126px]"
                      triggerClassName={
                        effectiveStatus === 'published'
                          ? 'border-[#6B7A5E]/40 bg-[#6B7A5E]/12 text-[#3F4D35] font-medium'
                          : effectiveStatus === 'draft'
                            ? 'border-[#B87352]/40 bg-[#B87352]/12 text-[#8C4E31] font-medium'
                            : 'border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] text-[#635B52] font-medium'
                      }
                    />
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
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <StudioUnsavedBar
        dirty={pendingEntries.length > 0}
        saving={savingStatuses}
        message={`${pendingEntries.length} ${pendingEntries.length === 1 ? 'package status' : 'package statuses'} updated`}
        saveLabel="Save live"
        onCancel={discardStatuses}
        onSave={savePendingStatuses}
      />

      <StudioPackageDrawer
        open={drawerOpen}
        editing={editing}
        countries={countries}
        parks={parks}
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
