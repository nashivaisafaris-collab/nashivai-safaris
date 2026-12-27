import { existsSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import type {
  ContactInfo,
  FooterResource,
  HomeContent,
  MediaAssetItem,
  PicRef,
  Review,
} from './types'

export const CONTACT_DEFAULTS: ContactInfo = {
  phone: '+255 766 531 943',
  officePhone: '+255 747 746 327',
  whatsapp: '255766531943',
  email: 'info@nashivaisafaris.com',
  address: 'AICC, East Africa Road, Arusha, Tanzania',
  usOffice: 'Puyallup, Washington',
  usPhone: '+1 (253) 651-2946',
  instagram: 'https://www.instagram.com/nashivaisafaris',
  linkedin: 'https://www.linkedin.com/company/nashivaisafaris/',
  tripadvisor:
    'https://www.tripadvisor.com/Attraction_Review-g297913-d33863728-Reviews-Nashivai_Safaris-Arusha_Arusha_Region.html',
}

export const HERO_MEDIA_DEFAULTS = [
  {
    id: 'slide-serengeti',
    label: 'Serengeti',
    video: '/media/hero-serengeti.mp4',
    videoMobile: '/media/hero-serengeti-mobile.mp4',
    poster: '/media/posters/hero-serengeti.webp',
    coords: '2.33°S, 34.83°E',
    location: 'Serengeti Plains',
  },
  {
    id: 'slide-tarangire',
    label: 'Tarangire',
    video: '/media/hero-tarangire.mp4',
    videoMobile: '/media/hero-tarangire-mobile.mp4',
    poster: '/media/posters/hero-tarangire.webp',
    coords: '3.83°S, 36.00°E',
    location: 'Tarangire Basin',
  },
  {
    id: 'slide-mara',
    label: 'Mara River',
    video: '/media/hero-mara.mp4',
    videoMobile: '/media/hero-mara-mobile.mp4',
    poster: '/media/posters/hero-mara.webp',
    coords: '1.52°S, 34.90°E',
    location: 'Mara River Crossing',
  },
  {
    id: 'slide-zanzibar',
    label: 'Zanzibar',
    video: '/media/hero-zanzibar-coast.mp4',
    videoMobile: '/media/hero-zanzibar-coast-mobile.mp4',
    poster: '/media/posters/hero-zanzibar-coast.webp',
    coords: '6.16°S, 39.20°E',
    location: 'Zanzibar Archipelago',
  },
]

export const FOOTER_RESOURCES_DEFAULTS: FooterResource[] = [
  {
    id: 'res-tanapa',
    abbr: 'TANAPA',
    name: 'Tanzania National Parks',
    href: 'https://www.tanzaniaparks.go.tz/',
    icon: '/assets/orgs/tanapa.webp',
  },
  {
    id: 'res-ncaa',
    abbr: 'NCAA',
    name: 'Ngorongoro Conservation Area Authority',
    href: 'https://www.ncaa.go.tz/',
    icon: '/assets/orgs/ncaa.webp',
  },
  {
    id: 'res-tawa',
    abbr: 'TAWA',
    name: 'Tanzania Wildlife Management Authority',
    href: 'https://www.tawa.go.tz/',
    icon: '/assets/orgs/tawa.webp',
  },
  {
    id: 'res-ttb',
    abbr: 'TTB',
    name: 'Tanzania Tourist Board',
    href: 'https://www.tanzaniatourism.go.tz/',
    icon: '/assets/orgs/ttb.webp',
  },
  {
    id: 'res-zct',
    abbr: 'ZCT',
    name: 'Zanzibar Commission for Tourism',
    href: 'https://www.zanzibartourism.go.tz/',
    icon: '/assets/orgs/zct.webp',
  },
  {
    id: 'res-mnrt',
    abbr: 'MNRT',
    name: 'Ministry of Natural Resources and Tourism',
    href: 'https://www.maliasili.go.tz/',
    icon: '/assets/orgs/mnrt.webp',
  },
  {
    id: 'res-immigration',
    abbr: 'Immigration',
    name: 'Tanzania Immigration Services',
    href: 'https://www.immigration.go.tz/',
    icon: '/assets/orgs/immigration.webp',
  },
]

export const HOME_CONTENT_DEFAULTS: HomeContent = {
  heroHeadline: 'Where the wild slows you down.',
  heroSubheadline: 'Private safaris guided by Nashivai',
  featuredTripCodes: ['T22', 'T02', 'B01', 'R01'],
  promiseHeading: 'Unhurried safaris guided by Nashivai',
  promiseBody1:
    'From our home base in northern Tanzania, Nashivai Safaris designs private safaris across East and Southern Africa, from the quiet dawn floor of the Ngorongoro Crater to Rwanda’s bamboo peaks and Botswana’s sunlit waterways.',
  promiseBody2:
    'Every route is shaped around your pace and the seasonal pulse of wildlife, with private guides who know when to linger by a river crossing and when to take the quiet track back to camp.',
  promiseImage: '/assets/130.webp',
  closingHeading: 'Ready to shape a route around your dates?',
  closingBody: 'Personal replies from our Nashivai specialists within 24 hours.',
  closingCtaLabel: 'Start your trip brief',
  footerResourcesHeading: 'Tourism, conservation & travel resources',
  footerResourcesNote:
    'Independent resources for planning your visit. These links do not imply endorsement or membership.',
  footerResources: FOOTER_RESOURCES_DEFAULTS,
}

export const SEED_REVIEWS: Review[] = [
  {
    id: 'rev-seed-01',
    guestName: 'Hannah & Thomas Becker',
    country: 'Germany',
    rating: 5,
    tripTitle: '7 Days Great Migration Safari',
    travelDate: 'August 2026',
    quote:
      'Our guide Emmanuel read the Mara riverbanks like an open book. We spent two quiet mornings watching herds cross without another vehicle in sight.',
    source: 'TripAdvisor',
    published: true,
    createdAt: '2026-09-14T10:20:00.000Z',
  },
  {
    id: 'rev-seed-02',
    guestName: 'David & Priya Nair',
    country: 'United States',
    rating: 5,
    tripTitle: '10 Days Northern Circuit & Zanzibar',
    travelDate: 'July 2026',
    quote:
      'From Arusha pickup to the final spice-island flight, every transfer happened on the minute. The Crater floor dawn drive was the highlight of our decade.',
    source: 'Direct',
    published: true,
    createdAt: '2026-08-03T14:45:00.000Z',
  },
  {
    id: 'rev-seed-03',
    guestName: 'Claire Moreau',
    country: 'France',
    rating: 5,
    tripTitle: '8 Days Lemosho Route Kilimanjaro',
    travelDate: 'February 2026',
    quote:
      'Thoughtful acclimatization pacing, hot soup waiting at every camp, and a summit crew whose calm energy carried our whole group to Uhuru Peak.',
    source: 'TripAdvisor',
    published: true,
    createdAt: '2026-03-11T08:15:00.000Z',
  },
  {
    id: 'rev-seed-04',
    guestName: 'Samuel Osei',
    country: 'United Kingdom',
    rating: 5,
    tripTitle: '5 Days Gorilla & Chimpanzee Trekking',
    travelDate: 'June 2026',
    quote:
      'Permits, border crossings, and forest lodges were handled cleanly before we even boarded our flight. One hour with a silverback family changes how you see the wild.',
    source: 'Direct',
    published: true,
    createdAt: '2026-07-02T16:30:00.000Z',
  },
]

const VIDEO_LABELS: Record<string, string> = {
  'hero-serengeti': 'Serengeti Plains (Hero Film)',
  'hero-tarangire': 'Tarangire Elephants (Hero Film)',
  'hero-mara': 'Mara River Crossing (Hero Film)',
  'hero-zanzibar-coast': 'Zanzibar Coastline (Hero Film)',
  cats: 'Big Cats in Golden Light',
  elephants: 'Elephant Herd Crossing',
  'elephants-wide': 'Elephant Herd (Wide Panorama)',
  herds: 'Migration Herds on the Move',
  journey: 'Safari 4x4 Journey',
  plains: 'Open Savanna Plains',
}

export function articleCategory(title: string): string {
  const t = title.toLowerCase()
  if (t.includes('migration') || t.includes('serengeti')) return 'Migration'
  if (t.includes('kilimanjaro') || t.includes('trek') || t.includes('climb')) return 'Mountain'
  if (t.includes('gorilla') || t.includes('rwanda') || t.includes('uganda')) return 'Primates'
  if (t.includes('zanzibar') || t.includes('beach')) return 'Coast'
  if (t.includes('pack') || t.includes('visa') || t.includes('cost') || t.includes('budget')) {
    return 'Planning'
  }
  return 'Field Notes'
}

const BUILTIN_VIDEO_MANIFEST: MediaAssetItem[] = [
  {
    id: 'builtin-video-hero-mara',
    kind: 'video',
    label: 'Mara River Crossing (Hero Film)',
    url: '/media/hero-mara.mp4',
    mobileUrl: '/media/hero-mara-mobile.mp4',
    poster: '/media/posters/hero-mara.webp',
    filename: 'hero-mara.mp4',
    sizeBytes: 4314176,
    source: 'builtin',
  },
  {
    id: 'builtin-video-hero-serengeti',
    kind: 'video',
    label: 'Serengeti Plains (Hero Film)',
    url: '/media/hero-serengeti.mp4',
    mobileUrl: '/media/hero-serengeti-mobile.mp4',
    poster: '/media/posters/hero-serengeti.webp',
    filename: 'hero-serengeti.mp4',
    sizeBytes: 4040438,
    source: 'builtin',
  },
  {
    id: 'builtin-video-hero-tarangire',
    kind: 'video',
    label: 'Tarangire Elephants (Hero Film)',
    url: '/media/hero-tarangire.mp4',
    mobileUrl: '/media/hero-tarangire-mobile.mp4',
    poster: '/media/posters/hero-tarangire.webp',
    filename: 'hero-tarangire.mp4',
    sizeBytes: 3479777,
    source: 'builtin',
  },
  {
    id: 'builtin-video-hero-zanzibar-coast',
    kind: 'video',
    label: 'Zanzibar Coastline (Hero Film)',
    url: '/media/hero-zanzibar-coast.mp4',
    mobileUrl: '/media/hero-zanzibar-coast-mobile.mp4',
    poster: '/media/posters/hero-zanzibar-coast.webp',
    filename: 'hero-zanzibar-coast.mp4',
    sizeBytes: 3315489,
    source: 'builtin',
  },
  {
    id: 'builtin-video-cats',
    kind: 'video',
    label: 'Big Cats in Golden Light',
    url: '/media/cats.mp4',
    mobileUrl: '/media/cats-mobile.mp4',
    poster: '/media/posters/cats.webp',
    filename: 'cats.mp4',
    sizeBytes: 807989,
    source: 'builtin',
  },
  {
    id: 'builtin-video-elephants',
    kind: 'video',
    label: 'Elephant Herd Crossing',
    url: '/media/elephants.mp4',
    poster: '/media/posters/elephants.webp',
    filename: 'elephants.mp4',
    sizeBytes: 598848,
    source: 'builtin',
  },
  {
    id: 'builtin-video-elephants-wide',
    kind: 'video',
    label: 'Elephant Herd (Wide Panorama)',
    url: '/media/elephants-wide.mp4',
    poster: '/media/posters/elephants-wide.webp',
    filename: 'elephants-wide.mp4',
    sizeBytes: 1126310,
    source: 'builtin',
  },
  {
    id: 'builtin-video-herds',
    kind: 'video',
    label: 'Migration Herds on the Move',
    url: '/media/herds.mp4',
    mobileUrl: '/media/herds-mobile.mp4',
    poster: '/media/posters/herds.webp',
    filename: 'herds.mp4',
    sizeBytes: 1409842,
    source: 'builtin',
  },
  {
    id: 'builtin-video-journey',
    kind: 'video',
    label: 'Safari 4x4 Journey',
    url: '/media/journey.mp4',
    mobileUrl: '/media/journey-mobile.mp4',
    poster: '/media/posters/journey.webp',
    filename: 'journey.mp4',
    sizeBytes: 1995057,
    source: 'builtin',
  },
  {
    id: 'builtin-video-plains',
    kind: 'video',
    label: 'Open Savanna Plains',
    url: '/media/plains.mp4',
    mobileUrl: '/media/plains-mobile.mp4',
    poster: '/media/posters/plains.webp',
    filename: 'plains.mp4',
    sizeBytes: 1639414,
    source: 'builtin',
  },
]

let cachedBuiltinVideos: MediaAssetItem[] | null = null

export function listBuiltinVideos(rootDir: string): MediaAssetItem[] {
  if (cachedBuiltinVideos) return cachedBuiltinVideos
  const byFile = new Map<string, MediaAssetItem>()
  for (const item of BUILTIN_VIDEO_MANIFEST) {
    if (item.filename) byFile.set(item.filename.toLowerCase(), item)
  }

  const mediaDir = resolve(rootDir, 'public', 'media')
  const postersDir = resolve(mediaDir, 'posters')
  if (existsSync(mediaDir)) {
    const files = readdirSync(mediaDir).filter((f) => /\.mp4$/i.test(f))
    const fileSet = new Set(files.map((f) => f.toLowerCase()))
    const posterSet = new Set(
      existsSync(postersDir) ? readdirSync(postersDir).map((f) => f.toLowerCase()) : [],
    )

    const desktopFiles = files.filter((f) => !/-mobile\.mp4$/i.test(f))
    for (const file of desktopFiles) {
      const base = file.replace(/\.mp4$/i, '')
      const mobileFile = `${base}-mobile.mp4`
      const posterFile = `${base}.webp`
      let sizeBytes: number | undefined
      try {
        sizeBytes = statSync(resolve(mediaDir, file)).size
      } catch {
        sizeBytes = byFile.get(file.toLowerCase())?.sizeBytes
      }
      const readable =
        VIDEO_LABELS[base] ||
        base
          .replace(/[-_]+/g, ' ')
          .replace(/\b\w/g, (ch) => ch.toUpperCase())

      byFile.set(file.toLowerCase(), {
        id: `builtin-video-${base}`,
        kind: 'video',
        label: readable,
        url: `/media/${file}`,
        mobileUrl: fileSet.has(mobileFile.toLowerCase()) ? `/media/${mobileFile}` : undefined,
        poster: posterSet.has(posterFile.toLowerCase()) ? `/media/posters/${posterFile}` : undefined,
        filename: file,
        sizeBytes,
        source: 'builtin',
      })
    }
  }

  cachedBuiltinVideos = Array.from(byFile.values()).sort((a, b) => {
    const af = a.filename || ''
    const bf = b.filename || ''
    const aHero = af.startsWith('hero-') ? 0 : 1
    const bHero = bf.startsWith('hero-') ? 0 : 1
    if (aHero !== bHero) return aHero - bHero
    return af.localeCompare(bf)
  })

  return cachedBuiltinVideos
}

export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//')
  return /^https?:\/\//i.test(trimmed)
}

export function parsePic(value: unknown): PicRef | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (/^\d+$/.test(trimmed)) return Number(trimmed)
    if (isSafeMediaUrl(trimmed)) return trimmed
  }
  return undefined
}

export function cleanStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    .map((x) => x.trim())
}
