import { randomBytes, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  buildDefaultCountryMonths,
  findAfricanCountry,
  getCountryPrefix,
  sortCountriesByPriority,
} from './africanCountries'
import {
  articleCategory,
  CONTACT_DEFAULTS,
  HERO_MEDIA_DEFAULTS,
  HOME_CONTENT_DEFAULTS,
  listBuiltinVideos,
} from './storeDefaults'
import {
  readState,
  removeUploadedMediaFile,
  ROOT_DIR,
  saveUploadedMediaFile,
  SEED_DIR,
  writeState,
} from './storePersistence'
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
  HomeContent,
  HubItem,
  MediaAssetItem,
  MonthSeason,
  NewsletterSignup,
  PackageStatus,
  PicRef,
  Review,
  StudioPayload,
  Trip,
} from './types'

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

function defaultHeroSlides(seeds: ReturnType<typeof loadSeeds>): HeroSlide[] {
  return seeds.hubs.heroSlides.map((s, idx) => {
    const media = HERO_MEDIA_DEFAULTS[idx] || HERO_MEDIA_DEFAULTS[0]
    return {
      id: media.id || `slide-${idx + 1}`,
      label: media.label,
      pic: s.pic,
      kicker: s.kicker,
      headline: s.headline,
      description: s.description,
      video: media.video,
      videoMobile: media.videoMobile,
      poster: media.poster,
      coords: media.coords,
      location: media.location,
      enabled: true,
    }
  })
}

