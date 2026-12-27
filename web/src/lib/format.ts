import type { Destination, PicRef, Trip } from './types'

export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

export const MONTH_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

export function assetPath(pic: PicRef | undefined | null): string {
  if (typeof pic === 'string') {
    const trimmed = pic.trim()
    if (!trimmed) return '/assets/72.webp'
    if (/^(https?:\/\/|\/|data:)/i.test(trimmed)) return trimmed
    if (/^\d+$/.test(trimmed)) return `/assets/${trimmed}.webp`
    return trimmed
  }
  if (typeof pic === 'number' && Number.isFinite(pic) && pic > 0) {
    return `/assets/${pic}.webp`
  }
  return '/assets/72.webp'
}

export function flagPath(flag?: string): string | null {
  if (!flag) return null
  const trimmed = flag.trim()
  if (!trimmed) return null
  if (trimmed.startsWith('/')) return trimmed
  if (/^[a-z]{2}$/i.test(trimmed)) return `/assets/flags/${trimmed.toLowerCase()}.svg`
  return `/assets/${trimmed}.svg`
}

export function formatUsd(amount: number | null | undefined): string {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return 'Tailored'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDaysLabel(days: number): string {
  return days === 1 ? '1 day' : `${days} days`
}

export function formatDaysCode(days: number): string {
  return `${days}d`
}

export function formatDateShort(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso))
  } catch {
    return iso.slice(0, 10)
  }
}

export function formatMailListTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10)
  const now = new Date()
  const sameYear = date.getFullYear() === now.getFullYear()
  const sameDay =
    sameYear && date.getMonth() === now.getMonth() && date.getDate() === now.getDate()

  try {
    if (sameDay) {
      return new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      }).format(date)
    }
    if (sameYear) {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(date)
    }
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date)
  } catch {
    return iso.slice(0, 10)
  }
}

export function formatMailFullTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso.slice(0, 16)
  try {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date)
  } catch {
    return iso.slice(0, 16)
  }
}

