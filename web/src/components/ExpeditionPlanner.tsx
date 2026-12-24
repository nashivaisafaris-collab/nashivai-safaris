'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  ArrowRight,
  Check,
  CheckCircle,
  Eye,
  Heart,
  MapPin,
  Minus,
  PaperPlaneTilt,
  Plus,
  Printer,
  WhatsappLogo,
  X,
} from '@phosphor-icons/react'
import { COUNTRY_NAMES } from '@/lib/africaMap'
import { assetPath, formatUsd, MONTH_FULL, MONTH_SHORT } from '@/lib/format'
import type { ContactInfo, Destination, Enquiry, Trip } from '@/lib/types'
import { CustomSelect } from './CustomSelect'
import { useToast } from './ToastProvider'
import { useWorkspace } from './WorkspaceContext'

interface ExpeditionPlannerProps {
  trips: Trip[]
  countries: Destination[]
  parks: Destination[]
  contact: ContactInfo
}

const COUNTRY_ORDER = ['tanzania', 'kenya', 'rwanda', 'uganda', 'botswana', 'south-africa'] as const

const FLAG_CODE: Record<string, string> = {
  tanzania: 'tz',
  kenya: 'ke',
  rwanda: 'rw',
  uganda: 'ug',
  botswana: 'bw',
  'south-africa': 'za',
}

function getFlagSrc(countryId: string): string | null {
  const code = FLAG_CODE[countryId]
  return code ? `/assets/${code}.svg` : null
}