export function buildFileData(): StudioPayload {
  const seeds = loadSeeds()
  const state = readState()

  const deletedTrips = new Set(state.deletedTripIds.map((id) => id.toUpperCase()))
  const seedTrips: Trip[] = Object.values(seeds.archive.trips)
    .filter((t) => !deletedTrips.has(t.id.toUpperCase()))
    .map((t) => {
      const ov = state.tripOverrides[t.id.toUpperCase()] || state.tripOverrides[t.id] || {}
      return {
        ...t,
        status: 'published' as PackageStatus,
        ...ov,
        id: t.id,
      }
    })
  const customTrips: Trip[] = state.customTrips
    .filter((t) => !deletedTrips.has(t.id.toUpperCase()))
    .map((t) => {
      const ov = state.tripOverrides[t.id.toUpperCase()] || state.tripOverrides[t.id] || {}
      return { ...t, ...ov, id: t.id }
    })
  const allTrips = [...customTrips, ...seedTrips]
  const trips = allTrips.filter((t) => t.status === 'published')

  const deletedDests = new Set(state.deletedDestinationIds)
  const mergedDest: Destination[] = [...seeds.destinations, ...state.customDestinations]
    .filter((d) => !deletedDests.has(d.id))
    .map((d) => {
      const ov = state.destinationOverrides[d.id] || {}
      return { ...d, ...ov, id: d.id }
    })

  const countries = sortCountriesByPriority(
    mergedDest.filter((d) => Array.isArray(d.months) && d.months.length > 0),
  )
  const parks = mergedDest.filter((d) => !Array.isArray(d.months) || d.months.length === 0)

  const deletedExps = new Set(state.deletedExperienceIds)
  const experiences: HubItem[] = [...seeds.hubs.experiences, ...state.customExperiences]
    .filter((item) => !deletedExps.has(item.id))
    .map((item) => ({ ...item, ...(state.experienceOverrides[item.id] || {}), id: item.id }))

  const deletedStays = new Set(state.deletedStayIds)
  const stays: HubItem[] = [...seeds.hubs.stays, ...state.customStays]
    .filter((item) => !deletedStays.has(item.id))
    .map((item) => ({ ...item, ...(state.stayOverrides[item.id] || {}), id: item.id }))

  const normalizeLegacyMedia = (s: HeroSlide): HeroSlide => ({
    ...s,
    video:
      s.video === '/media/hero-zanzibar.mp4' || s.video === '/media/ocean.mp4'
        ? '/media/hero-zanzibar-coast.mp4'
        : s.video,
    videoMobile:
      s.videoMobile === '/media/hero-zanzibar-mobile.mp4' || s.videoMobile === '/media/ocean-mobile.mp4'
        ? '/media/hero-zanzibar-coast-mobile.mp4'
        : s.videoMobile,
    poster:
      s.poster === '/media/posters/hero-zanzibar.webp' || s.poster === '/media/posters/ocean.webp'
        ? '/media/posters/hero-zanzibar-coast.webp'
        : s.poster,
  })

  const allHeroSlides: HeroSlide[] =
    state.heroSlidesOverride && state.heroSlidesOverride.length > 0
      ? state.heroSlidesOverride.map((s, idx) =>
          normalizeLegacyMedia({
            ...s,
            id: s.id || `slide-${idx + 1}`,
            label: s.label || s.location || `Scene ${idx + 1}`,
            enabled: s.enabled !== false,
          }),
        )
      : defaultHeroSlides(seeds)

  const activeHeroSlides = allHeroSlides.filter((s) => s.enabled !== false)
  const heroSlides = activeHeroSlides.length > 0 ? activeHeroSlides : allHeroSlides

  const homeContent: HomeContent = {
    ...HOME_CONTENT_DEFAULTS,
    ...state.homeContentOverride,
    featuredTripCodes:
      Array.isArray(state.homeContentOverride.featuredTripCodes) &&
      state.homeContentOverride.featuredTripCodes.length > 0
        ? state.homeContentOverride.featuredTripCodes
        : HOME_CONTENT_DEFAULTS.featuredTripCodes,
    footerResources: Array.isArray(state.homeContentOverride.footerResources)
      ? state.homeContentOverride.footerResources
      : HOME_CONTENT_DEFAULTS.footerResources,
  }

  const deletedArticles = new Set(state.deletedArticleIds.map((id) => id.toUpperCase()))
  const seedArticles: Article[] = seeds.archive.articles
    .filter(([id]) => !deletedArticles.has(id.toUpperCase()))
    .map(([id, title, body, pic]) => {
      const ov = state.articleOverrides[id] || state.articleOverrides[id.toUpperCase()] || {}
      const mergedTitle = ov.title ?? title
      const mergedBody = ov.body ?? body
      return {
        id,
        title: mergedTitle,
        body: mergedBody,
        pic: ov.pic ?? pic,
        category: ov.category || articleCategory(mergedTitle),
        readMinutes: Math.max(3, Math.round(mergedBody.split(/\s+/).filter(Boolean).length / 210)),
      }
    })

  const customArticles: Article[] = state.customArticles
    .filter((a) => !deletedArticles.has(a.id.toUpperCase()))
    .map((a) => {
      const ov = state.articleOverrides[a.id] || {}
      const mergedTitle = ov.title ?? a.title
      const mergedBody = ov.body ?? a.body
      return {
        ...a,
        ...ov,
        id: a.id,
        title: mergedTitle,
        body: mergedBody,
        category: ov.category || a.category || articleCategory(mergedTitle),
        readMinutes: Math.max(3, Math.round(mergedBody.split(/\s+/).filter(Boolean).length / 210)),
      }
    })

  const articles = [...customArticles, ...seedArticles]
  const faq: FaqItem[] = state.faqsOverride ?? seeds.faq
  const contact: ContactInfo = { ...CONTACT_DEFAULTS, ...state.contactOverride }
  const allReviews = state.reviews
  const reviews = allReviews.filter((r) => r.published)
  const builtinVideos = listBuiltinVideos(ROOT_DIR)
  const mediaLibrary: MediaAssetItem[] = [...state.mediaAssets, ...builtinVideos]

  return {
    trips,
    allTrips,
    countries,
    parks,
    experiences,
    stays,
    articles,
    faq,
    heroSlides,
    allHeroSlides,
    homeContent,
    reviews,
    allReviews,
    contact,
    enquiries: state.enquiries,
    newsletter: state.newsletter,
    mediaLibrary,
    database: {
      engine: 'file',
      connected: true,
      target: 'file',
      label: 'Local JSON Store',
    },
  }
}

