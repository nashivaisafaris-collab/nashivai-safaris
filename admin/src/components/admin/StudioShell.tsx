'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Database, ExternalLink, Moon, RefreshCw, Sun } from 'lucide-react'
import { AdminSidebar } from '@/components/admin/AdminSidebar'
import { NotificationsMenu } from '@/components/admin/NotificationsMenu'
import { PackageDetailSheet } from '@/components/admin/PackageDetailSheet'
import { StudioLogin } from '@/components/admin/StudioLogin'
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
import { storefrontUrl } from '@/lib/adminApi'
import type { AdminApiPayload, AdminSectionId, PackageStatus, Trip } from '@/types/admin'

const VALID_SECTIONS = new Set<AdminSectionId>(Object.keys(SECTION_META) as AdminSectionId[])

function sectionFromPath(pathname: string): AdminSectionId {
  const clean = pathname.replace(/^\/admin\/?/, '').replace(/^\//, '').split('/')[0]
  return VALID_SECTIONS.has(clean as AdminSectionId) ? (clean as AdminSectionId) : 'dashboard'
}

interface StudioContextValue {
  data: AdminApiPayload | null
  loading: boolean
  refreshing: boolean
  savingCode: string | null
  pendingEnquiryId: string | null
  clearPendingEnquiry: () => void
  reload: () => Promise<void>
  navigateSection: (section: AdminSectionId) => void
  openInbox: (enquiryId?: string) => void
  inspectTrip: (trip: Trip | string) => void
  changeStatus: (code: string, status: PackageStatus) => Promise<void>
}

const StudioContext = createContext<StudioContextValue | null>(null)

export function useStudio() {
  const ctx = useContext(StudioContext)
  if (!ctx) throw new Error('useStudio must be used inside StudioShell')
  return ctx
}

export function StudioShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/dashboard'
  const router = useRouter()
  const section = sectionFromPath(pathname)

  const [data, setData] = useState<AdminApiPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [inspectedTripId, setInspectedTripId] = useState<string | null>(null)
  const [pendingEnquiryId, setPendingEnquiryId] = useState<string | null>(null)
  const [savingCode, setSavingCode] = useState<string | null>(null)
  const [dark, setDark] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)
  const [authState, setAuthState] = useState<{
    authRequired: boolean
    authenticated: boolean
    passwordConfigured: boolean
  }>({ authRequired: false, authenticated: true, passwordConfigured: true })

  useEffect(() => {
    const saved = localStorage.getItem('nashivai-admin-theme') === 'dark'
    setDark(saved)
    document.documentElement.classList.toggle('dark', saved)
  }, [])

  const toggleDark = useCallback(() => {
    setDark((prev) => {
      const next = !prev
      document.documentElement.classList.toggle('dark', next)
      localStorage.setItem('nashivai-admin-theme', next ? 'dark' : 'light')
      return next
    })
  }, [])

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/data', { cache: 'no-store' })
      if (res.status === 401) {
        setData(null)
        setAuthState((prev) => ({ ...prev, authRequired: true, authenticated: false }))
        return
      }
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

  const checkAuthAndLoad = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/auth/status', { cache: 'no-store' })
      if (res.ok) {
        const status = (await res.json()) as {
          authRequired: boolean
          authenticated: boolean
          passwordConfigured: boolean
        }
        setAuthState(status)
        setAuthChecked(true)
        if (!status.authRequired || status.authenticated) {
          await loadData(false)
        } else {
          setLoading(false)
        }
        return
      }
    } catch {}
    setAuthChecked(true)
    await loadData(false)
  }, [loadData])

  useEffect(() => {
    checkAuthAndLoad()
  }, [checkAuthAndLoad])

  const handleSignOut = useCallback(async () => {
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST' })
    } catch {}
    setData(null)
    setAuthState((prev) => ({ ...prev, authenticated: false }))
  }, [])

  const meta = SECTION_META[section]
  useEffect(() => {
    document.title = `${meta.title} · Nashivai Studio`
  }, [meta.title])

  const navigateSection = useCallback(
    (next: AdminSectionId) => {
      router.push('/' + next)
    },
    [router],
  )

  const openInbox = useCallback(
    (enquiryId?: string) => {
      if (enquiryId) setPendingEnquiryId(enquiryId)
      router.push('/inbox')
    },
    [router],
  )

  const inspectTrip = useCallback((trip: Trip | string) => {
    setInspectedTripId(typeof trip === 'string' ? trip : trip.id)
  }, [])

  const changeStatus = useCallback(async (code: string, status: PackageStatus) => {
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

  const ctxValue = useMemo<StudioContextValue>(
    () => ({
      data,
      loading,
      refreshing,
      savingCode,
      pendingEnquiryId,
      clearPendingEnquiry: () => setPendingEnquiryId(null),
      reload: () => loadData(true),
      navigateSection,
      openInbox,
      inspectTrip,
      changeStatus,
    }),
    [data, loading, refreshing, savingCode, pendingEnquiryId, loadData, navigateSection, openInbox, inspectTrip, changeStatus],
  )

  if (!authChecked) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background">
        <Skeleton className="h-10 w-44 rounded-xl" />
      </div>
    )
  }

  if (authState.authRequired && !authState.authenticated) {
    return (
      <StudioLogin
        passwordConfigured={authState.passwordConfigured}
        onSuccess={() => {
          setAuthState((prev) => ({ ...prev, authenticated: true }))
          loadData(false)
        }}
      />
    )
  }

  return (
    <StudioContext.Provider value={ctxValue}>
      <TooltipProvider delayDuration={150}>
        <SidebarProvider>
          <AdminSidebar
            activeSection={section}
            packageCount={tripList.length}
            unreadCount={unreadCount}
            inboxCount={data ? data.enquiries.length + data.newsletter.length : 0}
            mediaCount={data ? Object.keys(data.photos).length : 0}
            showSignOut={authState.authRequired && authState.authenticated}
            onSignOut={handleSignOut}
          />

          <SidebarInset className="min-w-0 overflow-x-clip">
            <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur-md">
              <SidebarTrigger className="-ml-1" />
              <Separator orientation="vertical" className="mr-2 h-4" />

              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem className="hidden md:block">
                    <BreadcrumbLink asChild>
                      <Link href="/dashboard">Studio</Link>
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
                  onClick={toggleDark}
                  aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
                >
                  {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
                </Button>
                <Button variant="outline" size="sm" asChild className="studio-press h-8 text-xs">
                  <a href={storefrontUrl('/')} target="_blank" rel="noopener noreferrer">
                    Live site
                    <ExternalLink className="size-3.5" />
                  </a>
                </Button>
              </div>
            </header>

            <main
              key={section}
              className="studio-view-enter mx-auto flex w-full max-w-7xl min-w-0 flex-1 flex-col gap-6 p-4 md:p-6"
            >
              <div className="flex flex-col gap-1">
                <h1 className="text-2xl font-bold tracking-tight">{meta.title}</h1>
                <p className="text-sm text-muted-foreground">{meta.subtitle}</p>
              </div>

              {data && data.databaseConnected === false && (
                <Card className="border-amber-500/35 bg-amber-50/70 dark:bg-amber-950/25">
                  <CardContent className="flex items-start gap-3 py-3.5 text-sm text-amber-950 dark:text-amber-200">
                    <Database className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-400" />
                    <p className="leading-snug">
                      <strong>Read-only preview mode:</strong> Connect a PostgreSQL database (<code className="rounded bg-amber-900/10 px-1 py-0.5 text-xs">DATABASE_URL</code>) in Vercel Storage and run <code className="rounded bg-amber-900/10 px-1 py-0.5 text-xs">node server/migrate.mjs</code> to save edits and receive live enquiries.
                    </p>
                  </CardContent>
                </Card>
              )}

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
                children
              )}
            </main>

            <PackageDetailSheet
              trip={inspectedTrip}
              open={Boolean(inspectedTrip)}
              onOpenChange={(open) => !open && setInspectedTripId(null)}
              onStatusChange={changeStatus}
              savingCode={savingCode}
              photos={data?.photos || {}}
              onSaved={() => loadData(true)}
            />
          </SidebarInset>
        </SidebarProvider>
      </TooltipProvider>
    </StudioContext.Provider>
  )
}
