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

export const PACKAGE_STYLES = [
  'Private safari',
  'Luxury',
  'Migration',
  'Family',
  'Honeymoons',
  'Trekking',
  'Safari and beach',
  'Photography',
  'Budget',
  'Day trips',
  'Zanzibar and Pemba',
]

export const SECTION_META: Record<
  AdminSectionId,
  { title: string; subtitle: string; group: 'Operations' | 'Catalogue' | 'Site' }
> = {
  dashboard: {
    title: 'Overview',
    subtitle: 'Enquiries, packages, and site stats.',
    group: 'Operations',
  },
  inbox: {
    title: 'Enquiries',
    subtitle: 'Guest requests and newsletter signups.',
    group: 'Operations',
  },
  packages: {
    title: 'Packages',
    subtitle: 'Trips, prices, and daily plans.',
    group: 'Catalogue',
  },
  parks: {
    title: 'Destinations',
    subtitle: 'Parks, countries, and map pins.',
    group: 'Catalogue',
  },
  hubs: {
    title: 'Experiences & Stays',
    subtitle: 'Safari activities and stay styles.',
    group: 'Catalogue',
  },
  media: {
    title: 'Photos',
    subtitle: 'Upload and browse site photos.',
    group: 'Site',
  },
  website: {
    title: 'Site & Content',
    subtitle: 'Hero slides, contact info, stories, reviews, and FAQs.',
    group: 'Site',
  },
}