function getPeakWindowLabel(country: Destination): string {
  const months = country.months || []
  let indices = months.map((m, i) => (m.tone === 'peak' ? i : -1)).filter((i) => i >= 0)
  if (indices.length === 0) {
    indices = months.map((m, i) => (m.tone === 'great' ? i : -1)).filter((i) => i >= 0)
  }
  if (indices.length === 0) return 'Year-round'

  const ranges: [number, number][] = []
  let start = indices[0]
  let prev = indices[0]
  for (let i = 1; i < indices.length; i++) {
    if (indices[i] === prev + 1) {
      prev = indices[i]
    } else {
      ranges.push([start, prev])
      start = indices[i]
      prev = indices[i]
    }
  }
  ranges.push([start, prev])

  return ranges
    .slice(0, 2)
    .map(([s, e]) => (s === e ? MONTH_SHORT[s] : `${MONTH_SHORT[s]} to ${MONTH_SHORT[e]}`))
    .join(', ')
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

  const orderedCountries = useMemo(() => {
    const rank = (id: string) => {
      const idx = COUNTRY_ORDER.indexOf(id as (typeof COUNTRY_ORDER)[number])
      return idx === -1 ? 99 : idx
    }
    return [...countries].sort((a, b) => rank(a.id) - rank(b.id))
  }, [countries])

  const countryCards = useMemo(
    () =>
      orderedCountries.map((c) => ({
        country: c,
        flagSrc: getFlagSrc(c.id),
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
        .filter((c) => COUNTRY_ORDER.includes(c as (typeof COUNTRY_ORDER)[number]))
      if (valid.length > 0) return Array.from(new Set(valid))
    }
    if (matchedParkParam) return [matchedParkParam.country]
    const fromAttached = initialAttached
      .map((id) => tripById.get(id)?.country)
      .filter((c): c is string => Boolean(c))
    if (fromAttached.length > 0) return Array.from(new Set(fromAttached))
    return ['tanzania']
  }, [searchParams, matchedParkParam, initialAttached, tripById])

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

  // Hydrate countries & reserves added from the interactive Africa Map (/map)
  useEffect(() => {
    if (hasUrlLocationOverride || syncedMapParksRef.current || plannedParks.length === 0) return
    syncedMapParksRef.current = true

    const mapCountries = Array.from(
      new Set(
        plannedParks
          .map((p) => p.country)
          .filter((c) => COUNTRY_ORDER.includes(c as (typeof COUNTRY_ORDER)[number])),
      ),
    )
    const mapParkNames = plannedParks.map((p) => p.name)

    if (mapCountries.length > 0) {
      setSelectedCountries((prev) =>
        initialAttached.length > 0
          ? Array.from(new Set([...prev, ...mapCountries]))
          : mapCountries,
      )
    }
    if (mapParkNames.length > 0) {
      setSelectedPlaces((prev) => Array.from(new Set([...prev, ...mapParkNames])))
      setImportedMapParkNames(mapParkNames)
    }
  }, [plannedParks, hasUrlLocationOverride, initialAttached.length])
  const [selectedMonths, setSelectedMonths] = useState<string[]>(initialMonths)
  const [duration, setDuration] = useState<string>(() =>
    firstAttachedTrip ? durationFromDays(firstAttachedTrip.days) : '6 to 8 days',
  )
  const [style, setStyle] = useState<string>(() =>
    mapInitialStyle(searchParams.get('style') || firstAttachedTrip?.style || null),
  )
  const [budget, setBudget] = useState<string>('$4,000 to $6,500 pp')
  const initialGroup = useMemo(() => {
    const raw = (searchParams.get('group') || '').trim()
    if (!raw) return 'Couple'
    const matched = GROUPS.find((g) => g.toLowerCase() === raw.toLowerCase())
    return matched || 'Couple'
  }, [searchParams])
  const [adults, setAdults] = useState<number>(() => {
    const raw = Number(searchParams.get('adults'))
    if (Number.isFinite(raw) && raw >= 1 && raw <= 16) return Math.round(raw)
    const grp = (searchParams.get('group') || '').trim().toLowerCase()
    if (grp === 'solo') return 1
    if (grp === 'family') return 4
    if (grp === 'friends') return 4
    if (grp.includes('group')) return 6
    return 2
  })
  const [childrenCount, setChildrenCount] = useState<number>(0)
  const [group, setGroup] = useState<string>(initialGroup)
  const [attachedCodes, setAttachedCodes] = useState<string[]>(initialAttached)

  const [name, setName] = useState('')
  const [reply, setReply] = useState('')
  const [message, setMessage] = useState(() =>
    firstAttachedTrip
      ? `I would love to tailor ${firstAttachedTrip.title} (${firstAttachedTrip.id}).`
      : '',
  )

  const [fieldErrors, setFieldErrors] = useState<{
    name?: string
    reply?: string
    general?: string
  }>({})
  const [submitting, setSubmitting] = useState(false)
  const [confirmation, setConfirmation] = useState<Enquiry | null>(null)

  const availableParks = useMemo(() => {
    const target =
      selectedCountries.length > 0 ? new Set(selectedCountries) : new Set<string>(COUNTRY_ORDER)
    const matching = parks.filter((p) => target.has(p.country))
    const pinned = matching.filter((p) => selectedPlaces.includes(p.name))
    const pinnedIds = new Set(pinned.map((p) => p.id))
    const rest = matching.filter((p) => !pinnedIds.has(p.id))
    return [...pinned, ...rest].slice(0, Math.max(20, pinned.length))
  }, [parks, selectedCountries, selectedPlaces])

  const activeMapImportedCount = useMemo(
    () => importedMapParkNames.filter((parkName) => selectedPlaces.includes(parkName)).length,
    [importedMapParkNames, selectedPlaces],
  )

  // Months that are "peak" in at least one selected country
  const peakMonthIndices = useMemo(() => {
    const activeSet = new Set(
      selectedCountries.length > 0 ? selectedCountries : Array.from(COUNTRY_ORDER),
    )
    const peakSet = new Set<number>()
    orderedCountries.forEach((c) => {
      if (!activeSet.has(c.id)) return
      ;(c.months || []).forEach((m, idx) => {
        if (m.tone === 'peak') peakSet.add(idx)
      })
    })
    return peakSet
  }, [orderedCountries, selectedCountries])

  const toggleCountry = (cid: string) => {
    setSelectedCountries((prev) =>
      prev.includes(cid) ? prev.filter((x) => x !== cid) : [...prev, cid],
    )
  }

  const togglePlace = (placeName: string) => {
    setSelectedPlaces((prev) =>
      prev.includes(placeName) ? prev.filter((x) => x !== placeName) : [...prev, placeName],
    )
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
      setConfirmation(data.enquiry)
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

  if (confirmation) {
    const countryList = confirmation.preferences.countries || []
    const countriesText =
      countryList.map((c) => COUNTRY_NAMES[c] || c).join(', ') || 'East & Southern Africa'

    const waLines = [
      `Hello Nashivai Safaris, I just submitted safari brief ${confirmation.refCode}.`,
      `Name: ${confirmation.name}`,
      `Countries: ${countriesText}`,
      confirmation.preferences.places?.length
        ? `Reserves: ${confirmation.preferences.places.join(', ')}`
        : null,
      `Timing: ${confirmation.preferences.month || 'Flexible'} (${confirmation.preferences.duration || 'Flexible'})`,
      `Style & Budget: ${confirmation.preferences.style || ''} · ${confirmation.preferences.budget || ''}`,
      `Travellers: ${confirmation.preferences.adults ?? 2} adults${confirmation.preferences.children ? `, ${confirmation.preferences.children} children` : ''} (${confirmation.preferences.group || 'Private'})`,
      confirmation.packageCode ? `Attached Route: ${confirmation.packageCode}` : null,
      confirmation.message ? `Notes: ${confirmation.message}` : null,
    ]
      .filter(Boolean)
      .join('\n')

    const waHref = `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(waLines)}`

    return (
      <div className="mx-auto max-w-[820px] px-5 py-14 sm:px-8 lg:py-20">
        <div className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8]">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[rgba(43,41,38,0.12)] bg-[#1D1C19] p-7 text-[#F4F1EC] sm:p-9">
            <div className="flex items-start gap-3.5">
              <CheckCircle size={24} weight="fill" className="mt-1 shrink-0 text-[#E3A98A]" />
              <div>
                <h1 className="font-editorial text-[32px] font-light leading-tight text-[#FCFBF8] sm:text-[38px]">
                  Your safari brief is with Nashivai
                </h1>
                <p className="mt-1.5 text-[14px] font-light text-[#C8C1B6]">
                  A specialist will reply to{' '}
                  <span className="font-normal text-[#FCFBF8]">{confirmation.reply}</span> within 24 hours.
                </p>
              </div>
            </div>
            <div className="shrink-0 rounded-[3px] border border-[#B87352]/45 bg-[#B87352]/20 px-4 py-2 text-right">
              <span className="block text-[10.5px] font-light tracking-[0.06em] uppercase text-[#E3A98A]">
                Reference
              </span>
              <span className="tabular-nums mt-0.5 block text-[18px] font-medium text-white">
                {confirmation.refCode}
              </span>
            </div>
          </div>

          <div className="p-7 sm:p-9">
            <dl className="grid gap-x-8 gap-y-5 text-[14px] sm:grid-cols-2">
              <div>
                <dt className="text-[12px] font-light text-[#867E74]">Traveller</dt>
                <dd className="mt-0.5 text-[#262421]">{confirmation.name}</dd>
              </div>
              <div>
                <dt className="text-[12px] font-light text-[#867E74]">Reply channel</dt>
                <dd className="mt-0.5 text-[#262421]">{confirmation.reply}</dd>
              </div>
              <div>
                <dt className="text-[12px] font-light text-[#867E74]">Countries</dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {countryList.length > 0 ? (
                    countryList.map((cid) => {
                      const f = getFlagSrc(cid)
                      return (
                        <span
                          key={cid}
                          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-2 py-0.5 text-[12.5px] text-[#262421]"
                        >
                          {f ? (
                            <img
                              src={f}
                              alt=""
                              className="h-3 w-4 rounded-[1px] border border-black/10 object-cover"
                            />
                          ) : null}
                          <span>{COUNTRY_NAMES[cid] || cid}</span>
                        </span>
                      )
                    })
                  ) : (
                    <span className="text-[#262421]">Flexible</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] font-light text-[#867E74]">Timing &amp; party</dt>
                <dd className="tabular-nums mt-0.5 text-[#262421]">
                  {confirmation.preferences.month || 'Flexible'} ·{' '}
                  {confirmation.preferences.duration || 'Flexible'} ·{' '}
                  {confirmation.preferences.adults ?? 2} adults
                  {confirmation.preferences.children
                    ? `, ${confirmation.preferences.children} children`
                    : ''}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] font-light text-[#867E74]">Style &amp; budget</dt>
                <dd className="mt-0.5 text-[#262421]">
                  {confirmation.preferences.style} · {confirmation.preferences.budget}
                </dd>
              </div>
              {confirmation.packageCode ? (
                <div>
                  <dt className="text-[12px] font-light text-[#867E74]">Attached route</dt>
                  <dd className="tabular-nums mt-0.5 text-[#8C4E31]">
                    {confirmation.packageCode}:{' '}
                    {tripById.get(confirmation.packageCode)?.title || ''}
                  </dd>
                </div>
              ) : null}
              {confirmation.message ? (
                <div className="sm:col-span-2">
                  <dt className="text-[12px] font-light text-[#867E74]">Your notes</dt>
                  <dd className="mt-0.5 whitespace-pre-line font-light text-[#5E5850]">
                    {confirmation.message}
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[rgba(43,41,38,0.1)] pt-6 print:hidden">
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13.5px] font-normal text-white hover:bg-[#9F5F41]"
              >
                <WhatsappLogo size={16} />
                <span>Share on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-4 py-2.5 text-[13px] font-normal text-[#262421] hover:border-[#B87352]"
              >
                <Printer size={15} />
                <span>Print summary</span>
              </button>
              <Link
                href="/safaris"
                className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-4 py-2.5 text-[13px] font-normal text-[#262421] hover:border-[#B87352]"
              >
                <span>Explore safaris</span>
                <ArrowRight size={13} />
              </Link>
              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="tactile ml-auto whitespace-nowrap text-[13px] font-light text-[#5E5850] hover:text-[#262421]"
              >
                Start another brief
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-[#F4F1EC] pb-20 text-[#262421]">
      {/* Compact Single-Row Top Header Bar (Fits all 6 country cards cleanly above the fold) */}
      <div className="border-b border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-8 lg:px-10">
          <h1 className="font-editorial text-[28px] font-light leading-none text-[#262421] sm:text-[32px]">
            Plan your trip
          </h1>
          <div className="flex items-center gap-3 text-[12.5px] font-light text-[#5E5850]">
            <span className="rounded-[3px] border border-[#B87352]/30 bg-[#B87352]/10 px-2.5 py-1 font-normal text-[#8C4E31]">
              4 quick steps
            </span>
            <span className="hidden sm:inline">Personal reply from Nashivai within 24 hours</span>
          </div>
        </div>
      </div>

      {/* 12-Column Split Workspace */}
      <div className="mx-auto max-w-[1320px] px-5 pt-5 sm:px-8 lg:px-10">
        <form onSubmit={handleSubmit} noValidate className="grid items-start gap-6 lg:grid-cols-12">
          {/* Left 8 Columns: 4 Steps + Matching Routes */}
          <div className="min-w-0 space-y-5 lg:col-span-8">
            {/* Step 01: Choose Your Countries */}
            <fieldset className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4 sm:p-5">
              <legend className="sr-only">Step 01: Choose your countries</legend>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(43,41,38,0.1)] pb-3">
                <div className="flex items-baseline gap-2.5">
                  <span className="text-[11.5px] font-medium tracking-[0.06em] uppercase text-[#8C4E31]">
                    Step 01
                  </span>
                  <h2 className="font-editorial text-[24px] font-light leading-none text-[#262421]">
                    Choose your countries
                  </h2>
                </div>
                <span className="tabular-nums rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-2.5 py-0.5 text-[12px] font-normal text-[#5E5850]">
                  {selectedCountries.length} selected
                </span>
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {countryCards.map(({ country, flagSrc, peakWindow, parkCount }) => {
                  const active = selectedCountries.includes(country.id)
                  return (
                    <button
                      key={country.id}
                      type="button"
                      onClick={() => toggleCountry(country.id)}
                      aria-pressed={active}
                      className={`tactile editorial-card group relative aspect-[16/10] overflow-hidden rounded-[4px] border text-left ${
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
                          className="absolute top-2.5 left-2.5 h-3.5 w-5 rounded-[2px] border border-white/30 object-cover shadow-xs"
                        />
                      ) : null}

                      <span
                        className={`absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
                          active
                            ? 'border-white bg-[#B87352] text-white'
                            : 'border-white/45 bg-[#1D1C19]/55 text-transparent'
                        }`}
                      >
                        <Check size={12} weight="bold" />
                      </span>

                      <div className="absolute right-2.5 bottom-2.5 left-2.5">
                        <span className="block font-editorial text-[22px] font-normal leading-tight text-white">
                          {country.name}
                        </span>
                        <span className="tabular-nums mt-0.5 block truncate text-[11px] font-light text-[#E3A98A]">
                          {parkCount} reserves · {peakWindow}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>

              {availableParks.length > 0 && (
                <div className="mt-4 border-t border-[rgba(43,41,38,0.1)] pt-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[12px] font-normal text-[#5E5850]">
                        Optional reserves &amp; islands ({selectedPlaces.length} selected)
                      </span>
                      {activeMapImportedCount > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-[3px] border border-[#B87352]/30 bg-[#B87352]/10 px-2 py-0.5 tabular-nums text-[11px] font-normal text-[#8C4E31]">
                          <MapPin size={11} className="text-[#B87352]" />
                          <span>
                            {activeMapImportedCount} added from Map
                          </span>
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
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {availableParks.map((park) => {
                      const active = selectedPlaces.includes(park.name)
                      return (
                        <button
                          key={park.id}
                          type="button"
                          onClick={() => togglePlace(park.name)}
                          aria-pressed={active}
                          className={`tactile whitespace-nowrap rounded-[3px] border px-2.5 py-1 text-[12px] ${
                            active
                              ? 'border-[#B87352] bg-[#B87352] font-normal text-white'
                              : 'border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.28)] hover:text-[#262421]'
                          }`}
                        >
                          {park.name}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </fieldset>

            {/* Step 02: Season & Pace */}
            <fieldset className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 sm:p-6">
              <legend className="sr-only">Step 02: Season and pace</legend>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(43,41,38,0.1)] pb-3">
                <div className="flex items-baseline gap-2.5">
                  <span className="text-[11.5px] font-medium tracking-[0.06em] uppercase text-[#8C4E31]">
                    Step 02
                  </span>
                  <h2 className="font-editorial text-[24px] font-light leading-none text-[#262421]">
                    Season &amp; pace
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-light text-[#867E74]">
                  <span className="h-2 w-2 rounded-full bg-[#B87352]" />
                  <span>Peak month for selected countries</span>
                </span>
              </div>

              {/* 12-Month Multi-Select Grid */}
              <div className="mt-4">
                <span className="block text-[12.5px] font-medium text-[#262421]">
                  Preferred travel months
                </span>
                <div className="mt-2.5 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-7">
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
                        className={`tactile flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] border px-2.5 py-2 text-[12.5px] ${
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
                  <button
                    type="button"
                    onClick={() => setSelectedMonths([])}
                    aria-pressed={selectedMonths.length === 0}
                    className={`tactile col-span-2 whitespace-nowrap rounded-[3px] border px-3 py-2 text-[12.5px] sm:col-span-1 ${
                      selectedMonths.length === 0
                        ? 'border-[#262421] bg-[#262421] font-normal text-white'
                        : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:text-[#262421]'
                    }`}
                  >
                    Flexible
                  </button>
                </div>
              </div>

              {/* Duration & Safari Style */}
              <div className="mt-5 grid gap-5 border-t border-[rgba(43,41,38,0.1)] pt-5 sm:grid-cols-2">
                <div>
                  <span className="block text-[12.5px] font-medium text-[#262421]">Duration</span>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {DURATIONS.map((d) => {
                      const active = duration === d
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDuration(d)}
                          aria-pressed={active}
                          className={`tactile whitespace-nowrap rounded-[3px] border px-3.5 py-2 text-[12.5px] ${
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

                <div>
                  <span className="block text-[12.5px] font-medium text-[#262421]">
                    Budget per person
                  </span>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {BUDGETS.map((b) => {
                      const active = budget === b
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setBudget(b)}
                          aria-pressed={active}
                          className={`tactile tabular-nums whitespace-nowrap rounded-[3px] border px-3 py-2 text-[12.5px] ${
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
              <div className="mt-5 border-t border-[rgba(43,41,38,0.1)] pt-5">
                <span className="block text-[12.5px] font-medium text-[#262421]">Safari style</span>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {SAFARI_STYLES.map((s) => {
                    const active = style === s
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStyle(s)}
                        aria-pressed={active}
                        className={`tactile whitespace-nowrap rounded-[3px] border px-3.5 py-2 text-[12.5px] ${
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
            <fieldset className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 sm:p-6">
              <legend className="sr-only">Step 03: Travellers</legend>
              <div className="flex items-baseline gap-2.5 border-b border-[rgba(43,41,38,0.1)] pb-3">
                <span className="text-[11.5px] font-medium tracking-[0.06em] uppercase text-[#8C4E31]">
                  Step 03
                </span>
                <h2 className="font-editorial text-[24px] font-light leading-none text-[#262421]">
                  Travellers
                </h2>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-3.5 py-3">
                  <div className="text-[12px] font-light text-[#5E5850]">Adults</div>
                  <div className="mt-2 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setAdults((n) => Math.max(1, n - 1))}
                      aria-label="Decrease adults"
                      className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] text-[#262421] hover:border-[#B87352]"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="tabular-nums text-[16px] font-medium text-[#262421]">
                      {adults}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAdults((n) => Math.min(16, n + 1))}
                      aria-label="Increase adults"
                      className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] text-[#262421] hover:border-[#B87352]"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                </div>

                <div className="rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-3.5 py-3">
                  <div className="text-[12px] font-light text-[#5E5850]">Children (under 16)</div>
                  <div className="mt-2 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setChildrenCount((n) => Math.max(0, n - 1))}
                      aria-label="Decrease children"
                      className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] text-[#262421] hover:border-[#B87352]"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="tabular-nums text-[16px] font-medium text-[#262421]">
                      {childrenCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => setChildrenCount((n) => Math.min(12, n + 1))}
                      aria-label="Increase children"
                      className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] text-[#262421] hover:border-[#B87352]"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">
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
            <fieldset className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 sm:p-6">
              <legend className="sr-only">Step 04: Your details</legend>
              <div className="flex items-baseline gap-2.5 border-b border-[rgba(43,41,38,0.1)] pb-3">
                <span className="text-[11.5px] font-medium tracking-[0.06em] uppercase text-[#8C4E31]">
                  Step 04
                </span>
                <h2 className="font-editorial text-[24px] font-light leading-none text-[#262421]">
                  Your details
                </h2>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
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
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share pace preferences, hot-air balloon flights, Zanzibar days, photography goals, or flight windows..."
                    className="w-full rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] p-3.5 text-[14px] font-light leading-relaxed text-[#262421] placeholder-[#867E74]/80 outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
                  />
                </div>
              </div>

              {fieldErrors.general && (
                <div className="mt-4 rounded-[3px] border border-[#B84A39]/35 bg-[#B84A39]/8 px-4 py-2.5 text-[13px] text-[#B84A39]">
                  {fieldErrors.general}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(43,41,38,0.1)] pt-4 lg:hidden">
                <span className="text-[12px] font-light text-[#5E5850]">
                  Review your live brief below or send now.
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13px] font-normal text-white hover:bg-[#9F5F41] disabled:opacity-60"
                >
                  <PaperPlaneTilt size={14} />
                  <span>{submitting ? 'Sending brief...' : 'Send Safari Brief'}</span>
                </button>
              </div>
            </fieldset>

            {/* Matching Routes Section (BELOW Step 04 so right Safari Brief stays pinned alongside Step 04) */}
            <section
              aria-label="Matching routes"
              className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]"
            >
              <div className="border-b border-[rgba(43,41,38,0.1)] bg-[#EAE4DA]/75 px-5 py-3.5">
                <h3 className="font-editorial text-[22px] font-normal leading-tight text-[#262421]">
                  Matching routes
                </h3>
                <p className="mt-0.5 text-[12.5px] font-light text-[#5E5850]">
                  Updates live with your selections. Preview or attach any starting itinerary to your brief.
                </p>
              </div>

              <ul className="grid divide-y divide-[rgba(43,41,38,0.08)] sm:grid-cols-2 sm:gap-px sm:divide-y-0 sm:bg-[rgba(43,41,38,0.08)]">
                {matchingRoutes.map((trip) => {
                  const isAttached = attachedCodes.includes(trip.id.toUpperCase())
                  const flagSrc = getFlagSrc(trip.country)
                  return (
                    <li
                      key={trip.id}
                      className="flex items-center justify-between gap-3 bg-[#FCFBF8] px-4 py-3.5"
                    >
                      <img
                        src={assetPath(trip.pic)}
                        alt={trip.title}
                        loading="lazy"
                        className="h-12 w-15 shrink-0 rounded-[2px] object-cover"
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
                        <p className="mt-0.5 line-clamp-1 font-editorial text-[17.5px] font-normal leading-snug text-[#262421]">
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

          {/* Right 4 Columns: Sticky Live Safari Brief */}
          <aside className="min-w-0 lg:sticky lg:top-24 lg:col-span-4">
            <div className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8]">
              <div className="border-b border-[rgba(43,41,38,0.12)] bg-[#1D1C19] px-5 py-4 text-[#F4F1EC]">
                <span className="block text-[11px] font-light tracking-[0.06em] uppercase text-[#E3A98A]">
                  Live summary
                </span>
                <h2 className="mt-0.5 font-editorial text-[24px] font-light leading-tight text-[#FCFBF8]">
                  Your Safari Brief
                </h2>
              </div>

              <dl className="divide-y divide-[rgba(43,41,38,0.1)] px-5 text-[12.5px]">
                <div className="py-3">
                  <dt className="font-light text-[#867E74]">Countries</dt>
                  <dd className="mt-1.5">
                    {selectedCountries.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedCountries.map((cid) => {
                          const flagSrc = getFlagSrc(cid)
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
                              <span>{COUNTRY_NAMES[cid] || cid}</span>
                            </span>
                          )
                        })}
                      </div>
                    ) : (
                      <span className="font-light text-[#5E5850]">Open to specialist advice</span>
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
                  <dd className="tabular-nums text-right font-normal text-[#262421]">{budget}</dd>
                </div>

                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-light text-[#867E74]">Travellers</dt>
                  <dd className="tabular-nums text-right font-normal text-[#262421]">
                    {adults} {adults === 1 ? 'adult' : 'adults'}
                    {childrenCount > 0
                      ? `, ${childrenCount} ${childrenCount === 1 ? 'child' : 'children'}`
                      : ''}{' '}
                    · {group}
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
                <div className="border-t border-[rgba(43,41,38,0.1)] bg-[#EAE4DA]/60 px-5 py-3.5">
                  <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#8C4E31]">
                    <Heart size={13} weight="fill" className="text-[#B87352]" />
                    <span>Attach from your shortlist ({savedTrips.length})</span>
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
                <div className="border-t border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/85 px-5 py-3">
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
              <div className="border-t border-[rgba(43,41,38,0.1)] bg-[#EAE4DA]/55 p-5">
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
          </aside>
        </form>
      </div>
    </div>
  )
}
