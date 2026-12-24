'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Check, Copy, MagnifyingGlass, X } from '@phosphor-icons/react'
import { assetPath } from '@/lib/format'
import type { StudioPayload } from '@/lib/types'
import { useToast } from '../ToastProvider'

export type MediaUsageKind = 'Safari' | 'Destination' | 'Experience' | 'Stay' | 'Journal' | 'Hero'

export interface MediaUsage {
  kind: MediaUsageKind
  label: string
  id: string
  href: string
  packageCode?: string
}

export interface StudioPhotoAsset {
  pic: number
  code: string
  path: string
  primaryLabel: string
  usages: MediaUsage[]
  categories: Set<'safaris' | 'destinations' | 'hubs' | 'editorial'>
}

export function collectUniquePhotos(data: StudioPayload): StudioPhotoAsset[] {
  const byPic = new Map<number, StudioPhotoAsset>()

  const addUsage = (
    pic: number | undefined,
    usage: MediaUsage,
    category: 'safaris' | 'destinations' | 'hubs' | 'editorial',
  ) => {
    if (typeof pic !== 'number' || !Number.isFinite(pic) || pic <= 0) return
    let entry = byPic.get(pic)
    if (!entry) {
      entry = {
        pic,
        code: `P${String(pic).padStart(3, '0')}`,
        path: assetPath(pic),
        primaryLabel: usage.label,
        usages: [],
        categories: new Set(),
      }
      byPic.set(pic, entry)
    }
    entry.categories.add(category)
    const exists = entry.usages.some((u) => u.kind === usage.kind && u.id === usage.id)
    if (!exists) entry.usages.push(usage)
  }

  for (const trip of data.allTrips) {
    addUsage(
      trip.pic,
      {
        kind: 'Safari',
        label: `${trip.id} ${trip.title}`,
        id: trip.id,
        href: `/safaris/${trip.id}`,
        packageCode: trip.id,
      },
      'safaris',
    )
  }

  for (const dest of [...data.countries, ...data.parks]) {
    addUsage(
      dest.pic,
      {
        kind: 'Destination',
        label: dest.name,
        id: dest.id,
        href: `/destinations/${dest.id}`,
      },
      'destinations',
    )
  }

  for (const exp of data.experiences) {
    addUsage(
      exp.pic,
      {
        kind: 'Experience',
        label: exp.name,
        id: exp.id,
        href: '/experiences',
      },
      'hubs',
    )
  }

  for (const stay of data.stays) {
    addUsage(
      stay.pic,
      {
        kind: 'Stay',
        label: stay.name,
        id: stay.id,
        href: '/experiences',
      },
      'hubs',
    )
  }

  for (const article of data.articles) {
    addUsage(
      article.pic,
      {
        kind: 'Journal',
        label: article.title,
        id: article.id,
        href: `/journal/${article.id}`,
      },
      'editorial',
    )
  }

  for (const slide of data.heroSlides) {
    addUsage(
      slide.pic,
      {
        kind: 'Hero',
        label: `${slide.location} (${slide.kicker})`,
        id: slide.location,
        href: '/',
      },
      'editorial',
    )
  }

  return Array.from(byPic.values()).sort((a, b) => a.pic - b.pic)
}

interface StudioMediaProps {
  data: StudioPayload
  onInspectPackage?: (code: string) => void
}

type CategoryFilter = 'all' | 'safaris' | 'destinations' | 'hubs' | 'editorial'

const CATEGORY_TABS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'All photos' },
  { id: 'safaris', label: 'Safaris' },
  { id: 'destinations', label: 'Destinations' },
  { id: 'hubs', label: 'Experiences & Stays' },
  { id: 'editorial', label: 'Journal & Hero' },
]

