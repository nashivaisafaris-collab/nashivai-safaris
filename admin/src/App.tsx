import { useCallback, useEffect, useMemo, useState } from 'react'
import { ExternalLink, Moon, RefreshCw, Sun } from 'lucide-react'
import { AdminSidebar } from '@/components/admin/AdminSidebar'
import { GuidesView } from '@/components/admin/GuidesView'
import { HubsView } from '@/components/admin/HubsView'
import { InboxView } from '@/components/admin/InboxView'
import { MediaView } from '@/components/admin/MediaView'
import { NotificationsMenu } from '@/components/admin/NotificationsMenu'
import { OverviewView } from '@/components/admin/OverviewView'
import { PackageDetailSheet } from '@/components/admin/PackageDetailSheet'
import { PackagesView } from '@/components/admin/PackagesView'
import { WebsiteView } from '@/components/admin/WebsiteView'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { Skeleton } from '@/components/ui/skeleton'
import { TooltipProvider } from '@/components/ui/tooltip'
import { SECTION_META } from '@/data/studioData'
import type { AdminApiPayload, AdminSectionId, PackageStatus, Trip } from '@/types/admin'

const VALID_SECTIONS = new Set<AdminSectionId>(Object.keys(SECTION_META) as AdminSectionId[])

const LEGACY_REDIRECT: Record<string, AdminSectionId> = {
  itineraries: 'packages',
  lodging: 'hubs',
  activities: 'hubs',
  feedback: 'website',
  files: 'website',
  translations: 'website',
  seo: 'website',
}

function sectionFromPath(pathname: string): AdminSectionId {
  const clean = pathname.replace(/^\/admin\/?/, '').split('/')[0]
  if (LEGACY_REDIRECT[clean]) return LEGACY_REDIRECT[clean]
  return VALID_SECTIONS.has(clean as AdminSectionId) ? (clean as AdminSectionId) : 'dashboard'
}

