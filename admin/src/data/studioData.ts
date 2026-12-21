import type { AdminSectionId } from '@/types/admin'

export interface CountryMeta {
  id: string
  name: string
  flag: string
  region: string
}

export const COUNTRIES: CountryMeta[] = [
  { id: 'tanzania', name: 'Tanzania', flag: 'tz', region: 'East Africa' },
  { id: 'kenya', name: 'Kenya', flag: 'ke', region: 'East Africa' },
  { id: 'rwanda', name: 'Rwanda', flag: 'rw', region: 'East Africa' },
  { id: 'uganda', name: 'Uganda', flag: 'ug', region: 'East Africa' },
  { id: 'botswana', name: 'Botswana', flag: 'bw', region: 'Southern Africa' },
  { id: 'south-africa', name: 'South Africa', flag: 'za', region: 'Southern Africa' },
]

export const COUNTRY_MAP: Record<string, CountryMeta> = Object.fromEntries(
  COUNTRIES.map((c) => [c.id, c]),
)

export function countryInfo(id?: string): CountryMeta {
  return COUNTRY_MAP[id || 'tanzania'] || COUNTRIES[0]
}

export interface DirectoryEntry {
  id: string
  name: string
  pic: number
  region: string
  country?: string
  summary: string
  notes: string
  linkedTrips: string[]
  publicPath: string
}

export const SECTION_META: Record<
  AdminSectionId,
  { title: string; subtitle: string; group: 'Operations' | 'Catalogue' | 'Site' }
> = {
  dashboard: {
    title: 'Overview',
    subtitle: 'Live snapshot of guest enquiries, safari itineraries, destinations, and published content.',
    group: 'Operations',
  },
  inbox: {
    title: 'Enquiries & Subscribers',
    subtitle: 'Triage safari plan requests, track reply status, add specialist notes, and manage newsletter subscribers.',
    group: 'Operations',
  },
  packages: {
    title: 'Packages & Itineraries',
    subtitle: 'Create, publish, and edit safari packages, pricing, inclusions, and day-by-day route schedules.',
    group: 'Catalogue',
  },
  parks: {
    title: 'Destinations & Map',
    subtitle: 'Manage parks, regions, seasonal calendars, and place interactive pins on the Africa safari map.',
    group: 'Catalogue',
  },
  hubs: {
    title: 'Experiences & Stays',
    subtitle: 'Curate safari experiences and accommodation tiers displayed across the storefront.',
    group: 'Catalogue',
  },
  media: {
    title: 'Photo Library',
    subtitle: 'Upload and manage WebP photographs used across packages, destinations, and journal stories.',
    group: 'Site',
  },
  website: {
    title: 'Site & Content',
    subtitle: 'Edit homepage hero slides, contact details, journal stories, guest reviews, FAQs, and policies.',
    group: 'Site',
  },
}
