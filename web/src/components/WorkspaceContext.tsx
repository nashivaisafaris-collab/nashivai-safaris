'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  LANGUAGE_STORAGE_KEY,
  LANGUAGES,
  loadAndApplyLanguage,
  reapplyLanguage,
} from '@/lib/i18n'
import type { CataloguePayload, Destination, Trip } from '@/lib/types'
import { useToast } from './ToastProvider'

const SAVED_KEY = 'nashivai:saved-journeys:v1'
const COMPARE_KEY = 'nashivai:compare-journeys:v1'
const PLANNED_PARKS_KEY = 'nashivai:planned-parks:v1'

interface WorkspaceContextValue {
  catalogue: CataloguePayload
  savedIds: string[]
  compareIds: string[]
  savedTrips: Trip[]
  compareTrips: Trip[]
  effectiveCompareTrips: Trip[]
  isSaved: (id: string) => boolean
  isCompared: (id: string) => boolean
  toggleSaved: (trip: Trip) => void
  toggleCompare: (trip: Trip) => void
  clearSaved: () => void
  clearCompare: () => void
  compareDockDismissed: boolean
  dismissCompareDock: () => void
  plannedParkIds: string[]
  plannedParks: Destination[]
  isParkPlanned: (id: string) => boolean
  togglePlannedPark: (park: Destination) => boolean
  clearPlannedParks: () => void
  language: string
  languageLoading: boolean
  setLanguage: (code: string) => Promise<void>
  quickPeekTrip: Trip | null
  openQuickPeek: (id: string) => void
  closeQuickPeek: () => void
  searchOpen: boolean
  setSearchOpen: (open: boolean) => void
  menuOpen: boolean
  setMenuOpen: (open: boolean) => void
  shortlistOpen: boolean
  setShortlistOpen: (open: boolean) => void
  compareOpen: boolean
  setCompareOpen: (open: boolean) => void
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export function WorkspaceProvider({
  catalogue,
  children,
}: {
  catalogue: CataloguePayload
  children: React.ReactNode
}) {
  const { toast } = useToast()
  const [savedIds, setSavedIds] = useState<string[]>([])
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [plannedParkIds, setPlannedParkIds] = useState<string[]>([])
  const [compareDockDismissed, setCompareDockDismissed] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [language, setLanguageState] = useState<string>('en')
  const [languageLoading, setLanguageLoading] = useState(false)
  const [quickPeekId, setQuickPeekId] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [shortlistOpen, setShortlistOpen] = useState(false)
  const [compareOpen, setCompareOpen] = useState(false)

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]')
      const c = JSON.parse(localStorage.getItem(COMPARE_KEY) || '[]')
      const p = JSON.parse(localStorage.getItem(PLANNED_PARKS_KEY) || '[]')
      if (Array.isArray(s)) setSavedIds(s.filter((x): x is string => typeof x === 'string'))
      if (Array.isArray(c)) setCompareIds(c.filter((x): x is string => typeof x === 'string').slice(0, 3))
      if (Array.isArray(p)) setPlannedParkIds(p.filter((x): x is string => typeof x === 'string'))
      const storedLang = localStorage.getItem(LANGUAGE_STORAGE_KEY)
      if (storedLang && LANGUAGES.some((l) => l.code === storedLang) && storedLang !== 'en') {
        setLanguageState(storedLang)
        loadAndApplyLanguage(storedLang).catch(() => {})
      }
    } catch {
      // Ignore corrupted localStorage
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(savedIds))
    } catch {
      // Ignore quota errors
    }
  }, [savedIds, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(COMPARE_KEY, JSON.stringify(compareIds))
    } catch {
      // Ignore quota errors
    }
  }, [compareIds, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(PLANNED_PARKS_KEY, JSON.stringify(plannedParkIds))
    } catch {
      // Ignore quota errors
    }
  }, [plannedParkIds, hydrated])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
        return
      }
      if (e.key === 'Escape') {
        setSearchOpen(false)
        setMenuOpen(false)
        setShortlistOpen(false)
        setCompareOpen(false)
        setQuickPeekId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const setLanguage = useCallback(
    async (code: string) => {
      const target = LANGUAGES.find((l) => l.code === code)
      if (!target) return
      setLanguageLoading(true)
      try {
        const ok = await loadAndApplyLanguage(target.code)
        if (!ok) {
          toast({ title: 'Could not load language', tone: 'error' })
          return
        }
        setLanguageState(target.code)
        try {
          localStorage.setItem(LANGUAGE_STORAGE_KEY, target.code)
        } catch {
          // Ignore storage restrictions
        }
        toast({ title: `Language set to ${target.label}`, tone: 'info', durationMs: 2200 })
      } catch {
        toast({ title: 'Could not load language', tone: 'error' })
      } finally {
        setLanguageLoading(false)
      }
    },
    [toast],
  )

  // Re-apply translation cleanly whenever drawers/modals toggle
  useEffect(() => {
    if (language === 'en') return
    const t = window.setTimeout(() => reapplyLanguage(), 60)
    return () => window.clearTimeout(t)
  }, [language, menuOpen, shortlistOpen, compareOpen, searchOpen, quickPeekId])

  const tripById = useMemo(() => {
    const m = new Map<string, Trip>()
    catalogue.trips.forEach((t) => m.set(t.id.toUpperCase(), t))
    return m
  }, [catalogue.trips])

  const parkById = useMemo(() => {
    const m = new Map<string, Destination>()
    catalogue.parks.forEach((p) => m.set(p.id, p))
    return m
  }, [catalogue.parks])

  const savedTrips = useMemo(
    () => savedIds.map((id) => tripById.get(id.toUpperCase())).filter((t): t is Trip => Boolean(t)),
    [savedIds, tripById],
  )

  const compareTrips = useMemo(
    () => compareIds.map((id) => tripById.get(id.toUpperCase())).filter((t): t is Trip => Boolean(t)),
    [compareIds, tripById],
  )

  const effectiveCompareTrips = useMemo(() => {
    if (compareTrips.length >= 2) return compareTrips.slice(0, 3)
    if (savedTrips.length >= 2) return savedTrips.slice(0, 3)
    return compareTrips
  }, [compareTrips, savedTrips])

  const plannedParks = useMemo(
    () => plannedParkIds.map((id) => parkById.get(id)).filter((p): p is Destination => Boolean(p)),
    [plannedParkIds, parkById],
  )

  const quickPeekTrip = useMemo(() => {
    if (!quickPeekId) return null
    return tripById.get(quickPeekId.toUpperCase()) || null
  }, [quickPeekId, tripById])

  const isSaved = useCallback((id: string) => savedIds.includes(id), [savedIds])
  const isCompared = useCallback((id: string) => compareIds.includes(id), [compareIds])
  const isParkPlanned = useCallback((id: string) => plannedParkIds.includes(id), [plannedParkIds])

  const toggleSaved = useCallback(
    (trip: Trip) => {
      setSavedIds((prev) => {
        if (prev.includes(trip.id)) {
          toast({ title: 'Removed from saved safaris', description: trip.title, tone: 'info' })
          return prev.filter((x) => x !== trip.id)
        }
        setCompareDockDismissed(false)
        toast({ title: 'Saved to your shortlist', description: trip.title, tone: 'success' })
        return [trip.id, ...prev]
      })
    },
    [toast],
  )

  const toggleCompare = useCallback(
    (trip: Trip) => {
      setCompareIds((prev) => {
        if (prev.includes(trip.id)) {
          toast({ title: 'Removed from comparison', description: trip.title, tone: 'info' })
          return prev.filter((x) => x !== trip.id)
        }
        if (prev.length >= 3) {
          toast({
            title: 'Compare up to three safaris',
            description: 'Remove one safari before adding another.',
            tone: 'warning',
          })
          return prev
        }
        setCompareDockDismissed(false)
        toast({
          title: 'Added to comparison',
          description: `${prev.length + 1} of 3 safaris selected`,
          tone: 'success',
        })
        return [...prev, trip.id]
      })
    },
    [toast],
  )

  const togglePlannedPark = useCallback(
    (park: Destination) => {
      let added = false
      setPlannedParkIds((prev) => {
        if (prev.includes(park.id)) {
          added = false
          toast({ title: `Removed ${park.name} from trip plan`, tone: 'info' })
          return prev.filter((x) => x !== park.id)
        }
        added = true
        toast({
          title: `Added ${park.name} to your trip`,
          description: 'Continue exploring or open Plan to build your route.',
          tone: 'success',
        })
        return [...prev, park.id]
      })
      return added
    },
    [toast],
  )

  const clearPlannedParks = useCallback(() => {
    setPlannedParkIds([])
  }, [])

  const clearSaved = useCallback(() => {
    setSavedIds([])
    toast({ title: 'Saved safaris cleared', tone: 'info' })
  }, [toast])

  const clearCompare = useCallback(() => {
    setCompareIds([])
    setCompareOpen(false)
    setCompareDockDismissed(true)
    toast({ title: 'Comparison cleared', tone: 'info' })
  }, [toast])

  const dismissCompareDock = useCallback(() => {
    setCompareDockDismissed(true)
    toast({ title: 'Compare bar cleared', description: 'Your saved safaris remain in your shortlist.', tone: 'info' })
  }, [toast])

  const openQuickPeek = useCallback((id: string) => {
    setQuickPeekId(id.toUpperCase())
  }, [])

  const closeQuickPeek = useCallback(() => {
    setQuickPeekId(null)
  }, [])

  return (
    <WorkspaceContext.Provider
      value={{
        catalogue,
        savedIds,
        compareIds,
        savedTrips,
        compareTrips,
        effectiveCompareTrips,
        isSaved,
        isCompared,
        toggleSaved,
        toggleCompare,
        clearSaved,
        clearCompare,
        compareDockDismissed,
        dismissCompareDock,
        plannedParkIds,
        plannedParks,
        isParkPlanned,
        togglePlannedPark,
        clearPlannedParks,
        language,
        languageLoading,
        setLanguage,
        quickPeekTrip,
        openQuickPeek,
        closeQuickPeek,
        searchOpen,
        setSearchOpen,
        menuOpen,
        setMenuOpen,
        shortlistOpen,
        setShortlistOpen,
        compareOpen,
        setCompareOpen,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  )
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider')
  return ctx
}
