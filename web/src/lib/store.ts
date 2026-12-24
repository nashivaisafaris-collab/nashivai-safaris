import { randomBytes, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type {
  Article,
  CataloguePayload,
  ContactInfo,
  Destination,
  Enquiry,
  EnquiryPreferences,
  EnquiryStatus,
  FaqItem,
  HeroSlide,
  HubItem,
  NewsletterSignup,
  PackageStatus,
  Review,
  StudioPayload,
  Trip,
} from './types'

interface PersistedState {
  tripOverrides: Record<string, Partial<Trip>>
  destinationOverrides: Record<string, Partial<Destination>>
  customDestinations: Destination[]
  contactOverride: Partial<ContactInfo>
  enquiries: Enquiry[]
  newsletter: NewsletterSignup[]
  reviews: Review[]
}

const ROOT = process.cwd()
const SEED_DIR = resolve(ROOT, 'data', 'seed')
const DATA_DIR =
  process.env.NASHIVAI_DATA_DIR?.trim() ||
  (process.env.VERCEL === '1' ? resolve('/tmp', 'nashivai-studio-data') : resolve(ROOT, '.data'))
const STORE_PATH = resolve(DATA_DIR, 'store.json')

const CONTACT_DEFAULTS: ContactInfo = {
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

const HERO_MEDIA = [
  { video: '/media/hero-serengeti.mp4', videoMobile: '/media/hero-serengeti-mobile.mp4', coords: '2.33°S, 34.83°E', location: 'Serengeti Plains' },
  { video: '/media/hero-tarangire.mp4', videoMobile: '/media/hero-tarangire-mobile.mp4', coords: '3.83°S, 36.00°E', location: 'Tarangire Basin' },
  { video: '/media/hero-mara.mp4', videoMobile: '/media/hero-mara-mobile.mp4', coords: '1.52°S, 34.90°E', location: 'Mara River Crossing' },
  { video: '/media/hero-zanzibar.mp4', videoMobile: '/media/hero-zanzibar-mobile.mp4', coords: '6.16°S, 39.20°E', location: 'Zanzibar Archipelago' },
]

const SEED_REVIEWS: Review[] = [
  {
    id: 'rev-seed-01',
    guestName: 'Hannah & Thomas Becker',
    country: 'Germany',
    rating: 5,
    tripTitle: '7 Days Great Migration Safari',
    travelDate: 'August 2026',
    quote: 'Our guide Emmanuel read the Mara riverbanks like an open book. We spent two quiet mornings watching herds cross without another vehicle in sight.',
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
    quote: 'From Arusha pickup to the final spice-island flight, every transfer happened on the minute. The Crater floor dawn drive was the highlight of our decade.',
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
    quote: 'Thoughtful acclimatization pacing, hot soup waiting at every camp, and a summit crew whose calm energy carried our whole group to Uhuru Peak.',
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
    quote: 'Permits, border crossings, and forest lodges were handled cleanly before we even boarded our flight. One hour with a silverback family changes how you see the wild.',
    source: 'Direct',
    published: true,
    createdAt: '2026-07-02T16:30:00.000Z',
  },
]

const SEED_ENQUIRIES: Enquiry[] = []

const SEED_NEWSLETTER: NewsletterSignup[] = []

interface RawArchive {
  trips: Record<string, Omit<Trip, 'status'>>
  articles: [string, string, string, number][]
}
interface RawHubs {
  stays: HubItem[]
  experiences: HubItem[]
  heroSlides: { pic: number; kicker: string; headline: string; description: string }[]
}

let cachedSeeds: {
  archive: RawArchive
  destinations: Destination[]
  hubs: RawHubs
  faq: FaqItem[]
} | null = null

function loadSeeds() {
  if (cachedSeeds) return cachedSeeds
  cachedSeeds = {
    archive: JSON.parse(readFileSync(resolve(SEED_DIR, 'archive.json'), 'utf8')) as RawArchive,
    destinations: JSON.parse(readFileSync(resolve(SEED_DIR, 'destinations.json'), 'utf8')) as Destination[],
    hubs: JSON.parse(readFileSync(resolve(SEED_DIR, 'hubs.json'), 'utf8')) as RawHubs,
    faq: JSON.parse(readFileSync(resolve(SEED_DIR, 'faq.json'), 'utf8')) as FaqItem[],
  }
  return cachedSeeds
}

function defaultState(): PersistedState {
  return {
    tripOverrides: {},
    destinationOverrides: {},
    customDestinations: [],
    contactOverride: {},
    enquiries: SEED_ENQUIRIES,
    newsletter: SEED_NEWSLETTER,
    reviews: SEED_REVIEWS,
  }
}

function readState(): PersistedState {
  try {
    if (!existsSync(STORE_PATH)) return defaultState()
    const parsed = JSON.parse(readFileSync(STORE_PATH, 'utf8')) as Partial<PersistedState>
    return {
      ...defaultState(),
      ...parsed,
      tripOverrides: parsed.tripOverrides || {},
      destinationOverrides: parsed.destinationOverrides || {},
      customDestinations: Array.isArray(parsed.customDestinations) ? parsed.customDestinations : [],
      contactOverride: parsed.contactOverride || {},
      enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : SEED_ENQUIRIES,
      newsletter: Array.isArray(parsed.newsletter) ? parsed.newsletter : SEED_NEWSLETTER,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : SEED_REVIEWS,
    }
  } catch {
    return defaultState()
  }
}

function writeState(state: PersistedState) {
  mkdirSync(DATA_DIR, { recursive: true })
  writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf8')
}

function articleCategory(title: string): string {
  const t = title.toLowerCase()
  if (t.includes('migration') || t.includes('serengeti')) return 'Migration'
  if (t.includes('kilimanjaro') || t.includes('trek') || t.includes('climb')) return 'Mountain'
  if (t.includes('gorilla') || t.includes('rwanda') || t.includes('uganda')) return 'Primates'
  if (t.includes('zanzibar') || t.includes('beach')) return 'Coast'
  if (t.includes('pack') || t.includes('visa') || t.includes('cost') || t.includes('budget')) return 'Planning'
  return 'Field Notes'
}

function buildAllData(): StudioPayload {
  const seeds = loadSeeds()
  const state = readState()

  const allTrips: Trip[] = Object.values(seeds.archive.trips).map((t) => {
    const ov = state.tripOverrides[t.id] || {}
    return {
      ...t,
      status: 'published' as PackageStatus,
      ...ov,
      id: t.id,
    }
  })

  const trips = allTrips.filter((t) => t.status === 'published')

  const mergedDest: Destination[] = [...seeds.destinations, ...state.customDestinations].map((d) => {
    const ov = state.destinationOverrides[d.id] || {}
    return { ...d, ...ov, id: d.id }
  })

  const countries = mergedDest.filter((d) => Array.isArray(d.months) && d.months.length > 0)
  const parks = mergedDest.filter((d) => !Array.isArray(d.months) || d.months.length === 0)

  const heroSlides: HeroSlide[] = seeds.hubs.heroSlides.map((s, idx) => ({
    ...s,
    ...(HERO_MEDIA[idx] || HERO_MEDIA[0]),
  }))

  const articles: Article[] = seeds.archive.articles.map(([id, title, body, pic]) => ({
    id,
    title,
    body,
    pic,
    readMinutes: Math.max(3, Math.round(body.split(/\s+/).filter(Boolean).length / 210)),
    category: articleCategory(title),
  }))

  const contact: ContactInfo = { ...CONTACT_DEFAULTS, ...state.contactOverride }
  const allReviews = state.reviews
  const reviews = allReviews.filter((r) => r.published)

  return {
    trips,
    allTrips,
    countries,
    parks,
    experiences: seeds.hubs.experiences,
    stays: seeds.hubs.stays,
    articles,
    faq: seeds.faq,
    heroSlides,
    reviews,
    allReviews,
    contact,
    enquiries: state.enquiries,
    newsletter: state.newsletter,
  }
}

export function getCatalogue(): CataloguePayload {
  const data = buildAllData()
  return {
    trips: data.trips,
    countries: data.countries,
    parks: data.parks,
    experiences: data.experiences,
    stays: data.stays,
    articles: data.articles,
    faq: data.faq,
    heroSlides: data.heroSlides,
    reviews: data.reviews,
    contact: data.contact,
  }
}

export function getStudioData(): StudioPayload {
  return buildAllData()
}

export function getTripByCode(code: string): Trip | undefined {
  const upper = code.toUpperCase()
  return buildAllData().allTrips.find((t) => t.id.toUpperCase() === upper)
}

export function getDestinationBySlug(slug: string): Destination | undefined {
  const lower = slug.toLowerCase()
  const data = buildAllData()
  return [...data.countries, ...data.parks].find((d) => d.id.toLowerCase() === lower)
}

export function createEnquiry(input: {
  kind: 'planner' | 'contact'
  name: string
  reply: string
  message?: string
  packageCode?: string | null
  preferences?: EnquiryPreferences
}): Enquiry {
  const state = readState()
  const now = new Date().toISOString()
  const entry: Enquiry = {
    id: randomUUID(),
    refCode: 'NSH-' + randomBytes(3).toString('hex').toUpperCase(),
    submittedAt: now,
    kind: input.kind,
    packageCode: input.packageCode || null,
    name: input.name.trim(),
    reply: input.reply.trim(),
    message: (input.message || '').trim(),
    preferences: input.preferences || {},
    status: 'new',
    isRead: false,
    adminNotes: '',
    updatedAt: now,
  }
  state.enquiries = [entry, ...state.enquiries]
  writeState(state)
  return entry
}

export function updateEnquiry(
  id: string,
  patch: { status?: EnquiryStatus; isRead?: boolean; adminNotes?: string },
): Enquiry | null {
  const state = readState()
  const idx = state.enquiries.findIndex((e) => e.id === id)
  if (idx === -1) return null
  const updated: Enquiry = {
    ...state.enquiries[idx],
    ...(patch.status !== undefined ? { status: patch.status } : {}),
    ...(patch.isRead !== undefined ? { isRead: patch.isRead } : {}),
    ...(patch.adminNotes !== undefined ? { adminNotes: patch.adminNotes } : {}),
    updatedAt: new Date().toISOString(),
  }
  state.enquiries[idx] = updated
  writeState(state)
  return updated
}

export function deleteEnquiry(id: string): boolean {
  const state = readState()
  const before = state.enquiries.length
  state.enquiries = state.enquiries.filter((e) => e.id !== id)
  if (state.enquiries.length === before) return false
  writeState(state)
  return true
}

export function addNewsletter(email: string, name: string): NewsletterSignup {
  const state = readState()
  const cleanEmail = email.trim().toLowerCase()
  const entry: NewsletterSignup = {
    email: cleanEmail,
    name: name.trim(),
    requestedAt: new Date().toISOString(),
    isRead: false,
  }
  state.newsletter = [entry, ...state.newsletter.filter((n) => n.email !== cleanEmail)]
  writeState(state)
  return entry
}

export function updateTrip(
  code: string,
  patch: Partial<Pick<Trip, 'status' | 'title' | 'fromPrice' | 'intro' | 'bestTime' | 'days' | 'style' | 'routeMap'>>,
): Trip | null {
  const upper = code.toUpperCase()
  const seeds = loadSeeds()
  if (!seeds.archive.trips[upper]) return null
  const state = readState()
  state.tripOverrides[upper] = {
    ...(state.tripOverrides[upper] || {}),
    ...patch,
  }
  writeState(state)
  return getTripByCode(upper) || null
}

export function createDestination(input: {
  name: string
  country: string
  region: string
  summary: string
  notes?: string
  lat: number
  lng: number
  pic?: number
}): Destination {
  const state = readState()
  const seeds = loadSeeds()
  const baseSlug = input.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'location'
  const existingIds = new Set([
    ...seeds.destinations.map((d) => d.id),
    ...state.customDestinations.map((d) => d.id),
  ])
  let id = baseSlug
  let counter = 2
  while (existingIds.has(id)) {
    id = `${baseSlug}-${counter++}`
  }
  const countryPic = seeds.destinations.find((d) => d.id === input.country)?.pic || 72
  const entry: Destination = {
    id,
    country: input.country,
    name: input.name.trim(),
    region: input.region.trim() || 'Safari reserve',
    summary: input.summary.trim() || 'Private safari reserve added in Specialist Studio.',
    notes: (input.notes || '').trim(),
    pic: typeof input.pic === 'number' && Number.isFinite(input.pic) ? input.pic : countryPic,
    linkedTrips: [],
    lat: Number(input.lat),
    lng: Number(input.lng),
  }
  state.customDestinations = [...state.customDestinations, entry]
  writeState(state)
  return entry
}

export function updateDestination(
  id: string,
  patch: Partial<Pick<Destination, 'name' | 'region' | 'summary' | 'notes' | 'lat' | 'lng'>>,
): Destination | null {
  const seeds = loadSeeds()
  const state = readState()
  const found =
    seeds.destinations.find((d) => d.id === id) ||
    state.customDestinations.find((d) => d.id === id)
  if (!found) return null
  state.destinationOverrides[id] = {
    ...(state.destinationOverrides[id] || {}),
    ...patch,
  }
  writeState(state)
  return getDestinationBySlug(id) || null
}

export function createReview(input: Omit<Review, 'id' | 'createdAt'>): Review {
  const state = readState()
  const entry: Review = {
    ...input,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  }
  state.reviews = [entry, ...state.reviews]
  writeState(state)
  return entry
}

export function updateReview(id: string, patch: Partial<Omit<Review, 'id' | 'createdAt'>>): Review | null {
  const state = readState()
  const idx = state.reviews.findIndex((r) => r.id === id)
  if (idx === -1) return null
  state.reviews[idx] = { ...state.reviews[idx], ...patch }
  writeState(state)
  return state.reviews[idx]
}

export function deleteReview(id: string): boolean {
  const state = readState()
  const before = state.reviews.length
  state.reviews = state.reviews.filter((r) => r.id !== id)
  if (state.reviews.length === before) return false
  writeState(state)
  return true
}

export function updateContact(patch: Partial<ContactInfo>): ContactInfo {
  const state = readState()
  state.contactOverride = { ...state.contactOverride, ...patch }
  writeState(state)
  return { ...CONTACT_DEFAULTS, ...state.contactOverride }
}
