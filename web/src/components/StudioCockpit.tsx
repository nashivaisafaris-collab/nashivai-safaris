'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowCounterClockwise,
  ArrowSquareOut,
  Bell,
  CaretRight,
  ChartLineUp,
  Checks,
  Compass,
  EnvelopeSimple,
  FilmStrip,
  Globe,
  Images,
  List,
  MapPin,
  Path,
  SidebarSimple,
  SignOut,
  SquaresFour,
  Tray,
  UsersThree,
  X,
} from '@phosphor-icons/react'
import { sortCountriesByPriority } from '@/lib/africanCountries'
import { formatMailFullTime, formatMailListTime } from '@/lib/format'
import type {
  Article,
  ContactInfo,
  Destination,
  Enquiry,
  FaqItem,
  HeroSlide,
  HomeContent,
  HubItem,
  MediaAssetItem,
  NewsletterSignup,
  Review,
  StudioPayload,
  Trip,
} from '@/lib/types'
import { StudioAnalytics } from './studio/StudioAnalytics'
import { StudioAtlasEditor } from './studio/StudioAtlasEditor'
import { StudioEnquiries } from './studio/StudioEnquiries'
import { StudioHomepage } from './studio/StudioHomepage'
import { StudioHubs } from './studio/StudioHubs'
import { StudioMail } from './studio/StudioMail'
import { StudioMailCompose } from './studio/StudioMailCompose'
import { buildPhotoChoices, collectUniquePhotos, StudioMedia } from './studio/StudioMedia'
import { StudioOverview, type StudioSectionId } from './studio/StudioOverview'
import { StudioPackages } from './studio/StudioPackages'
import { StudioUsers } from './studio/StudioUsers'
import { StudioWebsiteContent, type WebsiteTabId } from './studio/StudioWebsiteContent'
import { useAdminRealtime } from './studio/useAdminRealtime'
import type {
  ComposeMailDraft,
  MailConfigStatus,
  MailFolderCounts,
  MailThreadSummary,
} from '@/lib/mail/types'
import { useToast } from './ToastProvider'

const SECTION_META: Record<
  StudioSectionId,
  { title: string; subtitle: string; group: 'Operations' | 'Catalogue' | 'Site' }