export function formatRelativeShort(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const diffMs = Date.now() - date.getTime()
  if (diffMs < 0) return ''
  const mins = Math.floor(diffMs / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} hr ago`
  return ''
}

export function getPeakWindowLabel(country: Destination): string {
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

export function seasonToneClasses(tone: string): {
  bg: string
  border: string
  text: string
  dot: string
  label: string
} {
  switch (tone) {
    case 'peak':
      return {
        bg: 'bg-[#B87352]/14',
        border: 'border-[#B87352]/35',
        text: 'text-[#8C4E31]',
        dot: 'bg-[#B87352]',
        label: 'Peak season',
      }
    case 'great':
      return {
        bg: 'bg-[#6B7A5E]/14',
        border: 'border-[#6B7A5E]/32',
        text: 'text-[#4B5841]',
        dot: 'bg-[#6B7A5E]',
        label: 'Great',
      }
    case 'good':
      return {
        bg: 'bg-[#EAE4DA]',
        border: 'border-[rgba(43,41,38,0.14)]',
        text: 'text-[#5E5850]',
        dot: 'bg-[#A69B8D]',
        label: 'Good',
      }
    default:
      return {
        bg: 'bg-[#EFECE6]',
        border: 'border-[rgba(43,41,38,0.09)]',
        text: 'text-[#7C756B]',
        dot: 'bg-[#C4BCB0]',
        label: 'Green season',
      }
  }
}

export function seasonToneDuskClasses(tone: string): {
  bg: string
  border: string
  text: string
} {
  switch (tone) {
    case 'peak':
      return {
        bg: 'bg-[#B87352]/20',
        border: 'border-[#B87352]/50',
        text: 'text-[#E3A98A]',
      }
    case 'great':
      return {
        bg: 'bg-[#6B7A5E]/22',
        border: 'border-[#899A7B]/40',
        text: 'text-[#BAC7AE]',
      }
    case 'good':
      return {
        bg: 'bg-white/[0.06]',
        border: 'border-white/15',
        text: 'text-[#DFD8CE]',
      }
    default:
      return {
        bg: 'bg-white/[0.03]',
        border: 'border-white/10',
        text: 'text-[#A8A095]',
      }
  }
}

function extractDollarValue(cell: string): number | null {
  const match = cell.replace(/,/g, '').match(/\$(\d+(?:\.\d+)?)/)
  if (!match) return null
  const val = Number(match[1])
  return Number.isFinite(val) ? val : null
}

export interface RateEstimate {
  perPerson: number | null
  total: number | null
  basisLabel: string
  isCoupleRate: boolean
}

export function estimateTripCost(trip: Trip, travellers: number): RateEstimate {
  const count = Math.max(1, Math.min(12, travellers))
  const rates = trip.rates

  if (!rates || rates.rows.length === 0) {
    if (trip.fromPrice !== null) {
      return {
        perPerson: trip.fromPrice,
        total: trip.fromPrice * count,
        basisLabel: 'Indicative per-person rate',
        isCoupleRate: false,
      }
    }
    return {
      perPerson: null,
      total: null,
      basisLabel: 'Bespoke quote',
      isCoupleRate: false,
    }
  }

  const headerJoined = rates.headers.join(' ').toLowerCase()
  const isCoupleRate = headerJoined.includes('couple')
  const priceColIdx = rates.headers.findIndex((h) => h.toLowerCase().includes('price'))
  const colIdx = priceColIdx >= 0 ? priceColIdx : 1

  const isGroupTiered =
    headerJoined.includes('group') ||
    rates.rows.some((r) => /person|people|pax|solo|private/i.test(r[0] || ''))

  if (isGroupTiered) {
    let matchedRow = rates.rows[rates.rows.length - 1]
    if (count === 1) {
      matchedRow = rates.rows.find((r) => /^1\b|solo/i.test(r[0] || '')) || rates.rows[0]
    } else if (count === 2 || count === 3) {
      matchedRow =
        rates.rows.find((r) => /2[–-]3|2\s*to\s*3|2\s*people|2\s*pax/i.test(r[0] || '')) ||
        rates.rows[Math.min(1, rates.rows.length - 1)]
    } else {
      matchedRow =
        rates.rows.find((r) => /4\+|4[–-]6|6\+|group/i.test(r[0] || '')) ||
        rates.rows[rates.rows.length - 1]
    }

    const price = extractDollarValue(matchedRow[colIdx] || matchedRow.join(' '))
    if (price !== null) {
      return {
        perPerson: isCoupleRate ? Math.round(price / 2) : price,
        total: isCoupleRate ? Math.round((price / 2) * count) : price * count,
        basisLabel: `${matchedRow[0]} tier`,
        isCoupleRate,
      }
    }
  }

  const midRow =
    rates.rows.find((r) => /shoulder|mid/i.test(r[0] || '')) ||
    rates.rows[Math.min(1, rates.rows.length - 1)] ||
    rates.rows[0]
  const seasonalPrice =
    extractDollarValue(midRow[colIdx] || midRow.join(' ')) ?? trip.fromPrice

  if (seasonalPrice !== null) {
    if (isCoupleRate) {
      const pp = Math.round(seasonalPrice / 2)
      return {
        perPerson: pp,
        total: count === 2 ? seasonalPrice : pp * count,
        basisLabel: `${midRow[0]} (${rates.headers[colIdx] || 'per couple'})`,
        isCoupleRate: true,
      }
    }
    return {
      perPerson: seasonalPrice,
      total: seasonalPrice * count,
      basisLabel: `${midRow[0]} seasonal estimate`,
      isCoupleRate: false,
    }
  }

  return {
    perPerson: trip.fromPrice,
    total: trip.fromPrice ? trip.fromPrice * count : null,
    basisLabel: 'Indicative rate',
    isCoupleRate: false,
  }
}

export function getStyleShort(style: string): string {
  switch (style) {
    case 'Mid-Range Lodge':
      return 'Mid-Range'
    case 'Luxury Lodge':
      return 'Luxury'
    case 'Camping Safari':
      return 'Camping'
    case 'Great Migration':
      return 'Migration'
    case 'Photography Safari':
      return 'Photography'
    case 'Day Experience':
      return 'Day Trip'
    case 'Mountain Trek':
      return 'Trekking'
    default:
      return style
  }
}
