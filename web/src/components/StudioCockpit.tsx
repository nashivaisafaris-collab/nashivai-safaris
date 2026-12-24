'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowCounterClockwise,
  ArrowSquareOut,
  Bell,
  CaretRight,
  Checks,
  Compass,
  EnvelopeSimple,
  Globe,
  Images,
  List,
  MapPin,
  Path,
  SidebarSimple,
  SignOut,
  SquaresFour,
  Tray,
  X,
} from '@phosphor-icons/react'
import { formatDateShort } from '@/lib/format'
import type { ContactInfo, Destination, Enquiry, Review, StudioPayload, Trip } from '@/lib/types'
import { StudioAtlasEditor } from './studio/StudioAtlasEditor'
import { StudioEnquiries } from './studio/StudioEnquiries'
import { StudioHubs } from './studio/StudioHubs'
import { collectUniquePhotos, StudioMedia } from './studio/StudioMedia'
import { StudioOverview, type StudioSectionId } from './studio/StudioOverview'
import { StudioPackages } from './studio/StudioPackages'
import { StudioWebsiteContent, type WebsiteTabId } from './studio/StudioWebsiteContent'
import { useToast } from './ToastProvider'

const SECTION_META: Record<
  StudioSectionId,
  { title: string; subtitle: string; group: 'Operations' | 'Catalogue' | 'Site' }
> = {
  dashboard: {
    title: 'Overview',
    subtitle: 'Enquiries, packages, and live safari metrics.',
    group: 'Operations',
  },
  inbox: {
    title: 'Enquiries',
    subtitle: 'Guest requests and newsletter signups.',
    group: 'Operations',
  },
  packages: {
    title: 'Packages',
    subtitle: 'Safaris, rates, route maps, and live publishing status.',
    group: 'Catalogue',
  },
  parks: {
    title: 'Destinations',
    subtitle: 'National parks, reserves, and interactive map pins.',
    group: 'Catalogue',
  },
  hubs: {
    title: 'Experiences & Stays',
    subtitle: 'Safari activities, camps, and stay styles.',
    group: 'Catalogue',
  },
  media: {
    title: 'Photos',
    subtitle: 'Browse and inspect photography used across the site.',
    group: 'Site',
  },
  website: {
    title: 'Site & Content',
    subtitle: 'Contact info, field journal stories, guest reviews, and FAQs.',
    group: 'Site',
  },
}

const NAV_GROUPS: {
  label: string
  items: { id: StudioSectionId; title: string; icon: typeof SquaresFour }[]
}[] = [
  {
    label: 'Operations',
    items: [
      { id: 'dashboard', title: 'Overview', icon: SquaresFour },
      { id: 'inbox', title: 'Enquiries', icon: Tray },
    ],
  },
  {
    label: 'Catalogue',
    items: [
      { id: 'packages', title: 'Packages', icon: Path },
      { id: 'parks', title: 'Destinations', icon: MapPin },
      { id: 'hubs', title: 'Experiences & Stays', icon: Compass },
    ],
  },
  {
    label: 'Site',
    items: [
      { id: 'media', title: 'Photos', icon: Images },
      { id: 'website', title: 'Site & Content', icon: Globe },
    ],
  },
]

interface StudioCockpitProps {
  initialData: StudioPayload
  authRequired?: boolean
  onSignOut?: () => void
  storefrontHref?: string
}