> = {
  dashboard: {
    title: 'Overview',
    subtitle: 'Enquiries, packages, homepage videos, and live safari metrics.',
    group: 'Operations',
  },
  analytics: {
    title: 'Analytics',
    subtitle: 'Live storefront visitors, top safaris, countries, and conversion funnel from PostHog.',
    group: 'Operations',
  },
  mail: {
    title: 'Mail',
    subtitle: 'Gmail-style inbox, replies, and Yatosha IMAP sync powered by Resend.',
    group: 'Operations',
  },
  inbox: {
    title: 'Enquiries',
    subtitle: 'Guest requests and newsletter signups.',
    group: 'Operations',
  },
  packages: {
    title: 'Packages',
    subtitle: 'Create, edit, publish, or remove safaris, rates, photos, and route maps.',
    group: 'Catalogue',
  },
  parks: {
    title: 'Destinations',
    subtitle: 'National parks, map pins, and 12-month country seasonal guides.',
    group: 'Catalogue',
  },
  hubs: {
    title: 'Experiences & Stays',
    subtitle: 'Create and edit safari activities, lodges, hotels, and camp styles.',
    group: 'Catalogue',
  },
  homepage: {
    title: 'Homepage & Videos',
    subtitle: 'Manage hero cinema videos, headline, featured safaris, brand story, and footer slider.',
    group: 'Site',
  },
  media: {
    title: 'Videos & Photos',
    subtitle: 'Upload MP4/WebM reels or images and inspect every asset used on the site.',
    group: 'Site',
  },
  website: {
    title: 'Site & Content',
    subtitle: 'Contact info, field journal stories, guest reviews, and FAQs.',
    group: 'Site',
  },
  users: {
    title: 'Users',
    subtitle: 'Team members who receive email alerts for new enquiries and mail.',
    group: 'Operations',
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
      { id: 'analytics', title: 'Analytics', icon: ChartLineUp },
      { id: 'mail', title: 'Mail', icon: EnvelopeSimple },
      { id: 'inbox', title: 'Enquiries', icon: Tray },
      { id: 'users', title: 'Users', icon: UsersThree },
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
      { id: 'homepage', title: 'Homepage & Videos', icon: FilmStrip },
      { id: 'media', title: 'Videos & Photos', icon: Images },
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
  const [mailCounts, setMailCounts] = useState<MailFolderCounts | null>(null)
  const [unreadMailThreads, setUnreadMailThreads] = useState<MailThreadSummary[]>([])
  const [pendingMailThreadId, setPendingMailThreadId] = useState<string | null>(null)
  const [mailConfig, setMailConfig] = useState<MailConfigStatus | null>(null)
  const [mailReloadSignal, setMailReloadSignal] = useState(0)
  const [composeDraft, setComposeDraft] = useState<ComposeMailDraft | null>(null)

  const notifRef = useRef<HTMLDivElement | null>(null)
  const lastCountsFetchRef = useRef<number>(0)
  const prevUnreadMailRef = useRef<number | null>(null)

  const fetchMailCounts = useCallback(async () => {
    lastCountsFetchRef.current = Date.now()
    try {
      const res = await fetch('/api/studio/mail?countsOnly=1', { cache: 'no-store' })
      if (!res.ok) return
      const json = (await res.json()) as {
        counts: MailFolderCounts
        recentUnread?: MailThreadSummary[]
        config: MailConfigStatus
      }
      if (json.counts) {
        if (
          prevUnreadMailRef.current !== null &&
          json.counts.inboxUnread > prevUnreadMailRef.current
        ) {
          setMailReloadSignal((n) => n + 1)
          const newest = Array.isArray(json.recentUnread) ? json.recentUnread[0] : null
          if (newest) {
            const fromLabel = newest.fromName || newest.fromEmail || 'New sender'
            const subj = newest.subject || '(No subject)'
            toast({
              title: 'New email',
              description: `${fromLabel} · ${subj}`,
              tone: 'info',
            })
          }
        }
        prevUnreadMailRef.current = json.counts.inboxUnread
        setMailCounts(json.counts)
      }
      if (Array.isArray(json.recentUnread)) {
        setUnreadMailThreads(json.recentUnread)
      }
      if (json.config) setMailConfig(json.config)
    } catch {
      // Non-blocking badge refresh
    }
  }, [toast])

  const refreshData = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true)
      try {
        const res = await fetch('/api/studio/data', { cache: 'no-store' })
        if (!res.ok) throw new Error('Refresh failed')
        const fresh = (await res.json()) as StudioPayload
        setData(fresh)
        if (!silent) {
          void fetchMailCounts()
          setMailReloadSignal((n) => n + 1)
          toast({ title: 'Admin synced with live store', tone: 'info' })
        }
      } catch {
        if (!silent) {
          toast({ title: 'Could not refresh admin data', tone: 'error' })
        }
      } finally {
        if (!silent) setRefreshing(false)
      }
    },
    [fetchMailCounts, toast],
  )

  const handleRealtimeEvent = useCallback(
    (event: 'mail' | 'enquiry') => {
      if (event === 'mail') {
        void fetchMailCounts()
        setMailReloadSignal((n) => n + 1)
      } else {
        void refreshData(true)
      }
    },
    [fetchMailCounts, refreshData],
  )

  const realtimeStatus = useAdminRealtime(handleRealtimeEvent)

  useEffect(() => {
    void fetchMailCounts()
    const maybeRefresh = () => {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - lastCountsFetchRef.current < 4_000) return
      void fetchMailCounts()
    }
    const pollMs = realtimeStatus === 'live' ? 60_000 : 15_000
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchMailCounts()
      }
    }, pollMs)
    document.addEventListener('visibilitychange', maybeRefresh)
    window.addEventListener('focus', maybeRefresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', maybeRefresh)
      window.removeEventListener('focus', maybeRefresh)
    }
  }, [fetchMailCounts, realtimeStatus])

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
    await refreshData(false)
  }, [refreshData])

  const unreadEnquiries = useMemo(
    () => data.enquiries.filter((e) => !e.isRead),
    [data.enquiries],
  )
  const unreadNewsletter = useMemo(
    () => data.newsletter.filter((n) => !n.isRead),
    [data.newsletter],
  )
  const unreadMailCount = mailCounts?.inboxUnread ?? 0
  const unreadCount = unreadEnquiries.length + unreadNewsletter.length + unreadMailCount
  const totalInboxCount = data.enquiries.length + data.newsletter.length
  const uniquePhotoCount = useMemo(() => collectUniquePhotos(data).length, [data])
  const photoChoices = useMemo(() => buildPhotoChoices(data), [data])
  const videoCount = useMemo(
    () => data.mediaLibrary.filter((m) => m.kind === 'video').length,
    [data.mediaLibrary],
  )

  const notificationItems = useMemo(() => {
    const mailNotifs = unreadMailThreads.map((m) => ({
      key: `mail:${m.threadId}`,
      type: 'mail' as const,
      id: m.threadId,
      title: m.fromName || m.fromEmail || 'Email sender',
      kind: 'Unread email',
      sub: m.subject || '(No subject)',
      at: m.latestAt,
      unread: true,
    }))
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
    return [...mailNotifs, ...enquiryNotifs, ...recentNewsletterNotifs].sort(
      (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
    )
  }, [unreadMailThreads, unreadEnquiries, data.newsletter])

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

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const target = params.get('section')
    const enquiryId = params.get('enquiry')
    const threadId = params.get('thread')
    if (!target && !enquiryId && !threadId) return
    if (threadId) {
      setPendingMailThreadId(threadId)
      setSection('mail')
    } else if (enquiryId) {
      openInbox(enquiryId, 'enquiries')
    } else if (target && target in SECTION_META) {
      setSection(target as StudioSectionId)
    }
    window.history.replaceState(null, '', window.location.pathname)
  }, [openInbox])

  const openEnquiryByRef = useCallback(
    (refCode: string) => {
      const found = data.enquiries.find(
        (e) => e.refCode.toUpperCase() === refCode.trim().toUpperCase(),
      )
      if (found) {
        openInbox(found.id, 'enquiries')
      } else {
        openInbox()
      }
    },
    [data.enquiries, openInbox],
  )

  const handleMailCountsChange = useCallback(
    (nextCounts: MailFolderCounts, nextConfig: MailConfigStatus | null) => {
      prevUnreadMailRef.current = nextCounts.inboxUnread
      setMailCounts(nextCounts)
      if (nextConfig) setMailConfig(nextConfig)
      if (nextCounts.inboxUnread === 0) {
        setUnreadMailThreads([])
      }
    },
    [],
  )

  const clearPendingMailThread = useCallback(() => {
    setPendingMailThreadId(null)
  }, [])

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
    if (unreadCount === 0 || markingAllRead) return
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
      let nextNews = data.newsletter
      if (unreadNewsletter.length > 0) {
        const res = await fetch('/api/studio/newsletter', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        })
        if (res.ok) nextNews = (await res.json()) as NewsletterSignup[]
      }
      if (unreadMailThreads.length > 0) {
        const res = await fetch('/api/studio/mail/bulk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            threadIds: unreadMailThreads.map((t) => t.threadId),
            action: 'read',
          }),
        })
        if (res.ok) {
          const json = (await res.json()) as { counts?: MailFolderCounts }
          if (json.counts) {
            prevUnreadMailRef.current = json.counts.inboxUnread
            setMailCounts(json.counts)
          }
          setUnreadMailThreads([])
          setMailReloadSignal((n) => n + 1)
        }
      }
      const byId = new Map(updated.map((u) => [u.id, u]))
      setData((prev) => ({
        ...prev,
        enquiries: prev.enquiries.map((e) => byId.get(e.id) || e),
        newsletter: nextNews,
      }))
      toast({ title: 'All unread notifications marked read', tone: 'success' })
    } catch {
      toast({ title: 'Could not update read status', tone: 'error' })
    } finally {
      setMarkingAllRead(false)
    }
  }

  /* State handlers */
  const handleEnquiryUpdated = (updated: Enquiry) =>
    setData((prev) => ({
      ...prev,
      enquiries: prev.enquiries.map((e) => (e.id === updated.id ? updated : e)),
    }))

  const handleEnquiryDeleted = (id: string) =>
    setData((prev) => ({ ...prev, enquiries: prev.enquiries.filter((e) => e.id !== id) }))

  const handleNewsletterUpdated = (list: NewsletterSignup[]) =>
    setData((prev) => ({ ...prev, newsletter: list }))

  const handleNewsletterDeleted = (email: string) =>
    setData((prev) => ({
      ...prev,
      newsletter: prev.newsletter.filter((n) => n.email !== email),
    }))

  const handleTripCreated = (created: Trip) =>
    setData((prev) => {
      const allTrips = [created, ...prev.allTrips]
      return { ...prev, allTrips, trips: allTrips.filter((t) => t.status === 'published') }
    })

  const handleTripUpdated = (updated: Trip) =>
    setData((prev) => {
      const allTrips = prev.allTrips.map((t) => (t.id === updated.id ? updated : t))
      return { ...prev, allTrips, trips: allTrips.filter((t) => t.status === 'published') }
    })

  const handleTripDeleted = (code: string) =>
    setData((prev) => {
      const allTrips = prev.allTrips.filter((t) => t.id.toUpperCase() !== code.toUpperCase())
      return { ...prev, allTrips, trips: allTrips.filter((t) => t.status === 'published') }
    })

  const handleDestinationUpdated = (updated: Destination) =>
    setData((prev) => {
      const isCountry = Array.isArray(updated.months) && updated.months.length > 0
      return isCountry
        ? { ...prev, countries: prev.countries.map((c) => (c.id === updated.id ? updated : c)) }
        : { ...prev, parks: prev.parks.map((p) => (p.id === updated.id ? updated : p)) }
    })

  const handleParkCreated = (created: Destination) =>
    setData((prev) => ({ ...prev, parks: [...prev.parks, created] }))

  const handleParkDeleted = (id: string) =>
    setData((prev) => ({ ...prev, parks: prev.parks.filter((p) => p.id !== id) }))

  const handleCountryCreated = (created: Destination) =>
    setData((prev) => ({
      ...prev,
      countries: sortCountriesByPriority([...prev.countries, created]),
    }))

  const handleCountryDeleted = (id: string) =>
    setData((prev) => ({
      ...prev,
      countries: prev.countries.filter((c) => c.id !== id),
    }))

  const handleHubCreated = (kind: 'experiences' | 'stays', item: HubItem) =>
    setData((prev) => ({ ...prev, [kind]: [...prev[kind], item] }))

  const handleHubUpdated = (kind: 'experiences' | 'stays', item: HubItem) =>
    setData((prev) => ({
      ...prev,
      [kind]: prev[kind].map((x) => (x.id === item.id ? item : x)),
    }))

  const handleHubDeleted = (kind: 'experiences' | 'stays', id: string) =>
    setData((prev) => ({ ...prev, [kind]: prev[kind].filter((x) => x.id !== id) }))

  const handleHomeUpdated = (res: {
    homeContent: HomeContent
    heroSlides: HeroSlide[]
    allHeroSlides: HeroSlide[]
  }) =>
    setData((prev) => ({
      ...prev,
      homeContent: res.homeContent,
      heroSlides: res.heroSlides,
      allHeroSlides: res.allHeroSlides,
    }))

  const handleMediaCreated = (asset: MediaAssetItem) =>
    setData((prev) => ({ ...prev, mediaLibrary: [asset, ...prev.mediaLibrary] }))

  const handleMediaDeleted = (id: string) =>
    setData((prev) => ({
      ...prev,
      mediaLibrary: prev.mediaLibrary.filter((m) => m.id !== id),
    }))

  const handleAddVideoToHero = async (video: MediaAssetItem) => {
    const nextSlide: HeroSlide = {
      id: `slide-${Date.now()}`,
      label: video.label.split('(')[0].trim() || 'New Scene',
      location: video.label.split('(')[0].trim() || 'East Africa',
      coords: '',
      video: video.url,
      videoMobile: video.mobileUrl || '',
      poster: video.poster || '/assets/72.webp',
      pic: 72,
      kicker: 'Private African safaris',
      headline: '',
      description: '',
      enabled: true,
    }
    const nextSlides = [...data.allHeroSlides, nextSlide]
    try {
      const res = await fetch('/api/studio/home', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ heroSlides: nextSlides }),
      })
      if (!res.ok) throw new Error('Failed')
      const json = await res.json()
      handleHomeUpdated(json)
      setSection('homepage')
      toast({
        title: `Added "${nextSlide.label}" to Homepage Hero`,
        description: 'Reorder or edit labels in Homepage & Videos.',
        tone: 'success',
      })
    } catch {
      toast({ title: 'Could not add video to hero', tone: 'error' })
    }
  }

  const handleArticleCreated = (created: Article) =>
    setData((prev) => ({ ...prev, articles: [created, ...prev.articles] }))

  const handleArticleUpdated = (updated: Article) =>
    setData((prev) => ({
      ...prev,
      articles: prev.articles.map((a) => (a.id === updated.id ? updated : a)),
    }))

  const handleArticleDeleted = (id: string) =>
    setData((prev) => ({ ...prev, articles: prev.articles.filter((a) => a.id !== id) }))

  const handleFaqsUpdated = (faqs: FaqItem[]) =>
    setData((prev) => ({ ...prev, faq: faqs }))

  const handleReviewCreated = (created: Review) =>
    setData((prev) => {
      const allReviews = [created, ...prev.allReviews]
      return { ...prev, allReviews, reviews: allReviews.filter((r) => r.published) }
    })

  const handleReviewUpdated = (updated: Review) =>
    setData((prev) => {
      const allReviews = prev.allReviews.map((r) => (r.id === updated.id ? updated : r))
      return { ...prev, allReviews, reviews: allReviews.filter((r) => r.published) }
    })

  const handleReviewDeleted = (id: string) =>
    setData((prev) => {
      const allReviews = prev.allReviews.filter((r) => r.id !== id)
      return { ...prev, allReviews, reviews: allReviews.filter((r) => r.published) }
    })

  const handleContactUpdated = (contact: ContactInfo) =>
    setData((prev) => ({ ...prev, contact }))

  function badgeFor(id: StudioSectionId): { label: string; highlight: boolean } | null {
    if (id === 'mail') {
      if (unreadMailCount > 0) return { label: `${unreadMailCount} new`, highlight: true }
      if (mailCounts && mailCounts.inbox > 0) return { label: String(mailCounts.inbox), highlight: false }
      return null
    }
    if (id === 'inbox') {
      if (unreadEnquiries.length + unreadNewsletter.length > 0) {
        return { label: `${unreadEnquiries.length + unreadNewsletter.length} new`, highlight: true }
      }
      if (totalInboxCount > 0) return { label: String(totalInboxCount), highlight: false }
      return null
    }
    if (id === 'packages') return { label: String(data.allTrips.length), highlight: false }
    if (id === 'parks') return { label: String(data.parks.length), highlight: false }
    if (id === 'hubs') {
      return { label: String(data.experiences.length + data.stays.length), highlight: false }
    }
    if (id === 'homepage') return { label: `${data.heroSlides.length} reels`, highlight: false }
    if (id === 'media') return { label: String(videoCount + uniquePhotoCount), highlight: false }
    return null
  }

  const meta = SECTION_META[section]

  const renderSidebarBody = (collapsed: boolean) => (
    <>
      <div
        className={`flex h-14 shrink-0 items-center border-b border-[rgba(43,41,38,0.12)] ${
          collapsed ? 'justify-center px-2' : 'px-4'
        }`}
      >
        <button
          type="button"
          onClick={() => navigateSection('dashboard')}
          title="Nashivai Admin"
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
              <span className="block truncate text-[15px] font-semibold tracking-[-0.015em] text-[#1F1D1A]">
                Nashivai Admin
              </span>
              <span className="block truncate text-[11.5px] font-normal text-[#635B52]">
                Arusha, Tanzania · CMS
              </span>
            </span>
          )}
        </button>
      </div>

      <nav
        aria-label="Admin sections"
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
                const showCollapsedDot =
                  collapsed &&
                  ((item.id === 'inbox' && unreadEnquiries.length + unreadNewsletter.length > 0) ||
                    (item.id === 'mail' && unreadMailCount > 0))

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => navigateSection(item.id)}
                      aria-current={active ? 'page' : undefined}
                      title={collapsed ? item.title : undefined}
                      className={`tactile relative flex w-full items-center rounded-[5px] text-[13.5px] transition-colors duration-150 ${
                        collapsed
                          ? 'h-10 justify-center px-0'
                          : 'gap-2.5 px-2.5 py-2 text-left'
                      } ${
                        active
                          ? 'bg-[#EAE4DA]/95 font-semibold text-[#1F1D1A]'
                          : 'font-normal text-[#46403A] hover:bg-[#F4F1EC] hover:text-[#1F1D1A]'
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
                        weight={active ? 'fill' : 'regular'}
                        className={`shrink-0 ${active ? 'text-[#9A5536]' : 'text-[#635B52]'}`}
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

      <div
        className={`mt-auto shrink-0 border-t border-[rgba(43,41,38,0.12)] py-3 ${
          collapsed ? 'px-2' : 'px-3'
        }`}
      >
        <a
          href={storefrontHref}
          target="_blank"
          rel="noopener noreferrer"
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
      <aside
        aria-label="Admin sidebar"
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] transition-[width] duration-220 ease-[cubic-bezier(0.23,1,0.32,1)] lg:flex ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[252px]'
        }`}
      >
        {renderSidebarBody(sidebarCollapsed)}
      </aside>

      <div
        role="dialog"
        aria-modal={mobileNavOpen}
        aria-hidden={!mobileNavOpen}
        aria-label="Admin mobile navigation"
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

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2.5 border-b border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]/92 px-4 backdrop-blur-md lg:px-6">
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="tactile hidden h-8 w-8 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA]/75 hover:text-[#262421] lg:inline-flex"
          >
            <SidebarSimple size={17} weight="light" />
          </button>

          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            className="tactile inline-flex h-8 w-8 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA]/75 hover:text-[#262421] lg:hidden"
          >
            <List size={18} weight="light" />
          </button>

          <span aria-hidden="true" className="h-4 w-px bg-[rgba(43,41,38,0.14)]" />

          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
            <button
              type="button"
              onClick={() => navigateSection('dashboard')}
              className="hidden font-light text-[#867E74] hover:text-[#262421] sm:inline"
            >
              Admin
            </button>
            <CaretRight size={11} className="hidden shrink-0 text-[#867E74] sm:inline" />
            <span className="truncate font-medium text-[#262421]">{meta.title}</span>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {data.database && (
              <div
                title={
                  data.database.engine === 'postgres'
                    ? `Live edits sync immediately with ${data.database.label} and the public site.`
                    : 'Running on local JSON fallback storage (set DATABASE_URL for PostgreSQL).'
                }
                className="hidden items-center gap-1.5 rounded-full border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] px-2.5 py-1 text-[11.5px] font-medium text-[#46403A] md:inline-flex"
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    data.database.engine === 'postgres' && data.database.connected
                      ? 'bg-[#3F7A4D]'
                      : 'bg-[#B87352]'
                  }`}
                />
                <span>{data.database.label}</span>
              </div>
            )}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() =>
                  setNotifOpen((prev) => {
                    const next = !prev
                    if (next) void fetchMailCounts()
                    return next
                  })
                }
                aria-expanded={notifOpen}
                aria-haspopup="dialog"
                aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : 'Notifications'}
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
                aria-label="Admin notifications"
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
                  {unreadCount > 0 && (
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
                        onClick={() => {
                          if (item.type === 'mail' && item.id) {
                            setPendingMailThreadId(item.id)
                            setSection('mail')
                            setNotifOpen(false)
                            setMobileNavOpen(false)
                            return
                          }
                          openInbox(
                            item.type === 'enquiry' ? item.id : undefined,
                            item.type === 'newsletter' ? 'newsletter' : 'enquiries',
                          )
                        }}
                        className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left hover:bg-[#F4F1EC]"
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
                            <span
                              suppressHydrationWarning
                              title={formatMailFullTime(item.at)}
                              className="shrink-0 tabular-nums text-[10.5px] font-light text-[#867E74]"
                            >
                              {formatMailListTime(item.at)}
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

                <div className="grid grid-cols-2 gap-1.5 border-t border-[rgba(43,41,38,0.1)] p-1.5">
                  <button
                    type="button"
                    onClick={() => openInbox()}
                    className="tactile rounded-[3px] py-1.5 text-center text-[12px] font-medium text-[#8C4E31] hover:bg-[#F4F1EC]"
                  >
                    Enquiries
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigateSection('mail')
                      setNotifOpen(false)
                    }}
                    className="tactile rounded-[3px] py-1.5 text-center text-[12px] font-medium text-[#262421] hover:bg-[#F4F1EC]"
                  >
                    Mail{unreadMailCount > 0 ? ` (${unreadMailCount})` : ''}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={refreshAll}
              disabled={refreshing}
              aria-label="Sync admin data"
              title="Sync with live store"
              className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA]/75 hover:text-[#262421] disabled:opacity-50"
            >
              <ArrowCounterClockwise size={16} className={refreshing ? 'animate-spin' : ''} />
            </button>

            <a
              href={storefrontHref}
              target="_blank"
              rel="noopener noreferrer"
              className="tactile inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 text-[12px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
            >
              <span>Live site</span>
              <ArrowSquareOut size={13} />
            </a>

            {authRequired && onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                title="Sign out of Admin"
                aria-label="Sign out of Admin"
                className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA]/75 hover:text-[#B84A39]"
              >
                <SignOut size={16} />
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[1360px] min-w-0 flex-1 flex-col gap-4 px-4 py-3.5 sm:px-6 lg:px-8 lg:py-4">
          <h1 className="sr-only">{meta.title}</h1>

          {section === 'dashboard' && (
            <StudioOverview data={data} onNavigate={navigateSection} onOpenInbox={openInbox} />
          )}

          {section === 'analytics' && (
            <StudioAnalytics
              data={data}
              onInspectPackage={inspectPackage}
              onOpenInbox={() => openInbox()}
            />
          )}

          {section === 'mail' && (
            <StudioMail
              onCompose={(draft) => setComposeDraft(draft)}
              onCountsChange={handleMailCountsChange}
              onOpenEnquiryByRef={openEnquiryByRef}
              reloadSignal={mailReloadSignal}
              realtimeLive={realtimeStatus === 'live'}
              initialThreadId={pendingMailThreadId}
              onClearInitialThread={clearPendingMailThread}
            />
          )}

          {section === 'inbox' && (
            <StudioEnquiries
              enquiries={data.enquiries}
              newsletter={data.newsletter}
              contact={data.contact}
              countries={data.countries}
              trips={data.allTrips}
              storefrontHref={storefrontHref}
              initialEnquiryId={pendingEnquiryId}
              initialTab={pendingInboxTab}
              onClearInitial={clearPendingInbox}
              onUpdated={handleEnquiryUpdated}
              onDeleted={handleEnquiryDeleted}
              onNewsletterUpdated={handleNewsletterUpdated}
              onNewsletterDeleted={handleNewsletterDeleted}
              onReplyInMail={(draft) => setComposeDraft(draft)}
            />
          )}

          {section === 'homepage' && (
            <StudioHomepage
              data={data}
              photoChoices={photoChoices}
              storefrontHref={storefrontHref}
              onHomeUpdated={handleHomeUpdated}
              onMediaCreated={handleMediaCreated}
            />
          )}

          {section === 'packages' && (
            <StudioPackages
              trips={data.allTrips}
              countries={data.countries}
              parks={data.parks}
              photoChoices={photoChoices}
              storefrontHref={storefrontHref}
              onCreated={handleTripCreated}
              onUpdated={handleTripUpdated}
              onDeleted={handleTripDeleted}
              onMediaCreated={handleMediaCreated}
              initialEditCode={pendingPackageCode}
              onClearInitialEdit={clearPendingPackage}
            />
          )}

          {section === 'parks' && (
            <StudioAtlasEditor
              parks={data.parks}
              countries={data.countries}
              trips={data.allTrips}
              photoChoices={photoChoices}
              storefrontHref={storefrontHref}
              onUpdated={handleDestinationUpdated}
              onCreated={handleParkCreated}
              onDeleted={handleParkDeleted}
              onCountryCreated={handleCountryCreated}
              onCountryDeleted={handleCountryDeleted}
              onMediaCreated={handleMediaCreated}
            />
          )}

          {section === 'hubs' && (
            <StudioHubs
              experiences={data.experiences}
              stays={data.stays}
              trips={data.allTrips}
              photoChoices={photoChoices}
              storefrontHref={storefrontHref}
              onInspectPackage={inspectPackage}
              onCreated={handleHubCreated}
              onUpdated={handleHubUpdated}
              onDeleted={handleHubDeleted}
              onMediaCreated={handleMediaCreated}
            />
          )}

          {section === 'media' && (
            <StudioMedia
              data={data}
              storefrontHref={storefrontHref}
              onInspectPackage={inspectPackage}
              onMediaCreated={handleMediaCreated}
              onMediaDeleted={handleMediaDeleted}
              onAddVideoToHero={handleAddVideoToHero}
            />
          )}

          {section === 'website' && (
            <StudioWebsiteContent
              data={data}
              photoChoices={photoChoices}
              storefrontHref={storefrontHref}
              initialTab={websiteTab}
              onTabChange={setWebsiteTab}
              onContactUpdated={handleContactUpdated}
              onReviewCreated={handleReviewCreated}
              onReviewUpdated={handleReviewUpdated}
              onReviewDeleted={handleReviewDeleted}
              onArticleCreated={handleArticleCreated}
              onArticleUpdated={handleArticleUpdated}
              onArticleDeleted={handleArticleDeleted}
              onFaqsUpdated={handleFaqsUpdated}
              onMediaCreated={handleMediaCreated}
            />
          )}

          {section === 'users' && <StudioUsers />}
        </main>
      </div>

      {composeDraft && (
        <StudioMailCompose
          draft={composeDraft}
          config={mailConfig}
          onClose={() => setComposeDraft(null)}
          onSent={(nextCounts) => {
            if (nextCounts) setMailCounts(nextCounts)
            else void fetchMailCounts()
            setMailReloadSignal((n) => n + 1)
          }}
          onDraftSaved={() => {
            void fetchMailCounts()
            setMailReloadSignal((n) => n + 1)
          }}
        />
      )}
    </div>
  )
}
