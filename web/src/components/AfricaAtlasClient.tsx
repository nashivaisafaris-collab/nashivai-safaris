'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  ArrowCounterClockwise,
  ArrowRight,
  ArrowUpRight,
  Check,
  Crosshair,
  Eye,
  ListBullets,
  MagnifyingGlass,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  MapPin,
  MapTrifold,
  Plus,
  X,
} from '@phosphor-icons/react'
import {
  computeCountryViewBox,
  formatCoords,
  loadAfricaMap,
  projectPoint,
  smCentre,
  smCluster,
  smOverlaps,
  smPlaceBox,
  smZoomPath,
  type AfricaMapData,
  type ScreenBox,
} from '@/lib/africaMap'
import {
  getCountryFlagSrc,
  getCountryIso,
  getCountryName,
  sortCountriesByPriority,
} from '@/lib/africanCountries'
import { assetPath, formatDaysLabel, formatUsd } from '@/lib/format'
import type { Destination, Trip } from '@/lib/types'
import { AfricaIcon } from './AfricaIcon'
import { useWorkspace } from './WorkspaceContext'

interface CameraState {
  cx: number
  cy: number
  k: number
}

interface ProjectedPark {
  park: Destination
  x: number
  y: number
}

interface ScreenPin {
  park: Destination
  x: number
  y: number
  wx: number
  wy: number
  weight: number
}

interface ClusterRenderItem {
  key: string
  x: number
  y: number
  size: number
  hasPlanned: boolean
  members: ScreenPin[]
}

interface SingleRenderItem {
  park: Destination
  x: number
  y: number
  selected: boolean
  hovered: boolean
  planned: boolean
  labelSide: '' | 'right' | 'left' | 'top'
}

interface LabelRenderItem {
  key: string
  text: string
  x: number
  y: number
  active: boolean
  kind: 'ocean' | 'country'
}

const FALLBACK_BOX: ScreenBox = [-1950, -1350, 7200, 9450]
const DRAG_THRESHOLD_PX = 5

function boxOf(points: { x: number; y: number }[]): ScreenBox {
  if (points.length === 0) return FALLBACK_BOX
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const p of points) {
    if (p.x < minX) minX = p.x
    if (p.x > maxX) maxX = p.x
    if (p.y < minY) minY = p.y
    if (p.y > maxY) maxY = p.y
  }
  const margin = 280
  return [
    minX - margin,
    minY - margin,
    Math.max(maxX - minX, 320) + margin * 2,
    Math.max(maxY - minY, 320) + margin * 2,
  ]
}

function fitK(box: ScreenBox, W: number, H: number, pad = 44): number {
  const safeW = Math.max(1, W)
  const safeH = Math.max(1, H)
  const p = Math.min(pad, safeW / 4, safeH / 4)
  return Math.min(
    (safeW - p * 2) / Math.max(box[2], 1),
    (safeH - p * 2) / Math.max(box[3], 1),
  )
}

interface AfricaAtlasClientProps {
  countries?: Destination[]
  parks: Destination[]
  trips: Trip[]
}

