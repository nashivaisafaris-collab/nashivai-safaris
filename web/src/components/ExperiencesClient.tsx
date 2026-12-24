'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from '@phosphor-icons/react'
import { assetPath, formatDaysLabel, formatUsd } from '@/lib/format'
import type { HubItem, Trip } from '@/lib/types'

interface ExperiencesClientProps {
  experiences: HubItem[]
  stays: HubItem[]
  trips: Trip[]
}

export function ExperiencesClient({ experiences, stays, trips }: ExperiencesClientProps) {
  const [tab, setTab] = useState<'experiences' | 'stays'>('experiences')

  const tripById = useMemo(() => {
    const m = new Map<string, Trip>()
    trips.forEach((t) => m.set(t.id, t))
    return m
  }, [trips])

  const items = tab === 'experiences' ? experiences : stays

  return (
    <div className="mx-auto max-w-[1320px] px-5 pt-12 pb-24 sm:px-8 lg:px-10 lg:pt-16">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[rgba(43,41,38,0.12)] pb-10">
        <div className="max-w-[620px]">
          <h1 className="font-editorial text-[42px] font-light leading-[1.06] text-[#262421] sm:text-[56px]">
            Experiences &amp; Stays
          </h1>
          <p className="mt-4 text-[15.5px] font-light leading-[1.7] text-[#5E5850]">
            Choose how you wish to spend your days in the bush, from unhurried migration tracking and forest primate treks to canvas mobile camps and Indian Ocean villas.
          </p>
        </div>

        {/* Serene Editorial Tab Switcher */}
        <div
          role="tablist"
          aria-label="Experiences or Camps"
          className="inline-flex gap-6 border-b border-transparent"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'experiences'}
            onClick={() => setTab('experiences')}
            className={`tactile relative pb-2.5 text-[14.5px] ${
              tab === 'experiences'
                ? 'font-medium text-[#262421]'
                : 'font-light text-[#867E74] hover:text-[#262421]'
            }`}
          >
            Safari Experiences ({experiences.length})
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
            onClick={() => setTab('stays')}
            className={`tactile relative pb-2.5 text-[14.5px] ${
              tab === 'stays'
                ? 'font-medium text-[#262421]'
                : 'font-light text-[#867E74] hover:text-[#262421]'
            }`}
          >
            Camps &amp; Lodges ({stays.length})
            <span
              className={`absolute inset-x-0 bottom-0 h-[1.5px] bg-[#B87352] transition-opacity ${
                tab === 'stays' ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Editorial Photography Spreads */}
      <div className="mt-14 space-y-20">
        {items.map((item, idx) => {
          const linked = item.linkedTrips
            .map((code) => tripById.get(code))
            .filter((t): t is Trip => Boolean(t))
          const reversed = idx % 2 === 1

          return (
            <article
              key={item.id}
              className="editorial-card grid items-center gap-8 border-b border-[rgba(43,41,38,0.1)] pb-16 last:border-b-0 last:pb-0 lg:grid-cols-12 lg:gap-14"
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
                    href="/plan"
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
    </div>
  )
}