export function StudioCockpit({
  initialData,
  authRequired = false,
  onSignOut,
  storefrontHref = '/',
}: StudioCockpitProps) {
  const { toast } = useToast()
  const [data, setData] = useState<StudioPayload>(initialData)
  const [section, setSection] = useState<StudioSectionId>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [markingAllRead, setMarkingAllRead] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const [pendingEnquiryId, setPendingEnquiryId] = useState<string | null>(null)
  const [pendingInboxTab, setPendingInboxTab] = useState<'enquiries' | 'newsletter'>('enquiries')
  const [pendingPackageCode, setPendingPackageCode] = useState<string | null>(null)
  const [websiteTab, setWebsiteTab] = useState<WebsiteTabId>('contact')

  const notifRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false)
        setMobileNavOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!notifOpen) return
    const onOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [notifOpen])

  const refreshAll = useCallback(async () => {
    setRefreshing(true)
    try {
      const res = await fetch('/api/studio/data', { cache: 'no-store' })
      if (!res.ok) throw new Error('Refresh failed')
      const fresh = (await res.json()) as StudioPayload
      setData(fresh)
      toast({ title: 'Studio synced with live store', tone: 'info' })
    } catch {
      toast({ title: 'Could not refresh studio data', tone: 'error' })
    } finally {
      setRefreshing(false)
    }
  }, [toast])

  const unreadEnquiries = useMemo(
    () => data.enquiries.filter((e) => !e.isRead),
    [data.enquiries],
  )
  const unreadNewsletter = useMemo(
    () => data.newsletter.filter((n) => !n.isRead),
    [data.newsletter],
  )
  const unreadCount = unreadEnquiries.length + unreadNewsletter.length
  const totalInboxCount = data.enquiries.length + data.newsletter.length
  const uniquePhotoCount = useMemo(() => collectUniquePhotos(data).length, [data])

  const notificationItems = useMemo(() => {
    const enquiryNotifs = unreadEnquiries.map((e) => ({
      key: `enq:${e.id}`,
      type: 'enquiry' as const,
      id: e.id,
      title: e.name,
      kind: e.kind === 'planner' ? 'Safari plan' : 'Contact enquiry',
      sub: e.packageCode ? `${e.refCode} · ${e.packageCode}` : e.refCode || e.reply,
      at: e.submittedAt,
      unread: true,
    }))
    const recentNewsletterNotifs = [...data.newsletter]
      .sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime())
      .slice(0, 4)
      .map((n) => ({
        key: `news:${n.email}`,
        type: 'newsletter' as const,
        id: undefined,
        title: n.name || 'Safari Reader',
        kind: 'Newsletter signup',
        sub: n.email,
        at: n.requestedAt,
        unread: !n.isRead,
      }))
    return [...enquiryNotifs, ...recentNewsletterNotifs].sort(
      (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
    )
  }, [unreadEnquiries, data.newsletter])

  const navigateSection = useCallback(
    (next: StudioSectionId, nextWebsiteTab?: WebsiteTabId) => {
      setSection(next)
      if (nextWebsiteTab) setWebsiteTab(nextWebsiteTab)
      setMobileNavOpen(false)
    },
    [],
  )

  const openInbox = useCallback(
    (enquiryId?: string, tab: 'enquiries' | 'newsletter' = 'enquiries') => {
      setPendingEnquiryId(enquiryId || null)
      setPendingInboxTab(enquiryId ? 'enquiries' : tab)
      setSection('inbox')
      setNotifOpen(false)
      setMobileNavOpen(false)
    },
    [],
  )

  const clearPendingInbox = useCallback(() => {
    setPendingEnquiryId(null)
    setPendingInboxTab('enquiries')
  }, [])

  const inspectPackage = useCallback((code: string) => {
    setPendingPackageCode(code)
    setSection('packages')
    setMobileNavOpen(false)
  }, [])

  const clearPendingPackage = useCallback(() => {
    setPendingPackageCode(null)
  }, [])

  const markAllEnquiriesRead = async () => {
    if (unreadEnquiries.length === 0 || markingAllRead) return
    setMarkingAllRead(true)
    try {
      const updated = await Promise.all(
        unreadEnquiries.map(async (enq) => {
          const res = await fetch(`/api/studio/enquiries/${enq.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isRead: true }),
          })
          return res.ok ? ((await res.json()) as Enquiry) : enq
        }),
      )
      const byId = new Map(updated.map((u) => [u.id, u]))
      setData((prev) => ({
        ...prev,
        enquiries: prev.enquiries.map((e) => byId.get(e.id) || e),
      }))
      toast({ title: 'All unread enquiries marked read', tone: 'success' })
    } catch {
      toast({ title: 'Could not update read status', tone: 'error' })
    } finally {
      setMarkingAllRead(false)
    }
  }

  const handleEnquiryUpdated = (updated: Enquiry) => {
    setData((prev) => ({
      ...prev,
      enquiries: prev.enquiries.map((e) => (e.id === updated.id ? updated : e)),
    }))
  }

  const handleEnquiryDeleted = (id: string) => {
    setData((prev) => ({
      ...prev,
      enquiries: prev.enquiries.filter((e) => e.id !== id),
    }))
  }

  const handleTripUpdated = (updated: Trip) => {
    setData((prev) => {
      const allTrips = prev.allTrips.map((t) => (t.id === updated.id ? updated : t))
      return {
        ...prev,
        allTrips,
        trips: allTrips.filter((t) => t.status === 'published'),
      }
    })
  }

  const handleParkUpdated = (updated: Destination) => {
    setData((prev) => ({
      ...prev,
      parks: prev.parks.map((p) => (p.id === updated.id ? updated : p)),
    }))
  }

  const handleParkCreated = (created: Destination) => {
    setData((prev) => ({
      ...prev,
      parks: [...prev.parks, created],
    }))
  }

  const handleReviewCreated = (created: Review) => {
    setData((prev) => {
      const allReviews = [created, ...prev.allReviews]
      return { ...prev, allReviews, reviews: allReviews.filter((r) => r.published) }
    })
  }

  const handleReviewUpdated = (updated: Review) => {
    setData((prev) => {
      const allReviews = prev.allReviews.map((r) => (r.id === updated.id ? updated : r))
      return { ...prev, allReviews, reviews: allReviews.filter((r) => r.published) }
    })
  }

  const handleReviewDeleted = (id: string) => {
    setData((prev) => {
      const allReviews = prev.allReviews.filter((r) => r.id !== id)
      return { ...prev, allReviews, reviews: allReviews.filter((r) => r.published) }
    })
  }

  const handleContactUpdated = (contact: ContactInfo) => {
    setData((prev) => ({ ...prev, contact }))
  }

  function badgeFor(id: StudioSectionId): { label: string; highlight: boolean } | null {
    if (id === 'inbox') {
      if (unreadCount > 0) return { label: `${unreadCount} new`, highlight: true }
      if (totalInboxCount > 0) return { label: String(totalInboxCount), highlight: false }
      return null
    }
    if (id === 'packages') return { label: String(data.allTrips.length), highlight: false }
    if (id === 'parks') return { label: String(data.parks.length), highlight: false }
    if (id === 'media') return { label: String(uniquePhotoCount), highlight: false }
    return null
  }

  const meta = SECTION_META[section]

  const renderSidebarBody = (collapsed: boolean) => (
    <>
      {/* Brand Crest Header */}
      <div
        className={`flex h-14 shrink-0 items-center border-b border-[rgba(43,41,38,0.12)] ${
          collapsed ? 'justify-center px-2' : 'px-4'
        }`}
      >
        <button
          type="button"
          onClick={() => navigateSection('dashboard')}
          title="Nashivai Studio"
          className={`tactile flex items-center rounded-[4px] text-left hover:bg-[#EAE4DA]/55 ${
            collapsed ? 'h-10 w-10 justify-center' : 'w-full gap-2.5 px-1.5 py-1'
          }`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]">
            <img
              src="/assets/lion-favicon.png"
              alt="Nashivai Safaris"
              className="h-6 w-6 object-contain"
            />
          </span>
          {!collapsed && (
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate font-editorial text-[19px] font-normal tracking-[0.01em] text-[#262421]">
                Nashivai Studio
              </span>
              <span className="block truncate text-[11px] font-light text-[#867E74]">
                Arusha, Tanzania
              </span>
            </span>
          )}
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav
        aria-label="Studio sections"
        className={`flex-1 overflow-y-auto py-3 ${collapsed ? 'px-2' : 'px-3'}`}
      >
        {NAV_GROUPS.map((group, groupIdx) => (
          <div key={group.label} className={groupIdx > 0 ? 'mt-4' : ''}>
            {collapsed ? (
              groupIdx > 0 && (
                <div
                  aria-hidden="true"
                  className="mx-auto mb-3 h-px w-5 bg-[rgba(43,41,38,0.14)]"
                />
              )
            ) : (
              <div className="mb-1.5 px-2.5 text-[10.5px] font-medium tracking-[0.08em] uppercase text-[#867E74]">
                {group.label}
              </div>
            )}

            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon
                const active = section === item.id
                const badge = badgeFor(item.id)
                const showCollapsedDot = collapsed && item.id === 'inbox' && unreadCount > 0

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => navigateSection(item.id)}
                      aria-current={active ? 'page' : undefined}
                      title={
                        collapsed
                          ? item.id === 'inbox' && unreadCount > 0
                            ? `${item.title} (${unreadCount} unread)`
                            : item.title
                          : undefined
                      }
                      className={`tactile relative flex w-full items-center rounded-[4px] text-[13px] transition-colors duration-150 ${
                        collapsed
                          ? 'h-10 justify-center px-0'
                          : 'gap-2.5 px-2.5 py-2 text-left'
                      } ${
                        active
                          ? 'bg-[#EAE4DA]/90 font-medium text-[#262421]'
                          : 'font-light text-[#5E5850] hover:bg-[#F4F1EC] hover:text-[#262421]'
                      }`}
                    >
                      {active && !collapsed && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1.5 bottom-1.5 left-0 w-[2.5px] rounded-r-full bg-[#B87352]"
                        />
                      )}
                      <Icon
                        size={17}
                        weight={active ? 'regular' : 'light'}
                        className={`shrink-0 ${active ? 'text-[#B87352]' : 'text-[#867E74]'}`}
                      />
                      {!collapsed && (
                        <>
                          <span className="min-w-0 flex-1 truncate">{item.title}</span>
                          {badge && (
                            <span
                              className={
                                badge.highlight
                                  ? 'shrink-0 rounded-full bg-[#B87352]/14 px-2 py-0.5 tabular-nums text-[10.5px] font-medium text-[#8C4E31]'
                                  : 'shrink-0 tabular-nums text-[11px] font-light text-[#867E74]'
                              }
                            >
                              {badge.label}
                            </span>
                          )}
                        </>
                      )}
                      {showCollapsedDot && (
                        <span
                          aria-hidden="true"
                          className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-[#B87352] ring-2 ring-[#FCFBF8]"
                        />
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Pinned Footer */}
      <div
        className={`mt-auto shrink-0 border-t border-[rgba(43,41,38,0.12)] py-3 ${
          collapsed ? 'px-2' : 'px-3'
        }`}
      >
        <a
          href={storefrontHref}
          title={collapsed ? 'View live site' : undefined}
          className={`tactile flex items-center rounded-[4px] text-[13px] font-light text-[#5E5850] hover:bg-[#F4F1EC] hover:text-[#262421] ${
            collapsed ? 'h-10 justify-center px-0' : 'gap-2.5 px-2.5 py-2'
          }`}
        >
          <Globe size={17} weight="light" className="shrink-0 text-[#867E74]" />
          {!collapsed && (
            <>
              <span className="flex-1 truncate">View live site</span>
              <ArrowSquareOut size={14} className="shrink-0 text-[#867E74]" />
            </>
          )}
        </a>
      </div>
    </>
  )

  return (
    <div className="flex min-h-dvh bg-[#F4F1EC] text-[#262421]">
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        aria-label="Studio sidebar"
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] transition-[width] duration-220 ease-[cubic-bezier(0.23,1,0.32,1)] lg:flex ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[252px]'
        }`}
      >
        {renderSidebarBody(sidebarCollapsed)}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      <div
        role="dialog"
        aria-modal={mobileNavOpen}
        aria-hidden={!mobileNavOpen}
        aria-label="Studio mobile navigation"
        className={`fixed inset-0 z-[70] flex lg:hidden ${
          mobileNavOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <div
          data-open={mobileNavOpen}
          onClick={() => setMobileNavOpen(false)}
          className="sanctuary-backdrop fixed inset-0 bg-[#1D1C19]/45 backdrop-blur-[2px]"
        />
        <aside
          className={`relative z-10 flex h-full w-[268px] max-w-[85vw] flex-col border-r border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] shadow-[16px_0_48px_rgba(29,28,25,0.2)] transition-transform duration-280 ease-[cubic-bezier(0.32,0.72,0,1)] ${
            mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
            className="tactile absolute top-3 right-3 z-20 flex h-8 w-8 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA]"
          >
            <X size={16} />
          </button>
          {renderSidebarBody(false)}
        </aside>
      </div>

      {/* Main Studio Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Studio Top Header */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2.5 border-b border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]/92 px-4 backdrop-blur-md lg:px-6">
          {/* Desktop collapse toggle */}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="tactile hidden h-8 w-8 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA]/75 hover:text-[#262421] lg:inline-flex"
          >
            <SidebarSimple size={17} weight="light" />
          </button>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            className="tactile inline-flex h-8 w-8 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA]/75 hover:text-[#262421] lg:hidden"
          >
            <List size={18} weight="light" />
          </button>

          <span aria-hidden="true" className="h-4 w-px bg-[rgba(43,41,38,0.14)]" />

          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
            <button
              type="button"
              onClick={() => navigateSection('dashboard')}
              className="hidden font-light text-[#867E74] hover:text-[#262421] sm:inline"
            >
              Studio
            </button>
            <CaretRight size={11} className="hidden shrink-0 text-[#867E74] sm:inline" />
            <span className="truncate font-medium text-[#262421]">{meta.title}</span>
          </nav>

          {/* Right Controls: Notifications + Sync + Live Site */}
          <div className="ml-auto flex items-center gap-1.5">
            {/* Notifications Bell Popover */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-expanded={notifOpen}
                aria-haspopup="dialog"
                aria-label={
                  unreadCount > 0 ? `${unreadCount} unread notifications` : 'Notifications'
                }
                className="tactile relative flex h-8 w-8 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA]/75 hover:text-[#262421]"
              >
                <Bell size={17} weight={notifOpen ? 'regular' : 'light'} />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B87352] px-1 tabular-nums text-[10px] font-medium text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <div
                role="dialog"
                aria-label="Studio notifications"
                className={`absolute top-[calc(100%+8px)] right-0 z-50 w-[min(340px,calc(100vw-24px))] origin-top-right rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] shadow-[0_18px_44px_rgba(29,28,25,0.16)] transition-[opacity,transform,visibility] duration-180 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  notifOpen
                    ? 'visible scale-100 opacity-100'
                    : 'pointer-events-none invisible scale-95 opacity-0'
                }`}
              >
                <div className="flex items-center justify-between border-b border-[rgba(43,41,38,0.1)] px-3.5 py-2.5">
                  <span className="text-[12px] font-medium text-[#262421]">
                    Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
                  </span>
                  {unreadEnquiries.length > 0 && (
                    <button
                      type="button"
                      disabled={markingAllRead}
                      onClick={markAllEnquiriesRead}
                      className="tactile inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[11px] text-[#8C4E31] hover:bg-[#EAE4DA]/75 disabled:opacity-50"
                    >
                      <Checks size={13} />
                      <span>Mark read</span>
                    </button>
                  )}
                </div>

                {notificationItems.length === 0 ? (
                  <div className="px-4 py-8 text-center text-[12.5px] font-light text-[#867E74]">
                    All caught up.
                  </div>
                ) : (
                  <div className="max-h-72 divide-y divide-[rgba(43,41,38,0.07)] overflow-y-auto">
                    {notificationItems.slice(0, 8).map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          openInbox(
                            item.type === 'enquiry' ? item.id : undefined,
                            item.type === 'newsletter' ? 'newsletter' : 'enquiries',
                          )
                        }
                        className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors duration-150 hover:bg-[#F4F1EC]"
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] ${
                            item.unread
                              ? 'bg-[#B87352]/14 text-[#8C4E31]'
                              : 'bg-[#EAE4DA] text-[#5E5850]'
                          }`}
                        >
                          {item.type === 'enquiry' ? (
                            <Tray size={13} />
                          ) : (
                            <EnvelopeSimple size={13} />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[12.5px] font-medium text-[#262421]">
                              {item.title}
                            </span>
                            <span className="shrink-0 tabular-nums text-[10.5px] font-light text-[#867E74]">
                              {formatDateShort(item.at)}
                            </span>
                          </div>
                          <p className="truncate text-[11.5px] font-light text-[#5E5850]">
                            {item.kind} · {item.sub}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                <div className="border-t border-[rgba(43,41,38,0.1)] p-1.5">
                  <button
                    type="button"
                    onClick={() => openInbox()}
                    className="tactile w-full rounded-[3px] py-1.5 text-center text-[12px] font-medium text-[#8C4E31] hover:bg-[#F4F1EC]"
                  >
                    View all enquiries
                  </button>
                </div>
              </div>
            </div>

            {/* Sync / Refresh Button */}
            <button
              type="button"
              onClick={refreshAll}
              disabled={refreshing}
              aria-label="Sync studio data"
              title="Sync with live store"
              className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA]/75 hover:text-[#262421] disabled:opacity-50"
            >
              <ArrowCounterClockwise size={16} className={refreshing ? 'animate-spin' : ''} />
            </button>

            {/* Live Site Button */}
            <a
              href={storefrontHref}
              className="tactile inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 text-[12px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
            >
              <span>Live site</span>
              <ArrowSquareOut size={13} />
            </a>

            {authRequired && onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                title="Sign out of Studio"
                aria-label="Sign out of Studio"
                className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA]/75 hover:text-[#B84A39]"
              >
                <SignOut size={16} />
              </button>
            )}
          </div>
        </header>

        {/* Workspace Main Body */}
        <main className="mx-auto flex w-full max-w-[1360px] min-w-0 flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          {/* Section Header */}
          <div className="border-b border-[rgba(43,41,38,0.1)] pb-4">
            <h1 className="font-editorial text-[32px] font-light leading-tight text-[#262421]">
              {meta.title}
            </h1>
            <p className="mt-1 text-[13.5px] font-light text-[#5E5850]">{meta.subtitle}</p>
          </div>

          {/* Active Section Workspace */}
          {section === 'dashboard' && (
            <StudioOverview
              data={data}
              onNavigate={navigateSection}
              onOpenInbox={openInbox}
            />
          )}

          {section === 'inbox' && (
            <StudioEnquiries
              enquiries={data.enquiries}
              newsletter={data.newsletter}
              initialEnquiryId={pendingEnquiryId}
              initialTab={pendingInboxTab}
              onClearInitial={clearPendingInbox}
              onUpdated={handleEnquiryUpdated}
              onDeleted={handleEnquiryDeleted}
            />
          )}

          {section === 'packages' && (
            <StudioPackages
              trips={data.allTrips}
              onUpdated={handleTripUpdated}
              initialEditCode={pendingPackageCode}
              onClearInitialEdit={clearPendingPackage}
            />
          )}

          {section === 'parks' && (
            <StudioAtlasEditor
              parks={data.parks}
              onUpdated={handleParkUpdated}
              onCreated={handleParkCreated}
            />
          )}

          {section === 'hubs' && (
            <StudioHubs
              experiences={data.experiences}
              stays={data.stays}
              trips={data.allTrips}
              onInspectPackage={inspectPackage}
            />
          )}

          {section === 'media' && (
            <StudioMedia data={data} onInspectPackage={inspectPackage} />
          )}

          {section === 'website' && (
            <StudioWebsiteContent
              data={data}
              initialTab={websiteTab}
              onTabChange={setWebsiteTab}
              onContactUpdated={handleContactUpdated}
              onReviewCreated={handleReviewCreated}
              onReviewUpdated={handleReviewUpdated}
              onReviewDeleted={handleReviewDeleted}
            />
          )}
        </main>
      </div>
    </div>
  )
}