function buildAllData(): StudioPayload {
  return buildFileData()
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
    homeContent: data.homeContent,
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

/* ---------- Enquiries & Newsletter ---------- */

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

export function markNewsletterRead(email?: string): NewsletterSignup[] {
  const state = readState()
  const target = email?.trim().toLowerCase()
  state.newsletter = state.newsletter.map((n) =>
    !target || n.email === target ? { ...n, isRead: true } : n,
  )
  writeState(state)
  return state.newsletter
}

export function deleteNewsletter(email: string): boolean {
  const state = readState()
  const target = email.trim().toLowerCase()
  const before = state.newsletter.length
  state.newsletter = state.newsletter.filter((n) => n.email !== target)
  if (state.newsletter.length === before) return false
  writeState(state)
  return true
}

/* ---------- Homepage & Videos ---------- */

export function updateHomeAndHero(patch: {
  homeContent?: Partial<HomeContent>
  heroSlides?: HeroSlide[]
}): { homeContent: HomeContent; heroSlides: HeroSlide[]; allHeroSlides: HeroSlide[] } {
  const state = readState()
  if (patch.homeContent) {
    state.homeContentOverride = {
      ...state.homeContentOverride,
      ...patch.homeContent,
    }
  }
  if (Array.isArray(patch.heroSlides) && patch.heroSlides.length > 0) {
    state.heroSlidesOverride = patch.heroSlides.map((s, idx) => ({
      id: s.id?.trim() || `slide-${idx + 1}`,
      label: s.label?.trim() || s.location?.trim() || `Scene ${idx + 1}`,
      pic: s.pic || 72,
      kicker: s.kicker?.trim() || 'Private African safaris',
      headline: s.headline?.trim() || '',
      description: s.description?.trim() || '',
      video: s.video.trim(),
      videoMobile: (s.videoMobile || '').trim(),
      poster: (s.poster || '').trim() || undefined,
      coords: (s.coords || '').trim(),
      location: (s.location || s.label || '').trim(),
      enabled: s.enabled !== false,
    }))
  }
  writeState(state)
  const fresh = buildAllData()
  return {
    homeContent: fresh.homeContent,
    heroSlides: fresh.heroSlides,
    allHeroSlides: fresh.allHeroSlides,
  }
}

/* ---------- Media Library ---------- */

export function addUploadedMedia(input: {
  kind: 'video' | 'image'
  label: string
  ext: string
  buffer: Buffer
  posterBuffer?: Buffer
}): MediaAssetItem {
  const { filename, url } = saveUploadedMediaFile(input.kind, input.ext, input.buffer)
  const poster = input.posterBuffer
    ? saveUploadedMediaFile('image', 'webp', input.posterBuffer).url
    : undefined
  const state = readState()
  const item: MediaAssetItem = {
    id: `media-${randomUUID().slice(0, 8)}`,
    kind: input.kind,
    label: input.label.trim() || filename,
    url,
    ...(poster ? { poster } : {}),
    filename,
    sizeBytes: input.buffer.length,
    source: 'upload',
    createdAt: new Date().toISOString(),
  }
  state.mediaAssets = [item, ...state.mediaAssets]
  writeState(state)
  return item
}

export function addExternalMedia(input: {
  kind: 'video' | 'image'
  label: string
  url: string
  mobileUrl?: string
  poster?: string
}): MediaAssetItem {
  const state = readState()
  const item: MediaAssetItem = {
    id: `media-${randomUUID().slice(0, 8)}`,
    kind: input.kind,
    label: input.label.trim() || input.url,
    url: input.url.trim(),
    mobileUrl: input.mobileUrl?.trim() || undefined,
    poster: input.poster?.trim() || undefined,
    source: 'external',
    createdAt: new Date().toISOString(),
  }
  state.mediaAssets = [item, ...state.mediaAssets]
  writeState(state)
  return item
}

export function deleteMediaAsset(id: string): boolean {
  const state = readState()
  const target = state.mediaAssets.find((m) => m.id === id)
  if (!target) return false
  if (target.source === 'upload' && target.filename) {
    removeUploadedMediaFile(target.filename)
  }
  if (target.poster && target.poster.startsWith('/api/media/')) {
    removeUploadedMediaFile(target.poster.slice('/api/media/'.length))
  }
  state.mediaAssets = state.mediaAssets.filter((m) => m.id !== id)
  writeState(state)
  return true
}

/* ---------- Packages (Safaris) ---------- */

export function createTrip(input: {
  code?: string
  title: string
  country: string
  days: number
  style: string
  fromPrice: number | null
  intro?: string
  bestTime?: string
  pic?: PicRef
  stops?: string[]
  highlights?: string[]
  includes?: string[]
  excludes?: string[]
  route?: [string, string[]][]
  notes?: string[]
  status?: PackageStatus
  routeMap?: Trip['routeMap']
}): Trip {
  const state = readState()
  const existingIds = new Set(buildAllData().allTrips.map((t) => t.id.toUpperCase()))

  let id = (input.code || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
  if (!id || existingIds.has(id)) {
    const prefix = getCountryPrefix(input.country)
    let num = 1
    while (existingIds.has(`${prefix}${String(num).padStart(2, '0')}`)) {
      num += 1
    }
    id = `${prefix}${String(num).padStart(2, '0')}`
  }

  const trip: Trip = {
    id,
    title: input.title.trim(),
    type: input.style === 'Mountain Trek' ? 'Mountain Trek' : 'Private Safari',
    days: Math.max(1, Math.min(30, Math.round(input.days || 5))),
    pic: input.pic ?? 72,
    intro: (input.intro || '').trim(),
    route: Array.isArray(input.route) && input.route.length > 0 ? input.route : [],
    includes: Array.isArray(input.includes) ? input.includes : [],
    excludes: Array.isArray(input.excludes) ? input.excludes : [],
    lodging: [],
    dayMeta: [],
    highlights: Array.isArray(input.highlights) ? input.highlights : [],
    bestTime: (input.bestTime || 'June to October').trim(),
    fromPrice: input.fromPrice,
    rateIntro: '',
    rates: null,
    stayTable: null,
    tipping: '',
    notes: Array.isArray(input.notes) ? input.notes : [],
    logistics: [],
    stops: Array.isArray(input.stops) ? input.stops : [],
    style: input.style || 'Mid-Range Lodge',
    country: input.country || 'tanzania',
    status: input.status || 'published',
    ...(input.routeMap ? { routeMap: input.routeMap } : {}),
  }

  state.deletedTripIds = state.deletedTripIds.filter((d) => d.toUpperCase() !== id)
  state.customTrips = [trip, ...state.customTrips]
  writeState(state)
  return trip
}

export function updateTrip(
  code: string,
  patch: Partial<
    Pick<
      Trip,
      | 'status'
      | 'title'
      | 'fromPrice'
      | 'intro'
      | 'bestTime'
      | 'days'
      | 'style'
      | 'country'
      | 'type'
      | 'pic'
      | 'stops'
      | 'highlights'
      | 'includes'
      | 'excludes'
      | 'route'
      | 'notes'
      | 'rateIntro'
      | 'rates'
      | 'routeMap'
    >
  >,
): Trip | null {
  const upper = code.toUpperCase()
  const seeds = loadSeeds()
  const state = readState()
  const existsInSeed = Boolean(seeds.archive.trips[upper])
  const existsInCustom = state.customTrips.some((t) => t.id.toUpperCase() === upper)
  if (!existsInSeed && !existsInCustom) return null

  state.tripOverrides[upper] = {
    ...(state.tripOverrides[upper] || {}),
    ...patch,
  }
  writeState(state)
  return getTripByCode(upper) || null
}

export function deleteTrip(code: string): boolean {
  const upper = code.toUpperCase()
  const existing = getTripByCode(upper)
  if (!existing) return false
  const state = readState()
  state.customTrips = state.customTrips.filter((t) => t.id.toUpperCase() !== upper)
  delete state.tripOverrides[upper]
  if (!state.deletedTripIds.includes(upper)) {
    state.deletedTripIds = [...state.deletedTripIds, upper]
  }
  writeState(state)
  return true
}

/* ---------- Destinations (Parks & Countries) ---------- */

export function createDestination(input: {
  kind?: 'park' | 'country'
  id?: string
  name: string
  country: string
  region: string
  summary: string
  notes?: string
  highlight?: string
  flag?: string
  months?: MonthSeason[]
  lat?: number
  lng?: number
  pic?: PicRef
}): Destination {
  const state = readState()
  const seeds = loadSeeds()
  const active = buildAllData()
  const isCountry = input.kind === 'country'

  if (isCountry) {
    const rawSlug =
      (input.id || input.country || input.name)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'country'
    const existingActive = active.countries.find((c) => c.id === rawSlug)
    if (existingActive) {
      throw new Error('COUNTRY_EXISTS')
    }
    const meta = findAfricanCountry(rawSlug)
    const name = input.name.trim() || meta?.name || rawSlug
    const entry: Destination = {
      id: rawSlug,
      country: rawSlug,
      name,
      flag: input.flag?.trim() || meta?.iso2 || undefined,
      region: input.region.trim() || meta?.defaultRegion || 'Africa',
      summary:
        input.summary.trim() ||
        `Private journeys, wildlife reserves, and hand-picked lodges across ${name}.`,
      notes: (input.notes || '').trim(),
      highlight:
        input.highlight?.trim() || `Tailor-made safaris & private guiding across ${name}.`,
      pic: input.pic ?? 72,
      linkedTrips: [],
      lat: typeof input.lat === 'number' && Number.isFinite(input.lat) ? input.lat : meta?.lat,
      lng: typeof input.lng === 'number' && Number.isFinite(input.lng) ? input.lng : meta?.lng,
      months:
        Array.isArray(input.months) && input.months.length === 12
          ? input.months
          : buildDefaultCountryMonths(name),
    }
    state.deletedDestinationIds = state.deletedDestinationIds.filter((d) => d !== rawSlug)
    state.customDestinations = [
      ...state.customDestinations.filter((d) => d.id !== rawSlug),
      entry,
    ]
    delete state.destinationOverrides[rawSlug]
    writeState(state)
    return entry
  }

  const baseSlug =
    input.name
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
  const countryPic =
    active.countries.find((d) => d.id === input.country)?.pic ||
    seeds.destinations.find((d) => d.id === input.country)?.pic ||
    72
  const entry: Destination = {
    id,
    country: input.country,
    name: input.name.trim(),
    region: input.region.trim() || 'Safari reserve',
    summary: input.summary.trim() || 'Private safari reserve managed in Nashivai Admin.',
    notes: (input.notes || '').trim(),
    pic: input.pic ?? countryPic,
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
  patch: Partial<
    Pick<
      Destination,
      | 'name'
      | 'country'
      | 'flag'
      | 'region'
      | 'summary'
      | 'notes'
      | 'highlight'
      | 'lat'
      | 'lng'
      | 'pic'
      | 'linkedTrips'
      | 'months'
    >
  >,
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

export function deleteDestination(id: string): boolean {
  const data = buildAllData()
  const existing = [...data.countries, ...data.parks].find(
    (d) => d.id.toLowerCase() === id.toLowerCase(),
  )
  if (!existing) return false
  const isCountry = Array.isArray(existing.months) && existing.months.length > 0
  if (isCountry && data.countries.length <= 1) return false

  const state = readState()
  state.customDestinations = state.customDestinations.filter((d) => d.id !== existing.id)
  delete state.destinationOverrides[existing.id]
  if (!state.deletedDestinationIds.includes(existing.id)) {
    state.deletedDestinationIds = [...state.deletedDestinationIds, existing.id]
  }
  writeState(state)
  return true
}

/* ---------- Experiences & Stays (Hubs) ---------- */

export function createHubItem(
  kind: 'experiences' | 'stays',
  input: Omit<HubItem, 'id'> & { id?: string },
): HubItem {
  const state = readState()
  const seeds = loadSeeds()
  const baseSlug =
    (input.id || input.name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'item'

  const existing = new Set([
    ...seeds.hubs[kind].map((x) => x.id),
    ...(kind === 'experiences' ? state.customExperiences : state.customStays).map((x) => x.id),
  ])
  let id = baseSlug
  let counter = 2
  while (existing.has(id)) {
    id = `${baseSlug}-${counter++}`
  }

  const entry: HubItem = {
    id,
    name: input.name.trim(),
    pic: input.pic ?? 72,
    region: input.region.trim() || 'East Africa',
    summary: input.summary.trim(),
    notes: (input.notes || '').trim(),
    linkedTrips: Array.isArray(input.linkedTrips) ? input.linkedTrips : [],
  }

  if (kind === 'experiences') {
    state.deletedExperienceIds = state.deletedExperienceIds.filter((x) => x !== id)
    state.customExperiences = [...state.customExperiences, entry]
  } else {
    state.deletedStayIds = state.deletedStayIds.filter((x) => x !== id)
    state.customStays = [...state.customStays, entry]
  }
  writeState(state)
  return entry
}

export function updateHubItem(
  kind: 'experiences' | 'stays',
  id: string,
  patch: Partial<Omit<HubItem, 'id'>>,
): HubItem | null {
  const state = readState()
  const data = buildAllData()
  const list = kind === 'experiences' ? data.experiences : data.stays
  if (!list.some((item) => item.id === id)) return null

  if (kind === 'experiences') {
    state.experienceOverrides[id] = { ...(state.experienceOverrides[id] || {}), ...patch }
  } else {
    state.stayOverrides[id] = { ...(state.stayOverrides[id] || {}), ...patch }
  }
  writeState(state)
  const fresh = buildAllData()
  return (kind === 'experiences' ? fresh.experiences : fresh.stays).find((x) => x.id === id) || null
}

export function deleteHubItem(kind: 'experiences' | 'stays', id: string): boolean {
  const data = buildAllData()
  const list = kind === 'experiences' ? data.experiences : data.stays
  if (!list.some((item) => item.id === id)) return false
  const state = readState()
  if (kind === 'experiences') {
    state.customExperiences = state.customExperiences.filter((x) => x.id !== id)
    delete state.experienceOverrides[id]
    if (!state.deletedExperienceIds.includes(id)) state.deletedExperienceIds.push(id)
  } else {
    state.customStays = state.customStays.filter((x) => x.id !== id)
    delete state.stayOverrides[id]
    if (!state.deletedStayIds.includes(id)) state.deletedStayIds.push(id)
  }
  writeState(state)
  return true
}

/* ---------- Journal Articles ---------- */

export function createArticle(input: {
  title: string
  category?: string
  body: string
  pic?: PicRef
}): Article {
  const state = readState()
  const existing = new Set(buildAllData().articles.map((a) => a.id.toUpperCase()))
  let num = existing.size + 1
  while (existing.has(`A${String(num).padStart(2, '0')}`)) {
    num += 1
  }
  const id = `A${String(num).padStart(2, '0')}`
  const body = input.body.trim()
  const title = input.title.trim()
  const entry: Article = {
    id,
    title,
    body,
    pic: input.pic ?? 130,
    category: input.category?.trim() || articleCategory(title),
    readMinutes: Math.max(3, Math.round(body.split(/\s+/).filter(Boolean).length / 210)),
  }
  state.customArticles = [entry, ...state.customArticles]
  writeState(state)
  return entry
}

export function updateArticle(
  id: string,
  patch: Partial<Pick<Article, 'title' | 'body' | 'category' | 'pic'>>,
): Article | null {
  const upper = id.toUpperCase()
  const existing = buildAllData().articles.find((a) => a.id.toUpperCase() === upper)
  if (!existing) return null
  const state = readState()
  state.articleOverrides[existing.id] = {
    ...(state.articleOverrides[existing.id] || {}),
    ...patch,
  }
  writeState(state)
  return buildAllData().articles.find((a) => a.id === existing.id) || null
}

export function deleteArticle(id: string): boolean {
  const upper = id.toUpperCase()
  const existing = buildAllData().articles.find((a) => a.id.toUpperCase() === upper)
  if (!existing) return false
  const state = readState()
  state.customArticles = state.customArticles.filter((a) => a.id.toUpperCase() !== upper)
  delete state.articleOverrides[existing.id]
  if (!state.deletedArticleIds.includes(existing.id)) {
    state.deletedArticleIds = [...state.deletedArticleIds, existing.id]
  }
  writeState(state)
  return true
}

/* ---------- FAQs ---------- */

export function replaceFaqs(faqs: FaqItem[]): FaqItem[] {
  const state = readState()
  const cleaned = faqs
    .map((item) => ({
      q: item.q.trim(),
      a: item.a.trim(),
    }))
    .filter((item) => item.q.length > 0 && item.a.length > 0)
  state.faqsOverride = cleaned
  writeState(state)
  return cleaned
}

/* ---------- Reviews & Contact ---------- */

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

export function updateReview(
  id: string,
  patch: Partial<Omit<Review, 'id' | 'createdAt'>>,
): Review | null {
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