export default function App() {
  const [section, setSection] = useState<AdminSectionId>(() => sectionFromPath(window.location.pathname))
  const [data, setData] = useState<AdminApiPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [inspectedTripId, setInspectedTripId] = useState<string | null>(null)
  const [pendingEnquiryId, setPendingEnquiryId] = useState<string | null>(null)
  const [savingCode, setSavingCode] = useState<string | null>(null)
  const [dark, setDark] = useState(() => localStorage.getItem('nashivai-admin-theme') === 'dark')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('nashivai-admin-theme', dark ? 'dark' : 'light')
  }, [dark])

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/data', { cache: 'no-store' })
      if (!res.ok) throw new Error('HTTP ' + res.status)
      const payload = (await res.json()) as AdminApiPayload
      setData(payload)
    } catch {
      setError('Unable to load Studio data. Check your connection and try again.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadData(false)
  }, [loadData])

  useEffect(() => {
    const onPop = () => setSection(sectionFromPath(window.location.pathname))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    const meta = SECTION_META[section]
    document.title = `${meta.title} · Nashivai Studio`
  }, [section])

  const navigateSection = useCallback((next: AdminSectionId) => {
    setSection(next)
    const targetPath = '/admin/' + next
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath)
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  const openInbox = useCallback(
    (enquiryId?: string) => {
      if (enquiryId) setPendingEnquiryId(enquiryId)
      navigateSection('inbox')
    },
    [navigateSection],
  )

  const handleStatusChange = useCallback(async (code: string, status: PackageStatus) => {
    setSavingCode(code)
    try {
      const res = await fetch(`/api/admin/packages/${encodeURIComponent(code)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) throw new Error('Failed to update status')
      setData((prev) => {
        if (!prev || !prev.trips[code]) return prev
        return {
          ...prev,
          trips: {
            ...prev.trips,
            [code]: { ...prev.trips[code], status },
          },
        }
      })
    } catch {
      setError(`Could not update visibility for ${code}. Please try again.`)
    } finally {
      setSavingCode(null)
    }
  }, [])

  const tripList = useMemo(() => (data ? Object.values(data.trips) : []), [data])
  const unreadCount = useMemo(() => {
    if (!data) return 0
    return data.enquiries.filter((e) => !e.isRead).length + data.newsletter.filter((n) => !n.isRead).length
  }, [data])
  const inspectedTrip: Trip | null = inspectedTripId && data ? data.trips[inspectedTripId] || null : null
  const meta = SECTION_META[section]

  return (
    <TooltipProvider delayDuration={150}>
      <SidebarProvider>
        <AdminSidebar
          activeSection={section}
          onSelectSection={navigateSection}
          packageCount={tripList.length}
          unreadCount={unreadCount}
          inboxCount={data ? data.enquiries.length + data.newsletter.length : 0}
          mediaCount={data ? Object.keys(data.photos).length : 0}
        />

        <SidebarInset className="min-w-0 overflow-x-clip">
          <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur-md">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />

            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink
                    href="/admin/dashboard"
                    onClick={(e) => {
                      e.preventDefault()
                      navigateSection('dashboard')
                    }}
                  >
                    Studio
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem className="hidden sm:block">
                  <span className="text-muted-foreground">{meta.group}</span>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden sm:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>{meta.title}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>

            <div className="ml-auto flex items-center gap-1.5">
              {data && (
                <NotificationsMenu
                  enquiries={data.enquiries}
                  newsletter={data.newsletter}
                  onOpenInbox={openInbox}
                  onMarkedRead={() => loadData(true)}
                />
              )}
              <Button
                variant="ghost"
                size="icon"
                className="studio-press size-8"
                onClick={() => loadData(true)}
                disabled={refreshing}
                aria-label="Refresh workspace data"
              >
                <RefreshCw className={`size-4 ${refreshing ? 'animate-spin' : ''}`} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="studio-press size-8"
                onClick={() => setDark((d) => !d)}
                aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
              >
                {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </Button>
              <Button variant="outline" size="sm" asChild className="studio-press h-8 text-xs">
                <a href="/">
                  Live site
                  <ExternalLink className="size-3.5" />
                </a>
              </Button>
            </div>
          </header>

          <main key={section} className="studio-view-enter mx-auto flex w-full max-w-7xl min-w-0 flex-1 flex-col gap-6 p-4 md:p-6">
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-bold tracking-tight">{meta.title}</h1>
              <p className="text-sm text-muted-foreground">{meta.subtitle}</p>
            </div>

            {error && (
              <Card className="border-destructive/40 bg-destructive/5">
                <CardContent className="flex items-center justify-between gap-4 py-4">
                  <p className="text-sm text-destructive">{error}</p>
                  <Button variant="outline" size="sm" onClick={() => loadData(true)}>
                    Retry
                  </Button>
                </CardContent>
              </Card>
            )}

            {loading || !data ? (
              <div className="space-y-4" aria-busy="true" aria-label="Loading workspace">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-28 rounded-xl" />
                  ))}
                </div>
                <Skeleton className="h-80 rounded-xl" />
              </div>
            ) : (
              <>
                {section === 'dashboard' && (
                  <OverviewView
                    data={data}
                    onNavigate={navigateSection}
                    onOpenInbox={openInbox}
                    onInspectTrip={(t) => setInspectedTripId(t.id)}
                  />
                )}
                {section === 'inbox' && (
                  <InboxView
                    enquiries={data.enquiries}
                    newsletter={data.newsletter}
                    initialEnquiryId={pendingEnquiryId}
                    onClearInitial={() => setPendingEnquiryId(null)}
                    onChanged={() => loadData(true)}
                  />
                )}
                {section === 'packages' && (
                  <PackagesView
                    trips={tripList}
                    photos={data.photos}
                    onInspectTrip={(t) => setInspectedTripId(t.id)}
                    onStatusChange={handleStatusChange}
                    onCreated={async (code) => {
                      await loadData(true)
                      setInspectedTripId(code)
                    }}
                    savingCode={savingCode}
                  />
                )}
                {section === 'parks' && (
                  <GuidesView
                    data={data}
                    onSaved={() => loadData(true)}
                    onInspectTrip={(t) => setInspectedTripId(t.id)}
                  />
                )}
                {section === 'hubs' && (
                  <HubsView
                    data={data}
                    onSaved={() => loadData(true)}
                    onInspectTrip={(t) => setInspectedTripId(t.id)}
                  />
                )}
                {section === 'media' && (
                  <MediaView
                    photos={data.photos}
                    uploadedPhotoIds={data.uploadedPhotoIds}
                    onSaved={() => loadData(true)}
                  />
                )}
                {section === 'website' && <WebsiteView data={data} onSaved={() => loadData(true)} />}
              </>
            )}
          </main>

          <PackageDetailSheet
            trip={inspectedTrip}
            open={Boolean(inspectedTrip)}
            onOpenChange={(open) => !open && setInspectedTripId(null)}
            onStatusChange={handleStatusChange}
            savingCode={savingCode}
            photos={data?.photos || {}}
            onSaved={() => loadData(true)}
          />
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