export function AfricaAtlasClient({ countries, parks, trips }: AfricaAtlasClientProps) {
  const searchParams = useSearchParams()
  const {
    catalogue,
    openQuickPeek,
    plannedParkIds,
    plannedParks,
    isParkPlanned,
    togglePlannedPark,
  } = useWorkspace()

  const orderedCountries = useMemo(
    () => sortCountriesByPriority(countries ?? catalogue.countries),
    [countries, catalogue.countries],
  )
  const countryById = useMemo(
    () => new Map(orderedCountries.map((c) => [c.id, c])),
    [orderedCountries],
  )
  const activeIsoSet = useMemo(() => {
    const set = new Set<string>()
    for (const c of orderedCountries) {
      const iso = getCountryIso(c.id)
      if (iso) set.add(iso)
    }
    return set
  }, [orderedCountries])
  const isoToCountry = useMemo(() => {
    const map: Record<string, string> = {}
    for (const c of orderedCountries) {
      const iso = getCountryIso(c.id)
      if (iso) map[iso] = c.id
    }
    return map
  }, [orderedCountries])

  const initialParkParam = searchParams.get('park') || searchParams.get('place') || ''
  const initialCountryParam = searchParams.get('country') || ''

  const [mapData, setMapData] = useState<AfricaMapData | null>(null)
  const [mapError, setMapError] = useState('')
  const [countryFilter, setCountryFilter] = useState<string>(
    initialCountryParam && countryById.has(initialCountryParam) ? initialCountryParam : 'all',
  )
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialParkParam && parks.some((p) => p.id === initialParkParam)) return initialParkParam
    return ''
  })
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [mobileView, setMobileView] = useState<'map' | 'list'>('map')
  const [isMobile, setIsMobile] = useState(false)
  const [stageSize, setStageSize] = useState<{ W: number; H: number }>({ W: 0, H: 0 })
  const [camera, setCamera] = useState<CameraState>({ cx: 1650, cy: 2350, k: 0.08 })

  const stageRef = useRef<HTMLDivElement | null>(null)
  const mobileCardRef = useRef<HTMLDivElement | null>(null)
  const desktopListRef = useRef<HTMLUListElement | null>(null)
  const desktopItemRefs = useRef<Map<string, HTMLButtonElement>>(new Map())

  const stageSizeRef = useRef<{ W: number; H: number }>({ W: 0, H: 0 })
  const isMobileRef = useRef(false)
  const camRef = useRef<CameraState>({ cx: 1650, cy: 2350, k: 0.08 })
  const animFrameRef = useRef<number | null>(null)
  const pointersRef = useRef<Map<number, [number, number]>>(new Map())
  const dragStateRef = useRef<{ moved: number; pinch: number }>({ moved: 0, pinch: 0 })
  const suppressClickUntilRef = useRef<number>(0)
  const lastRouteKeyRef = useRef<string | null>(null)

  // Track responsive mobile (< lg / 1024px) breakpoint
  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(max-width: 1023px)')
    const sync = () => {
      isMobileRef.current = mq.matches
      setIsMobile(mq.matches)
    }
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  // Load vector cartography once
  useEffect(() => {
    let mounted = true
    loadAfricaMap()
      .then((d) => {
        if (mounted) setMapData(d)
      })
      .catch(() => {
        if (mounted) setMapError('Unable to load safari map cartography.')
      })
    return () => {
      mounted = false
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [])

  // Measure actual rendered stage container dimensions for 1:1 SVG-to-HTML alignment
  useEffect(() => {
    const el = stageRef.current
    if (!el) return

    const update = () => {
      const rect = el.getBoundingClientRect()
      const W = Math.round(rect.width)
      const H = Math.round(rect.height)
      if (W < 10 || H < 10) return
      if (stageSizeRef.current.W === W && stageSizeRef.current.H === H) return
      stageSizeRef.current = { W, H }
      setStageSize({ W, H })
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [mobileView])

  const projectedParks = useMemo<ProjectedPark[]>(() => {
    if (!mapData) return []
    return parks
      .filter((p) => typeof p.lat === 'number' && typeof p.lng === 'number')
      .map((park) => {
        const [x, y] = projectPoint(mapData, park.lat!, park.lng!)
        return { park, x, y }
      })
  }, [mapData, parks])

  const parkPointMap = useMemo(
    () => new Map(projectedParks.map((item) => [item.park.id, item])),
    [projectedParks],
  )

  const allParksBox = useMemo<ScreenBox>(() => boxOf(projectedParks), [projectedParks])

  const tripById = useMemo(() => {
    const map = new Map<string, Trip>()
    for (const t of trips) {
      map.set(t.id.toUpperCase(), t)
    }
    return map
  }, [trips])

  const parkDirectTripCount = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of parks) {
      let n = 0
      for (const code of p.linkedTrips) {
        if (tripById.has(code.toUpperCase())) n++
      }
      counts.set(p.id, n)
    }
    return counts
  }, [parks, tripById])

  const countryCountMap = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const p of parks) {
      counts[p.country] = (counts[p.country] || 0) + 1
    }
    return counts
  }, [parks])

  const filteredParks = useMemo(() => {
    const q = search.trim().toLowerCase()
    return parks.filter((p) => {
      if (countryFilter !== 'all' && p.country !== countryFilter) return false
      if (q) {
        const hay =
          `${p.name} ${p.region} ${p.country} ${getCountryName(p.country)} ${p.summary}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [parks, countryFilter, search])

  const filteredIdSet = useMemo(
    () => new Set(filteredParks.map((p) => p.id)),
    [filteredParks],
  )

  const visibleProjectedParks = useMemo(() => {
    return projectedParks.filter(
      (item) => filteredIdSet.has(item.park.id) || item.park.id === selectedId,
    )
  }, [projectedParks, filteredIdSet, selectedId])

  const selectedPark = useMemo(() => {
    if (!selectedId) return null
    return parks.find((p) => p.id === selectedId) || null
  }, [parks, selectedId])

  const directTrips = useMemo(() => {
    if (!selectedPark) return []
    return selectedPark.linkedTrips
      .map((code) => tripById.get(code.toUpperCase()))
      .filter((t): t is Trip => Boolean(t))
  }, [selectedPark, tripById])

  const linkedTrips = useMemo(() => {
    if (!selectedPark) return []
    if (directTrips.length > 0) return directTrips
    return trips.filter((t) => t.country === selectedPark.country).slice(0, 3)
  }, [selectedPark, directTrips, trips])

  const plannedSet = useMemo(() => new Set(plannedParkIds), [plannedParkIds])

  const getZoomBounds = useCallback(
    (W: number, H: number) => {
      const pad = isMobileRef.current ? 34 : 46
      const k0 = fitK(allParksBox, W, H, pad)
      const kFull = mapData ? fitK(mapData.view, W, H, 28) : k0 * 0.6
      const kMin = Math.min(kFull * 0.82, k0 * 0.55)
      const kMax = Math.max(k0 * 120, isMobileRef.current ? 11.5 : 10)
      return { k0, kMin, kMax }
    },
    [allParksBox, mapData],
  )

  const constrainCenter = useCallback(
    (cx: number, cy: number): { cx: number; cy: number } => {
      const R = mapData?.projection.R ?? 10000
      const limit = R * 0.9
      const d = Math.hypot(cx, cy)
      if (d > limit) {
        return { cx: (cx * limit) / d, cy: (cy * limit) / d }
      }
      return { cx, cy }
    },
    [mapData],
  )

  const cancelAnim = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = null
    }
  }, [])

  const setCameraImmediate = useCallback(
    (next: CameraState) => {
      const { W, H } = stageSizeRef.current
      const constrained = constrainCenter(next.cx, next.cy)
      let k = next.k
      if (W >= 10 && H >= 10) {
        const { kMin, kMax } = getZoomBounds(W, H)
        k = Math.min(kMax, Math.max(kMin, k))
      }
      const clamped: CameraState = { cx: constrained.cx, cy: constrained.cy, k }
      camRef.current = clamped
      setCamera(clamped)
    },
    [constrainCenter, getZoomBounds],
  )

  const flyTo = useCallback(
    (
      x: number,
      y: number,
      targetKRaw: number,
      opts?: { instant?: boolean; offsetY?: number },
    ) => {
      cancelAnim()
      const { W, H } = stageSizeRef.current
      if (W < 10 || H < 10) return

      const { kMin, kMax } = getZoomBounds(W, H)
      const k = Math.min(kMax, Math.max(kMin, targetKRaw))
      const oy = opts?.offsetY ?? 0
      const targetCenter = constrainCenter(x, y - oy / k)

      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches

      if (opts?.instant || reduced) {
        setCameraImmediate({ cx: targetCenter.cx, cy: targetCenter.cy, k })
        return
      }

      const start = camRef.current
      const path = smZoomPath(
        [start.cx, start.cy, W / Math.max(1e-6, start.k)],
        [targetCenter.cx, targetCenter.cy, W / Math.max(1e-6, k)],
      )
      const duration = isMobileRef.current
        ? Math.min(540, path.duration)
        : Math.min(1150, path.duration)
      const startTime = performance.now()

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration)
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
        const [cx, cy, viewW] = path(eased)
        const nextK = Math.min(kMax, Math.max(kMin, W / Math.max(1e-3, viewW)))
        const nextCam = constrainCenter(cx, cy)
        const frameCam: CameraState = { cx: nextCam.cx, cy: nextCam.cy, k: nextK }
        camRef.current = frameCam
        setCamera(frameCam)

        if (t < 1) {
          animFrameRef.current = requestAnimationFrame(step)
        } else {
          animFrameRef.current = null
        }
      }

      animFrameRef.current = requestAnimationFrame(step)
    },
    [cancelAnim, constrainCenter, getZoomBounds, setCameraImmediate],
  )

  const zoomAt = useCallback(
    (mx: number, my: number, factor: number) => {
      const { W, H } = stageSizeRef.current
      if (W < 10 || H < 10) return
      const { kMin, kMax } = getZoomBounds(W, H)
      const cur = camRef.current
      const k1 = Math.min(kMax, Math.max(kMin, cur.k * factor))
      const wx = cur.cx + (mx - W / 2) / cur.k
      const wy = cur.cy + (my - H / 2) / cur.k
      const nextCx = wx - (mx - W / 2) / k1
      const nextCy = wy - (my - H / 2) / k1
      setCameraImmediate({ cx: nextCx, cy: nextCy, k: k1 })
    },
    [getZoomBounds, setCameraImmediate],
  )

  const getMobileFocusOffsetY = useCallback(() => {
    if (!isMobileRef.current) return 0
    const { H } = stageSizeRef.current
    const measured = mobileCardRef.current?.offsetHeight || 0
    const cardH = measured > 60 ? measured : Math.min(220, Math.round(H * 0.44))
    return -(cardH + 14) / 2
  }, [])

  const focusPark = useCallback(
    (park: Destination, opts?: { instant?: boolean }) => {
      setSelectedId(park.id)
      setMobileView('map')

      if (countryFilter !== 'all' && park.country !== countryFilter) {
        setCountryFilter('all')
      }

      const pt = parkPointMap.get(park.id)
      const { W, H } = stageSizeRef.current
      if (!pt || W < 10 || H < 10) return

      const { k0, kMax } = getZoomBounds(W, H)
      let nearest = Infinity
      for (const other of projectedParks) {
        if (other.park.id === park.id) continue
        if (countryFilter !== 'all' && other.park.country !== countryFilter) continue
        const d = Math.hypot(other.x - pt.x, other.y - pt.y)
        if (d > 0 && d < nearest) nearest = d
      }

      const sepPx = isMobileRef.current ? 56 : 46
      const desiredK = Math.max(
        k0 * 4.2,
        Math.min(
          kMax,
          nearest < Infinity ? sepPx / Math.max(nearest, 4) : k0 * 6,
        ),
      )

      flyTo(pt.x, pt.y, desiredK, {
        instant: opts?.instant,
        offsetY: getMobileFocusOffsetY(),
      })
    },
    [countryFilter, flyTo, getMobileFocusOffsetY, getZoomBounds, parkPointMap, projectedParks],
  )

  const deselectPark = useCallback(() => {
    setSelectedId('')
  }, [])

  const selectCountry = useCallback(
    (cid: string, opts?: { instant?: boolean; keepSelected?: boolean }) => {
      setCountryFilter(cid)
      if (!opts?.keepSelected) setSelectedId('')
      if (!mapData) return
      const { W, H } = stageSizeRef.current
      if (W < 10 || H < 10) return

      if (cid === 'all') {
        const pad = isMobileRef.current ? 34 : 46
        flyTo(
          allParksBox[0] + allParksBox[2] / 2,
          allParksBox[1] + allParksBox[3] / 2,
          fitK(allParksBox, W, H, pad),
          { instant: opts?.instant },
        )
        return
      }

      const countryPoints = projectedParks.filter((item) => item.park.country === cid)
      if (countryPoints.length === 0) {
        const iso = getCountryIso(cid)
        const vb = iso ? computeCountryViewBox(mapData, iso) : null
        if (!vb) return
        const pad = isMobileRef.current ? 44 : 64
        const box: ScreenBox = [vb.cx - vb.width / 2, vb.cy - vb.width / 2, vb.width, vb.width]
        flyTo(vb.cx, vb.cy, fitK(box, W, H, pad), {
          instant: opts?.instant,
        })
        return
      }
      const box = boxOf(countryPoints)
      const pad = isMobileRef.current ? 54 : 74
      flyTo(box[0] + box[2] / 2, box[1] + box[3] / 2, fitK(box, W, H, pad), {
        instant: opts?.instant,
      })
    },
    [allParksBox, flyTo, mapData, projectedParks],
  )

  const resetCamera = useCallback(() => {
    setCountryFilter('all')
    setSelectedId('')
    setSearch('')
    setMobileView('map')
    const { W, H } = stageSizeRef.current
    if (W < 10 || H < 10) return
    const pad = isMobileRef.current ? 34 : 46
    flyTo(
      allParksBox[0] + allParksBox[2] / 2,
      allParksBox[1] + allParksBox[3] / 2,
      fitK(allParksBox, W, H, pad),
    )
  }, [allParksBox, flyTo])

  // Always reset cleanly when user clicks Map in nav again or returns via browser history (bfcache)
  useEffect(() => {
    const onResetEvent = () => {
      resetCamera()
    }
    const onPageShow = () => {
      const params = new URLSearchParams(window.location.search)
      if (!params.get('park') && !params.get('place') && !params.get('country')) {
        resetCamera()
      }
    }
    window.addEventListener('nashivai:reset-map', onResetEvent)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      window.removeEventListener('nashivai:reset-map', onResetEvent)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [resetCamera])

  const zoomStep = useCallback(
    (factor: number) => {
      const { W, H } = stageSizeRef.current
      if (W < 10 || H < 10) return
      const cur = camRef.current
      const oy = selectedId ? getMobileFocusOffsetY() : 0
      const wx = cur.cx
      const wy = cur.cy + oy / cur.k
      flyTo(wx, wy, cur.k * factor, { offsetY: oy })
    },
    [flyTo, getMobileFocusOffsetY, selectedId],
  )

  // Initial route framing once both mapData and stage dimensions are ready
  useEffect(() => {
    if (!mapData || stageSize.W < 10 || stageSize.H < 10) return
    const routeKey = `${initialCountryParam}::${initialParkParam}`
    if (lastRouteKeyRef.current === routeKey) return
    const isFirstLoad = lastRouteKeyRef.current === null
    lastRouteKeyRef.current = routeKey

    if (initialParkParam) {
      const match = parks.find((p) => p.id === initialParkParam)
      if (match) {
        const nextCountry =
          initialCountryParam && countryById.has(initialCountryParam) ? initialCountryParam : 'all'
        setCountryFilter(nextCountry)
        focusPark(match, { instant: isFirstLoad })
        return
      }
    }

    if (initialCountryParam && countryById.has(initialCountryParam)) {
      selectCountry(initialCountryParam, { instant: isFirstLoad })
      return
    }

    setCountryFilter('all')
    setSelectedId('')
    const pad = isMobileRef.current ? 34 : 46
    flyTo(
      allParksBox[0] + allParksBox[2] / 2,
      allParksBox[1] + allParksBox[3] / 2,
      fitK(allParksBox, stageSize.W, stageSize.H, pad),
      { instant: isFirstLoad },
    )
  }, [
    allParksBox,
    countryById,
    flyTo,
    focusPark,
    initialCountryParam,
    initialParkParam,
    mapData,
    parks,
    selectCountry,
    stageSize.H,
    stageSize.W,
  ])

  // Keep selected reserve visible inside desktop directory without scrolling the page
  useEffect(() => {
    if (!selectedId) return
    const container = desktopListRef.current
    const item = desktopItemRefs.current.get(selectedId)
    if (!container || !item || container.scrollHeight <= container.clientHeight) return
    const containerRect = container.getBoundingClientRect()
    const itemRect = item.getBoundingClientRect()
    const itemTop = itemRect.top - containerRect.top + container.scrollTop
    const itemBottom = itemTop + item.offsetHeight
    if (
      itemTop < container.scrollTop + 28 ||
      itemBottom > container.scrollTop + container.clientHeight - 24
    ) {
      container.scrollTo({
        top: Math.max(0, itemTop - 76),
        behavior: 'smooth',
      })
    }
  }, [selectedId])

  // Non-passive cursor-centered wheel zoom
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    const onWheel = (e: WheelEvent) => {
      if (!mapData) return
      const target = e.target as HTMLElement | null
      if (target?.closest('[data-map-ui="true"]')) return
      e.preventDefault()
      cancelAnim()
      const rect = stage.getBoundingClientRect()
      const factor = Math.exp(-e.deltaY * (e.deltaMode ? 0.06 : 0.0022))
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, factor)
    }

    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [cancelAnim, mapData, zoomAt])

  const shouldIgnoreClick = () => performance.now() < suppressClickUntilRef.current

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!mapData) return
    const target = e.target as HTMLElement | null
    if (target?.closest('[data-map-ui="true"]')) return
    if (e.pointerType === 'mouse' && e.button !== 0) return

    cancelAnim()
    pointersRef.current.set(e.pointerId, [e.clientX, e.clientY])
    dragStateRef.current.moved = 0
    dragStateRef.current.pinch = 0

    if (pointersRef.current.size === 2) {
      const [a, b] = Array.from(pointersRef.current.values())
      dragStateRef.current.pinch = Math.hypot(a[0] - b[0], a[1] - b[1])
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const last = pointersRef.current.get(e.pointerId)
    if (!last) return
    const now: [number, number] = [e.clientX, e.clientY]

    if (pointersRef.current.size === 2) {
      const values = Array.from(pointersRef.current.values())
      const other = values[0] === last ? values[1] : values[0]
      if (other) {
        const dist = Math.hypot(now[0] - other[0], now[1] - other[1])
        const rect = e.currentTarget.getBoundingClientRect()
        if (dragStateRef.current.pinch > 0 && dist > 0) {
          zoomAt(
            (now[0] + other[0]) / 2 - rect.left,
            (now[1] + other[1]) / 2 - rect.top,
            dist / dragStateRef.current.pinch,
          )
        }
        dragStateRef.current.pinch = dist
        dragStateRef.current.moved += 10
      }
    } else {
      const dx = now[0] - last[0]
      const dy = now[1] - last[1]
      dragStateRef.current.moved += Math.hypot(dx, dy)
      if (dragStateRef.current.moved > DRAG_THRESHOLD_PX) {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId)
          } catch {
            // Ignore capture errors on touch devices
          }
        }
        if (!isDragging) setIsDragging(true)
        const cur = camRef.current
        setCameraImmediate({
          cx: cur.cx - dx / cur.k,
          cy: cur.cy - dy / cur.k,
          k: cur.k,
        })
      }
    }

    pointersRef.current.set(e.pointerId, now)
  }

  const finishPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.delete(e.pointerId)) return
    if (dragStateRef.current.moved > DRAG_THRESHOLD_PX) {
      suppressClickUntilRef.current = performance.now() + 120
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId)
        }
      } catch {
        // Ignore release errors
      }
    }
    if (pointersRef.current.size < 2) {
      dragStateRef.current.pinch = 0
    }
    if (pointersRef.current.size === 0) {
      setIsDragging(false)
    }
  }

  const handleStageDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!mapData) return
    const target = e.target as HTMLElement | null
    if (target?.closest('[data-map-ui="true"], [data-map-marker="true"]')) return
    const rect = e.currentTarget.getBoundingClientRect()
    cancelAnim()
    const cur = camRef.current
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top
    const { W, H } = stageSizeRef.current
    const wx = cur.cx + (mx - W / 2) / cur.k
    const wy = cur.cy + (my - H / 2) / cur.k
    flyTo(wx, wy, cur.k * 2)
  }

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldIgnoreClick()) return
    const target = e.target as HTMLElement | null
    if (target?.closest('[data-map-ui="true"], [data-map-marker="true"], [data-map-country]')) return
    if (selectedId) {
      deselectPark()
    }
  }

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!mapData) return
    const target = e.target as HTMLElement | null
    if (target?.closest('[data-map-ui="true"]') && e.key !== 'Escape') return
    const cur = camRef.current
    const panMap: Record<string, [number, number]> = {
      ArrowLeft: [-90, 0],
      ArrowRight: [90, 0],
      ArrowUp: [0, -90],
      ArrowDown: [0, 90],
    }
    const pan = panMap[e.key]
    if (pan) {
      e.preventDefault()
      cancelAnim()
      setCameraImmediate({
        cx: cur.cx + pan[0] / cur.k,
        cy: cur.cy + pan[1] / cur.k,
        k: cur.k,
      })
      return
    }
    if (e.key === '+' || e.key === '=') {
      e.preventDefault()
      zoomStep(1.5)
      return
    }
    if (e.key === '-' || e.key === '_') {
      e.preventDefault()
      zoomStep(1 / 1.5)
      return
    }
    if (e.key === '0') {
      e.preventDefault()
      resetCamera()
      return
    }
    if (e.key === 'Escape' && selectedId) {
      e.preventDefault()
      deselectPark()
    }
  }

  const handleClusterClick = useCallback(
    (members: ScreenPin[]) => {
      if (shouldIgnoreClick()) return
      const { W, H } = stageSizeRef.current
      if (W < 10 || H < 10 || members.length === 0) return
      setSelectedId('')

      const { kMax } = getZoomBounds(W, H)
      let minX = Infinity
      let maxX = -Infinity
      let minY = Infinity
      let maxY = -Infinity
      for (const m of members) {
        if (m.wx < minX) minX = m.wx
        if (m.wx > maxX) maxX = m.wx
        if (m.wy < minY) minY = m.wy
        if (m.wy > maxY) maxY = m.wy
      }

      const cx = (minX + maxX) / 2
      const cy = (minY + maxY) / 2
      const spanX = maxX - minX
      const spanY = maxY - minY
      const pad = isMobileRef.current ? 72 : 108
      const availW = Math.max(80, W - pad * 2)
      const availH = Math.max(80, H - pad * 2)
      const fitMembersK =
        spanX > 1e-3 || spanY > 1e-3
          ? Math.min(
              spanX > 1e-3 ? availW / spanX : Infinity,
              spanY > 1e-3 ? availH / spanY : Infinity,
            )
          : kMax

      let minPairDist = Infinity
      for (let i = 0; i < members.length; i++) {
        for (let j = i + 1; j < members.length; j++) {
          const d = Math.hypot(members[i].wx - members[j].wx, members[i].wy - members[j].wy)
          if (d > 1e-3 && d < minPairDist) minPairDist = d
        }
      }

      const targetSepPx = isMobileRef.current ? 64 : 54
      const sepK = minPairDist < Infinity ? targetSepPx / minPairDist : kMax
      const idealK = Math.min(fitMembersK, sepK)
      const targetK = Math.min(kMax, Math.max(camRef.current.k * 2.2, idealK))

      flyTo(cx, cy, targetK)
    },
    [flyTo, getZoomBounds],
  )

  // Memoize SVG geography so pan/zoom only updates SVG viewBox
  const selectedCountrySlug = selectedPark?.country || ''
  const svgGeography = useMemo(() => {
    if (!mapData) return null
    return (
      <>
        <defs>
          <radialGradient id="sanctuaryGlobe" cx="42%" cy="38%" r="76%">
            <stop offset="0%" stopColor="#EFEBE2" />
            <stop offset="100%" stopColor="#E1D9CB" />
          </radialGradient>
        </defs>
        <rect x={-24000} y={-24000} width={48000} height={48000} fill="#E4DDD0" />
        <circle r={mapData.projection.R} fill="url(#sanctuaryGlobe)" />

        <g>
          {mapData.countries.map((c) => {
            const isSafari = activeIsoSet.has(c.code)
            const slug = isoToCountry[c.code]
            const isFocused = Boolean(
              slug && (countryFilter === slug || selectedCountrySlug === slug),
            )
            const isHovered = Boolean(slug && hoveredCountry === slug)
            const fill = isFocused
              ? '#D1C0AA'
              : isHovered
                ? '#D7C9B6'
                : isSafari
                  ? '#DCD2C2'
                  : c.africa
                    ? '#E5DFD4'
                    : '#ECE7DE'
            const stroke = isFocused || isHovered
              ? '#B87352'
              : isSafari
                ? 'rgba(184,115,82,0.55)'
                : 'rgba(43,41,38,0.13)'

            return (
              <path
                key={c.code}
                d={c.d}
                fill={fill}
                stroke={stroke}
                strokeWidth={isFocused ? 1.75 : isHovered ? 1.45 : isSafari ? 1.05 : 0.7}
                vectorEffect="non-scaling-stroke"
                data-map-country={isSafari && slug ? slug : undefined}
                onMouseEnter={isSafari && slug ? () => setHoveredCountry(slug) : undefined}
                onMouseLeave={isSafari && slug ? () => setHoveredCountry((prev) => (prev === slug ? null : prev)) : undefined}
                onClick={
                  isSafari && slug
                    ? (e) => {
                        e.stopPropagation()
                        if (shouldIgnoreClick()) return
                        selectCountry(slug)
                      }
                    : undefined
                }
                className={isSafari && slug ? 'cursor-pointer transition-[fill,stroke] duration-150' : undefined}
              />
            )
          })}
        </g>

        <g pointerEvents="none">
          {mapData.lakes.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="#E5DDD0"
              stroke="rgba(43,41,38,0.18)"
              strokeWidth={0.75}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </g>
      </>
    )
  }, [activeIsoSet, countryFilter, hoveredCountry, isoToCountry, mapData, selectCountry, selectedCountrySlug])

  // Dynamic screen-space clustering + collision-free labels
  const overlay = useMemo(() => {
    const empty = {
      clusters: [] as ClusterRenderItem[],
      singles: [] as SingleRenderItem[],
      labels: [] as LabelRenderItem[],
    }
    const { W, H } = stageSize
    if (!mapData || W < 10 || H < 10) return empty

    const { cx, cy, k } = camera
    const { k0, kMax } = getZoomBounds(W, H)
    const toScreen = (wx: number, wy: number): [number, number] => [
      (wx - cx) * k + W / 2,
      (wy - cy) * k + H / 2,
    ]

    const placed: ScreenBox[] = [
      // Top-left zoom, focus & reset controls stack
      [8, 8, 52, 186],
    ]

    if (isMobile) {
      if (selectedId) {
        const cardH = Math.min(248, Math.round(H * 0.5))
        placed.push([8, H - cardH - 12, W - 16, cardH + 12])
      } else if (plannedParkIds.length > 0) {
        placed.push([Math.max(8, W / 2 - 140), H - 52, Math.min(W - 16, 280), 46])
      } else {
        placed.push([0, H - 28, W, 28])
      }
    } else {
      // Bottom-right attribution
      placed.push([W - 210, H - 28, 210, 28])
    }

    const shown: ScreenPin[] = visibleProjectedParks.map((item) => {
      const [sx, sy] = toScreen(item.x, item.y)
      const directCount = parkDirectTripCount.get(item.park.id) ?? 0
      return {
        park: item.park,
        x: sx,
        y: sy,
        wx: item.x,
        wy: item.y,
        weight: item.park.id === selectedId ? 1e6 : directCount,
      }
    })

    const selectedPin = shown.find((g) => g.park.id === selectedId) || null
    const others = selectedPin ? shown.filter((g) => g !== selectedPin) : shown

    const atDeepZoom = k >= kMax * 0.88
    const groups = atDeepZoom
      ? others.map((pin) => [pin])
      : smCluster(others, isMobile ? 40 : 30, isMobile ? 42 : 0)
    if (selectedPin) groups.unshift([selectedPin])

    const clusters: ClusterRenderItem[] = []
    const singlePins: ScreenPin[] = []

    for (const group of groups) {
      if (group.length === 1) {
        singlePins.push(group[0])
      } else {
        const [gx, gy] = smCentre(group)
        const size = Math.min(42, (isMobile ? 32 : 28) + Math.round(group.length * 1.1))
        const half = size / 2 + 3
        placed.push([gx - half, gy - half, half * 2, half * 2])
        clusters.push({
          key: group
            .map((m) => m.park.id)
            .sort()
            .join('|'),
          x: gx,
          y: gy,
          size,
          hasPlanned: group.some((m) => plannedSet.has(m.park.id)),
          members: group,
        })
      }
    }

    if (atDeepZoom && singlePins.length > 1) {
      const overlapGroups = smCluster(singlePins, 22, 0)
      for (const og of overlapGroups) {
        if (og.length < 2) continue
        const [gx, gy] = smCentre(og)
        const sorted = [...og].sort((a, b) => a.park.id.localeCompare(b.park.id))
        const spreadR = Math.max(18, sorted.length * 6)
        sorted.forEach((pin, idx) => {
          const angle = (2 * Math.PI * idx) / sorted.length - Math.PI / 2
          pin.x = gx + Math.cos(angle) * spreadR
          pin.y = gy + Math.sin(angle) * spreadR
        })
      }
    }

    for (const pin of singlePins) {
      placed.push([pin.x - 9, pin.y - 9, 18, 18])
    }

    // Place collision-free reserve name labels (selected & flagship reserves first)
    const expandLabels = k >= k0 * 1.95 || shown.length <= 12
    const orderedSingles = [...singlePins].sort((a, b) => {
      const aBoost = a.park.id === selectedId ? 2e6 : a.park.id === hoveredId ? 1e6 : a.weight
      const bBoost = b.park.id === selectedId ? 2e6 : b.park.id === hoveredId ? 1e6 : b.weight
      return bBoost - aBoost
    })

    const labelSideById = new Map<string, '' | 'right' | 'left' | 'top'>()
    const gap = isMobile ? 14 : 11

    for (const pin of orderedSingles) {
      const isSel = pin.park.id === selectedId
      const isHov = pin.park.id === hoveredId
      let side: '' | 'right' | 'left' | 'top' = ''

      if (
        (expandLabels || isSel || isHov) &&
        pin.x >= 8 &&
        pin.x <= W - 8 &&
        pin.y >= 14 &&
        pin.y <= H - 14
      ) {
        const estW = Math.round(pin.park.name.length * 6.9 + (plannedSet.has(pin.park.id) ? 32 : 22))
        const boxH = 24
        const rightBox: ScreenBox = [pin.x + gap, pin.y - boxH / 2, estW, boxH]
        const leftBox: ScreenBox = [pin.x - gap - estW, pin.y - boxH / 2, estW, boxH]

        if (pin.x + gap + estW <= W - 6 && smPlaceBox(placed, rightBox)) {
          side = 'right'
        } else if (pin.x - gap - estW >= 6 && smPlaceBox(placed, leftBox)) {
          side = 'left'
        } else if (isSel || isHov) {
          const topX = Math.max(8, Math.min(W - estW - 8, pin.x - estW / 2))
          const topBox: ScreenBox = [topX, pin.y - 36, estW, boxH]
          placed.push(topBox)
          side = 'top'
        }
      }

      labelSideById.set(pin.park.id, side)
    }

    // Render singles with unselected first, hovered second, selected last
    const singles: SingleRenderItem[] = singlePins
      .map(
        (pin): SingleRenderItem => ({
          park: pin.park,
          x: pin.x,
          y: pin.y,
          selected: pin.park.id === selectedId,
          hovered: pin.park.id === hoveredId,
          planned: plannedSet.has(pin.park.id),
          labelSide: labelSideById.get(pin.park.id) ?? '',
        }),
      )
      .sort((a, b) => {
        const rank = (item: SingleRenderItem) => (item.selected ? 3 : item.hovered ? 2 : 1)
        return rank(a) - rank(b)
      })

    // Ocean and Country labels dodging pins, clusters, and pin name pills
    const labels: LabelRenderItem[] = []
    const labelBoxes: ScreenBox[] = []

    if (mapData.oceans && k <= k0 * 3.8) {
      for (const [name, xy] of mapData.oceans) {
        const [ox, oy] = toScreen(xy[0], xy[1])
        const estW = name.length * 8.4 + 12
        const box: ScreenBox = [ox - estW / 2, oy - 9, estW, 18]
        if (
          box[0] >= 12 &&
          box[0] + estW <= W - 12 &&
          box[1] >= 18 &&
          box[1] + 18 <= H - 18 &&
          !smOverlaps(placed, box) &&
          smPlaceBox(labelBoxes, box)
        ) {
          labels.push({
            key: `ocean-${name}`,
            text: name,
            x: ox,
            y: oy,
            active: false,
            kind: 'ocean',
          })
        }
      }
    }

    const level = 2.6 + Math.log2(Math.max(0.25, k / Math.max(1e-6, k0))) * 1.5
    const africanCountries = mapData.countries
      .filter((c) => c.africa)
      .sort((a, b) => {
        const aOp = activeIsoSet.has(a.code) ? 1 : 0
        const bOp = activeIsoSet.has(b.code) ? 1 : 0
        return bOp - aOp || a.rank - b.rank
      })

    for (const c of africanCountries) {
      const isOp = activeIsoSet.has(c.code)
      if (!isOp && (k < k0 * 1.35 || c.rank > level)) continue

      const [lx0, ly0] = toScreen(c.label[0], c.label[1])
      if (lx0 < 12 || lx0 > W - 12 || ly0 < 14 || ly0 > H - 14) continue

      const estW = c.name.length * (isOp ? 8.2 : 6.6) + 12
      const shifts = isOp ? [0, 22, -22, 38, -38] : [0]

      for (const dy of shifts) {
        const box: ScreenBox = [lx0 - estW / 2, ly0 + dy - 9, estW, 18]
        if (box[0] < 6 || box[0] + estW > W - 6 || box[1] < 8 || box[1] + 18 > H - 8) continue
        if (!smOverlaps(placed, box) && smPlaceBox(labelBoxes, box)) {
          labels.push({
            key: `country-${c.code}`,
            text: c.name,
            x: lx0,
            y: ly0 + dy,
            active: isOp,
            kind: 'country',
          })
          break
        }
      }
    }

    return { clusters, singles, labels }
  }, [
    activeIsoSet,
    camera,
    getZoomBounds,
    hoveredId,
    isMobile,
    mapData,
    parkDirectTripCount,
    plannedParkIds.length,
    plannedSet,
    selectedId,
    stageSize,
    visibleProjectedParks,
  ])

  const zoomMultiplierLabel = useMemo(() => {
    if (stageSize.W < 10 || stageSize.H < 10) return '1×'
    const { k0 } = getZoomBounds(stageSize.W, stageSize.H)
    const mult = Math.max(0.5, camera.k / Math.max(1e-6, k0))
    return mult >= 10 ? `${Math.round(mult)}×` : `${Number(mult.toFixed(1))}×`
  }, [camera.k, getZoomBounds, stageSize.H, stageSize.W])

  const canFocusActive = Boolean(selectedPark || countryFilter !== 'all')

  const focusActiveTarget = useCallback(() => {
    if (selectedPark) {
      focusPark(selectedPark)
    } else if (countryFilter !== 'all') {
      selectCountry(countryFilter, { keepSelected: true })
    }
  }, [countryFilter, focusPark, selectCountry, selectedPark])

  const svgViewBox = useMemo(() => {
    const W = Math.max(1, stageSize.W || 800)
    const H = Math.max(1, stageSize.H || 600)
    const k = Math.max(1e-6, camera.k)
    const vw = W / k
    const vh = H / k
    return `${camera.cx - vw / 2} ${camera.cy - vh / 2} ${vw} ${vh}`
  }, [camera, stageSize.H, stageSize.W])

  const renderReserveList = (variant: 'desktop' | 'mobile') => (
    <ul
      ref={variant === 'desktop' ? desktopListRef : undefined}
      className={
        variant === 'desktop'
          ? 'flex-1 divide-y divide-[rgba(43,41,38,0.08)] overflow-y-auto'
          : 'divide-y divide-[rgba(43,41,38,0.08)] overflow-y-auto'
      }
    >
      {filteredParks.length === 0 ? (
        <li className="px-4 py-8 text-center">
          <p className="text-[13px] font-light text-[#867E74]">
            No mapped reserves match your filter.
          </p>
          <button
            type="button"
            onClick={resetCamera}
            className="tactile mt-3 inline-flex items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 py-1.5 text-[12px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
          >
            Show all reserves
          </button>
        </li>
      ) : (
        filteredParks.map((park) => {
          const active = selectedPark?.id === park.id
          const planned = plannedSet.has(park.id)
          const count = parkDirectTripCount.get(park.id) ?? 0
          return (
            <li key={park.id}>
              <button
                ref={
                  variant === 'desktop'
                    ? (node) => {
                        if (node) desktopItemRefs.current.set(park.id, node)
                        else desktopItemRefs.current.delete(park.id)
                      }
                    : undefined
                }
                type="button"
                onClick={() => focusPark(park)}
                className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors ${
                  active
                    ? 'border-l-2 border-l-[#B87352] bg-[#EAE4DA]/70 text-[#262421]'
                    : 'border-l-2 border-l-transparent text-[#5E5850] hover:bg-[#F4F1EC] hover:text-[#262421]'
                }`}
              >
                <img
                  src={assetPath(park.pic)}
                  alt=""
                  className="h-10 w-10 shrink-0 rounded-[4px] bg-[#EAE4DA] object-cover"
                  loading="lazy"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[13.5px] font-medium leading-snug text-[#262421]">
                      {park.name}
                    </span>
                    {planned ? (
                      <span
                        title="Added to your trip"
                        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#B87352] text-white"
                      >
                        <Check size={10} weight="bold" />
                      </span>
                    ) : null}
                  </div>
                  <span className="mt-0.5 block truncate text-[11.5px] font-light text-[#867E74]">
                    {getCountryName(park.country)} · {park.region}
                  </span>
                </div>
                <span
                  className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 tabular-nums text-[10.5px] font-medium ${
                    active
                      ? 'bg-[#B87352] text-white'
                      : 'bg-[#EAE4DA] text-[#5E5850]'
                  }`}
                >
                  {count > 0 ? `${count} ${count === 1 ? 'safari' : 'safaris'}` : 'Custom'}
                </span>
              </button>
            </li>
          )
        })
      )}
    </ul>
  )

  const renderDesktopDossierContent = () => {
    if (!selectedPark) {
      const activeCountryName = countryFilter !== 'all' ? getCountryName(countryFilter) : null
      const activeCountryFlagSrc =
        countryFilter !== 'all'
          ? getCountryFlagSrc(countryFilter, countryById.get(countryFilter)?.flag)
          : null
      const activeCount = countryFilter !== 'all' ? countryCountMap[countryFilter] || 0 : parks.length

      return (
        <div className="flex h-full min-h-0 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-[11.5px] font-medium tracking-[0.04em] text-[#B87352]">
                {activeCountryFlagSrc ? (
                  <img
                    src={activeCountryFlagSrc}
                    alt=""
                    className="h-3.5 w-5 rounded-[2px] border border-black/15 object-cover"
                  />
                ) : null}
                <span>{activeCountryName ? `${activeCountryName} Overview` : 'All Africa Overview'}</span>
              </p>
              {activeCountryName ? (
                <button
                  type="button"
                  onClick={() => selectCountry('all')}
                  className="tactile text-[11.5px] font-normal text-[#5E5850] hover:text-[#262421]"
                >
                  All Africa
                </button>
              ) : null}
            </div>
            <h2 className="mt-1.5 font-editorial text-[30px] font-light leading-[1.08] text-[#262421]">
              <span className="tabular-nums">{activeCount}</span> Mapped Reserves
            </h2>
            <p className="mt-2.5 text-[13.5px] font-light leading-[1.65] text-[#5E5850]">
              {activeCountryName
                ? `Select any reserve in ${activeCountryName} on the map or directory to read field notes, inspect safaris, or add it to your trip.`
                : 'Click any country or cluster on the map to zoom in, or pick a reserve from the directory to inspect field notes and connected safaris.'}
            </p>

            {activeCountryName ? (
              <div className="mt-4">
                <Link
                  href={`/destinations/${countryFilter}`}
                  className="tactile inline-flex items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3.5 py-2 text-[12.5px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                >
                  <span>Explore {activeCountryName} guide</span>
                  <ArrowUpRight size={13} />
                </Link>
              </div>
            ) : null}

            <div className="mt-5 grid grid-cols-2 gap-2">
              {orderedCountries.map((c) => {
                const flagSrc = getCountryFlagSrc(c.id, c.flag)
                const active = countryFilter === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectCountry(c.id)}
                    className={`tactile flex items-center justify-between gap-2 whitespace-nowrap rounded-[4px] border px-3 py-2.5 text-left text-[12.5px] font-normal ${
                      active
                        ? 'border-[#B87352] bg-[#EAE4DA] text-[#262421]'
                        : 'border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] text-[#262421] hover:border-[#B87352] hover:bg-[#EAE4DA]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {flagSrc ? (
                        <img
                          src={flagSrc}
                          alt=""
                          className="h-3.5 w-5 shrink-0 rounded-[2px] border border-black/15 object-cover"
                        />
                      ) : null}
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-[11.5px] text-[#867E74]">
                      {countryCountMap[c.id] || 0}
                    </span>
                  </button>
                )
              })}
            </div>

            {plannedParks.length > 0 ? (
              <div className="mt-5 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-medium tracking-[0.03em] text-[#262421]">
                    Selected for your trip ({plannedParks.length})
                  </span>
                  <Link
                    href="/plan?from=map"
                    className="tactile inline-flex items-center gap-1 whitespace-nowrap text-[12px] font-medium text-[#B87352] hover:text-[#9F5F41]"
                  >
                    <span>Open Plan</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {plannedParks.map((park) => (
                    <span
                      key={park.id}
                      className="inline-flex items-center gap-1 rounded-full border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] py-1 pr-1.5 pl-2.5 text-[11.5px] text-[#262421]"
                    >
                      <button
                        type="button"
                        onClick={() => focusPark(park)}
                        className="max-w-[140px] truncate text-left hover:text-[#B87352]"
                      >
                        {park.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePlannedPark(park)}
                        aria-label={`Remove ${park.name} from your trip`}
                        className="flex h-4 w-4 items-center justify-center rounded-full text-[#867E74] hover:bg-[#EAE4DA] hover:text-[#262421]"
                      >
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="shrink-0 border-t border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4">
            <Link
              href={activeCountryName ? `/plan?country=${countryFilter}&from=map` : '/plan?from=map'}
              className="tactile inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#B87352] px-4 py-2.5 text-[13px] font-normal text-white hover:bg-[#9F5F41]"
            >
              <span>
                {plannedParks.length > 0
                  ? `Open Plan (${plannedParks.length})`
                  : activeCountryName
                    ? `Plan a ${activeCountryName} safari`
                    : 'Plan a custom safari'}
              </span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      )
    }

    const parkFlagSrc = getCountryFlagSrc(
      selectedPark.country,
      countryById.get(selectedPark.country)?.flag,
    )
    const countryTitle = getCountryName(selectedPark.country)
    const planned = isParkPlanned(selectedPark.id)
    const visitCount = directTrips.length

    return (
      <div className="flex h-full min-h-0 flex-col">
        {/* Scrollable Dossier Body */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-[#EAE4DA]">
            <img
              key={selectedPark.id}
              src={assetPath(selectedPark.pic)}
              alt={selectedPark.name}
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1D1C19]/55 via-transparent to-[#1D1C19]/25"
            />
            <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#1D1C19]/82 px-2.5 py-1 text-[11px] font-normal text-[#FCFBF8] backdrop-blur-sm">
              {parkFlagSrc ? (
                <img
                  src={parkFlagSrc}
                  alt=""
                  className="h-3 w-4 rounded-[2px] border border-white/20 object-cover"
                />
              ) : null}
              <span>{countryTitle}</span>
            </span>
            <button
              type="button"
              onClick={deselectPark}
              aria-label="Back to overview"
              className="tactile absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#1D1C19]/75 text-[#FCFBF8] backdrop-blur-sm hover:bg-[#1D1C19]"
            >
              <X size={13} />
            </button>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#867E74]">
              <span className="flex min-w-0 items-center gap-1.5 truncate font-light">
                {parkFlagSrc ? (
                  <img
                    src={parkFlagSrc}
                    alt=""
                    className="h-3 w-4 shrink-0 rounded-[2px] border border-black/15 object-cover"
                  />
                ) : null}
                <span className="truncate">{selectedPark.region}</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] px-2 py-0.5 tabular-nums text-[11px] text-[#5E5850]">
                <MapPin size={11} className="text-[#B87352]" />
                {formatCoords(selectedPark.lat, selectedPark.lng)}
              </span>
            </div>

            <h2 className="mt-2 font-editorial text-[28px] font-light leading-[1.12] text-[#262421]">
              {selectedPark.name}
            </h2>

            <p className="mt-2.5 text-[13.5px] font-light leading-[1.68] text-[#5E5850]">
              {selectedPark.summary}
            </p>

            {selectedPark.notes ? (
              <div className="mt-4 rounded-[3px] border border-[rgba(43,41,38,0.1)] border-l-2 border-l-[#B87352] bg-[#F4F1EC] px-3.5 py-2.5 text-[12.5px] font-light leading-relaxed text-[#5E5850]">
                <span className="block text-[11px] font-medium tracking-[0.03em] text-[#9F5F41]">
                  Specialist field note
                </span>
                <span className="mt-1 block">{selectedPark.notes}</span>
              </div>
            ) : null}

            <div className="mt-5 border-t border-[rgba(43,41,38,0.1)] pt-4">
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="font-medium text-[#262421]">
                  {visitCount > 0
                    ? `${visitCount} ${visitCount === 1 ? 'safari visits' : 'safaris visit'} here`
                    : `Nearby safaris in ${countryTitle}`}
                </span>
                <Link
                  href={`/destinations/${selectedPark.id}`}
                  className="tactile inline-flex items-center gap-0.5 whitespace-nowrap text-[12px] font-normal text-[#B87352] hover:text-[#9F5F41]"
                >
                  <span>Reserve Guide</span>
                  <ArrowUpRight size={12} />
                </Link>
              </div>

              {linkedTrips.length === 0 ? (
                <p className="mt-2 text-[12.5px] font-light text-[#867E74]">
                  Include {selectedPark.name} on any private custom safari designed by Nashivai.
                </p>
              ) : (
                <ul className="mt-2.5 space-y-2">
                  {linkedTrips.slice(0, 4).map((trip) => (
                    <li
                      key={trip.id}
                      className="flex items-center justify-between gap-2 rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/safaris/${trip.id}`}
                          className="block truncate font-editorial text-[17px] font-normal leading-snug text-[#262421] transition-colors hover:text-[#B87352]"
                        >
                          {trip.title}
                        </Link>
                        <div className="tabular-nums text-[11.5px] font-light text-[#867E74]">
                          <span className="font-normal text-[#9F5F41]">{trip.id}</span> ·{' '}
                          {formatDaysLabel(trip.days)} ·{' '}
                          {trip.fromPrice ? `From ${formatUsd(trip.fromPrice)} pp` : 'Tailor-made'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openQuickPeek(trip.id)}
                        aria-label={`Quick peek ${trip.title}`}
                        className="tactile inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-2 py-1.5 text-[11.5px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                      >
                        <Eye size={13} />
                        <span>Peek</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Pinned Bottom Action Footer (Always visible on large viewports) */}
        <div className="shrink-0 space-y-2.5 border-t border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4 shadow-[0_-8px_24px_rgba(29,28,25,0.05)]">
          <div className="grid grid-cols-2 gap-2">
            <Link
              href={`/destinations/${selectedPark.id}`}
              className="tactile inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC] px-3 py-2.5 text-[12.5px] font-medium text-[#262421] hover:border-[rgba(43,41,38,0.34)] hover:bg-[#EAE4DA]"
            >
              <span>Explore</span>
              <ArrowRight size={13} />
            </Link>
            <button
              type="button"
              onClick={() => togglePlannedPark(selectedPark)}
              className={`tactile inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] px-3 py-2.5 text-[12.5px] font-medium ${
                planned
                  ? 'border border-[#1D1C19] bg-[#1D1C19] text-[#FCFBF8] hover:bg-[#2E2C28]'
                  : 'bg-[#B87352] text-white hover:bg-[#9F5F41]'
              }`}
            >
              {planned ? <Check size={13} weight="bold" /> : <Plus size={13} weight="bold" />}
              <span>{planned ? 'Added to trip' : 'Add to my trip'}</span>
            </button>
          </div>

          {planned ? (
            <div className="flex items-center justify-between gap-2 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-3 py-2">
              <Link
                href="/plan?from=map"
                className="tactile inline-flex items-center gap-1.5 whitespace-nowrap text-[12.5px] font-medium text-[#B87352] hover:text-[#9F5F41]"
              >
                <span>Open Plan ({plannedParkIds.length})</span>
                <ArrowRight size={13} />
              </Link>
              <button
                type="button"
                onClick={deselectPark}
                className="tactile whitespace-nowrap text-[12px] font-normal text-[#5E5850] hover:text-[#262421]"
              >
                Continue exploring
              </button>
            </div>
          ) : null}
        </div>
      </div>
    )
  }

  const renderMobileFloatingCard = () => {
    if (!selectedPark) return null
    const parkFlagSrc = getCountryFlagSrc(
      selectedPark.country,
      countryById.get(selectedPark.country)?.flag,
    )
    const countryTitle = getCountryName(selectedPark.country)
    const planned = isParkPlanned(selectedPark.id)
    const visitCount = directTrips.length
    const topTrip = linkedTrips[0] || null

    return (
      <article
        ref={mobileCardRef}
        data-map-ui="true"
        aria-label={selectedPark.name}
        className="absolute inset-x-3 bottom-3 z-20 rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8]/97 p-3.5 shadow-[0_18px_48px_rgba(29,28,25,0.22)] backdrop-blur-md lg:hidden"
      >
        <div className="flex items-start gap-3">
          <img
            key={selectedPark.id}
            src={assetPath(selectedPark.pic)}
            alt=""
            className="h-16 w-16 shrink-0 rounded-[4px] bg-[#EAE4DA] object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-light text-[#867E74]">
              {parkFlagSrc ? (
                <img
                  src={parkFlagSrc}
                  alt=""
                  className="h-3 w-4 shrink-0 rounded-[2px] border border-black/15 object-cover"
                />
              ) : null}
              <span className="truncate">
                {countryTitle} · {selectedPark.region}
              </span>
            </div>
            <h2 className="mt-0.5 truncate font-editorial text-[21px] font-light leading-tight text-[#262421]">
              {selectedPark.name}
            </h2>
            <p className="mt-1 line-clamp-2 text-[12px] font-light leading-[1.5] text-[#5E5850]">
              {selectedPark.summary}
            </p>
          </div>
          <button
            type="button"
            onClick={deselectPark}
            aria-label="Close reserve card"
            className="tactile flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] text-[#5E5850] hover:bg-[#EAE4DA] hover:text-[#262421]"
          >
            <X size={13} />
          </button>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[rgba(43,41,38,0.08)] pt-2 text-[11.5px]">
          <span className="truncate font-light text-[#5E5850]">
            {visitCount > 0
              ? `${visitCount} ${visitCount === 1 ? 'safari visits' : 'safaris visit'} here`
              : 'Custom safari stop'}
          </span>
          <div className="flex shrink-0 items-center gap-2">
            {planned ? (
              <Link
                href={`/destinations/${selectedPark.id}`}
                className="tactile inline-flex items-center gap-0.5 whitespace-nowrap font-medium text-[#B87352] hover:text-[#9F5F41]"
              >
                <span>Explore</span>
                <ArrowRight size={11} />
              </Link>
            ) : null}
            {topTrip ? (
              <button
                type="button"
                onClick={() => openQuickPeek(topTrip.id)}
                className="tactile inline-flex items-center gap-1 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] px-2 py-0.5 text-[11px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
              >
                <Eye size={11} />
                <span>Peek {topTrip.id}</span>
              </button>
            ) : null}
          </div>
        </div>

        {!planned ? (
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <Link
              href={`/destinations/${selectedPark.id}`}
              className="tactile inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC] px-3 py-2 text-[12.5px] font-medium text-[#262421] hover:bg-[#EAE4DA]"
            >
              <span>Explore</span>
              <ArrowRight size={13} />
            </Link>
            <button
              type="button"
              onClick={() => togglePlannedPark(selectedPark)}
              className="tactile inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#B87352] px-3 py-2 text-[12.5px] font-medium text-white hover:bg-[#9F5F41]"
            >
              <Plus size={13} weight="bold" />
              <span>Add to my trip</span>
            </button>
          </div>
        ) : (
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <Link
              href="/plan?from=map"
              className="tactile inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#B87352] px-3 py-2 text-[12.5px] font-medium text-white hover:bg-[#9F5F41]"
            >
              <span>Open Plan ({plannedParkIds.length})</span>
              <ArrowRight size={13} />
            </Link>
            <button
              type="button"
              onClick={deselectPark}
              className="tactile inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC] px-3 py-2 text-[12.5px] font-medium text-[#262421] hover:bg-[#EAE4DA]"
            >
              <span>Continue exploring</span>
            </button>
          </div>
        )}
      </article>
    )
  }

  return (
    <div className="min-h-[calc(100dvh-64px)] bg-[#F4F1EC] pb-6 text-[#262421] lg:min-h-[calc(100dvh-76px)]">
      {/* Compact Header Bar */}
      <section className="border-b border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
        <div className="mx-auto max-w-[1440px] px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
            {/* Title Row (+ mobile trip stops badge) */}
            <div className="flex items-center justify-between gap-3">
              <h1 className="inline-flex shrink-0 items-center gap-2 font-editorial text-[26px] font-light leading-none text-[#262421] sm:text-[28px]">
                <AfricaIcon size={18} className="shrink-0 text-[#B87352]" />
                <span>Map</span>
              </h1>

              {plannedParkIds.length > 0 ? (
                <Link
                  href="/plan?from=map"
                  className="tactile inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#B87352]/40 bg-[#B87352]/12 px-3 py-1 text-[12px] font-medium text-[#9F5F41] hover:border-[#B87352] hover:bg-[#B87352] hover:text-white lg:hidden"
                >
                  <span>Trip stops ({plannedParkIds.length})</span>
                  <ArrowRight size={12} />
                </Link>
              ) : null}
            </div>

            {/* Mobile Search Bar + List / Map Toggle right above country pills (< lg) */}
            <div className="flex items-center gap-2 lg:hidden">
              <div className="relative min-w-0 flex-1">
                <MagnifyingGlass
                  size={15}
                  weight="light"
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    const val = e.target.value
                    setSearch(val)
                    if (val.trim().length > 0) setMobileView('list')
                  }}
                  placeholder={`Search ${parks.length} reserves...`}
                  aria-label="Search reserves on the safari map"
                  className="h-10 w-full rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] pr-8 pl-9 text-[13.5px] font-light text-[#262421] placeholder-[#867E74] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
                />
                {search ? (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear reserve search"
                    className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[#867E74] hover:text-[#262421]"
                  >
                    <X size={13} />
                  </button>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => setMobileView((v) => (v === 'map' ? 'list' : 'map'))}
                aria-pressed={mobileView === 'list'}
                className={`tactile inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-3 text-[12.5px] font-medium ${
                  mobileView === 'list'
                    ? 'border-[#1D1C19] bg-[#1D1C19] text-[#FCFBF8]'
                    : 'border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] text-[#262421] hover:border-[#B87352]'
                }`}
              >
                {mobileView === 'list' ? (
                  <>
                    <MapTrifold size={15} weight="regular" />
                    <span>Map</span>
                  </>
                ) : (
                  <>
                    <ListBullets size={15} weight="regular" />
                    <span>List</span>
                  </>
                )}
              </button>
            </div>

            {/* Horizontal Country Flag Filter Pills + Desktop Trip Stops Pill */}
            <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 lg:overflow-visible lg:pb-0">
              <button
                type="button"
                onClick={() => selectCountry('all')}
                className={`tactile inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] ${
                  countryFilter === 'all'
                    ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                    : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:bg-[#EAE4DA] hover:text-[#262421]'
                }`}
              >
                <span>All Africa</span>
                <span
                  className={`tabular-nums text-[11px] ${
                    countryFilter === 'all' ? 'text-white/85' : 'text-[#867E74]'
                  }`}
                >
                  {parks.length}
                </span>
              </button>

              {orderedCountries.map((c) => {
                const active = countryFilter === c.id
                const flagSrc = getCountryFlagSrc(c.id, c.flag)
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectCountry(c.id)}
                    className={`tactile inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] ${
                      active
                        ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                        : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:bg-[#EAE4DA] hover:text-[#262421]'
                    }`}
                  >
                    {flagSrc ? (
                      <img
                        src={flagSrc}
                        alt=""
                        className="h-3 w-4 shrink-0 rounded-[2px] border border-black/15 object-cover"
                      />
                    ) : null}
                    <span>{c.name}</span>
                    <span
                      className={`tabular-nums text-[11px] ${
                        active ? 'text-white/85' : 'text-[#867E74]'
                      }`}
                    >
                      {countryCountMap[c.id] || 0}
                    </span>
                  </button>
                )
              })}

              {plannedParkIds.length > 0 ? (
                <Link
                  href="/plan?from=map"
                  className="tactile ml-1 hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#B87352]/40 bg-[#B87352]/12 px-3 py-1.5 text-[12px] font-medium text-[#9F5F41] hover:border-[#B87352] hover:bg-[#B87352] hover:text-white lg:inline-flex"
                >
                  <span>Trip stops ({plannedParkIds.length})</span>
                  <ArrowRight size={12} />
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Main Workspace: Mobile List/Map Switcher (< lg) + Desktop Triptych (lg / xl) */}
      <section className="mx-auto max-w-[1440px] px-4 pt-3.5 sm:px-6 lg:px-8">
        {/* Mobile Reserve List View (< lg when mobileView === 'list') */}
        {mobileView === 'list' ? (
          <div className="flex h-[calc(100dvh-210px)] min-h-[430px] flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] lg:hidden">
            <div className="flex items-center justify-between border-b border-[rgba(43,41,38,0.1)] px-3.5 py-2.5 text-[12px] text-[#867E74]">
              <span className="tabular-nums font-light">
                {filteredParks.length} {filteredParks.length === 1 ? 'reserve' : 'reserves'} mapped
              </span>
              {countryFilter !== 'all' || search ? (
                <button
                  type="button"
                  onClick={resetCamera}
                  className="whitespace-nowrap font-normal text-[#B87352] hover:text-[#9F5F41]"
                >
                  Show all
                </button>
              ) : null}
            </div>
            {renderReserveList('mobile')}
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-[276px_minmax(0,1fr)] xl:grid-cols-[276px_minmax(0,1fr)_350px]">
          {/* Left Column: Searchable Thumbnail Reserve Directory (Desktop lg+) */}
          <aside className="hidden min-w-0 flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] lg:flex lg:h-[calc(100dvh-154px)] lg:min-h-[540px] lg:max-h-[780px]">
            <div className="border-b border-[rgba(43,41,38,0.1)] p-3.5">
              <div className="relative">
                <MagnifyingGlass
                  size={14}
                  weight="light"
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={`Search ${parks.length} reserves...`}
                  aria-label="Filter mapped reserves"
                  className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] pr-8 pl-8 text-[12.5px] font-light text-[#262421] placeholder-[#867E74] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
                />
                {search ? (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear filter"
                    className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[#867E74] hover:text-[#262421]"
                  >
                    <X size={12} />
                  </button>
                ) : null}
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[11.5px] text-[#867E74]">
                <span className="tabular-nums font-light">
                  {filteredParks.length} {filteredParks.length === 1 ? 'reserve' : 'reserves'} mapped
                </span>
                {countryFilter !== 'all' || search ? (
                  <button
                    type="button"
                    onClick={resetCamera}
                    className="whitespace-nowrap font-normal text-[#B87352] hover:text-[#9F5F41]"
                  >
                    Show all
                  </button>
                ) : null}
              </div>
            </div>

            {renderReserveList('desktop')}
          </aside>

          {/* Center Column: Interactive Map Stage */}
          <div className={mobileView === 'list' ? 'hidden min-w-0 lg:block' : 'min-w-0'}>
            <div
              ref={stageRef}
              tabIndex={0}
              role="region"
              aria-label="Interactive safari map of East and Southern Africa. Use plus and minus keys to zoom and arrow keys to pan."
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishPointer}
              onPointerCancel={finishPointer}
              onDoubleClick={handleStageDoubleClick}
              onClick={handleStageClick}
              onKeyDown={handleStageKeyDown}
              className={`relative h-[calc(100dvh-210px)] min-h-[430px] overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#E4DDD0] touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-[#B87352] lg:h-[calc(100dvh-154px)] lg:min-h-[540px] lg:max-h-[780px] ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              {/* Top-Left Zoom, Focus Pin, Reset & Zoom Level Controls */}
              <div
                data-map-ui="true"
                className="absolute top-3.5 left-3.5 z-20 flex flex-col gap-0.5 rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8]/95 p-1 shadow-[0_8px_24px_rgba(29,28,25,0.1)] backdrop-blur-sm"
              >
                <button
                  type="button"
                  onClick={() => zoomStep(1.65)}
                  aria-label="Zoom in"
                  title="Zoom in"
                  className="tactile flex h-8 w-8 items-center justify-center rounded-[4px] text-[#262421] hover:bg-[#EAE4DA] hover:text-[#B87352]"
                >
                  <MagnifyingGlassPlus size={16} weight="regular" />
                </button>
                <button
                  type="button"
                  onClick={() => zoomStep(1 / 1.65)}
                  aria-label="Zoom out"
                  title="Zoom out"
                  className="tactile flex h-8 w-8 items-center justify-center rounded-[4px] text-[#262421] hover:bg-[#EAE4DA] hover:text-[#B87352]"
                >
                  <MagnifyingGlassMinus size={16} weight="regular" />
                </button>

                <div className="my-0.5 h-px bg-[rgba(43,41,38,0.12)]" />

                <button
                  type="button"
                  disabled={!canFocusActive}
                  onClick={focusActiveTarget}
                  aria-label={
                    selectedPark
                      ? `Focus on ${selectedPark.name}`
                      : countryFilter !== 'all'
                        ? `Focus on ${getCountryName(countryFilter)}`
                        : 'Select a reserve or country to focus'
                  }
                  title={
                    selectedPark
                      ? `Focus on ${selectedPark.name}`
                      : countryFilter !== 'all'
                        ? `Focus on ${getCountryName(countryFilter)}`
                        : 'Select a reserve or country to focus'
                  }
                  className="tactile flex h-8 w-8 items-center justify-center rounded-[4px] text-[#B87352] hover:bg-[#EAE4DA] disabled:opacity-35"
                >
                  <Crosshair size={16} weight="regular" />
                </button>
                <button
                  type="button"
                  onClick={resetCamera}
                  aria-label="Reset map view"
                  title="Reset Africa view"
                  className="tactile flex h-8 w-8 items-center justify-center rounded-[4px] text-[#5E5850] hover:bg-[#EAE4DA] hover:text-[#262421]"
                >
                  <ArrowCounterClockwise size={15} weight="regular" />
                </button>

                <div
                  aria-label={`Map zoom level ${zoomMultiplierLabel}`}
                  className="pt-0.5 pb-0.5 text-center tabular-nums text-[10.5px] font-medium text-[#635B52]"
                >
                  {zoomMultiplierLabel}
                </div>
              </div>

              {/* Map Cartography SVG */}
              {mapError ? (
                <div className="flex h-full items-center justify-center p-6 text-[13.5px] font-light text-[#867E74]">
                  {mapError}
                </div>
              ) : !mapData ? (
                <div className="flex h-full items-center justify-center text-[13.5px] font-light text-[#867E74]">
                  Drawing safari map...
                </div>
              ) : (
                <>
                  <svg
                    viewBox={svgViewBox}
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="block h-full w-full"
                  >
                    {svgGeography}
                  </svg>

                  {/* Non-interactive Ocean & Country Labels Layer */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
                  >
                    {overlay.labels.map((lbl) => (
                      <span
                        key={lbl.key}
                        style={{
                          transform: `translate(${lbl.x.toFixed(1)}px, ${lbl.y.toFixed(1)}px) translate(-50%, -50%)`,
                        }}
                        className={
                          lbl.kind === 'ocean'
                            ? 'absolute top-0 left-0 whitespace-nowrap font-editorial text-[11px] tracking-[0.2em] text-[#867E74]/75 uppercase italic'
                            : lbl.active
                              ? 'absolute top-0 left-0 whitespace-nowrap text-[10px] font-medium tracking-[0.14em] text-[#5E5850]/85 uppercase [text-shadow:0_1px_2px_rgba(252,251,248,0.85)]'
                              : 'absolute top-0 left-0 whitespace-nowrap text-[9px] font-normal tracking-[0.12em] text-[#867E74]/75 uppercase [text-shadow:0_1px_2px_rgba(252,251,248,0.75)]'
                        }
                      >
                        {lbl.text}
                      </span>
                    ))}
                  </div>

                  {/* Interactive Clusters & Individual Reserve Pins Layer */}
                  <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
                    {overlay.clusters.map((cluster) => (
                      <button
                        key={cluster.key}
                        type="button"
                        data-map-marker="true"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleClusterClick(cluster.members)
                        }}
                        aria-label={`${cluster.members.length} reserves: ${cluster.members
                          .map((m) => m.park.name)
                          .join(', ')}. Zoom in`}
                        style={{
                          width: `${cluster.size}px`,
                          height: `${cluster.size}px`,
                          transform: `translate(${cluster.x.toFixed(1)}px, ${cluster.y.toFixed(1)}px) translate(-50%, -50%)`,
                        }}
                        className={`pointer-events-auto absolute top-0 left-0 flex cursor-pointer items-center justify-center rounded-full border-2 border-[#FCFBF8] bg-[#B87352] font-sans text-[12px] font-semibold tabular-nums text-[#FCFBF8] shadow-[0_4px_14px_rgba(29,28,25,0.24)] transition-colors hover:bg-[#9F5F41] ${
                          cluster.hasPlanned ? 'ring-2 ring-[#1D1C19]/75' : ''
                        }`}
                      >
                        {cluster.members.length}
                      </button>
                    ))}

                    {overlay.singles.map((pin) => {
                      const labelPosClass =
                        pin.labelSide === 'right'
                          ? 'left-[calc(50%+10px)] top-1/2 -translate-y-1/2'
                          : pin.labelSide === 'left'
                            ? 'right-[calc(50%+10px)] top-1/2 -translate-y-1/2'
                            : pin.labelSide === 'top'
                              ? 'bottom-[calc(50%+12px)] left-1/2 -translate-x-1/2'
                              : ''

                      return (
                        <button
                          key={pin.park.id}
                          type="button"
                          data-map-marker="true"
                          onMouseEnter={() => setHoveredId(pin.park.id)}
                          onMouseLeave={() =>
                            setHoveredId((curr) => (curr === pin.park.id ? null : curr))
                          }
                          onClick={(e) => {
                            e.stopPropagation()
                            if (shouldIgnoreClick()) return
                            focusPark(pin.park)
                          }}
                          aria-label={`${pin.park.name}, ${getCountryName(pin.park.country)}`}
                          aria-pressed={pin.selected}
                          style={{
                            transform: `translate(${pin.x.toFixed(1)}px, ${pin.y.toFixed(1)}px) translate(-50%, -50%)`,
                          }}
                          className="pointer-events-auto group absolute top-0 left-0 flex h-7 w-7 cursor-pointer items-center justify-center"
                        >
                          {pin.selected ? (
                            <span
                              aria-hidden="true"
                              className="absolute h-7 w-7 rounded-full border border-[#B87352]/60 bg-[#B87352]/22"
                            />
                          ) : null}

                          <span
                            aria-hidden="true"
                            className={`relative block rounded-full ring-2 ring-[#FCFBF8] shadow-[0_2px_6px_rgba(29,28,25,0.28)] transition-colors ${
                              pin.selected
                                ? 'h-3.5 w-3.5 bg-[#B87352]'
                                : pin.planned
                                  ? 'h-3 w-3 bg-[#B87352] group-hover:bg-[#9F5F41]'
                                  : pin.hovered
                                    ? 'h-3 w-3 bg-[#B87352]'
                                    : 'h-2.5 w-2.5 bg-[#3A3631] group-hover:bg-[#B87352]'
                            }`}
                          />

                          {pin.labelSide ? (
                            <span
                              className={`absolute flex items-center gap-1 whitespace-nowrap rounded-[4px] border px-2 py-0.5 text-[11.5px] font-medium leading-tight ${labelPosClass} ${
                                pin.selected
                                  ? 'border-[#1D1C19] bg-[#1D1C19] text-[#FCFBF8] shadow-[0_6px_16px_rgba(29,28,25,0.28)]'
                                  : pin.hovered
                                    ? 'border-[#B87352] bg-[#FCFBF8] text-[#262421] shadow-[0_4px_12px_rgba(29,28,25,0.16)]'
                                    : 'border-[rgba(43,41,38,0.15)] bg-[#FCFBF8]/95 text-[#262421] shadow-[0_3px_10px_rgba(29,28,25,0.12)]'
                              }`}
                            >
                              {pin.planned ? (
                                <Check
                                  size={10}
                                  weight="bold"
                                  className={pin.selected ? 'text-[#E3A98A]' : 'text-[#B87352]'}
                                />
                              ) : null}
                              <span>{pin.park.name}</span>
                            </span>
                          ) : null}
                        </button>
                      )
                    })}
                  </div>
                </>
              )}

              {/* Mobile Floating Bottom Card (< lg, when reserve selected) */}
              {renderMobileFloatingCard()}

              {/* Mobile Bottom Floating Trip Stops Pill (< lg, when no reserve selected) */}
              {!selectedPark && plannedParkIds.length > 0 ? (
                <Link
                  href="/plan?from=map"
                  data-map-ui="true"
                  className="tactile absolute bottom-3 left-1/2 z-20 inline-flex max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-[#B87352]/40 bg-[#1D1C19]/92 px-4 py-2 text-[12px] font-normal text-[#FCFBF8] shadow-[0_10px_28px_rgba(29,28,25,0.26)] backdrop-blur-md lg:hidden"
                >
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#B87352]" />
                  <span>
                    {plannedParkIds.length} {plannedParkIds.length === 1 ? 'stop' : 'stops'} added ·
                    Open Plan
                  </span>
                  <ArrowRight size={13} className="shrink-0 text-[#E3A98A]" />
                </Link>
              ) : null}

              {/* Quiet Attribution */}
              <small
                data-map-ui="true"
                className={`pointer-events-none absolute right-2.5 bottom-2 z-10 text-[10px] font-light text-[#867E74] ${
                  selectedPark || plannedParkIds.length > 0 ? 'hidden lg:block' : 'block'
                }`}
              >
                Map: Natural Earth · Approximate locations
              </small>
            </div>
          </div>

          {/* Tablet (lg to xl) Dossier Below Map */}
          <div className="hidden overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] lg:col-span-2 lg:block xl:hidden">
            {renderDesktopDossierContent()}
          </div>

          {/* Right Column: Dedicated Warm-Paper Dossier or All Africa Overview (xl+) */}
          <aside className="hidden min-w-0 flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] xl:flex xl:h-[calc(100dvh-154px)] xl:min-h-[540px] xl:max-h-[780px]">
            {renderDesktopDossierContent()}
          </aside>
        </div>
      </section>
    </div>
  )
}
