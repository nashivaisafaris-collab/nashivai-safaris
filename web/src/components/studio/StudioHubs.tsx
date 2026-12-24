'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, MagnifyingGlass, X } from '@phosphor-icons/react'
import { assetPath } from '@/lib/format'
import type { HubItem, Trip } from '@/lib/types'

interface StudioHubsProps {
  experiences: HubItem[]
  stays: HubItem[]
  trips: Trip[]
  onInspectPackage?: (code: string) => void
}

export function StudioHubs({
  experiences,
  stays,
  trips,
  onInspectPackage,
}: StudioHubsProps) {
  const [tab, setTab] = useState<'experiences' | 'stays'>('experiences')
  const [query, setQuery] = useState('')

  const tripMap = useMemo(() => {
    const map = new Map<string, Trip>()
    trips.forEach((t) => map.set(t.id.toUpperCase(), t))
    return map
  }, [trips])

  const source = tab === 'experiences' ? experiences : stays

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return source
    return source.filter((item) => {
      const hay = `${item.name} ${item.region} ${item.summary} ${item.notes} ${item.linkedTrips.join(' ')}`.toLowerCase()
      return hay.includes(q)
    })
  }, [source, query])

  return (
    <div className="space-y-5">
      {/* Sub-tabs + Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Experiences and Stays categories"
          className="inline-flex items-center gap-1 rounded-[4px] bg-[#EAE4DA]/80 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'experiences'}
            onClick={() => setTab('experiences')}
            className={`tactile rounded-[3px] px-3.5 py-1.5 text-[13px] ${
              tab === 'experiences'
                ? 'bg-[#FCFBF8] font-medium text-[#262421] shadow-[0_1px_2px_rgba(29,28,25,0.08)]'
                : 'font-light text-[#5E5850] hover:text-[#262421]'
            }`}
          >
            Experiences <span className="ml-1 tabular-nums text-[11.5px] text-[#867E74]">({experiences.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'stays'}
            onClick={() => setTab('stays')}
            className={`tactile rounded-[3px] px-3.5 py-1.5 text-[13px] ${
              tab === 'stays'
                ? 'bg-[#FCFBF8] font-medium text-[#262421] shadow-[0_1px_2px_rgba(29,28,25,0.08)]'
                : 'font-light text-[#5E5850] hover:text-[#262421]'
            }`}
          >
            Stays <span className="ml-1 tabular-nums text-[11.5px] text-[#867E74]">({stays.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-[270px]">
            <MagnifyingGlass
              size={14}
              weight="light"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tab === 'experiences' ? 'Search experiences...' : 'Search stays...'}
              className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/55 pr-8 pl-8.5 text-[13px] font-light text-[#262421] placeholder-[#867E74] outline-none transition-colors duration-150 focus:border-[#B87352] focus:bg-[#FCFBF8]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[#867E74] hover:text-[#262421]"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <Link
            href="/experiences"
            target="_blank"
            rel="noopener noreferrer"
            className="tactile inline-flex h-9 items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 text-[12.5px] text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
          >
            <span>Preview hub</span>
            <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-[12px] font-light text-[#867E74]">
        <span>
          Showing <strong className="font-medium tabular-nums text-[#262421]">{filtered.length}</strong> of{' '}
          <strong className="font-medium tabular-nums text-[#262421]">{source.length}</strong>{' '}
          {tab === 'experiences' ? 'safari experiences' : 'camp and lodge stay styles'}
        </span>
      </div>

      {/* Directory Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-[4px] border border-dashed border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-6 py-14 text-center text-[13.5px] font-light text-[#867E74]">
          No {tab} matched &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const linkedCount = item.linkedTrips.length
            return (
              <article
                key={item.id}
                className="editorial-card flex flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EAE4DA]">
                  <img
                    src={assetPath(item.pic)}
                    alt={item.name}
                    loading="lazy"
                    decoding="async"
                    className="editorial-img h-full w-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8]/92 px-2.5 py-0.5 text-[11px] font-medium text-[#262421] backdrop-blur-sm">
                      {item.region}
                    </span>
                  </div>
                  <span className="absolute top-3 right-3 rounded-[3px] bg-[#1D1C19]/80 px-2 py-0.5 tabular-nums text-[10.5px] text-[#F4F1EC] backdrop-blur-sm">
                    {linkedCount} {linkedCount === 1 ? 'safari' : 'safaris'}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-editorial text-[24px] font-light leading-tight text-[#262421]">
                    {item.name}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-[13px] font-light leading-relaxed text-[#5E5850]">
                    {item.summary}
                  </p>

                  {item.notes && (
                    <p className="mt-3.5 line-clamp-3 rounded-[3px] border-l-2 border-[#B87352]/45 bg-[#F4F1EC] px-3 py-2 text-[12px] font-light leading-relaxed text-[#5E5850]">
                      {item.notes}
                    </p>
                  )}

                  {linkedCount > 0 && (
                    <div className="mt-4">
                      <div className="mb-1.5 text-[11px] font-medium tracking-[0.03em] text-[#867E74]">
                        Linked safaris
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {item.linkedTrips.slice(0, 8).map((code) => {
                          const trip = tripMap.get(code.toUpperCase())
                          return onInspectPackage && trip ? (
                            <button
                              key={code}
                              type="button"
                              title={trip.title}
                              onClick={() => onInspectPackage(trip.id)}
                              className="tactile rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-2 py-0.5 font-mono text-[11px] text-[#8C4E31] hover:border-[#B87352] hover:bg-[#B87352]/10"
                            >
                              {code}
                            </button>
                          ) : (
                            <Link
                              key={code}
                              href={`/safaris/${code}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="tactile rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] px-2 py-0.5 font-mono text-[11px] text-[#5E5850] hover:border-[#B87352] hover:text-[#8C4E31]"
                            >
                              {code}
                            </Link>
                          )
                        })}
                        {linkedCount > 8 && (
                          <span className="px-1 py-0.5 tabular-nums text-[11px] font-light text-[#867E74]">
                            +{linkedCount - 8} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="mt-auto flex items-center justify-between border-t border-[rgba(43,41,38,0.1)] pt-3.5 text-[12px]">
                    <span className="font-mono text-[11px] text-[#867E74]">
                      P{String(item.pic).padStart(3, '0')}
                    </span>
                    <Link
                      href="/experiences"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tactile inline-flex items-center gap-1 text-[#B87352] hover:text-[#9F5F41]"
                    >
                      <span>View on site</span>
                      <ArrowUpRight size={13} />
                    </Link>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
