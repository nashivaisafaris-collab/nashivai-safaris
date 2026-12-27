'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  CaretDown,
  Check,
  Eye,
  Heart,
  MapPin,
  Minus,
  PaperPlaneTilt,
  Plus,
  X,
} from '@phosphor-icons/react'
import {
  getCountryFlagSrc,
  getCountryName,
  sortCountriesByPriority,
} from '@/lib/africanCountries'
import { trackEvent } from '@/lib/analytics'
import { assetPath, formatUsd, getPeakWindowLabel, MONTH_FULL, MONTH_SHORT } from '@/lib/format'
import {
  clearSubmittedEnquiry,
  loadSubmittedEnquiry,
  saveSubmittedEnquiry,
} from '@/lib/submissionStorage'
import type { ContactInfo, Destination, Enquiry, Trip } from '@/lib/types'
import { CustomSelect } from './CustomSelect'
import { SubmissionConfirmation } from './SubmissionConfirmation'
import { useToast } from './ToastProvider'
import { useWorkspace } from './WorkspaceContext'

interface ExpeditionPlannerProps {
  trips: Trip[]
  countries: Destination[]
  parks: Destination[]
  contact: ContactInfo
}

const DURATIONS = ['4 to 5 days', '6 to 8 days', '9 to 12 days', '13+ days'] as const

const SAFARI_STYLES = [
  'Luxury Lodge',
  'Tented Camp',
  'Midrange Classic',
  'Budget Overland',
  'Kilimanjaro Climb',
  'Gorilla & Primate',
] as const

const BUDGETS = [
  'Under $2,500 pp',
  '$2,500 to $4,000 pp',
  '$4,000 to $6,500 pp',
  '$6,500+ pp',
  'Flexible, advise me',
] as const

const GROUPS = [
  'Couple',
  'Family',
  'Friends',
  'Solo',
  'Honeymoon',
  'Private Photographic Group',
] as const

function mapInitialStyle(raw: string | null): string {
  if (!raw) return 'Luxury Lodge'
  const lower = raw.toLowerCase()
  const exact = SAFARI_STYLES.find((s) => s.toLowerCase() === lower)
  if (exact) return exact
  if (lower.includes('mid')) return 'Midrange Classic'
  if (lower.includes('camp')) return 'Budget Overland'
  if (lower.includes('trek') || lower.includes('kili') || lower.includes('mountain')) {
    return 'Kilimanjaro Climb'
  }
  if (lower.includes('gorilla') || lower.includes('primate')) return 'Gorilla & Primate'
  if (lower.includes('migration') || lower.includes('tent')) return 'Tented Camp'
  return 'Luxury Lodge'
}

function durationFromDays(days: number): string {
  if (days <= 5) return '4 to 5 days'
  if (days <= 8) return '6 to 8 days'
  if (days <= 12) return '9 to 12 days'
  return '13+ days'
}

function scoreStyleMatch(trip: Trip, selectedStyle: string): number {
  const hay = `${trip.style} ${trip.type} ${trip.title}`.toLowerCase()
  switch (selectedStyle) {
    case 'Luxury Lodge':
      return trip.style === 'Luxury Lodge' ? 3.5 : 0
    case 'Tented Camp':
      return hay.includes('migration') || hay.includes('tent') || trip.style === 'Luxury Lodge'
        ? 3.2
        : 0
    case 'Midrange Classic':
      return trip.style === 'Mid-Range Lodge' ? 3.5 : 0
    case 'Budget Overland':
      return trip.style === 'Camping Safari' ? 3.5 : 0
    case 'Kilimanjaro Climb':
      return trip.style === 'Mountain Trek' || hay.includes('kilimanjaro') ? 4.5 : 0
    case 'Gorilla & Primate':
      return hay.includes('gorilla') || hay.includes('primate') || hay.includes('chimp') ? 4.5 : 0
    default:
      return 0
  }
}

