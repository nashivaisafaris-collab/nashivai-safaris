'use client'

import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ChartLineUp,
  Compass,
  FilmStrip,
  Globe,
  Images,
  MapPin,
  Path,
  Star,
  Tray,
} from '@phosphor-icons/react'
import type { AnalyticsResponse } from '@/app/api/studio/analytics/route'
import { formatDateShort } from '@/lib/format'
import type { StudioPayload } from '@/lib/types'
import { collectUniquePhotos } from './StudioMedia'
import type { WebsiteTabId } from './StudioWebsiteContent'

export type StudioSectionId =
  | 'dashboard'
  | 'analytics'
  | 'mail'
  | 'inbox'
  | 'homepage'
  | 'packages'
  | 'parks'
  | 'hubs'
  | 'media'
  | 'website'
  | 'users'

interface StudioOverviewProps {
  data: StudioPayload
  onNavigate: (section: StudioSectionId, websiteTab?: WebsiteTabId) => void
  onOpenInbox: (enquiryId?: string, tab?: 'enquiries' | 'newsletter') => void
}

export function StudioOverview({ data, onNavigate, onOpenInbox }: StudioOverviewProps) {
  const [traffic, setTraffic] = useState<AnalyticsResponse | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/studio/analytics?days=30', { cache: 'no-store' })
      .then((res) => (res.ok ? (res.json() as Promise<AnalyticsResponse>) : null))
      .then((json) => {
        if (active && json) setTraffic(json)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const publishedCount = data.allTrips.filter((t) => t.status === 'published').length
  const hiddenCount = data.allTrips.length - publishedCount
  const unreadEnquiries = data.enquiries.filter((e) => !e.isRead).length
  const unreadNewsletter = data.newsletter.filter((n) => !n.isRead).length
  const totalUnread = unreadEnquiries + unreadNewsletter
  const pinnedParks = data.parks.filter(
    (p) => typeof p.lat === 'number' && typeof p.lng === 'number',
  ).length
  const publishedReviews = data.allReviews.filter((r) => r.published).length
  const uniquePhotosCount = collectUniquePhotos(data).length
  const videosCount = data.mediaLibrary.filter((m) => m.kind === 'video').length

  const recentEnquiries = [...data.enquiries]
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
    .slice(0, 6)

  return (
    <div className="space-y-6">
      {/* 4 Clean KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onOpenInbox()}
          className="tactile hover-hairline rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-5 text-left"
        >
          <div className="flex items-center justify-between text-[#635B52]">
            <span className="text-[13px] font-medium">Unread Enquiries</span>
            <Tray size={18} weight="regular" className="text-[#B87352]" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2.5">
            <span className="tabular-nums text-[30px] font-semibold tracking-[-0.025em] leading-none text-[#1F1D1A]">
              {unreadEnquiries}
            </span>
            {totalUnread > 0 && (
              <span className="rounded-full bg-[#B87352]/14 px-2 py-0.5 tabular-nums text-[11.5px] font-semibold text-[#8C4E31]">
                {totalUnread} new
              </span>
            )}
          </div>
          <div className="mt-2.5 text-[12.5px] font-normal text-[#46403A]">
            {data.enquiries.length} total · {data.newsletter.length} newsletter{' '}
            {data.newsletter.length === 1 ? 'signup' : 'signups'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('packages')}
          className="tactile hover-hairline rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-5 text-left"
        >
          <div className="flex items-center justify-between text-[#635B52]">
            <span className="text-[13px] font-medium">Published Safaris</span>
            <Path size={18} weight="regular" className="text-[#B87352]" />
          </div>
          <div className="mt-2.5 tabular-nums text-[30px] font-semibold tracking-[-0.025em] leading-none text-[#1F1D1A]">
            {publishedCount}
            <span className="ml-1.5 text-[14px] font-medium text-[#635B52]">
              / {data.allTrips.length}
            </span>
          </div>
          <div className="mt-2.5 text-[12.5px] font-normal text-[#46403A]">
            {hiddenCount > 0
              ? `${hiddenCount} draft or retired`
              : `Live across ${data.countries.length} countries`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('parks')}
          className="tactile hover-hairline rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-5 text-left"
        >
          <div className="flex items-center justify-between text-[#635B52]">
            <span className="text-[13px] font-medium">Mapped Reserves</span>
            <MapPin size={18} weight="regular" className="text-[#B87352]" />
          </div>
          <div className="mt-2.5 tabular-nums text-[30px] font-semibold tracking-[-0.025em] leading-none text-[#1F1D1A]">
            {pinnedParks}
            <span className="ml-1.5 text-[14px] font-medium text-[#635B52]">
              / {data.parks.length}
            </span>
          </div>
          <div className="mt-2.5 text-[12.5px] font-normal text-[#46403A]">
            Across {data.countries.length} safari countries
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('homepage')}
          className="tactile hover-hairline rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-5 text-left"
        >
          <div className="flex items-center justify-between text-[#635B52]">
            <span className="text-[13px] font-medium">Hero Videos &amp; Reviews</span>
            <FilmStrip size={18} weight="regular" className="text-[#B87352]" />
          </div>
          <div className="mt-2.5 tabular-nums text-[30px] font-semibold tracking-[-0.025em] leading-none text-[#1F1D1A]">
            {data.heroSlides.length}
            <span className="ml-1.5 text-[14px] font-medium text-[#635B52]">
              active reels
            </span>
          </div>
          <div className="mt-2.5 text-[12.5px] font-normal text-[#46403A]">
            {publishedReviews} reviews · {data.articles.length} stories · {data.faq.length} FAQs
          </div>
        </button>
      </div>

      {/* Main Split */}
      <div className="rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-[5px] bg-[#B87352]/12 text-[#8C4E31]">
              <ChartLineUp size={17} />
            </span>
            <div>
              <div className="text-[13.5px] font-semibold text-[#1F1D1A]">
                Live Website Traffic (30d)
              </div>
              <div className="text-[12px] text-[#635B52]">
                {traffic?.configured && traffic.kpis
                  ? `${traffic.kpis.visitors.toLocaleString()} visitors · ${traffic.kpis.pageviews.toLocaleString()} pageviews · ${traffic.kpis.safariViews.toLocaleString()} safari views${traffic.topCountries?.[0] ? ` · Top: ${traffic.topCountries[0].country}` : ''}`
                  : 'PostHog tracking is active on storefront. Connect read key to stream charts here.'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="tactile inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 py-1.5 text-[12.5px] font-medium text-[#1F1D1A] hover:border-[#B87352]"
          >
            <span>Open Analytics</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="min-w-0 rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-6 lg:col-span-7">
          <div className="flex items-baseline justify-between gap-2 border-b border-[rgba(43,41,38,0.1)] pb-3.5">
            <div>
              <h2 className="text-[17px] font-semibold tracking-[-0.015em] leading-snug text-[#1F1D1A]">
                Recent Enquiries
              </h2>
              <p className="mt-0.5 text-[13px] font-normal text-[#635B52]">
                Click any request to open the specialist reader.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenInbox()}
              className="tactile inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-[#9A5536] hover:text-[#7F4327]"
            >
              <span>Open inbox</span>
              <ArrowRight size={13} />
            </button>
          </div>

          {recentEnquiries.length === 0 ? (
            <div className="mt-4 rounded-[4px] border border-dashed border-[rgba(43,41,38,0.18)] py-12 text-center text-[13.5px] font-normal text-[#635B52]">
              No enquiries yet. New guest requests will appear here.
            </div>
          ) : (
            <div className="mt-2.5 space-y-1.5">
              {recentEnquiries.map((enq) => (
                <button
                  key={enq.id}
                  type="button"
                  onClick={() => onOpenInbox(enq.id, 'enquiries')}
                  className={`tactile flex w-full items-start justify-between gap-3 rounded-[4px] border p-3.5 text-left ${
                    !enq.isRead
                      ? 'border-[#B87352]/25 bg-[#F4F1EC]/75 hover:border-[#B87352]/50'
                      : 'border-[rgba(43,41,38,0.08)] bg-transparent hover:bg-[#F4F1EC]/50'
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        !enq.isRead ? 'bg-[#B87352]' : 'bg-transparent'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-[14px] font-medium text-[#262421]">
                          {enq.name}
                        </span>
                        <span className="font-mono text-[11px] font-light text-[#867E74]">
                          {enq.refCode}
                        </span>
                        {enq.packageCode && (
                          <span className="rounded-[2px] border border-[#B87352]/30 bg-[#B87352]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#8C4E31]">
                            {enq.packageCode}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-[12.5px] font-light text-[#5E5850]">
                        {enq.message || enq.reply}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="rounded-[2px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-2 py-0.5 text-[11px] font-light capitalize text-[#5E5850]">
                      {enq.status.replace('_', ' ')}
                    </span>
                    <div
                      suppressHydrationWarning
                      className="mt-1 tabular-nums text-[11px] font-light text-[#867E74]"
                    >
                      {formatDateShort(enq.submittedAt)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="min-w-0 space-y-3 lg:col-span-5">
          <div className="rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-5">
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] leading-snug text-[#1F1D1A]">
              Quick Navigation
            </h2>
            <p className="mt-0.5 text-[13px] font-normal text-[#635B52]">
              Control every video, safari, destination, and section on the site.
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => onNavigate('homepage')}
                className="tactile hover-hairline group flex w-full items-center justify-between gap-3 rounded-[5px] border border-[#B87352]/30 bg-[#B87352]/[0.07] p-3.5 text-left hover:bg-[#B87352]/[0.12]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] border border-[#B87352]/25 bg-[#FCFBF8] text-[#9A5536]">
                    <FilmStrip size={18} weight="regular" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-[#1F1D1A]">
                      Homepage &amp; Videos ({data.heroSlides.length} active)
                    </div>
                    <div className="truncate text-[12.5px] font-normal text-[#46403A]">
                      Swap hero films, copy, featured safaris &amp; footer slider
                    </div>
                  </div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-[#9A5536]" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('packages')}
                className="tactile hover-hairline group flex w-full items-center justify-between gap-3 rounded-[5px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/55 p-3.5 text-left hover:bg-[#F4F1EC]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] text-[#9A5536]">
                    <Path size={18} weight="regular" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-[#1F1D1A]">
                      Packages ({data.allTrips.length})
                    </div>
                    <div className="truncate text-[12.5px] font-normal text-[#46403A]">
                      Create &amp; edit itineraries, pricing, photos, and route maps
                    </div>
                  </div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-[#635B52] group-hover:text-[#9A5536]" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('parks')}
                className="tactile hover-hairline group flex w-full items-center justify-between gap-3 rounded-[5px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/55 p-3.5 text-left hover:bg-[#F4F1EC]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] text-[#9A5536]">
                    <MapPin size={18} weight="regular" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-[#1F1D1A]">
                      Destinations &amp; Seasons ({data.parks.length})
                    </div>
                    <div className="truncate text-[12.5px] font-normal text-[#46403A]">
                      Edit reserves, map pins, countries &amp; 12-month seasons
                    </div>
                  </div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-[#635B52] group-hover:text-[#9A5536]" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('website')}
                className="tactile hover-hairline group flex w-full items-center justify-between gap-3 rounded-[5px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/55 p-3.5 text-left hover:bg-[#F4F1EC]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] text-[#9A5536]">
                    <Globe size={18} weight="regular" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-[#1F1D1A]">
                      Site &amp; Content
                    </div>
                    <div className="truncate text-[12.5px] font-normal text-[#46403A]">
                      Contact, {data.articles.length} stories, {publishedReviews} reviews, {data.faq.length} FAQs
                    </div>
                  </div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-[#635B52] group-hover:text-[#9A5536]" />
              </button>

              <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => onNavigate('hubs')}
                  className="tactile hover-hairline flex items-center gap-2.5 rounded-[5px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-3 text-left hover:bg-[#F4F1EC]/60"
                >
                  <Compass size={17} weight="regular" className="shrink-0 text-[#9A5536]" />
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold text-[#1F1D1A]">
                      Experiences &amp; Stays
                    </div>
                    <div className="tabular-nums text-[12px] font-normal text-[#635B52]">
                      {data.experiences.length} exp · {data.stays.length} stays
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('media')}
                  className="tactile hover-hairline flex items-center gap-2.5 rounded-[5px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-3 text-left hover:bg-[#F4F1EC]/60"
                >
                  <Images size={17} weight="regular" className="shrink-0 text-[#9A5536]" />
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold text-[#1F1D1A]">
                      Media Library
                    </div>
                    <div className="tabular-nums text-[12px] font-normal text-[#635B52]">
                      {videosCount} videos · {uniquePhotosCount} photos
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('website', 'reviews')}
            className="tactile hover-hairline flex w-full items-center justify-between rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-4 py-3 text-left"
          >
            <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[#46403A]">
              <Star size={15} weight="regular" className="text-[#B87352]" />
              Manage verified guest reviews ({publishedReviews} published)
            </span>
            <ArrowRight size={13} className="text-[#635B52]" />
          </button>
        </section>
      </div>
    </div>
  )
}
