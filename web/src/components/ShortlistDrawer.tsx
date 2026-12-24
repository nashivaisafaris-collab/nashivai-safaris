'use client'

import Link from 'next/link'
import { ArrowRight, Eye, Heart, Scales, Trash, X } from '@phosphor-icons/react'
import { COUNTRY_NAMES } from '@/lib/africaMap'
import { assetPath, formatDaysLabel, formatUsd } from '@/lib/format'
import { useWorkspace } from './WorkspaceContext'

export function ShortlistDrawer() {
  const {
    shortlistOpen,
    setShortlistOpen,
    savedTrips,
    toggleSaved,
    toggleCompare,
    isCompared,
    clearSaved,
    setCompareOpen,
    effectiveCompareTrips,
    openQuickPeek,
  } = useWorkspace()

  return (
    <div
      role="dialog"
      aria-modal={shortlistOpen}
      aria-hidden={!shortlistOpen}
      aria-label="Saved Shortlist"
      className={`fixed inset-0 z-[75] flex justify-end ${shortlistOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
    >
      <div
        data-open={shortlistOpen}
        onClick={() => setShortlistOpen(false)}
        className="sanctuary-backdrop fixed inset-0 bg-[#1D1C19]/45 backdrop-blur-[2px]"
      />

      <aside
        data-open={shortlistOpen}
        className="sanctuary-drawer-right relative z-10 flex h-full w-full max-w-[440px] flex-col border-l border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] shadow-[-20px_0_56px_rgba(29,28,25,0.16)]"
      >
        <div className="flex items-center justify-between border-b border-[rgba(43,41,38,0.12)] px-6 py-5">
          <div className="flex items-baseline gap-2.5">
            <h2 className="font-editorial text-[26px] font-light text-[#262421]">
              Saved Safaris
            </h2>
            {savedTrips.length > 0 && (
              <span className="tabular-nums text-[13px] text-[#867E74]">({savedTrips.length})</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {savedTrips.length > 0 && (
              <button
                type="button"
                onClick={clearSaved}
                tabIndex={shortlistOpen ? 0 : -1}
                className="tactile rounded-[3px] px-2.5 py-1 text-[12.5px] text-[#5E5850] hover:text-[#262421]"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => setShortlistOpen(false)}
              aria-label="Close shortlist"
              tabIndex={shortlistOpen ? 0 : -1}
              className="tactile flex h-9 w-9 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA] hover:text-[#262421]"
            >
              <X size={20} weight="light" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {savedTrips.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-4 text-center">
              <Heart size={28} weight="light" className="text-[#867E74]" />
              <p className="mt-4 font-editorial text-[26px] font-light text-[#262421]">
                Your shortlist is quiet
              </p>
              <p className="mt-2 max-w-[32ch] text-[14px] leading-relaxed text-[#5E5850]">
                Save safaris as you explore to keep your favourite circuits close when you are ready to plan.
              </p>
              <Link
                href="/safaris"
                onClick={() => setShortlistOpen(false)}
                tabIndex={shortlistOpen ? 0 : -1}
                className="tactile mt-6 inline-flex items-center gap-2 rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13.5px] font-normal text-white hover:bg-[#9F5F41]"
              >
                Explore safaris
                <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[rgba(43,41,38,0.1)]">
              {savedTrips.map((trip) => {
                const compared = isCompared(trip.id)
                return (
                  <div key={trip.id} className="py-5 first:pt-1">
                    <div className="flex gap-4">
                      <Link
                        href={`/safaris/${trip.id}`}
                        onClick={() => setShortlistOpen(false)}
                        tabIndex={shortlistOpen ? 0 : -1}
                        className="h-24 w-24 shrink-0 overflow-hidden rounded-[2px] bg-[#EAE4DA]"
                      >
                        <img
                          src={assetPath(trip.pic)}
                          alt={trip.title}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="text-[12px] text-[#867E74]">
                          {COUNTRY_NAMES[trip.country] || trip.country} · {formatDaysLabel(trip.days)}
                        </div>
                        <Link
                          href={`/safaris/${trip.id}`}
                          onClick={() => setShortlistOpen(false)}
                          tabIndex={shortlistOpen ? 0 : -1}
                          className="mt-1 line-clamp-2 block font-editorial text-[20px] font-normal leading-snug text-[#262421] hover:text-[#B87352]"
                        >
                          {trip.title}
                        </Link>
                        <div className="mt-1.5 tabular-nums text-[13px] text-[#5E5850]">
                          From {formatUsd(trip.fromPrice)} per person
                        </div>
                      </div>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setShortlistOpen(false)
                            openQuickPeek(trip.id)
                          }}
                          tabIndex={shortlistOpen ? 0 : -1}
                          className="tactile inline-flex items-center gap-1 text-[12.5px] text-[#5E5850] hover:text-[#262421]"
                        >
                          <Eye size={14} />
                          Peek
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCompare(trip)}
                          tabIndex={shortlistOpen ? 0 : -1}
                          className={`tactile inline-flex items-center gap-1.5 text-[12.5px] ${
                            compared ? 'font-medium text-[#B87352]' : 'text-[#5E5850] hover:text-[#262421]'
                          }`}
                        >
                          <Scales size={14} weight={compared ? 'fill' : 'regular'} />
                          {compared ? 'Comparing' : 'Compare'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSaved(trip)}
                          aria-label={`Remove ${trip.title}`}
                          tabIndex={shortlistOpen ? 0 : -1}
                          className="tactile inline-flex items-center gap-1 text-[12.5px] text-[#867E74] hover:text-[#B84A39]"
                        >
                          <Trash size={14} />
                          Remove
                        </button>
                      </div>
                      <Link
                        href={`/plan?trip=${trip.id}`}
                        onClick={() => setShortlistOpen(false)}
                        tabIndex={shortlistOpen ? 0 : -1}
                        className="tactile inline-flex items-center gap-1 text-[13px] font-medium text-[#B87352] hover:text-[#9F5F41]"
                      >
                        Tailor this safari
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="border-t border-[rgba(43,41,38,0.12)] bg-[#EAE4DA]/60 px-6 py-4">
          <div className="flex items-center gap-2.5">
            {effectiveCompareTrips.length >= 2 && (
              <button
                type="button"
                tabIndex={shortlistOpen ? 0 : -1}
                onClick={() => {
                  setShortlistOpen(false)
                  setCompareOpen(true)
                }}
                className="tactile flex-1 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.2)] bg-[#FCFBF8] px-3.5 py-2.5 text-[13px] font-normal text-[#262421] hover:border-[rgba(43,41,38,0.38)]"
              >
                Compare ({effectiveCompareTrips.length})
              </button>
            )}
            <Link
              href={
                savedTrips.length > 0
                  ? `/plan?trips=${encodeURIComponent(savedTrips.map((t) => t.id).join(','))}`
                  : '/plan'
              }
              onClick={() => setShortlistOpen(false)}
              tabIndex={shortlistOpen ? 0 : -1}
              className="tactile inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-4 py-2.5 text-[13.5px] font-normal text-white hover:bg-[#9F5F41]"
            >
              Send shortlist
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </aside>
    </div>
  )
}