export function ExpeditionPlanner({
  trips,
  countries,
  parks,
  contact,
}: ExpeditionPlannerProps) {
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const { savedTrips, plannedParks, openQuickPeek } = useWorkspace()

  const tripById = useMemo(
    () => new Map(trips.map((t) => [t.id.toUpperCase(), t])),
    [trips],
  )

  const orderedCountries = useMemo(() => sortCountriesByPriority(countries), [countries])
  const validCountryIds = useMemo(() => new Set(orderedCountries.map((c) => c.id)), [orderedCountries])
  const countryById = useMemo(
    () => new Map(orderedCountries.map((c) => [c.id, c])),
    [orderedCountries],
  )

  const countryCards = useMemo(
    () =>
      orderedCountries.map((c) => ({
        country: c,
        flagSrc: getCountryFlagSrc(c.id, c.flag),
        peakWindow: getPeakWindowLabel(c),
        parkCount: parks.filter((p) => p.country === c.id).length,
      })),
    [orderedCountries, parks],
  )

  const initialAttached = useMemo(() => {
    const out: string[] = []
    const single = searchParams.get('trip')
    const multi = searchParams.get('trips')
    if (single && tripById.has(single.toUpperCase())) out.push(single.toUpperCase())
    if (multi) {
      for (const raw of multi.split(',')) {
        const up = raw.trim().toUpperCase()
        if (up && tripById.has(up) && !out.includes(up)) out.push(up)
      }
    }
    return out
  }, [searchParams, tripById])

  const matchedParkParam = useMemo(() => {
    const raw = (searchParams.get('park') || searchParams.get('place') || '').trim().toLowerCase()
    if (!raw) return null
    return (
      parks.find((p) => p.id.toLowerCase() === raw || p.name.toLowerCase() === raw) || null
    )
  }, [searchParams, parks])

  const initialCountries = useMemo(() => {
    const countryParam = searchParams.get('country')
    if (countryParam) {
      const valid = countryParam
        .split(',')
        .map((c) => c.trim().toLowerCase())
        .filter((c) => validCountryIds.has(c))
      if (valid.length > 0) return Array.from(new Set(valid))
    }
    if (matchedParkParam) return [matchedParkParam.country]
    const fromAttached = initialAttached
      .map((id) => tripById.get(id)?.country)
      .filter((c): c is string => Boolean(c))
    if (fromAttached.length > 0) return Array.from(new Set(fromAttached))
    return ['tanzania']
  }, [searchParams, matchedParkParam, initialAttached, tripById, validCountryIds])

  const initialPlaces = useMemo(() => {
    if (matchedParkParam) return [matchedParkParam.name]
    const rawPlace = searchParams.get('place')?.trim()
    if (rawPlace) return [rawPlace]
    const firstAttached = initialAttached[0] ? tripById.get(initialAttached[0]) : null
    if (firstAttached && firstAttached.stops.length > 0) {
      return firstAttached.stops.slice(0, 3)
    }
    return []
  }, [matchedParkParam, searchParams, initialAttached, tripById])

  const initialMonths = useMemo(() => {
    const raw = searchParams.get('month')
    if (!raw) return ['July']
    if (raw.toLowerCase() === 'flexible') return []
    const parsed = raw
      .split(',')
      .map((m) => m.trim())
      .filter((m) => MONTH_FULL.includes(m as (typeof MONTH_FULL)[number]))
    return parsed.length > 0 ? parsed : ['July']
  }, [searchParams])

  const firstAttachedTrip = initialAttached[0] ? tripById.get(initialAttached[0]) : null

  const hasUrlLocationOverride = Boolean(
    searchParams.get('country') || searchParams.get('park') || searchParams.get('place'),
  )

  const syncedMapParksRef = useRef(false)
  const [importedMapParkNames, setImportedMapParkNames] = useState<string[]>([])

  // Form State
  const [selectedCountries, setSelectedCountries] = useState<string[]>(initialCountries)
  const [selectedPlaces, setSelectedPlaces] = useState<string[]>(initialPlaces)
  const [activeParkCountry, setActiveParkCountry] = useState<string>(
    () => initialCountries[0] || orderedCountries[0]?.id || 'tanzania',
  )
  const [showAllMobileParks, setShowAllMobileParks] = useState(false)
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false)

  // Hydrate countries & reserves added from the interactive Africa Map (/map)
  useEffect(() => {
    if (hasUrlLocationOverride || syncedMapParksRef.current || plannedParks.length === 0) return
    syncedMapParksRef.current = true

    const mapCountries = Array.from(
      new Set(
        plannedParks
          .map((p) => p.country)
          .filter((c) => validCountryIds.has(c)),
      ),
    )
    const mapParkNames = plannedParks.map((p) => p.name)

    if (mapCountries.length > 0) {
      setSelectedCountries((prev) =>
        initialAttached.length > 0
          ? Array.from(new Set([...prev, ...mapCountries]))
          : mapCountries,
      )
      setActiveParkCountry(mapCountries[0])
    }
    if (mapParkNames.length > 0) {
      setSelectedPlaces((prev) => Array.from(new Set([...prev, ...mapParkNames])))
      setImportedMapParkNames(mapParkNames)
    }
  }, [plannedParks, hasUrlLocationOverride, initialAttached.length, validCountryIds])
  const searchParamsKey = searchParams.toString()
  const stayParam = (searchParams.get('stay') || '').trim()
  const experienceParam = (searchParams.get('experience') || '').trim()
  const hasPlannerIntent = Boolean(
    searchParams.get('trip') ||
      searchParams.get('trips') ||
      searchParams.get('country') ||
      searchParams.get('park') ||
      searchParams.get('place') ||
      searchParams.get('month') ||
      searchParams.get('style') ||
      searchParams.get('group') ||
      searchParams.get('adults') ||
      stayParam ||
      experienceParam ||
      searchParams.get('from') ||
      searchParams.get('new'),
  )

  const initialDuration = useMemo(
    () => (firstAttachedTrip ? durationFromDays(firstAttachedTrip.days) : '6 to 8 days'),
    [firstAttachedTrip],
  )
  const initialStyle = useMemo(
    () => mapInitialStyle(searchParams.get('style') || firstAttachedTrip?.style || null),
    [searchParams, firstAttachedTrip],
  )
  const initialGroup = useMemo(() => {
    const raw = (searchParams.get('group') || '').trim()
    if (!raw) return 'Couple'
    const matched = GROUPS.find((g) => g.toLowerCase() === raw.toLowerCase())
    return matched || 'Couple'
  }, [searchParams])
  const initialAdults = useMemo(() => {
    const raw = Number(searchParams.get('adults'))
    if (Number.isFinite(raw) && raw >= 1 && raw <= 16) return Math.round(raw)
    const grp = (searchParams.get('group') || '').trim().toLowerCase()
    if (grp === 'solo') return 1
    if (grp === 'family') return 4
    if (grp === 'friends') return 4
    if (grp.includes('group')) return 6
    return 2
  }, [searchParams])
  const initialMessage = useMemo(() => {
    if (firstAttachedTrip) {
      return `I would love to tailor ${firstAttachedTrip.title} (${firstAttachedTrip.id}).`
    }
    if (stayParam) {
      return `I would love to include ${stayParam} in my safari.`
    }
    if (experienceParam) {
      return `I would love to plan my safari around ${experienceParam}.`
    }
    return ''
  }, [firstAttachedTrip, stayParam, experienceParam])

  const [selectedMonths, setSelectedMonths] = useState<string[]>(initialMonths)
  const [duration, setDuration] = useState<string>(initialDuration)
  const [style, setStyle] = useState<string>(initialStyle)
  const [budget, setBudget] = useState<string>('$4,000 to $6,500 pp')
  const [adults, setAdults] = useState<number>(initialAdults)
  const [childrenCount, setChildrenCount] = useState<number>(0)
  const [group, setGroup] = useState<string>(initialGroup)
  const [attachedCodes, setAttachedCodes] = useState<string[]>(initialAttached)

  const [name, setName] = useState('')
  const [reply, setReply] = useState('')
  const [message, setMessage] = useState<string>(initialMessage)

  const [fieldErrors, setFieldErrors] = useState<{
    name?: string
    reply?: string
    general?: string
  }>({})
  const [submitting, setSubmitting] = useState(false)
  const [confirmation, setConfirmation] = useState<Enquiry | null>(null)
  const [savedAt, setSavedAt] = useState<number | undefined>(undefined)
  const lastAppliedParamsRef = useRef(searchParamsKey)

  useEffect(() => {
    if (hasPlannerIntent) {
      clearSubmittedEnquiry('planner')
      setConfirmation(null)
      setSavedAt(undefined)

      if (lastAppliedParamsRef.current !== searchParamsKey) {
        lastAppliedParamsRef.current = searchParamsKey
        setSelectedCountries(initialCountries)
        setSelectedPlaces(initialPlaces)
        setActiveParkCountry(initialCountries[0] || orderedCountries[0]?.id || 'tanzania')
        setSelectedMonths(initialMonths)
        setDuration(initialDuration)
        setStyle(initialStyle)
        setGroup(initialGroup)
        setAdults(initialAdults)
        setAttachedCodes(initialAttached)
        setMessage(initialMessage)
        setShowAllMobileParks(false)
        setFieldErrors({})
      }
      return
    }

    lastAppliedParamsRef.current = searchParamsKey
    const stored = loadSubmittedEnquiry('planner')
    if (stored) {
      setConfirmation(stored.enquiry)
      setSavedAt(stored.savedAt)
    }
  }, [
    hasPlannerIntent,
    searchParamsKey,
    initialCountries,
    initialPlaces,
    orderedCountries,
    initialMonths,
    initialDuration,
    initialStyle,
    initialGroup,
    initialAdults,
    initialAttached,
    initialMessage,
  ])

  const parksByCountry = useMemo(() => {
    const grouped = new Map<string, Destination[]>()
    for (const park of parks) {
      const list = grouped.get(park.country)
      if (list) list.push(park)
      else grouped.set(park.country, [park])
    }
    return grouped
  }, [parks])

  const parkCountryByName = useMemo(() => {
    const map = new Map<string, string>()
    for (const park of parks) {
      map.set(park.name, park.country)
    }
    return map
  }, [parks])

  const parkTabCountries = useMemo(() => {
    const source =
      selectedCountries.length > 0
        ? orderedCountries.filter((c) => selectedCountries.includes(c.id))
        : orderedCountries
    return source.filter((c) => (parksByCountry.get(c.id)?.length || 0) > 0)
  }, [orderedCountries, selectedCountries, parksByCountry])

  const effectiveParkCountry = useMemo(() => {
    if (parkTabCountries.some((c) => c.id === activeParkCountry)) {
      return activeParkCountry
    }
    return parkTabCountries[0]?.id || ''
  }, [parkTabCountries, activeParkCountry])

  const activeCountryParks = useMemo(
    () => (effectiveParkCountry ? parksByCountry.get(effectiveParkCountry) || [] : []),
    [effectiveParkCountry, parksByCountry],
  )

  const selectedCountByCountry = useMemo(() => {
    const counts = new Map<string, number>()
    for (const placeName of selectedPlaces) {
      const cid = parkCountryByName.get(placeName)
      if (cid) counts.set(cid, (counts.get(cid) || 0) + 1)
    }
    return counts
  }, [selectedPlaces, parkCountryByName])

  const activeMapImportedCount = useMemo(
    () => importedMapParkNames.filter((parkName) => selectedPlaces.includes(parkName)).length,
    [importedMapParkNames, selectedPlaces],
  )

  // Months that are "peak" in at least one selected country
  const peakMonthIndices = useMemo(() => {
    const activeSet =
      selectedCountries.length > 0 ? new Set(selectedCountries) : validCountryIds
    const peakSet = new Set<number>()
    orderedCountries.forEach((c) => {
      if (!activeSet.has(c.id)) return
      ;(c.months || []).forEach((m, idx) => {
        if (m.tone === 'peak') peakSet.add(idx)
      })
    })
    return peakSet
  }, [orderedCountries, selectedCountries, validCountryIds])

  const toggleCountry = (cid: string) => {
    const exists = selectedCountries.includes(cid)
    if (!exists) {
      setSelectedCountries((prev) => (prev.includes(cid) ? prev : [...prev, cid]))
      setActiveParkCountry(cid)
      setShowAllMobileParks(false)
      return
    }
    const next = selectedCountries.filter((x) => x !== cid)
    setSelectedCountries(next)
    if (activeParkCountry === cid) {
      setActiveParkCountry(next[0] || orderedCountries[0]?.id || 'tanzania')
      setShowAllMobileParks(false)
    }
  }

  const togglePlace = (placeName: string, parkCountry?: string) => {
    const exists = selectedPlaces.includes(placeName)
    if (exists) {
      setSelectedPlaces((prev) => prev.filter((x) => x !== placeName))
      return
    }
    setSelectedPlaces((prev) => (prev.includes(placeName) ? prev : [...prev, placeName]))
    if (parkCountry && !selectedCountries.includes(parkCountry)) {
      setSelectedCountries((curr) =>
        curr.includes(parkCountry) ? curr : [...curr, parkCountry],
      )
      setActiveParkCountry(parkCountry)
    }
  }

  const toggleMonth = (fullMonth: string) => {
    setSelectedMonths((prev) =>
      prev.includes(fullMonth)
        ? prev.filter((m) => m !== fullMonth)
        : [...prev, fullMonth].sort(
            (a, b) =>
              MONTH_FULL.indexOf(a as (typeof MONTH_FULL)[number]) -
              MONTH_FULL.indexOf(b as (typeof MONTH_FULL)[number]),
          ),
    )
  }

  const toggleAttach = (code: string) => {
    const upper = code.toUpperCase()
    setAttachedCodes((prev) =>
      prev.includes(upper) ? prev.filter((x) => x !== upper) : [...prev, upper],
    )
  }

  const monthsDisplay = useMemo(() => {
    if (selectedMonths.length === 0) return 'Flexible'
    return selectedMonths
      .map((m) => {
        const idx = MONTH_FULL.indexOf(m as (typeof MONTH_FULL)[number])
        return idx >= 0 ? MONTH_SHORT[idx] : m
      })
      .join(', ')
  }, [selectedMonths])

  const monthsPayload = useMemo(() => {
    if (selectedMonths.length === 0) return 'Flexible'
    return selectedMonths.join(', ')
  }, [selectedMonths])

  const matchingRoutes = useMemo(() => {
    const targetDays =
      duration === '4 to 5 days'
        ? 5
        : duration === '6 to 8 days'
          ? 7
          : duration === '9 to 12 days'
            ? 10
            : 14

    return trips
      .map((trip) => {
        let score = 0
        if (selectedCountries.length === 0 || selectedCountries.includes(trip.country)) {
          score += 5
        }
        score += scoreStyleMatch(trip, style)
        if (Math.abs(trip.days - targetDays) <= 2) score += 2
        if (selectedPlaces.length > 0) {
          const hay = `${trip.title} ${trip.stops.join(' ')}`.toLowerCase()
          for (const pl of selectedPlaces) {
            if (hay.includes(pl.toLowerCase())) score += 2.5
          }
        }
        if (selectedMonths.length > 0 && trip.bestTime) {
          const bt = trip.bestTime.toLowerCase()
          for (const m of selectedMonths) {
            const idx = MONTH_FULL.indexOf(m as (typeof MONTH_FULL)[number])
            const short = idx >= 0 ? MONTH_SHORT[idx].toLowerCase() : ''
            if (bt.includes(m.toLowerCase()) || (short && bt.includes(short))) {
              score += 1.5
            }
          }
        }
        if (attachedCodes.includes(trip.id.toUpperCase())) score += 4
        return { trip, score }
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((item) => item.trip)
  }, [trips, selectedCountries, style, duration, selectedPlaces, selectedMonths, attachedCodes])

  const indicativeBand = useMemo(() => {
    const partyFactor = adults + childrenCount * 0.7
    const attachedPrices = attachedCodes
      .map((code) => tripById.get(code)?.fromPrice)
      .filter((p): p is number => typeof p === 'number' && Number.isFinite(p))

    if (attachedPrices.length > 0) {
      const minPp = Math.min(...attachedPrices)
      const maxPp = Math.max(...attachedPrices)
      const estLow = Math.round(minPp * partyFactor)
      const estHigh = Math.round(
        (attachedPrices.length > 1 ? maxPp : minPp * 1.2) * partyFactor,
      )
      return {
        label: 'Attached route guide',
        value: `${formatUsd(estLow)} to ${formatUsd(estHigh)}`,
        sub: `Est. total for ${adults + childrenCount} ${adults + childrenCount === 1 ? 'traveller' : 'travellers'}`,
      }
    }

    const ranges: Record<string, [number, number] | null> = {
      'Under $2,500 pp': [1750, 2500],
      '$2,500 to $4,000 pp': [2500, 4000],
      '$4,000 to $6,500 pp': [4000, 6500],
      '$6,500+ pp': [6500, 9500],
      'Flexible, advise me': null,
    }
    const band = ranges[budget]
    if (!band) return null

    const low = Math.round(band[0] * partyFactor)
    const high = Math.round(band[1] * partyFactor)
    return {
      label: 'Indicative party band',
      value: budget === '$6,500+ pp' ? `From ${formatUsd(low)}` : `${formatUsd(low)} to ${formatUsd(high)}`,
      sub: `Based on ${adults} ${adults === 1 ? 'adult' : 'adults'}${childrenCount > 0 ? ` + ${childrenCount} ${childrenCount === 1 ? 'child' : 'children'}` : ''}`,
    }
  }, [adults, childrenCount, attachedCodes, tripById, budget])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const errs: { name?: string; reply?: string } = {}
    if (name.trim().length < 2) errs.name = 'Please enter your full name.'
    if (reply.trim().length < 3) {
      errs.reply = 'Please enter an email address or WhatsApp number.'
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      const firstId = errs.name ? 'planner-name' : 'planner-reply'
      document.getElementById(firstId)?.focus()
      return
    }

    setFieldErrors({})
    setSubmitting(true)

    const primaryPackage = attachedCodes[0] || null
    const extraRoutesNote =
      attachedCodes.length > 1 ? `\nAttached safaris: ${attachedCodes.join(', ')}` : ''

    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'planner',
          packageCode: primaryPackage,
          name: name.trim(),
          reply: reply.trim(),
          message: `${message.trim()}${extraRoutesNote}`.trim(),
          preferences: {
            countries: selectedCountries,
            places: selectedPlaces,
            style,
            month: monthsPayload,
            group,
            adults,
            children: childrenCount,
            duration,
            budget,
          },
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setFieldErrors({ general: data?.error || 'Could not send your safari brief right now.' })
        return
      }
      const stored = saveSubmittedEnquiry('planner', data.enquiry)
      trackEvent('safari_brief_submitted', {
        refCode: data.refCode,
        countryCount: selectedCountries.length,
        duration,
        style,
        hasPackage: Boolean(primaryPackage),
      })
      setConfirmation(stored.enquiry)
      setSavedAt(stored.savedAt)
      if (typeof window !== 'undefined' && window.location.search) {
        window.history.replaceState(null, '', '/plan')
      }
      toast({
        title: `Safari brief received (${data.refCode})`,
        description: 'Our Nashivai specialists will reply with a tailored proposal.',
        tone: 'success',
      })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      setFieldErrors({ general: 'Network interrupted. Please retry submission.' })
    } finally {
      setSubmitting(false)
    }
  }

  const MOBILE_VISIBLE_PARKS = 8
  const mobileHiddenParksCount = useMemo(() => {
    if (showAllMobileParks || activeCountryParks.length <= MOBILE_VISIBLE_PARKS) return 0
    return activeCountryParks.filter(
      (park, idx) => idx >= MOBILE_VISIBLE_PARKS && !selectedPlaces.includes(park.name),
    ).length
  }, [activeCountryParks, selectedPlaces, showAllMobileParks])

  const activeCountryMeta = effectiveParkCountry ? countryById.get(effectiveParkCountry) : undefined
  const activeCountryFlagSrc = effectiveParkCountry
    ? getCountryFlagSrc(effectiveParkCountry, activeCountryMeta?.flag)
    : ''

  const mobileCountriesSummary = useMemo(() => {
    if (selectedCountries.length === 0) return 'Open to advice'
    const names = selectedCountries.map((cid) => getCountryName(cid))
    return names.length <= 2 ? names.join(', ') : `${names[0]}, ${names[1]} +${names.length - 2}`
  }, [selectedCountries])

  if (confirmation) {
    return (
      <SubmissionConfirmation
        enquiry={confirmation}
        contact={contact}
        countries={orderedCountries}
        tripTitle={
          confirmation.packageCode ? tripById.get(confirmation.packageCode)?.title : undefined
        }
        savedAt={savedAt}
        variant="full"
        onStartAnother={() => {
          clearSubmittedEnquiry('planner')
          setConfirmation(null)
          setSavedAt(undefined)
          setSelectedCountries([])
          setSelectedPlaces([])
          setActiveParkCountry(orderedCountries[0]?.id || 'tanzania')
          setImportedMapParkNames([])
          setShowAllMobileParks(false)
          setMobileSummaryOpen(false)
          setSelectedMonths([])
          setDuration('6 to 8 days')
          setStyle('Luxury Lodge')
          setBudget('$4,000 to $6,500 pp')
          setAdults(2)
          setChildrenCount(0)
          setGroup('Couple')
          setAttachedCodes([])
          setName('')
          setReply('')
          setMessage('')
          setFieldErrors({})
          if (typeof window !== 'undefined' && window.location.search) {
            window.history.replaceState(null, '', '/plan')
          }
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
      />
    )
  }

  return (
    <div className="bg-[#F4F1EC] pb-10 text-[#262421] sm:pb-14">
      {/* Compact Single-Row Top Header Bar (Fits all 6 country cards cleanly above the fold) */}
      <div className="border-b border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-8 sm:py-3.5 lg:px-10">
          <h1 className="font-editorial text-[25px] font-light leading-none text-[#262421] sm:text-[32px]">
            Plan your trip
          </h1>
          <div className="flex items-center gap-3 text-[12px] font-light text-[#5E5850] sm:text-[12.5px]">
            <span className="rounded-[3px] border border-[#B87352]/30 bg-[#B87352]/10 px-2.5 py-0.5 font-normal text-[#8C4E31] sm:py-1">
              4 quick steps
            </span>
            <span className="hidden sm:inline">Personal reply from Nashivai within 24 hours</span>
          </div>
        </div>
      </div>

      {/* 12-Column Split Workspace */}
      <div className="mx-auto max-w-[1320px] px-4 pt-3.5 sm:px-8 sm:pt-5 lg:px-10">
        <form onSubmit={handleSubmit} noValidate className="grid items-start gap-4 lg:grid-cols-12 lg:gap-6">
          {/* Left 8 Columns: 4 Steps + Matching Routes */}
          <div className="min-w-0 space-y-3.5 sm:space-y-5 lg:col-span-8">
            {/* Step 01: Choose Your Countries */}
            <fieldset className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-3.5 sm:p-5">
              <legend className="sr-only">Step 01: Choose your countries</legend>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(43,41,38,0.1)] pb-2.5 sm:pb-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-[11px] font-medium tracking-[0.06em] uppercase text-[#8C4E31] sm:text-[11.5px]">
                    Step 01
                  </span>
                  <h2 className="font-editorial text-[21px] font-light leading-none text-[#262421] sm:text-[24px]">
                    Choose your countries
                  </h2>
                </div>
                <span className="tabular-nums rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-2 py-0.5 text-[11.5px] font-normal text-[#5E5850] sm:px-2.5 sm:text-[12px]">
                  {`${selectedCountries.length} selected`}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:mt-3.5 sm:grid-cols-3 sm:gap-3">
                {countryCards.map(({ country, flagSrc, peakWindow, parkCount }) => {
                  const active = selectedCountries.includes(country.id)
                  return (
                    <button
                      key={country.id}
                      type="button"
                      onClick={() => toggleCountry(country.id)}
                      aria-pressed={active}
                      className={`tactile editorial-card group relative aspect-[16/9] overflow-hidden rounded-[4px] border text-left sm:aspect-[16/10] ${
                        active
                          ? 'border-[#B87352] ring-2 ring-[#B87352]/75'
                          : 'border-[rgba(43,41,38,0.14)] hover:border-[rgba(43,41,38,0.34)]'
                      }`}
                    >
                      <img
                        src={assetPath(country.pic)}
                        alt={country.name}
                        loading="lazy"
                        className="editorial-img h-full w-full object-cover"
                      />
                      <div
                        aria-hidden="true"
                        className={`absolute inset-0 transition-colors ${
                          active
                            ? 'bg-gradient-to-t from-[#1D1C19]/92 via-[#1D1C19]/35 to-[#B87352]/18'
                            : 'bg-gradient-to-t from-[#1D1C19]/88 via-[#1D1C19]/28 to-transparent'
                        }`}
                      />

                      {flagSrc ? (
                        <img
                          src={flagSrc}
                          alt=""
                          aria-hidden="true"
                          className="absolute top-2 left-2 h-3 w-4.5 rounded-[2px] border border-white/30 object-cover shadow-xs sm:top-2.5 sm:left-2.5 sm:h-3.5 sm:w-5"
                        />
                      ) : null}

                      <span
                        className={`absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full border transition-colors sm:top-2.5 sm:right-2.5 sm:h-6 sm:w-6 ${
                          active
                            ? 'border-white bg-[#B87352] text-white'
                            : 'border-white/45 bg-[#1D1C19]/55 text-transparent'
                        }`}
                      >
                        <Check size={11} weight="bold" />
                      </span>

                      <div className="absolute right-2 bottom-2 left-2 sm:right-2.5 sm:bottom-2.5 sm:left-2.5">
                        <span className="block font-editorial text-[17.5px] font-normal leading-tight text-white sm:text-[22px]">
                          {country.name}
                        </span>
                        <span className="tabular-nums mt-0.5 block truncate text-[10.5px] font-light text-[#E3A98A] sm:text-[11px]">
                          {`${parkCount} reserves · ${peakWindow}`}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>

              {parkTabCountries.length > 0 && (
                <div className="mt-3.5 border-t border-[rgba(43,41,38,0.1)] pt-3 sm:mt-4 sm:pt-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {parkTabCountries.length === 1 && activeCountryFlagSrc ? (
                        <img
                          src={activeCountryFlagSrc}
                          alt=""
                          aria-hidden="true"
                          className="h-3 w-4 rounded-[1px] border border-black/10 object-cover"
                        />
                      ) : null}
                      <span className="text-[12px] font-normal text-[#5E5850]">
                        <span>
                          {parkTabCountries.length === 1 && activeCountryMeta
                            ? `${activeCountryMeta.name} reserves & islands`
                            : 'Optional reserves & islands'}
                        </span>{' '}
                        <span className="tabular-nums text-[#867E74]">
                          {`(${selectedPlaces.length} selected)`}
                        </span>
                      </span>
                      {activeMapImportedCount > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-[3px] border border-[#B87352]/30 bg-[#B87352]/10 px-2 py-0.5 tabular-nums text-[11px] font-normal text-[#8C4E31]">
                          <MapPin size={11} className="text-[#B87352]" />
                          <span>{`${activeMapImportedCount} added from Map`}</span>
                        </span>
                      ) : null}
                    </div>
                    {selectedPlaces.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedPlaces([])}
                        className="tactile whitespace-nowrap text-[12px] font-normal text-[#8C4E31] hover:text-[#B87352]"
                      >
                        Clear parks
                      </button>
                    )}
                  </div>

                  {/* Cross-country picked reserves bar so multi-country picks always stay visible */}
                  {selectedPlaces.length > 0 && parkTabCountries.length > 1 && (
                    <div className="mt-2 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar sm:flex-wrap sm:overflow-visible sm:pb-0">
                      {selectedPlaces.map((placeName) => {
                        const cid = parkCountryByName.get(placeName)
                        const flagSrc = cid
                          ? getCountryFlagSrc(cid, countryById.get(cid)?.flag)
                          : ''
                        return (
                          <button
                            key={placeName}
                            type="button"
                            onClick={() => togglePlace(placeName, cid)}
                            aria-label={`Remove ${placeName}`}
                            className="tactile inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[#B87352]/40 bg-[#B87352]/12 px-2 py-0.5 text-[11.5px] font-normal text-[#8C4E31] hover:border-[#B87352]"
                          >
                            {flagSrc ? (
                              <img
                                src={flagSrc}
                                alt=""
                                aria-hidden="true"
                                className="h-2.5 w-3.5 rounded-[1px] border border-black/10 object-cover"
                              />
                            ) : null}
                            <span>{placeName}</span>
                            <X size={10} weight="bold" />
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {/* Country reserve tabs when browsing 0 or 2+ countries */}
                  {parkTabCountries.length > 1 && (
                    <div
                      role="tablist"
                      aria-label="Browse reserves by country"
                      className="-mx-3.5 mt-2.5 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-3.5 pb-1 no-scrollbar sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
                    >
                      {parkTabCountries.map((country) => {
                        const isActiveTab = country.id === effectiveParkCountry
                        const flagSrc = getCountryFlagSrc(country.id, country.flag)
                        const totalCount = parksByCountry.get(country.id)?.length || 0
                        const pickedCount = selectedCountByCountry.get(country.id) || 0
                        return (
                          <button
                            key={country.id}
                            type="button"
                            role="tab"
                            aria-selected={isActiveTab}
                            onClick={() => {
                              setActiveParkCountry(country.id)
                              setShowAllMobileParks(false)
                            }}
                            className={`tactile inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[3px] border px-2.5 py-1 text-[12px] ${
                              isActiveTab
                                ? 'border-[#262421] bg-[#262421] font-normal text-[#FCFBF8]'
                                : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:text-[#262421]'
                            }`}
                          >
                            {flagSrc ? (
                              <img
                                src={flagSrc}
                                alt=""
                                aria-hidden="true"
                                className="h-2.5 w-3.5 rounded-[1px] border border-black/15 object-cover"
                              />
                            ) : null}
                            <span>{country.name}</span>
                            <span
                              className={`tabular-nums rounded-[2px] px-1 text-[10.5px] leading-4 ${
                                pickedCount > 0
                                  ? 'bg-[#B87352] font-medium text-white'
                                  : isActiveTab
                                    ? 'bg-white/15 text-[#E3A98A]'
                                    : 'bg-black/5 text-[#867E74]'
                              }`}
                            >
                              {pickedCount > 0 ? pickedCount : totalCount}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {/* Active country's reserves (zero truncation; compact expandable grid on mobile) */}
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {activeCountryParks.map((park, idx) => {
                      const active = selectedPlaces.includes(park.name)
                      const hideOnMobile =
                        !showAllMobileParks && !active && idx >= MOBILE_VISIBLE_PARKS
                      return (
                        <button
                          key={park.id}
                          type="button"
                          onClick={() => togglePlace(park.name, park.country)}
                          aria-pressed={active}
                          className={`tactile whitespace-nowrap rounded-[3px] border px-2.5 py-1 text-[12px] ${
                            hideOnMobile ? 'hidden sm:inline-flex' : 'inline-flex'
                          } items-center gap-1 ${
                            active
                              ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                              : 'border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.28)] hover:text-[#262421]'
                          }`}
                        >
                          {active ? <Check size={10} weight="bold" /> : null}
                          <span>{park.name}</span>
                        </button>
                      )
                    })}

                    {mobileHiddenParksCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowAllMobileParks(true)}
                        className="tactile inline-flex items-center whitespace-nowrap rounded-[3px] border border-dashed border-[#B87352]/55 bg-[#B87352]/8 px-2.5 py-1 tabular-nums text-[12px] font-normal text-[#8C4E31] sm:hidden"
                      >
                        {`+${mobileHiddenParksCount} more`}
                      </button>
                    )}

                    {showAllMobileParks && activeCountryParks.length > MOBILE_VISIBLE_PARKS && (
                      <button
                        type="button"
                        onClick={() => setShowAllMobileParks(false)}
                        className="tactile inline-flex items-center whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-2.5 py-1 text-[12px] font-normal text-[#5E5850] sm:hidden"
                      >
                        Show fewer
                      </button>
                    )}
                  </div>
                </div>
              )}
            </fieldset>

            {/* Step 02: Season & Pace */}
            <fieldset className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-3.5 sm:p-5 lg:p-6">
              <legend className="sr-only">Step 02: Season and pace</legend>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(43,41,38,0.1)] pb-2.5 sm:pb-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-[11px] font-medium tracking-[0.06em] uppercase text-[#8C4E31] sm:text-[11.5px]">
                    Step 02
                  </span>
                  <h2 className="font-editorial text-[21px] font-light leading-none text-[#262421] sm:text-[24px]">
                    Season &amp; pace
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-light text-[#867E74] sm:text-[11.5px]">
                  <span className="h-2 w-2 rounded-full bg-[#B87352]" />
                  <span className="sm:hidden">Peak month</span>
                  <span className="hidden sm:inline">Peak month for selected countries</span>
                </span>
              </div>

              {/* 12-Month Multi-Select Grid (symmetrical 4x3 on mobile, 6x2 on tablet/desktop) */}
              <div className="mt-3 sm:mt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-medium text-[#262421]">
                    Preferred travel months
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedMonths([])}
                    aria-pressed={selectedMonths.length === 0}
                    className={`tactile whitespace-nowrap rounded-[3px] border px-2.5 py-1 text-[11.5px] ${
                      selectedMonths.length === 0
                        ? 'border-[#262421] bg-[#262421] font-normal text-white'
                        : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:text-[#262421]'
                    }`}
                  >
                    Flexible dates
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-1.5 sm:mt-2.5 sm:grid-cols-6 sm:gap-2">
                  {MONTH_SHORT.map((short, idx) => {
                    const full = MONTH_FULL[idx]
                    const active = selectedMonths.includes(full)
                    const isPeak = peakMonthIndices.has(idx)
                    return (
                      <button
                        key={short}
                        type="button"
                        onClick={() => toggleMonth(full)}
                        aria-pressed={active}
                        title={
                          isPeak
                            ? `${full}: peak season for your selected countries`
                            : full
                        }
                        className={`tactile flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] border px-2 py-1.5 text-[12px] sm:px-2.5 sm:py-2 sm:text-[12.5px] ${
                          active
                            ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                            : isPeak
                              ? 'border-[#B87352]/35 bg-[#B87352]/8 font-normal text-[#262421] hover:border-[#B87352]'
                              : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:text-[#262421]'
                        }`}
                      >
                        <span>{short}</span>
                        {isPeak && (
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${
                              active ? 'bg-white' : 'bg-[#B87352]'
                            }`}
                          />
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Duration & Budget (single-row swipe rails on mobile, wrapped grids on desktop) */}
              <div className="mt-3.5 grid gap-3.5 border-t border-[rgba(43,41,38,0.1)] pt-3.5 sm:mt-5 sm:grid-cols-2 sm:gap-5 sm:pt-5">
                <div className="min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[12.5px] font-medium text-[#262421]">Duration</span>
                    <span className="truncate text-[11.5px] font-normal text-[#8C4E31] sm:hidden">
                      {duration}
                    </span>
                  </div>
                  <div className="-mx-3.5 mt-2 flex flex-nowrap gap-1.5 overflow-x-auto px-3.5 pb-0.5 no-scrollbar sm:mx-0 sm:mt-2.5 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:px-0 sm:pb-0">
                    {DURATIONS.map((d) => {
                      const active = duration === d
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDuration(d)}
                          aria-pressed={active}
                          className={`tactile shrink-0 whitespace-nowrap rounded-[3px] border px-3 py-1.5 text-[12px] sm:px-3.5 sm:py-2 sm:text-[12.5px] ${
                            active
                              ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                              : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:text-[#262421]'
                          }`}
                        >
                          {d}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[12.5px] font-medium text-[#262421]">
                      Budget per person
                    </span>
                    <span className="tabular-nums truncate text-[11.5px] font-normal text-[#8C4E31] sm:hidden">
                      {budget}
                    </span>
                  </div>
                  <div className="-mx-3.5 mt-2 flex flex-nowrap gap-1.5 overflow-x-auto px-3.5 pb-0.5 no-scrollbar sm:mx-0 sm:mt-2.5 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:px-0 sm:pb-0">
                    {BUDGETS.map((b) => {
                      const active = budget === b
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setBudget(b)}
                          aria-pressed={active}
                          className={`tactile shrink-0 tabular-nums whitespace-nowrap rounded-[3px] border px-3 py-1.5 text-[12px] sm:py-2 sm:text-[12.5px] ${
                            active
                              ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                              : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:text-[#262421]'
                          }`}
                        >
                          {b}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Safari Style Pills */}
              <div className="mt-3.5 border-t border-[rgba(43,41,38,0.1)] pt-3.5 sm:mt-5 sm:pt-5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[12.5px] font-medium text-[#262421]">Safari style</span>
                  <span className="truncate text-[11.5px] font-normal text-[#8C4E31] sm:hidden">
                    {style}
                  </span>
                </div>
                <div className="-mx-3.5 mt-2 flex flex-nowrap gap-1.5 overflow-x-auto px-3.5 pb-0.5 no-scrollbar sm:mx-0 sm:mt-2.5 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:px-0 sm:pb-0">
                  {SAFARI_STYLES.map((s) => {
                    const active = style === s
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStyle(s)}
                        aria-pressed={active}
                        className={`tactile shrink-0 whitespace-nowrap rounded-[3px] border px-3 py-1.5 text-[12px] sm:px-3.5 sm:py-2 sm:text-[12.5px] ${
                          active
                            ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                            : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:text-[#262421]'
                        }`}
                      >
                        {s}
                      </button>
                    )
                  })}
                </div>
              </div>
            </fieldset>

            {/* Step 03: Travellers */}
            <fieldset className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-3.5 sm:p-5 lg:p-6">
              <legend className="sr-only">Step 03: Travellers</legend>
              <div className="flex items-baseline gap-2 border-b border-[rgba(43,41,38,0.1)] pb-2.5 sm:pb-3">
                <span className="text-[11px] font-medium tracking-[0.06em] uppercase text-[#8C4E31] sm:text-[11.5px]">
                  Step 03
                </span>
                <h2 className="font-editorial text-[21px] font-light leading-none text-[#262421] sm:text-[24px]">
                  Travellers
                </h2>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:mt-4 sm:grid-cols-3 sm:gap-4">
                <div className="rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-3 py-2 sm:px-3.5 sm:py-3">
                  <div className="text-[11.5px] font-light text-[#5E5850] sm:text-[12px]">Adults</div>
                  <div className="mt-1.5 flex items-center justify-between sm:mt-2">
                    <button
                      type="button"
                      onClick={() => setAdults((n) => Math.max(1, n - 1))}
                      aria-label="Decrease adults"
                      className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] text-[#262421] hover:border-[#B87352] sm:h-8 sm:w-8"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="tabular-nums text-[15px] font-medium text-[#262421] sm:text-[16px]">
                      {adults}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAdults((n) => Math.min(16, n + 1))}
                      aria-label="Increase adults"
                      className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] text-[#262421] hover:border-[#B87352] sm:h-8 sm:w-8"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                </div>

                <div className="rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-3 py-2 sm:px-3.5 sm:py-3">
                  <div className="truncate text-[11.5px] font-light text-[#5E5850] sm:text-[12px]">
                    Children (under 16)
                  </div>
                  <div className="mt-1.5 flex items-center justify-between sm:mt-2">
                    <button
                      type="button"
                      onClick={() => setChildrenCount((n) => Math.max(0, n - 1))}
                      aria-label="Decrease children"
                      className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] text-[#262421] hover:border-[#B87352] sm:h-8 sm:w-8"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="tabular-nums text-[15px] font-medium text-[#262421] sm:text-[16px]">
                      {childrenCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => setChildrenCount((n) => Math.min(12, n + 1))}
                      aria-label="Increase children"
                      className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] text-[#262421] hover:border-[#B87352] sm:h-8 sm:w-8"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <span className="mb-1.5 block text-[12px] font-medium text-[#262421] sm:text-[12.5px]">
                    Group composition
                  </span>
                  <CustomSelect
                    ariaLabel="Group composition"
                    value={group}
                    onChange={setGroup}
                    options={GROUPS.map((g) => ({ value: g, label: g }))}
                  />
                </div>
              </div>
            </fieldset>

            {/* Step 04: Your Details */}
            <fieldset className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-3.5 sm:p-5 lg:p-6">
              <legend className="sr-only">Step 04: Your details</legend>
              <div className="flex items-baseline gap-2 border-b border-[rgba(43,41,38,0.1)] pb-2.5 sm:pb-3">
                <span className="text-[11px] font-medium tracking-[0.06em] uppercase text-[#8C4E31] sm:text-[11.5px]">
                  Step 04
                </span>
                <h2 className="font-editorial text-[21px] font-light leading-none text-[#262421] sm:text-[24px]">
                  Your details
                </h2>
              </div>

              <div className="mt-3 grid gap-3 sm:mt-4 sm:grid-cols-2 sm:gap-4">
                <div>
                  <label
                    htmlFor="planner-name"
                    className="mb-1.5 block text-[12.5px] font-medium text-[#262421]"
                  >
                    Full name
                  </label>
                  <input
                    id="planner-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value)
                      if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }))
                    }}
                    placeholder="Clara Lindqvist"
                    className={`h-10 w-full rounded-[3px] border bg-[#F4F1EC] px-3.5 text-[14px] font-light text-[#262421] placeholder-[#867E74]/80 outline-none focus:bg-[#FCFBF8] ${
                      fieldErrors.name
                        ? 'border-[#B84A39]'
                        : 'border-[rgba(43,41,38,0.16)] focus:border-[#B87352]'
                    }`}
                  />
                  {fieldErrors.name && (
                    <p className="mt-1 text-[12px] text-[#B84A39]">{fieldErrors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="planner-reply"
                    className="mb-1.5 block text-[12.5px] font-medium text-[#262421]"
                  >
                    Email or WhatsApp number
                  </label>
                  <input
                    id="planner-reply"
                    type="text"
                    required
                    value={reply}
                    onChange={(e) => {
                      setReply(e.target.value)
                      if (fieldErrors.reply) setFieldErrors((p) => ({ ...p, reply: undefined }))
                    }}
                    placeholder="you@domain.com or +1 555 234 5678"
                    className={`h-10 w-full rounded-[3px] border bg-[#F4F1EC] px-3.5 text-[14px] font-light text-[#262421] placeholder-[#867E74]/80 outline-none focus:bg-[#FCFBF8] ${
                      fieldErrors.reply
                        ? 'border-[#B84A39]'
                        : 'border-[rgba(43,41,38,0.16)] focus:border-[#B87352]'
                    }`}
                  />
                  {fieldErrors.reply && (
                    <p className="mt-1 text-[12px] text-[#B84A39]">{fieldErrors.reply}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="planner-notes"
                    className="mb-1.5 block text-[12.5px] font-medium text-[#262421]"
                  >
                    Special interests or dates (optional)
                  </label>
                  <textarea
                    id="planner-notes"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share pace preferences, hot-air balloon flights, Zanzibar days, photography goals, or flight windows..."
                    className="w-full rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] p-3 text-[14px] font-light leading-relaxed text-[#262421] placeholder-[#867E74]/80 outline-none focus:border-[#B87352] focus:bg-[#FCFBF8] sm:p-3.5"
                  />
                </div>
              </div>

              {fieldErrors.general && (
                <div className="mt-3.5 rounded-[3px] border border-[#B84A39]/35 bg-[#B84A39]/8 px-3.5 py-2.5 text-[13px] text-[#B84A39]">
                  {fieldErrors.general}
                </div>
              )}

              {/* Compact Mobile Brief Preview + Primary Submit CTA */}
              <div className="mt-3.5 space-y-2.5 border-t border-[rgba(43,41,38,0.1)] pt-3.5 lg:hidden">
                <div className="flex items-center justify-between gap-2 rounded-[3px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] px-3 py-2 text-[12px]">
                  <div className="min-w-0 truncate text-[#5E5850]">
                    <span className="font-normal text-[#262421]">{mobileCountriesSummary}</span>
                    {' · '}
                    <span>{monthsDisplay}</span>
                    {' · '}
                    <span className="tabular-nums">{adults + childrenCount}p</span>
                    {indicativeBand ? (
                      <>
                        {' · '}
                        <span className="tabular-nums font-normal text-[#8C4E31]">
                          {indicativeBand.value}
                        </span>
                      </>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileSummaryOpen(true)
                      document
                        .getElementById('planner-live-brief')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                    }}
                    className="tactile shrink-0 whitespace-nowrap font-normal text-[#8C4E31] underline decoration-[#B87352]/40 underline-offset-2"
                  >
                    Full brief
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="tactile inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13.5px] font-normal text-white hover:bg-[#9F5F41] disabled:opacity-60"
                >
                  <PaperPlaneTilt size={14} />
                  <span>{submitting ? 'Submitting safari...' : 'Submit safari'}</span>
                </button>
              </div>
            </fieldset>

            {/* Matching Routes Section (Swipeable horizontal strip on mobile, 2x2 grid on desktop) */}
            <section
              aria-label="Matching routes"
              className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[rgba(43,41,38,0.1)] bg-[#EAE4DA]/75 px-4 py-3 sm:px-5 sm:py-3.5">
                <div className="min-w-0">
                  <h3 className="font-editorial text-[20px] font-normal leading-tight text-[#262421] sm:text-[22px]">
                    Matching routes
                  </h3>
                  <p className="mt-0.5 text-[12px] font-light text-[#5E5850] sm:text-[12.5px]">
                    Preview or attach any starting itinerary to your brief.
                  </p>
                </div>
                <span className="shrink-0 tabular-nums text-[11px] font-light text-[#867E74] sm:hidden">
                  {`${matchingRoutes.length} routes · swipe`}
                </span>
              </div>

              <ul className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto p-3 no-scrollbar sm:grid sm:grid-cols-2 sm:gap-px sm:overflow-visible sm:bg-[rgba(43,41,38,0.08)] sm:p-0">
                {matchingRoutes.map((trip) => {
                  const isAttached = attachedCodes.includes(trip.id.toUpperCase())
                  const flagSrc = getCountryFlagSrc(trip.country, countryById.get(trip.country)?.flag)
                  return (
                    <li
                      key={trip.id}
                      className="flex w-[278px] shrink-0 snap-start items-center justify-between gap-2.5 rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-3 py-2.5 sm:w-auto sm:shrink sm:gap-3 sm:rounded-none sm:border-0 sm:px-4 sm:py-3.5"
                    >
                      <img
                        src={assetPath(trip.pic)}
                        alt={trip.title}
                        loading="lazy"
                        className="h-11 w-14 shrink-0 rounded-[2px] object-cover sm:h-12 sm:w-15"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[11px]">
                          {flagSrc ? (
                            <img
                              src={flagSrc}
                              alt=""
                              aria-hidden="true"
                              className="h-2.5 w-3.5 shrink-0 rounded-[1px] border border-black/10 object-cover"
                            />
                          ) : null}
                          <span className="tabular-nums font-medium text-[#8C4E31]">
                            {trip.id}
                          </span>
                          <span className="text-[#867E74]">·</span>
                          <span className="tabular-nums text-[#5E5850]">{trip.days}d</span>
                          <span className="text-[#867E74]">·</span>
                          <span className="tabular-nums text-[#262421]">
                            {formatUsd(trip.fromPrice)}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 font-editorial text-[16.5px] font-normal leading-snug text-[#262421] sm:text-[17.5px]">
                          {trip.title}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openQuickPeek(trip.id)}
                          aria-label={`Quick peek ${trip.title}`}
                          title="Quick peek itinerary"
                          className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                        >
                          <Eye size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleAttach(trip.id)}
                          className={`tactile whitespace-nowrap rounded-[3px] border px-2.5 py-1 text-[11.5px] ${
                            isAttached
                              ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                              : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] font-normal text-[#262421] hover:border-[#B87352]'
                          }`}
                        >
                          {isAttached ? 'Attached' : 'Attach'}
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          </div>

          {/* Right 4 Columns: Collapsible on Mobile, Always-Open Sticky Brief on Desktop */}
          <aside
            id="planner-live-brief"
            className="min-w-0 lg:sticky lg:top-24 lg:col-span-4"
          >
            <div className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8]">
              {/* Mobile collapsible header */}
              <button
                type="button"
                onClick={() => setMobileSummaryOpen((v) => !v)}
                aria-expanded={mobileSummaryOpen}
                className="flex w-full items-center justify-between gap-3 border-b border-[rgba(43,41,38,0.12)] bg-[#1D1C19] px-4 py-3 text-left text-[#F4F1EC] lg:hidden"
              >
                <div className="min-w-0">
                  <span className="block text-[10.5px] font-light tracking-[0.06em] uppercase text-[#E3A98A]">
                    Your Safari Brief
                  </span>
                  <span className="mt-0.5 block truncate text-[13px] font-light text-[#FCFBF8]">
                    {mobileCountriesSummary} · {monthsDisplay} · {duration}
                  </span>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-[3px] border border-white/15 bg-white/8 px-2.5 py-1 text-[11.5px] font-normal text-[#F4F1EC]">
                  <span>{mobileSummaryOpen ? 'Hide' : 'Review'}</span>
                  <CaretDown
                    size={12}
                    weight="bold"
                    className={`transition-transform duration-200 ${
                      mobileSummaryOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {/* Desktop permanent header */}
              <div className="hidden border-b border-[rgba(43,41,38,0.12)] bg-[#1D1C19] px-5 py-4 text-[#F4F1EC] lg:block">
                <span className="block text-[11px] font-light tracking-[0.06em] uppercase text-[#E3A98A]">
                  Live summary
                </span>
                <h2 className="mt-0.5 font-editorial text-[24px] font-light leading-tight text-[#FCFBF8]">
                  Your Safari Brief
                </h2>
              </div>

              <div
                className={`grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] lg:grid-rows-[1fr] lg:opacity-100 ${
                  mobileSummaryOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="overflow-hidden">
                  <dl className="divide-y divide-[rgba(43,41,38,0.1)] px-4 text-[12.5px] sm:px-5">
                    <div className="py-3">
                      <dt className="font-light text-[#867E74]">Countries</dt>
                      <dd className="mt-1.5">
                        {selectedCountries.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {selectedCountries.map((cid) => {
                              const flagSrc = getCountryFlagSrc(cid, countryById.get(cid)?.flag)
                              return (
                                <span
                                  key={cid}
                                  className="inline-flex items-center gap-1.5 rounded-[2px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-2 py-0.5 text-[12px] font-normal text-[#262421]"
                                >
                                  {flagSrc ? (
                                    <img
                                      src={flagSrc}
                                      alt=""
                                      aria-hidden="true"
                                      className="h-3 w-4 rounded-[1px] border border-black/10 object-cover"
                                    />
                                  ) : null}
                                  <span>{getCountryName(cid)}</span>
                                </span>
                              )
                            })}
                          </div>
                        ) : (
                          <span className="font-light text-[#5E5850]">
                            Open to specialist advice
                          </span>
                        )}
                      </dd>
                    </div>

                    {selectedPlaces.length > 0 && (
                      <div className="flex justify-between gap-4 py-2.5">
                        <dt className="shrink-0 font-light text-[#867E74]">Reserves</dt>
                        <dd className="text-right font-normal text-[#262421]">
                          {selectedPlaces.slice(0, 3).join(', ')}
                          {selectedPlaces.length > 3 ? ` +${selectedPlaces.length - 3}` : ''}
                        </dd>
                      </div>
                    )}

                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="font-light text-[#867E74]">Months</dt>
                      <dd className="text-right font-medium text-[#8C4E31]">{monthsDisplay}</dd>
                    </div>

                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="font-light text-[#867E74]">Duration</dt>
                      <dd className="text-right font-normal text-[#262421]">{duration}</dd>
                    </div>

                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="font-light text-[#867E74]">Style</dt>
                      <dd className="text-right font-normal text-[#262421]">{style}</dd>
                    </div>

                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="font-light text-[#867E74]">Budget</dt>
                      <dd className="tabular-nums text-right font-normal text-[#262421]">
                        {budget}
                      </dd>
                    </div>

                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="font-light text-[#867E74]">Travellers</dt>
                      <dd className="tabular-nums text-right font-normal text-[#262421]">
                        {`${adults} ${adults === 1 ? 'adult' : 'adults'}${
                          childrenCount > 0
                            ? `, ${childrenCount} ${childrenCount === 1 ? 'child' : 'children'}`
                            : ''
                        } · ${group}`}
                      </dd>
                    </div>

                    <div className="py-3">
                      <dt className="font-light text-[#867E74]">Attached trips</dt>
                      <dd className="mt-1.5">
                        {attachedCodes.length === 0 ? (
                          <span className="font-light text-[#867E74]">None attached yet</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {attachedCodes.map((code) => (
                              <span
                                key={code}
                                className="inline-flex items-center gap-1 rounded-[2px] border border-[#B87352]/35 bg-[#B87352]/10 px-2 py-0.5 text-[11.5px] font-medium text-[#8C4E31]"
                              >
                                <span className="tabular-nums">{code}</span>
                                <button
                                  type="button"
                                  onClick={() => toggleAttach(code)}
                                  aria-label={`Detach ${code}`}
                                  className="text-[#8C4E31] hover:text-[#262421]"
                                >
                                  <X size={11} weight="bold" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </dd>
                    </div>
                  </dl>

                  {/* 1-Click Shortlist Integration */}
                  {savedTrips.length > 0 && (
                    <div className="border-t border-[rgba(43,41,38,0.1)] bg-[#EAE4DA]/60 px-4 py-3.5 sm:px-5">
                      <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#8C4E31]">
                        <Heart size={13} weight="fill" className="text-[#B87352]" />
                        <span>{`Attach from your shortlist (${savedTrips.length})`}</span>
                      </div>
                      <ul className="mt-2 space-y-1.5">
                        {savedTrips.slice(0, 4).map((trip) => {
                          const isAttached = attachedCodes.includes(trip.id.toUpperCase())
                          return (
                            <li
                              key={trip.id}
                              className="flex items-center justify-between gap-2 rounded-[3px] border border-[rgba(43,41,38,0.1)] bg-[#FCFBF8] px-2.5 py-2 text-[12px]"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-normal text-[#262421]">{trip.title}</p>
                                <span className="tabular-nums text-[11px] font-light text-[#867E74]">
                                  <span className="font-medium text-[#8C4E31]">{trip.id}</span> ·{' '}
                                  {trip.days}d
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleAttach(trip.id)}
                                className={`tactile shrink-0 whitespace-nowrap rounded-[3px] border px-2.5 py-1 text-[11px] ${
                                  isAttached
                                    ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                                    : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] font-normal text-[#262421] hover:border-[#B87352]'
                                }`}
                              >
                                {isAttached ? 'Attached' : 'Attach'}
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  )}

                  {/* Live Indicative Investment Band */}
                  {indicativeBand && (
                    <div className="border-t border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/85 px-4 py-3 sm:px-5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[11.5px] font-light text-[#5E5850]">
                          {indicativeBand.label}
                        </span>
                        <span className="tabular-nums font-editorial text-[19px] font-normal text-[#262421]">
                          {indicativeBand.value}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] font-light text-[#867E74]">
                        {indicativeBand.sub}
                      </p>
                    </div>
                  )}

                  {/* Primary Submit CTA */}
                  <div className="border-t border-[rgba(43,41,38,0.1)] bg-[#EAE4DA]/55 p-4 sm:p-5">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="tactile inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-5 py-3 text-[13.5px] font-normal text-white hover:bg-[#9F5F41] disabled:opacity-60"
                    >
                      <PaperPlaneTilt size={15} />
                      <span>{submitting ? 'Submitting safari...' : 'Submit safari'}</span>
                    </button>
                    <p className="mt-2.5 text-center text-[11.5px] font-light text-[#5E5850]">
                      No payment required. Or reach Nashivai on{' '}
                      <a
                        href={`https://wa.me/${contact.whatsapp}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#8C4E31] underline decoration-[#B87352]/40 underline-offset-2 hover:text-[#262421]"
                      >
                        WhatsApp
                      </a>
                      .
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </form>
      </div>
    </div>
  )
}
