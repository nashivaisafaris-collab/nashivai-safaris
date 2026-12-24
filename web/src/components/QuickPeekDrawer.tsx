'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CalendarBlank, Heart, MapPin, Scales, X } from '@phosphor-icons/react'
import { COUNTRY_NAMES } from '@/lib/africaMap'
import { assetPath, formatDaysLabel, formatUsd } from '@/lib/format'
import { useWorkspace } from './WorkspaceContext'

export function QuickPeekDrawer() {
  const {
    quickPeekTrip,
    closeQuickPeek,
    isSaved,
    toggleSaved,
    isCompared,
    toggleCompare,
  } = useWorkspace()
  const [mounted, setMounted] = useState(false)
  const [cachedTrip, setCachedTrip] = useState(quickPeekTrip)

  useEffect(() => {
    if (quickPeekTrip) {
      setCachedTrip(quickPeekTrip)
      setMounted(true)
      const prev = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = prev
      }
    }
    const timer = window.setTimeout(() => setMounted(false), 300)
    return () => window.clearTimeout(timer)
  }, [quickPeekTrip])

  if (!mounted || !cachedTrip) return null

  const open = Boolean(quickPeekTrip)
  const saved = isSaved(cachedTrip.id)
  const compared = isCompared(cachedTrip.id)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Quick peek: ${cachedTrip.title}`}
      className="fixed inset-0 z-[82] flex justify-end"
    >
      <div
        data-open={open}
        onClick={closeQuickPeek}
        className="sanctuary-backdrop fixed inset-0 bg-[#1D1C19]/45 backdrop-blur-[2px]"
      />

      <aside
        data-open={open}
        className="sanctuary-drawer-right relative z-10 flex h-full w-full max-w-[490px] flex-col border-l border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] text-[#262421] shadow-[-24px_0_64px_rgba(29,28,25,0.2)]"
      >
        <div className="relative h-56 shrink-0 overflow-hidden bg-[#EAE4DA]">
          <img
            src={assetPath(cachedTrip.pic)}
            alt={cachedTrip.title}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1D1C19]/85 via-[#1D1C19]/25 to-transparent" />
          <button
            type="button"
            onClick={closeQuickPeek}
            aria-label="Close quick preview"
            className="tactile absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-[3px] bg-[#1D1C19]/75 text-white backdrop-blur-sm hover:bg-[#1D1C19]"
          >
            <X size={18} weight="light" />
          </button>
          <div className="absolute right-5 bottom-4 left-5">
            <span className="inline-block rounded-[2px] bg-[#B87352] px-2.5 py-0.5 text-[11px] font-normal text-white">
              {COUNTRY_NAMES[cachedTrip.country] || cachedTrip.country} · {formatDaysLabel(cachedTrip.days)}
            </span>
            <h2 className="mt-2 font-editorial text-[30px] font-light leading-[1.08] text-white">
              {cachedTrip.title}
            </h2>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-2 gap-3 rounded-[3px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] p-4 text-[12.5px]">
            <div>
              <div className="text-[#867E74]">Indicative rate</div>
              <div className="mt-1 tabular-nums text-[16px] font-medium text-[#262421]">
                {cachedTrip.fromPrice ? `From ${formatUsd(cachedTrip.fromPrice)} pp` : 'Tailored quote'}
              </div>
            </div>
            <div>
              <div className="text-[#867E74]">Best window</div>
              <div className="mt-1 flex items-start gap-1.5 text-[12.5px] font-normal text-[#262421]">
                <CalendarBlank size={14} className="mt-0.5 shrink-0 text-[#B87352]" />
                <span className="line-clamp-2">{cachedTrip.bestTime || 'Year-round'}</span>
              </div>
            </div>
          </div>

          <p className="mt-5 text-[14px] font-light leading-[1.7] text-[#5E5850]">
            {cachedTrip.intro}
          </p>

          {cachedTrip.stops.length > 0 && (
            <div className="mt-5">
              <div className="text-[11.5px] font-medium tracking-[0.04em] text-[#867E74]">
                Route stops
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {cachedTrip.stops.map((stop) => (
                  <span
                    key={stop}
                    className="inline-flex items-center gap-1 rounded-[2px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-2.5 py-1 text-[12px] font-light text-[#262421]"
                  >
                    <MapPin size={12} className="text-[#B87352]" />
                    {stop}
                  </span>
                ))}
              </div>
            </div>
          )}

          {cachedTrip.route.length > 0 && (
            <div className="mt-6">
              <div className="text-[11.5px] font-medium tracking-[0.04em] text-[#867E74]">
                Day-by-day outline
              </div>
              <ol className="mt-3 space-y-2.5 border-l border-[rgba(43,41,38,0.16)] pl-4">
                {cachedTrip.route.slice(0, 7).map(([dayTitle], idx) => (
                  <li key={`${dayTitle}-${idx}`} className="relative text-[13px] font-light text-[#5E5850]">
                    <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-[#B87352]" />
                    <span className="font-normal text-[#262421]">Day {idx + 1}:</span>{' '}
                    {dayTitle.replace(/^Day\s+\d+\s*[:.-]\s*/i, '')}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 border-t border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-5 py-4">
          <button
            type="button"
            onClick={() => toggleSaved(cachedTrip)}
            className={`tactile inline-flex items-center gap-1.5 rounded-[3px] border px-3.5 py-2.5 text-[12.5px] ${
              saved
                ? 'border-[#B87352] bg-[#B87352]/12 font-medium text-[#9F5F41]'
                : 'border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] text-[#262421] hover:border-[rgba(43,41,38,0.36)]'
            }`}
          >
            <Heart size={14} weight={saved ? 'fill' : 'regular'} className={saved ? 'text-[#B87352]' : ''} />
            {saved ? 'Saved' : 'Save'}
          </button>

          <button
            type="button"
            onClick={() => toggleCompare(cachedTrip)}
            className={`tactile inline-flex items-center gap-1.5 rounded-[3px] border px-3.5 py-2.5 text-[12.5px] ${
              compared
                ? 'border-[#B87352] bg-[#B87352]/12 font-medium text-[#9F5F41]'
                : 'border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] text-[#262421] hover:border-[rgba(43,41,38,0.36)]'
            }`}
          >
            <Scales size={14} weight={compared ? 'fill' : 'regular'} className={compared ? 'text-[#B87352]' : ''} />
            {compared ? 'Comparing' : 'Compare'}
          </button>

          <Link
            href={`/safaris/${cachedTrip.id}`}
            onClick={closeQuickPeek}
            className="tactile inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#B87352] px-4 py-2.5 text-[13px] font-normal text-white hover:bg-[#9F5F41]"
          >
            Open itinerary
            <ArrowRight size={13} />
          </Link>
        </div>
      </aside>
    </div>
  )
}
