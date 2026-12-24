'use client'

import {
  ArrowRight,
  Compass,
  FilmStrip,
  Globe,
  Images,
  MapPin,
  Path,
  Star,
  Tray,
} from '@phosphor-icons/react'
import { formatDateShort } from '@/lib/format'
import type { StudioPayload } from '@/lib/types'
import { collectUniquePhotos } from './StudioMedia'
import type { WebsiteTabId } from './StudioWebsiteContent'

export type StudioSectionId =
  | 'dashboard'
  | 'inbox'
  | 'homepage'
  | 'packages'
  | 'parks'
  | 'hubs'
  | 'media'
  | 'website'

interface StudioOverviewProps {
  data: StudioPayload
  onNavigate: (section: StudioSectionId, websiteTab?: WebsiteTabId) => void
  onOpenInbox: (enquiryId?: string, tab?: 'enquiries' | 'newsletter') => void
}

export function StudioOverview({ data, onNavigate, onOpenInbox }: StudioOverviewProps) {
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
          className="tactile hover-hairline rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 text-left"
        >
          <div className="flex items-center justify-between text-[#867E74]">
            <span className="text-[12.5px] font-light">Unread Enquiries</span>
            <Tray size={17} weight="light" className="text-[#B87352]" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2.5">
            <span className="tabular-nums font-editorial text-[36px] font-light leading-none text-[#262421]">
              {unreadEnquiries}
            </span>
            {totalUnread > 0 && (
              <span className="rounded-full bg-[#B87352]/14 px-2 py-0.5 tabular-nums text-[11px] font-medium text-[#8C4E31]">
                {totalUnread} new
              </span>
            )}
          </div>
          <div className="mt-2 text-[12px] font-light text-[#5E5850]">
            {data.enquiries.length} total · {data.newsletter.length} newsletter{' '}
            {data.newsletter.length === 1 ? 'signup' : 'signups'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('packages')}
          className="tactile hover-hairline rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 text-left"
        >
          <div className="flex items-center justify-between text-[#867E74]">
            <span className="text-[12.5px] font-light">Published Safaris</span>
            <Path size={17} weight="light" className="text-[#B87352]" />
          </div>
          <div className="mt-2.5 tabular-nums font-editorial text-[36px] font-light leading-none text-[#262421]">
            {publishedCount}
            <span className="ml-1.5 font-sans text-[13px] font-light text-[#867E74]">
              / {data.allTrips.length}
            </span>
          </div>
          <div className="mt-2 text-[12px] font-light text-[#5E5850]">
            {hiddenCount > 0
              ? `${hiddenCount} draft or retired`
              : `Live across ${data.countries.length} countries`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('parks')}
          className="tactile hover-hairline rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 text-left"
        >
          <div className="flex items-center justify-between text-[#867E74]">
            <span className="text-[12.5px] font-light">Mapped Reserves</span>
            <MapPin size={17} weight="light" className="text-[#B87352]" />
          </div>
          <div className="mt-2.5 tabular-nums font-editorial text-[36px] font-light leading-none text-[#262421]">
            {pinnedParks}
            <span className="ml-1.5 font-sans text-[13px] font-light text-[#867E74]">
              / {data.parks.length}
            </span>
          </div>
          <div className="mt-2 text-[12px] font-light text-[#5E5850]">
            Across {data.countries.length} safari countries
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('homepage')}
          className="tactile hover-hairline rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 text-left"
        >
          <div className="flex items-center justify-between text-[#867E74]">
            <span className="text-[12.5px] font-light">Hero Videos &amp; Reviews</span>
            <FilmStrip size={17} weight="light" className="text-[#B87352]" />
          </div>
          <div className="mt-2.5 tabular-nums font-editorial text-[36px] font-light leading-none text-[#262421]">
            {data.heroSlides.length}
            <span className="ml-1.5 font-sans text-[13px] font-light text-[#867E74]">
              active reels
            </span>
          </div>
          <div className="mt-2 text-[12px] font-light text-[#5E5850]">
            {publishedReviews} reviews · {data.articles.length} stories · {data.faq.length} FAQs
          </div>
        </button>
      </div>

      {/* Main Split */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="min-w-0 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-6 lg:col-span-7">
          <div className="flex items-baseline justify-between gap-2 border-b border-[rgba(43,41,38,0.1)] pb-3.5">
            <div>
              <h2 className="font-editorial text-[25px] font-light leading-tight text-[#262421]">
                Recent Enquiries
              </h2>
              <p className="mt-0.5 text-[12.5px] font-light text-[#867E74]">
                Click any request to open the specialist reader.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenInbox()}
              className="tactile inline-flex shrink-0 items-center gap-1 text-[13px] text-[#B87352] hover:text-[#9F5F41]"
            >
              <span>Open inbox</span>
              <ArrowRight size={13} />
            </button>
          </div>

          {recentEnquiries.length === 0 ? (
            <div className="mt-4 rounded-[3px] border border-dashed border-[rgba(43,41,38,0.16)] py-12 text-center text-[13.5px] font-light text-[#867E74]">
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
                    <div className="mt-1 tabular-nums text-[11px] font-light text-[#867E74]">
                      {formatDateShort(enq.submittedAt)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="min-w-0 space-y-3 lg:col-span-5">
          <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5">
            <h2 className="font-editorial text-[25px] font-light leading-tight text-[#262421]">
              Quick Navigation
            </h2>
            <p className="mt-0.5 text-[12.5px] font-light text-[#867E74]">
              Control every video, safari, destination, and section on the site.
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => onNavigate('homepage')}
                className="tactile hover-hairline group flex w-full items-center justify-between gap-3 rounded-[4px] border border-[#B87352]/30 bg-[#B87352]/[0.07] p-3.5 text-left hover:bg-[#B87352]/[0.12]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[#B87352]/25 bg-[#FCFBF8] text-[#B87352]">
                    <FilmStrip size={17} weight="light" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium text-[#262421]">
                      Homepage &amp; Videos ({data.heroSlides.length} active)
                    </div>
                    <div className="truncate text-[12px] font-light text-[#5E5850]">
                      Swap hero films, copy, featured safaris &amp; footer slider
                    </div>
                  </div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-[#B87352]" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('packages')}
                className="tactile hover-hairline group flex w-full items-center justify-between gap-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/55 p-3.5 text-left hover:bg-[#F4F1EC]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#FCFBF8] text-[#B87352]">
                    <Path size={17} weight="light" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium text-[#262421]">
                      Packages ({data.allTrips.length})
                    </div>
                    <div className="truncate text-[12px] font-light text-[#5E5850]">
                      Create &amp; edit itineraries, pricing, photos, and route maps
                    </div>
                  </div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-[#867E74] group-hover:text-[#B87352]" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('parks')}
                className="tactile hover-hairline group flex w-full items-center justify-between gap-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/55 p-3.5 text-left hover:bg-[#F4F1EC]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#FCFBF8] text-[#B87352]">
                    <MapPin size={17} weight="light" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium text-[#262421]">
                      Destinations &amp; Seasons ({data.parks.length})
                    </div>
                    <div className="truncate text-[12px] font-light text-[#5E5850]">
                      Edit reserves, map pins, countries &amp; 12-month seasons
                    </div>
                  </div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-[#867E74] group-hover:text-[#B87352]" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('website')}
                className="tactile hover-hairline group flex w-full items-center justify-between gap-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/55 p-3.5 text-left hover:bg-[#F4F1EC]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#FCFBF8] text-[#B87352]">
                    <Globe size={17} weight="light" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium text-[#262421]">
                      Site &amp; Content
                    </div>
                    <div className="truncate text-[12px] font-light text-[#5E5850]">
                      Contact, {data.articles.length} stories, {publishedReviews} reviews, {data.faq.length} FAQs
                    </div>
                  </div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-[#867E74] group-hover:text-[#B87352]" />
              </button>

              <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => onNavigate('hubs')}
                  className="tactile hover-hairline flex items-center gap-2.5 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-3 text-left hover:bg-[#F4F1EC]/60"
                >
                  <Compass size={16} weight="light" className="shrink-0 text-[#B87352]" />
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-medium text-[#262421]">
                      Experiences
                    </div>
                    <div className="tabular-nums text-[11px] font-light text-[#867E74]">
                      {data.experiences.length + data.stays.length} hubs
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('media')}
                  className="tactile hover-hairline flex items-center gap-2.5 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-3 text-left hover:bg-[#F4F1EC]/60"
                >
                  <Images size={16} weight="light" className="shrink-0 text-[#B87352]" />
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-medium text-[#262421]">
                      Media Library
                    </div>
                    <div className="tabular-nums text-[11px] font-light text-[#867E74]">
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
            className="tactile hover-hairline flex w-full items-center justify-between rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-4 py-3 text-left"
          >
            <span className="inline-flex items-center gap-2 text-[13px] font-light text-[#5E5850]">
              <Star size={15} className="text-[#B87352]" />
              Manage verified guest reviews ({publishedReviews} published)
            </span>
            <ArrowRight size={13} className="text-[#867E74]" />
          </button>
        </section>
      </div>
    </div>
  )
}
