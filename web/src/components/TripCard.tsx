'use client'

import Link from 'next/link'
import { ArrowRight, CalendarBlank, Eye, Heart, MapPin, Scales } from '@phosphor-icons/react'
import { getCountryFlagSrc, getCountryName } from '@/lib/africanCountries'
import { assetPath, formatDaysLabel, formatUsd, getStyleShort } from '@/lib/format'
import type { Trip } from '@/lib/types'
import { useWorkspace } from './WorkspaceContext'

function summarizeSeason(bestTime: string): string {
  if (!bestTime) return ''
  const cleaned = bestTime.replace(new RegExp(String.fromCharCode(8212), 'g'), '-').trim()
  const firstClause = cleaned.split(/[.;]/)[0]?.trim() || cleaned
  if (firstClause.length <= 28) return firstClause
  return `${firstClause.slice(0, 25).trim()}...`
}

interface TripCardProps {
  trip: Trip
  variant?: 'editorial' | 'featured' | 'portrait'
  showCompare?: boolean
}

export function TripCard({
  trip,
  variant = 'editorial',
  showCompare = true,
}: TripCardProps) {
  const { catalogue, isSaved, isCompared, toggleSaved, toggleCompare, openQuickPeek } = useWorkspace()
  const saved = isSaved(trip.id)
  const compared = isCompared(trip.id)
  const matchedCountry = catalogue.countries.find((c) => c.id === trip.country)
  const countryLabel = matchedCountry?.name || getCountryName(trip.country)
  const flagSrc = getCountryFlagSrc(trip.country, matchedCountry?.flag)
  const seasonSnippet = summarizeSeason(trip.bestTime)

  if (variant === 'featured') {
    return (
      <article className="editorial-card group grid items-center gap-8 overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 sm:p-6 lg:grid-cols-12 lg:gap-10 lg:p-7">
        <div className="min-w-0 lg:col-span-7">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[4px] bg-[#EAE4DA]">
            <Link prefetch={false} href={`/safaris/${trip.id}`} className="block h-full w-full">
              <img
                src={assetPath(trip.pic)}
                alt={trip.title}
                className="editorial-img h-full w-full object-cover"
              />
            </Link>

            <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#1D1C19]/82 px-2.5 py-1 text-[11.5px] font-normal text-[#FCFBF8] backdrop-blur-sm">
              {flagSrc ? (
                <img
                  src={flagSrc}
                  alt=""
                  className="h-3 w-4 rounded-[2px] border border-white/20 object-cover"
                />
              ) : null}
              <span>{countryLabel}</span>
            </span>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-5">
          <div className="flex flex-wrap items-center gap-2 text-[12.5px] font-light text-[#867E74]">
            <span className="tabular-nums font-normal text-[#9F5F41]">{trip.id}</span>
            <span>·</span>
            <span className="tabular-nums">{formatDaysLabel(trip.days)}</span>
            <span>·</span>
            <span>{getStyleShort(trip.style)}</span>
          </div>

          <Link prefetch={false} href={`/safaris/${trip.id}`} className="mt-2.5 block">
            <h3 className="font-editorial text-[32px] font-light leading-[1.12] text-[#262421] transition-colors group-hover:text-[#B87352] sm:text-[38px]">
              {trip.title}
            </h3>
          </Link>

          <p className="mt-3.5 max-w-[46ch] text-[14.5px] font-light leading-[1.7] text-[#5E5850]">
            {trip.intro}
          </p>

          {trip.stops.length > 0 ? (
            <p className="mt-3.5 flex items-center gap-1.5 text-[12.5px] font-light text-[#867E74]">
              <MapPin size={13} className="shrink-0 text-[#B87352]" />
              <span className="truncate">{trip.stops.slice(0, 5).join(' · ')}</span>
            </p>
          ) : null}

          <div className="mt-5 flex items-baseline gap-2 border-t border-[rgba(43,41,38,0.12)] pt-4">
            {trip.fromPrice ? (
              <>
                <span className="text-[12.5px] font-light text-[#867E74]">From</span>
                <span className="tabular-nums font-editorial text-[26px] font-normal text-[#262421]">
                  {formatUsd(trip.fromPrice)}
                </span>
                <span className="text-[12.5px] font-light text-[#867E74]">per person</span>
              </>
            ) : (
              <span className="font-editorial text-[24px] font-normal text-[#262421]">
                Tailor-made quote
              </span>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Link
              href={`/safaris/${trip.id}`}
              className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13px] font-normal text-white hover:bg-[#9F5F41]"
            >
              <span>View safari</span>
              <ArrowRight size={13} />
            </Link>
            <button
              type="button"
              onClick={() => openQuickPeek(trip.id)}
              className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3.5 py-2.5 text-[13px] font-normal text-[#262421] hover:border-[rgba(43,41,38,0.34)] hover:bg-[#EAE4DA]"
            >
              <Eye size={14} />
              <span>Peek</span>
            </button>
            <button
              type="button"
              onClick={() => toggleSaved(trip)}
              aria-label={saved ? `Remove ${trip.title} from shortlist` : `Save ${trip.title}`}
              className={`tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border px-3.5 py-2.5 text-[13px] font-normal ${
                saved
                  ? 'border-[#B87352]/45 bg-[#B87352]/10 text-[#9F5F41]'
                  : 'border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] text-[#262421] hover:border-[rgba(43,41,38,0.34)]'
              }`}
            >
              <Heart size={14} weight={saved ? 'fill' : 'regular'} className={saved ? 'text-[#B87352]' : ''} />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>
      </article>
    )
  }

  if (variant === 'portrait') {
    return (
      <article className="editorial-card hover-hairline group flex h-full flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#EAE4DA]">
          <Link prefetch={false} href={`/safaris/${trip.id}`} className="block h-full w-full">
            <img
              src={assetPath(trip.pic)}
              alt={trip.title}
              loading="lazy"
              className="editorial-img h-full w-full object-cover"
            />
          </Link>

          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#1D1C19]/80 px-2.5 py-1 text-[11px] font-normal text-[#FCFBF8] backdrop-blur-sm">
            {flagSrc ? (
              <img
                src={flagSrc}
                alt=""
                className="h-3 w-4 rounded-[2px] border border-white/20 object-cover"
              />
            ) : null}
            <span>{countryLabel}</span>
          </span>

          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            {showCompare ? (
              <button
                type="button"
                onClick={() => toggleCompare(trip)}
                aria-label={compared ? `Remove ${trip.title} from compare` : `Compare ${trip.title}`}
                className={`tactile flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm ${
                  compared
                    ? 'border-[#B87352] bg-[#B87352] text-white'
                    : 'border-white/20 bg-[#1D1C19]/65 text-white hover:bg-[#FCFBF8] hover:text-[#262421]'
                }`}
              >
                <Scales size={14} weight={compared ? 'fill' : 'regular'} />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => toggleSaved(trip)}
              aria-label={saved ? `Remove ${trip.title} from shortlist` : `Save ${trip.title}`}
              className={`tactile flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm ${
                saved
                  ? 'border-[#B87352] bg-[#B87352] text-white'
                  : 'border-white/20 bg-[#1D1C19]/65 text-white hover:bg-[#FCFBF8] hover:text-[#262421]'
              }`}
            >
              <Heart size={14} weight={saved ? 'fill' : 'regular'} />
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="tabular-nums text-[12px] font-light text-[#867E74]">
            {formatDaysLabel(trip.days)} · {getStyleShort(trip.style)}
          </div>
          <Link prefetch={false} href={`/safaris/${trip.id}`} className="mt-1 block">
            <h3 className="font-editorial text-[22px] font-normal leading-[1.18] text-[#262421] transition-colors group-hover:text-[#B87352]">
              {trip.title}
            </h3>
          </Link>
          <p className="mt-1.5 line-clamp-1 text-[12.5px] font-light text-[#5E5850]">
            {trip.stops.slice(0, 4).join(' · ') || trip.intro}
          </p>

          <div className="mt-auto pt-4">
            <div className="flex items-center justify-between gap-2 border-t border-[rgba(43,41,38,0.1)] pt-3.5">
              <div className="min-w-0 whitespace-nowrap tabular-nums text-[13px] text-[#262421]">
                {trip.fromPrice ? (
                  <>
                    <span className="font-light text-[#867E74]">From </span>
                    <span className="font-medium">{formatUsd(trip.fromPrice)}</span>
                    <span className="font-light text-[#867E74]"> pp</span>
                  </>
                ) : (
                  <span className="font-medium text-[#5E5850]">Tailor-made</span>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openQuickPeek(trip.id)}
                  className="tactile inline-flex items-center gap-1 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-2.5 py-1.5 text-[12px] font-normal text-[#262421] hover:border-[rgba(43,41,38,0.34)] hover:bg-[#EAE4DA]"
                >
                  <Eye size={13} />
                  <span>Peek</span>
                </button>
                <Link
                  href={`/safaris/${trip.id}`}
                  className="tactile inline-flex items-center gap-1 whitespace-nowrap rounded-[3px] bg-[#B87352] px-2.5 py-1.5 text-[12px] font-normal text-white hover:bg-[#9F5F41]"
                >
                  <span>View</span>
                  <ArrowRight size={12} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </article>
    )
  }

  // Standard Warm Elevated Paper Editorial Card (/safaris, /destinations/[slug], Related Safaris)
  return (
    <article className="editorial-card hover-hairline group flex min-w-0 flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EAE4DA]">
        <Link prefetch={false} href={`/safaris/${trip.id}`} className="block h-full w-full">
          <img
            src={assetPath(trip.pic)}
            alt={trip.title}
            loading="lazy"
            className="editorial-img h-full w-full object-cover"
          />
        </Link>

        {/* Top-Left Country Flag + Name Badge */}
        <span className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#1D1C19]/82 px-2.5 py-1 text-[11px] font-normal text-[#FCFBF8] backdrop-blur-sm">
          {flagSrc ? (
            <img
              src={flagSrc}
              alt=""
              className="h-3 w-4 shrink-0 rounded-[2px] border border-white/20 object-cover"
            />
          ) : null}
          <span>{countryLabel}</span>
        </span>

        {/* Top-Right Quick Save & Quick Compare Icon Buttons */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          {showCompare ? (
            <button
              type="button"
              onClick={() => toggleCompare(trip)}
              aria-label={compared ? `Remove ${trip.title} from comparison` : `Compare ${trip.title}`}
              title={compared ? 'In comparison' : 'Compare safari'}
              className={`tactile flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm ${
                compared
                  ? 'border-[#B87352] bg-[#B87352] text-white'
                  : 'border-white/22 bg-[#1D1C19]/68 text-white hover:bg-[#FCFBF8] hover:text-[#262421]'
              }`}
            >
              <Scales size={14} weight={compared ? 'fill' : 'regular'} />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => toggleSaved(trip)}
            aria-label={saved ? `Remove ${trip.title} from shortlist` : `Save ${trip.title}`}
            title={saved ? 'Saved to shortlist' : 'Save to shortlist'}
            className={`tactile flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm ${
              saved
                ? 'border-[#B87352] bg-[#B87352] text-white'
                : 'border-white/22 bg-[#1D1C19]/68 text-white hover:bg-[#FCFBF8] hover:text-[#262421]'
            }`}
          >
            <Heart size={14} weight={saved ? 'fill' : 'regular'} />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <Link prefetch={false} href={`/safaris/${trip.id}`} className="block">
          <h3 className="font-editorial text-[22px] font-normal leading-[1.18] text-[#262421] transition-colors group-hover:text-[#B87352]">
            {trip.title}
          </h3>
        </Link>

        {/* Concise Route Stops Line */}
        <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-light text-[#5E5850]">
          <MapPin size={12} className="shrink-0 text-[#B87352]" />
          <span className="truncate">
            {trip.stops.length > 0 ? trip.stops.slice(0, 4).join(' · ') : trip.intro}
          </span>
        </p>

        {/* Duration + Style + Best Season Metadata Row */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] font-light text-[#867E74]">
          <span className="tabular-nums font-normal text-[#5E5850]">
            {formatDaysLabel(trip.days)}
          </span>
          <span>·</span>
          <span>{getStyleShort(trip.style)}</span>
          {seasonSnippet ? (
            <>
              <span>·</span>
              <span className="inline-flex min-w-0 items-center gap-1 truncate">
                <CalendarBlank size={11} className="shrink-0 text-[#B87352]" />
                <span className="truncate">{seasonSnippet}</span>
              </span>
            </>
          ) : null}
        </div>

        {/* Non-Wrapping Bottom Action Bar */}
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-2 border-t border-[rgba(43,41,38,0.1)] pt-3.5">
            <div className="min-w-0 whitespace-nowrap tabular-nums text-[13px] text-[#262421]">
              {trip.fromPrice ? (
                <>
                  <span className="font-light text-[#867E74]">From </span>
                  <span className="font-medium">{formatUsd(trip.fromPrice)}</span>
                  <span className="font-light text-[#867E74]"> pp</span>
                </>
              ) : (
                <span className="font-medium text-[#5E5850]">Tailor-made</span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => openQuickPeek(trip.id)}
                aria-label={`Quick peek ${trip.title}`}
                className="tactile inline-flex items-center gap-1 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-2.5 py-1.5 text-[12px] font-normal text-[#262421] hover:border-[rgba(43,41,38,0.34)] hover:bg-[#EAE4DA]"
              >
                <Eye size={13} />
                <span>Peek</span>
              </button>
              <Link
                href={`/safaris/${trip.id}`}
                className="tactile inline-flex items-center gap-1 whitespace-nowrap rounded-[3px] bg-[#B87352] px-2.5 py-1.5 text-[12px] font-normal text-white hover:bg-[#9F5F41]"
              >
                <span>View</span>
                <ArrowRight size={12} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}
