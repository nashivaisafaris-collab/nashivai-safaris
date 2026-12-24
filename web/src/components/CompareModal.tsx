'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowRight, Check, Eye, Scales, Trash, X } from '@phosphor-icons/react'
import { COUNTRY_NAMES } from '@/lib/africaMap'
import { assetPath, formatDaysLabel, formatUsd } from '@/lib/format'
import { useWorkspace } from './WorkspaceContext'

export function CompareDock() {
  const pathname = usePathname()
  const {
    compareTrips,
    effectiveCompareTrips,
    toggleCompare,
    toggleSaved,
    clearCompare,
    compareDockDismissed,
    dismissCompareDock,
    setCompareOpen,
  } = useWorkspace()

  const usingExplicit = compareTrips.length > 0
  const items = usingExplicit ? compareTrips : effectiveCompareTrips

  // Never cover /plan or /map with the passive "Saved ready to compare" bar
  if (!usingExplicit && (compareDockDismissed || pathname === '/plan' || pathname === '/map')) {
    return null
  }
  if (items.length < 2 && !usingExplicit) return null
  if (items.length === 0) return null

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[55] flex justify-center px-4">
      <div className="pointer-events-auto flex w-full max-w-[820px] flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8]/96 px-4 py-3 shadow-[0_18px_48px_rgba(29,28,25,0.18)] backdrop-blur-md">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 overflow-x-auto no-scrollbar">
          <span className="hidden shrink-0 items-center gap-1.5 text-[12.5px] font-medium text-[#5E5850] sm:inline-flex">
            <Scales size={15} className="text-[#B87352]" />
            {usingExplicit ? `Compare (${items.length}/3)` : `Saved ready to compare (${items.length})`}
          </span>
          {items.map((trip) => (
            <div
              key={trip.id}
              className="flex shrink-0 items-center gap-2 rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] py-1 pr-1.5 pl-1.5"
            >
              <img
                src={assetPath(trip.pic)}
                alt={trip.title}
                className="h-5 w-6 rounded-[2px] object-cover"
              />
              <span className="max-w-[120px] truncate text-[12px] text-[#262421]">
                {trip.title}
              </span>
              <button
                type="button"
                onClick={() => (usingExplicit ? toggleCompare(trip) : toggleSaved(trip))}
                aria-label={`Remove ${trip.title}`}
                className="rounded-[2px] p-0.5 text-[#867E74] hover:text-[#262421]"
              >
                <X size={11} />
              </button>
            </div>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={usingExplicit ? clearCompare : dismissCompareDock}
            className="tactile whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] px-3 py-1.5 text-[12.5px] text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:text-[#262421]"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#B87352] px-4 py-2 text-[12.5px] font-normal text-white hover:bg-[#9F5F41]"
          >
            Compare ({items.length})
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>
  )
}

export function CompareModal() {
  const {
    compareOpen,
    setCompareOpen,
    compareTrips,
    effectiveCompareTrips,
    toggleCompare,
    toggleSaved,
    clearCompare,
    clearSaved,
    openQuickPeek,
  } = useWorkspace()

  const usingExplicit = compareTrips.length >= 2
  const trio = (usingExplicit ? compareTrips : effectiveCompareTrips).slice(0, 3)

  return (
    <div
      role="dialog"
      aria-modal={compareOpen}
      aria-hidden={!compareOpen}
      aria-label="Compare Safaris"
      className={`fixed inset-0 z-[85] flex items-center justify-center p-4 sm:p-6 ${
        compareOpen ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <div
        data-open={compareOpen}
        onClick={() => setCompareOpen(false)}
        className="sanctuary-backdrop fixed inset-0 bg-[#1D1C19]/50 backdrop-blur-[2px]"
      />

      <div
        data-open={compareOpen}
        className="sanctuary-modal relative z-10 flex max-h-[88dvh] w-full max-w-[1060px] flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] shadow-[0_28px_80px_rgba(29,28,25,0.24)]"
      >
        <div className="flex items-center justify-between border-b border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-6 py-4">
          <div className="flex items-baseline gap-3">
            <h2 className="font-editorial text-[28px] font-light text-[#262421]">
              Safari Comparison
            </h2>
            <span className="tabular-nums text-[13px] text-[#867E74]">
              {trio.length} of 3 compared
            </span>
          </div>
          <div className="flex items-center gap-3">
            {trio.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (usingExplicit) clearCompare()
                  else {
                    clearSaved()
                    setCompareOpen(false)
                  }
                }}
                tabIndex={compareOpen ? 0 : -1}
                className="tactile rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-3 py-1.5 text-[12.5px] text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:text-[#262421]"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => setCompareOpen(false)}
              aria-label="Close comparison"
              tabIndex={compareOpen ? 0 : -1}
              className="tactile flex h-9 w-9 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA] hover:text-[#262421]"
            >
              <X size={20} weight="light" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {trio.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-editorial text-[26px] font-light text-[#262421]">
                Select at least two safaris to compare
              </p>
              <p className="mt-2 text-[14px] font-light text-[#5E5850]">
                Save safaris to your shortlist or tap Compare on any safari card.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-3">
              {trio.map((trip) => (
                <div
                  key={trip.id}
                  className="flex flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]"
                >
                  <div className="relative h-40 overflow-hidden bg-[#EAE4DA]">
                    <img
                      src={assetPath(trip.pic)}
                      alt={trip.title}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      tabIndex={compareOpen ? 0 : -1}
                      onClick={() => (usingExplicit ? toggleCompare(trip) : toggleSaved(trip))}
                      aria-label={`Remove ${trip.title}`}
                      className="tactile absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-[3px] bg-[#1D1C19]/75 text-white hover:bg-[#B84A39]"
                    >
                      <Trash size={14} />
                    </button>
                    <span className="absolute bottom-2.5 left-3 rounded-[2px] bg-[#1D1C19]/80 px-2 py-0.5 text-[11px] text-white">
                      {trip.id} · {formatDaysLabel(trip.days)}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="text-[12px] font-medium text-[#B87352]">
                      {COUNTRY_NAMES[trip.country] || trip.country}
                    </div>
                    <h3 className="mt-1 font-editorial text-[22px] font-normal leading-snug text-[#262421]">
                      {trip.title}
                    </h3>

                    <dl className="mt-4 divide-y divide-[rgba(43,41,38,0.1)] border-y border-[rgba(43,41,38,0.1)] text-[12.5px]">
                      <div className="flex justify-between py-2.5">
                        <dt className="text-[#867E74]">Duration</dt>
                        <dd className="tabular-nums font-normal text-[#262421]">
                          {formatDaysLabel(trip.days)}
                        </dd>
                      </div>
                      <div className="flex justify-between py-2.5">
                        <dt className="text-[#867E74]">From rate</dt>
                        <dd className="tabular-nums font-medium text-[#262421]">
                          {trip.fromPrice ? `${formatUsd(trip.fromPrice)} pp` : 'Tailored'}
                        </dd>
                      </div>
                      <div className="flex justify-between py-2.5">
                        <dt className="text-[#867E74]">Style</dt>
                        <dd className="font-normal text-[#262421]">{trip.style}</dd>
                      </div>
                      <div className="flex justify-between gap-3 py-2.5">
                        <dt className="shrink-0 text-[#867E74]">Best window</dt>
                        <dd className="line-clamp-2 text-right font-light text-[#5E5850]">
                          {trip.bestTime || 'Year-round'}
                        </dd>
                      </div>
                    </dl>

                    {trip.stops.length > 0 && (
                      <div className="mt-3.5">
                        <div className="text-[11px] font-medium text-[#867E74]">Key stops</div>
                        <p className="mt-1 text-[12.5px] font-light leading-relaxed text-[#5E5850]">
                          {trip.stops.join(' · ')}
                        </p>
                      </div>
                    )}

                    {trip.highlights.length > 0 && (
                      <ul className="mt-3 space-y-1">
                        {trip.highlights.slice(0, 2).map((h) => (
                          <li key={h} className="flex items-start gap-1.5 text-[12px] font-light text-[#5E5850]">
                            <Check size={12} className="mt-0.5 shrink-0 text-[#B87352]" />
                            <span className="line-clamp-2">{h}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-auto flex items-center gap-2 pt-5">
                      <button
                        type="button"
                        tabIndex={compareOpen ? 0 : -1}
                        onClick={() => {
                          setCompareOpen(false)
                          openQuickPeek(trip.id)
                        }}
                        className="tactile inline-flex items-center justify-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-3 py-2 text-[12.5px] text-[#262421] hover:border-[rgba(43,41,38,0.36)]"
                      >
                        <Eye size={13} />
                        Peek
                      </button>
                      <Link
                        href={`/safaris/${trip.id}`}
                        tabIndex={compareOpen ? 0 : -1}
                        onClick={() => setCompareOpen(false)}
                        className="tactile inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#B87352] px-3.5 py-2 text-[12.5px] font-normal text-white hover:bg-[#9F5F41]"
                      >
                        View itinerary
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
