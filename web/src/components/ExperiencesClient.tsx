'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ArrowRight, MagnifyingGlass, MapPin, X } from '@phosphor-icons/react'
import { assetPath, formatDaysLabel, formatUsd } from '@/lib/format'
import type { HubItem, Trip } from '@/lib/types'

interface ExperiencesClientProps {
  experiences: HubItem[]
  stays: HubItem[]
  trips: Trip[]
}

export function ExperiencesClient({ experiences, stays, trips }: ExperiencesClientProps) {
  const searchParams = useSearchParams()
  const initialTab = searchParams.get('tab') === 'stays' ? 'stays' : 'experiences'
  const [tab, setTab] = useState<'experiences' | 'stays'>(initialTab)
  const [query, setQuery] = useState('')

  useEffect(() => {
    const param = searchParams.get('tab')
    if (param === 'stays') setTab('stays')
    else if (param === 'experiences') setTab('experiences')
  }, [searchParams])

  const tripById = useMemo(() => {
    const m = new Map<string, Trip>()
    trips.forEach((t) => m.set(t.id.toUpperCase(), t))
    return m
  }, [trips])

  const source = tab === 'experiences' ? experiences : stays
  const items = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return source
    return source.filter((item) =>
      `${item.name} ${item.region} ${item.summary} ${item.notes}`.toLowerCase().includes(q),
    )
  }, [source, query])

  return (
    <div className="mx-auto max-w-[1320px] px-5 pt-7 pb-14 sm:px-8 lg:px-10 lg:pt-9">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[rgba(43,41,38,0.12)] pb-5">
        <div className="max-w-[540px]">
          <h1 className="font-editorial text-[36px] font-light leading-[1.06] text-[#262421] sm:text-[46px]">
            Experiences &amp; Stays
          </h1>
          <p className="mt-1.5 text-[14px] font-light text-[#5E5850]">
            Wildlife drives, primate treks, safari lodges, hotels &amp; coastal camps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="relative w-full sm:w-[220px]">
            <MagnifyingGlass
              size={14}
              weight="light"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tab === 'stays' ? 'Search lodges & hotels…' : 'Search experiences…'}
              aria-label={tab === 'stays' ? 'Search stays, lodges and hotels' : 'Search experiences'}
              className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] pr-7 pl-8.5 text-[13px] font-light text-[#262421] placeholder-[#867E74] outline-none focus:border-[#B87352]"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[#867E74] hover:text-[#262421]"
              >
                <X size={12} />
              </button>
            ) : null}
          </div>

          {/* Serene Editorial Tab Switcher */}
          <div
            role="tablist"
            aria-label="Experiences or Stays"
            className="inline-flex gap-6 border-b border-transparent"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'experiences'}
              onClick={() => {
                setTab('experiences')
                setQuery('')
              }}
              className={`tactile relative pb-2.5 text-[14.5px] ${
                tab === 'experiences'
                  ? 'font-medium text-[#262421]'
                  : 'font-light text-[#867E74] hover:text-[#262421]'
              }`}
            >
              Experiences ({experiences.length})
              <span
                className={`absolute inset-x-0 bottom-0 h-[1.5px] bg-[#B87352] transition-opacity ${
                  tab === 'experiences' ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === 'stays'}
              onClick={() => {
                setTab('stays')
                setQuery('')
              }}
              className={`tactile relative pb-2.5 text-[14.5px] ${
                tab === 'stays'
                  ? 'font-medium text-[#262421]'
                  : 'font-light text-[#867E74] hover:text-[#262421]'
              }`}
            >
              Stays &amp; Hotels ({stays.length})
              <span
                className={`absolute inset-x-0 bottom-0 h-[1.5px] bg-[#B87352] transition-opacity ${
                  tab === 'stays' ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-8 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-6 py-10 text-center">
          <p className="font-editorial text-[24px] font-light text-[#262421]">
            Nothing matched &ldquo;{query}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="tactile mt-3 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-4 py-2 text-[13px] font-normal text-[#262421] hover:border-[#B87352]"
          >
            Clear search
          </button>
        </div>
      ) : tab === 'stays' ? (
        /* Clean Editorial Grid for Stays, Lodges & Hotels */
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const linked = item.linkedTrips
              .map((code) => tripById.get(code.toUpperCase()))
              .filter((t): t is Trip => Boolean(t))

            return (
              <article
                key={item.id}
                id={item.id}
                className="editorial-card hover-hairline flex scroll-mt-24 flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EAE4DA]">
                  <img
                    src={assetPath(item.pic)}
                    alt={item.name}
                    loading="lazy"
                    className="editorial-img h-full w-full object-cover"
                  />
                  {item.region ? (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#1D1C19]/82 px-2.5 py-1 text-[11px] font-normal text-[#FCFBF8] backdrop-blur-sm">
                      <MapPin size={10} className="shrink-0 text-[#E3A98A]" />
                      <span className="max-w-[200px] truncate">{item.region}</span>
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h2 className="font-editorial text-[24px] font-normal leading-[1.18] text-[#262421]">
                    {item.name}
                  </h2>

                  <p className="mt-2 text-[13.5px] font-light leading-[1.65] text-[#5E5850]">
                    {item.summary}
                  </p>

                  {item.notes ? (
                    <p className="mt-3 border-l-2 border-[#B87352]/40 pl-3 text-[12.5px] font-light leading-relaxed text-[#6E675F]">
                      {item.notes}
                    </p>
                  ) : null}

                  {linked.length > 0 ? (
                    <div className="mt-4 border-t border-[rgba(43,41,38,0.08)] pt-3">
                      <div className="mb-1.5 text-[11px] font-medium tracking-[0.04em] uppercase text-[#867E74]">
                        Paired safaris
                      </div>
                      <div className="space-y-1">
                        {linked.slice(0, 2).map((t) => (
                          <Link
                            key={t.id}
                            href={`/safaris/${t.id}`}
                            className="tactile group flex items-center justify-between gap-2 text-[12.5px] text-[#262421] hover:text-[#B87352]"
                          >
                            <span className="truncate font-normal">{t.title}</span>
                            <span className="shrink-0 tabular-nums text-[11.5px] font-light text-[#867E74]">
                              {formatDaysLabel(t.days)}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-auto pt-4">
                    <div className="flex items-center justify-between border-t border-[rgba(43,41,38,0.1)] pt-3">
                      <Link
                        href={`/plan?stay=${encodeURIComponent(item.name)}`}
                        className="tactile inline-flex items-center gap-1.5 text-[13px] font-normal text-[#B87352] hover:text-[#9F5F41]"
                      >
                        <span>Include in safari plan</span>
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        /* Editorial Photography Spreads for Safari Experiences */
        <div className="mt-8 space-y-10">
          {items.map((item, idx) => {
            const linked = item.linkedTrips
              .map((code) => tripById.get(code.toUpperCase()))
              .filter((t): t is Trip => Boolean(t))
            const reversed = idx % 2 === 1

            return (
              <article
                key={item.id}
                id={item.id}
                className="editorial-card grid scroll-mt-24 items-center gap-7 border-b border-[rgba(43,41,38,0.1)] pb-10 last:border-b-0 last:pb-0 lg:grid-cols-12 lg:gap-10"
              >
                <div className={`min-w-0 lg:col-span-7 ${reversed ? 'lg:order-2' : ''}`}>
                  <div className="aspect-[16/10] w-full overflow-hidden rounded-[2px] bg-[#EAE4DA]">
                    <img
                      src={assetPath(item.pic)}
                      alt={item.name}
                      loading="lazy"
                      className="editorial-img h-full w-full object-cover"
                    />
                  </div>
                </div>

                <div className={`min-w-0 lg:col-span-5 ${reversed ? 'lg:order-1' : ''}`}>
                  <div className="text-[12.5px] font-light tracking-[0.03em] text-[#867E74]">
                    {item.region}
                  </div>
                  <h2 className="mt-2 font-editorial text-[34px] font-light leading-[1.12] text-[#262421] sm:text-[40px]">
                    {item.name}
                  </h2>
                  <p className="mt-4 max-w-[48ch] text-[15px] font-light leading-[1.72] text-[#5E5850]">
                    {item.summary}
                  </p>

                  {item.notes && (
                    <p className="mt-4 border-l-2 border-[#B87352]/45 pl-4 text-[13.5px] font-light leading-relaxed text-[#5E5850]">
                      {item.notes}
                    </p>
                  )}

                  {linked.length > 0 && (
                    <div className="mt-6 border-t border-[rgba(43,41,38,0.1)] pt-4">
                      <div className="mb-2 text-[12px] font-light text-[#867E74]">
                        Featured itineraries
                      </div>
                      <div className="divide-y divide-[rgba(43,41,38,0.08)]">
                        {linked.slice(0, 3).map((t) => (
                          <Link
                            key={t.id}
                            href={`/safaris/${t.id}`}
                            className="tactile group flex items-center justify-between gap-3 py-2.5"
                          >
                            <span className="truncate font-editorial text-[19px] text-[#262421] group-hover:text-[#B87352]">
                              {t.title}
                            </span>
                            <span className="shrink-0 tabular-nums text-[12.5px] font-light text-[#867E74]">
                              {formatDaysLabel(t.days)} · {formatUsd(t.fromPrice)}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-6">
                    <Link
                      href={`/plan?experience=${encodeURIComponent(item.name)}`}
                      className="tactile inline-flex items-center gap-1.5 text-[13.5px] text-[#B87352] hover:text-[#9F5F41]"
                    >
                      Plan around {item.name.toLowerCase()}
                      <ArrowRight size={14} />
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