export function StudioMedia({ data, onInspectPackage }: StudioMediaProps) {
  const { toast } = useToast()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [limit, setLimit] = useState(25)
  const [active, setActive] = useState<StudioPhotoAsset | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const allPhotos = useMemo(() => collectUniquePhotos(data), [data])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return allPhotos.filter((asset) => {
      if (category !== 'all' && !asset.categories.has(category)) return false
      if (!q) return true
      const hay = `${asset.code} ${asset.pic} ${asset.path} ${asset.usages
        .map((u) => `${u.kind} ${u.label} ${u.id}`)
        .join(' ')}`.toLowerCase()
      return hay.includes(q)
    })
  }, [allPhotos, category, query])

  const visible = filtered.slice(0, limit)

  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])

  const copyValue = async (value: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKey(key)
      toast({ title: `Copied ${label}`, description: value, tone: 'success' })
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev))
      }, 1600)
    } catch {
      toast({ title: 'Could not copy to clipboard', tone: 'error' })
    }
  }

  return (
    <div className="space-y-5">
      {/* Search & Category Filter Bar */}
      <div className="space-y-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <MagnifyingGlass
              size={14}
              weight="light"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setLimit(25)
              }}
              placeholder="Search by asset code (P072), safari, park, or story..."
              className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/55 pr-8 pl-8.5 text-[13px] font-light text-[#262421] placeholder-[#867E74] outline-none transition-colors duration-150 focus:border-[#B87352] focus:bg-[#FCFBF8]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setLimit(25)
                }}
                aria-label="Clear photo search"
                className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[#867E74] hover:text-[#262421]"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <span className="tabular-nums text-[12px] font-light text-[#867E74]">
            Showing <strong className="font-medium text-[#262421]">{visible.length}</strong> of{' '}
            <strong className="font-medium text-[#262421]">{filtered.length}</strong> unique assets
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_TABS.map((tab) => {
            const activeTab = category === tab.id
            const tabId = tab.id
            const count =
              tabId === 'all'
                ? allPhotos.length
                : allPhotos.filter((a) => a.categories.has(tabId)).length
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setCategory(tab.id)
                  setLimit(25)
                }}
                className={`tactile inline-flex items-center gap-1.5 rounded-[3px] border px-3 py-1.5 text-[12px] ${
                  activeTab
                    ? 'border-[#1D1C19] bg-[#1D1C19] text-[#FCFBF8]'
                    : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/60 font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:bg-[#FCFBF8]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums text-[11px] opacity-75">{count}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Visual Gallery Grid */}
      {visible.length === 0 ? (
        <div className="rounded-[4px] border border-dashed border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-6 py-14 text-center text-[13.5px] font-light text-[#867E74]">
          No photography assets matched your filter.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visible.map((asset) => {
            const copyId = `grid-${asset.pic}`
            const isCopied = copiedKey === copyId
            return (
              <div
                key={asset.pic}
                className="editorial-card group flex flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]"
              >
                <button
                  type="button"
                  onClick={() => setActive(asset)}
                  className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAE4DA] text-left"
                >
                  <img
                    src={asset.path}
                    alt={asset.primaryLabel}
                    loading="lazy"
                    decoding="async"
                    className="editorial-img h-full w-full object-cover"
                  />
                  <span className="absolute top-2 left-2 rounded-[3px] bg-[#FCFBF8]/90 px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#262421] backdrop-blur-sm">
                    {asset.code}
                  </span>
                  <span className="absolute right-2 bottom-2 rounded-[3px] bg-[#1D1C19]/78 px-1.5 py-0.5 tabular-nums text-[10px] text-[#F4F1EC] backdrop-blur-sm">
                    {asset.usages.length} {asset.usages.length === 1 ? 'use' : 'uses'}
                  </span>
                </button>

                <div className="flex flex-1 items-center justify-between gap-2 p-2.5">
                  <button
                    type="button"
                    onClick={() => setActive(asset)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-[12px] font-normal text-[#262421] group-hover:text-[#B87352]">
                      {asset.primaryLabel}
                    </p>
                    <p className="truncate font-mono text-[10.5px] font-light text-[#867E74]">
                      {asset.path}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => copyValue(asset.path, copyId, asset.code)}
                    aria-label={`Copy path ${asset.path}`}
                    title={`Copy ${asset.path}`}
                    className="tactile flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] text-[#5E5850] hover:border-[#B87352] hover:text-[#B87352]"
                  >
                    {isCopied ? <Check size={13} className="text-[#4B5841]" /> : <Copy size={13} />}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {visible.length < filtered.length && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setLimit((prev) => prev + 25)}
            className="tactile rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-5 py-2 text-[13px] text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
          >
            Load more ({filtered.length - visible.length} remaining)
          </button>
        </div>
      )}

      {/* Photo Inspector Modal */}
      <div
        role="dialog"
        aria-modal={Boolean(active)}
        aria-hidden={!active}
        aria-label={active ? `Inspect photo ${active.code}` : 'Photo preview'}
        className={`fixed inset-0 z-[80] flex items-center justify-center p-4 ${
          active ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <div
          data-open={Boolean(active)}
          onClick={() => setActive(null)}
          className="sanctuary-backdrop fixed inset-0 bg-[#1D1C19]/50 backdrop-blur-[2px]"
        />

        <div
          data-open={Boolean(active)}
          className="sanctuary-modal relative z-10 flex max-h-[88vh] w-full max-w-[780px] flex-col overflow-hidden rounded-[6px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] shadow-[0_24px_64px_rgba(29,28,25,0.28)]"
        >
          {active && (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-[rgba(43,41,38,0.12)] px-5 py-4">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="rounded-[3px] border border-[#B87352]/35 bg-[#B87352]/10 px-2 py-0.5 font-mono text-[12px] font-medium text-[#8C4E31]">
                    {active.code}
                  </span>
                  <span className="truncate font-mono text-[12px] font-light text-[#5E5850]">
                    {active.path}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  aria-label="Close photo inspector"
                  className="tactile flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA] hover:text-[#262421]"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                <div className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#EAE4DA]">
                  <img
                    src={active.path}
                    alt={active.primaryLabel}
                    className="max-h-[46vh] w-full object-contain"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyValue(String(active.pic), `id-${active.pic}`, 'asset ID')}
                    className="tactile inline-flex items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 py-1.5 text-[12.5px] text-[#262421] hover:border-[#B87352]"
                  >
                    {copiedKey === `id-${active.pic}` ? (
                      <Check size={13} className="text-[#4B5841]" />
                    ) : (
                      <Copy size={13} />
                    )}
                    Copy ID ({active.pic})
                  </button>

                  <button
                    type="button"
                    onClick={() => copyValue(active.path, `path-${active.pic}`, 'asset path')}
                    className="tactile inline-flex items-center gap-1.5 rounded-[3px] bg-[#B87352] px-3.5 py-1.5 text-[12.5px] text-white hover:bg-[#9F5F41]"
                  >
                    {copiedKey === `path-${active.pic}` ? <Check size={13} /> : <Copy size={13} />}
                    Copy path ({active.path})
                  </button>
                </div>

                <div>
                  <h3 className="text-[12px] font-medium tracking-[0.04em] uppercase text-[#867E74]">
                    Used across the site ({active.usages.length})
                  </h3>
                  <div className="mt-2.5 divide-y divide-[rgba(43,41,38,0.08)] rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/50">
                    {active.usages.map((usage) => (
                      <div
                        key={`${usage.kind}-${usage.id}`}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[13px]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="shrink-0 rounded-[2px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-2 py-0.5 text-[11px] font-medium text-[#5E5850]">
                            {usage.kind}
                          </span>
                          <span className="truncate text-[#262421]">{usage.label}</span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {usage.packageCode && onInspectPackage && (
                            <button
                              type="button"
                              onClick={() => {
                                setActive(null)
                                onInspectPackage(usage.packageCode!)
                              }}
                              className="tactile text-[12px] text-[#8C4E31] hover:underline"
                            >
                              Edit
                            </button>
                          )}
                          <Link
                            href={usage.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="tactile inline-flex items-center gap-1 text-[12px] text-[#5E5850] hover:text-[#B87352]"
                          >
                            <span>View</span>
                            <ArrowUpRight size={12} />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
