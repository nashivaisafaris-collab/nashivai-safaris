import { cache } from 'react'
import { revalidatePath } from 'next/cache'
import { isPostgresConfigured } from './db'
import * as fileStore from './fileStore'
import { pingIndexNow } from './indexNow'
import {
  pgCreateArticle,
  pgCreateDestination,
  pgCreateHubItem,
  pgCreateTrip,
  pgDeleteArticle,
  pgDeleteDestination,
  pgDeleteHubItem,
  pgDeleteTrip,
  pgGetAllData,
  pgGetCatalogueData,
  pgGetDestinationBySlug,
  pgGetTripByCode,
  pgUpdateArticle,
  pgUpdateDestination,
  pgUpdateHubItem,
  pgUpdateTrip,
} from './postgresCatalogue'
import {
  pgAddExternalMedia,
  pgAddNewsletter,
  pgAddUploadedMedia,
  pgCreateEnquiry,
  pgCreateReview,
  pgDeleteEnquiry,
  pgDeleteMediaAsset,
  pgDeleteNewsletter,
  pgDeleteReview,
  pgMarkNewsletterRead,
  pgReplaceFaqs,
  pgUpdateContact,
  pgUpdateEnquiry,
  pgUpdateHomeAndHero,
  pgUpdateReview,
} from './postgresOperations'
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

const seedBuilder = () => fileStore.buildFileData()

const CATALOGUE_CACHE_TTL_MS = 30_000

interface CatalogueCacheState {
  value: CataloguePayload | null
  expiresAt: number
  inFlight: Promise<CataloguePayload> | null
}

const globalForCatalogue = globalThis as unknown as {
  __nashivaiCatalogueCache?: CatalogueCacheState
}

function getCatalogueCache(): CatalogueCacheState {
  if (!globalForCatalogue.__nashivaiCatalogueCache) {
    globalForCatalogue.__nashivaiCatalogueCache = {
      value: null,
      expiresAt: 0,
      inFlight: null,
    }
  }
  return globalForCatalogue.__nashivaiCatalogueCache
}

export function invalidateCatalogueCache() {
  const c = getCatalogueCache()
  c.value = null
  c.expiresAt = 0
  c.inFlight = null
}

export function revalidateLiveSite(changedPaths?: string[]) {
  invalidateCatalogueCache()
  try {
    revalidatePath('/', 'layout')
    revalidatePath('/sitemap.xml')
    revalidatePath('/llms.txt')
    revalidatePath('/llms-full.txt')
  } catch {
    // Safe no-op outside Next.js request lifecycle (e.g. CLI scripts)
  }
  if (changedPaths && changedPaths.length > 0) {
    pingIndexNow(changedPaths)
  }
}

async function fetchFreshCatalogue(): Promise<CataloguePayload> {
  if (isPostgresConfigured()) {
    return pgGetCatalogueData(seedBuilder)
  }
  const data = fileStore.getStudioData()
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

async function loadCatalogueCached(): Promise<CataloguePayload> {
  const c = getCatalogueCache()
  const now = Date.now()
  if (c.value && c.expiresAt > now) {
    return c.value
  }
  if (!c.inFlight) {
    const promise = fetchFreshCatalogue()
      .then((fresh) => {
        c.value = fresh
        c.expiresAt = Date.now() + CATALOGUE_CACHE_TTL_MS
        return fresh
      })
      .finally(() => {
        if (c.inFlight === promise) c.inFlight = null
      })
    c.inFlight = promise
  }
  return c.inFlight
}

export const getCatalogue = cache(loadCatalogueCached)

export async function getStudioData(): Promise<StudioPayload> {
  return isPostgresConfigured() ? pgGetAllData(seedBuilder) : fileStore.getStudioData()
}

export async function getTripByCode(code: string): Promise<Trip | undefined> {
  const upper = code.trim().toUpperCase()
  const catalogue = await getCatalogue()
  const cachedMatch = catalogue.trips.find((t) => t.id.toUpperCase() === upper)
  if (cachedMatch) return cachedMatch
  return isPostgresConfigured()
    ? pgGetTripByCode(code, seedBuilder)
    : fileStore.getTripByCode(code)
}

export async function getDestinationBySlug(slug: string): Promise<Destination | undefined> {
  const lower = slug.trim().toLowerCase()
  const catalogue = await getCatalogue()
  const cachedMatch =
    catalogue.countries.find((d) => d.id.toLowerCase() === lower) ||
    catalogue.parks.find((d) => d.id.toLowerCase() === lower)
  if (cachedMatch) return cachedMatch
  return isPostgresConfigured()
    ? pgGetDestinationBySlug(slug, seedBuilder)
    : fileStore.getDestinationBySlug(slug)
}

/* ---------- Enquiries & Newsletter ---------- */

export async function createEnquiry(input: {
  kind: 'planner' | 'contact'
  name: string
  reply: string
  message?: string
  packageCode?: string | null
  preferences?: EnquiryPreferences
}): Promise<Enquiry> {
  const created = isPostgresConfigured()
    ? await pgCreateEnquiry(input, seedBuilder)
    : fileStore.createEnquiry(input)
  revalidateLiveSite()
  return created
}

export async function updateEnquiry(
  id: string,
  patch: { status?: EnquiryStatus; isRead?: boolean; adminNotes?: string },
): Promise<Enquiry | null> {
  const updated = isPostgresConfigured()
    ? await pgUpdateEnquiry(id, patch, seedBuilder)
    : fileStore.updateEnquiry(id, patch)
  if (updated) revalidateLiveSite()
  return updated
}

export async function deleteEnquiry(id: string): Promise<boolean> {
  const deleted = isPostgresConfigured()
    ? await pgDeleteEnquiry(id, seedBuilder)
    : fileStore.deleteEnquiry(id)
  if (deleted) revalidateLiveSite()
  return deleted
}

export async function addNewsletter(email: string, name: string): Promise<NewsletterSignup> {
  const entry = isPostgresConfigured()
    ? await pgAddNewsletter(email, name, seedBuilder)
    : fileStore.addNewsletter(email, name)
  revalidateLiveSite()
  return entry
}

export async function markNewsletterRead(email?: string): Promise<NewsletterSignup[]> {
  const list = isPostgresConfigured()
    ? await pgMarkNewsletterRead(email, seedBuilder)
    : fileStore.markNewsletterRead(email)
  revalidateLiveSite()
  return list
}

export async function deleteNewsletter(email: string): Promise<boolean> {
  const deleted = isPostgresConfigured()
    ? await pgDeleteNewsletter(email, seedBuilder)
    : fileStore.deleteNewsletter(email)
  if (deleted) revalidateLiveSite()
  return deleted
}

/* ---------- Homepage & Hero Videos ---------- */

export async function updateHomeAndHero(patch: {
  homeContent?: Partial<HomeContent>
  heroSlides?: HeroSlide[]
}): Promise<{ homeContent: HomeContent; heroSlides: HeroSlide[]; allHeroSlides: HeroSlide[] }> {
  const result = isPostgresConfigured()
    ? await pgUpdateHomeAndHero(patch, seedBuilder)
    : fileStore.updateHomeAndHero(patch)
  revalidateLiveSite(['/', '/llms.txt'])
  return result
}

/* ---------- Media Library ---------- */

export async function addUploadedMedia(input: {
  kind: 'video' | 'image'
  label: string
  ext: string
  buffer: Buffer
  posterBuffer?: Buffer
}): Promise<MediaAssetItem> {
  const item = isPostgresConfigured()
    ? await pgAddUploadedMedia(input, seedBuilder)
    : fileStore.addUploadedMedia(input)
  revalidateLiveSite()
  return item
}

export async function addExternalMedia(input: {
  kind: 'video' | 'image'
  label: string
  url: string
  mobileUrl?: string
  poster?: string
}): Promise<MediaAssetItem> {
  const item = isPostgresConfigured()
    ? await pgAddExternalMedia(input, seedBuilder)
    : fileStore.addExternalMedia(input)
  revalidateLiveSite()
  return item
}

export async function deleteMediaAsset(id: string): Promise<boolean> {
  const deleted = isPostgresConfigured()
    ? await pgDeleteMediaAsset(id, seedBuilder)
    : fileStore.deleteMediaAsset(id)
  if (deleted) revalidateLiveSite()
  return deleted
}

/* ---------- Packages (Safaris) ---------- */

export async function createTrip(input: {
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
}): Promise<Trip> {
  const created = isPostgresConfigured()
    ? await pgCreateTrip(input, seedBuilder)
    : fileStore.createTrip(input)
  revalidateLiveSite(['/', '/safaris', `/safaris/${created.id}`, '/sitemap.xml', '/llms-full.txt'])
  return created
}

export async function updateTrip(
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
): Promise<Trip | null> {
  const updated = isPostgresConfigured()
    ? await pgUpdateTrip(code, patch, seedBuilder)
    : fileStore.updateTrip(code, patch)
  if (updated) {
    revalidateLiveSite(['/safaris', `/safaris/${updated.id}`, '/llms-full.txt'])
  }
  return updated
}

export async function deleteTrip(code: string): Promise<boolean> {
  const deleted = isPostgresConfigured()
    ? await pgDeleteTrip(code, seedBuilder)
    : fileStore.deleteTrip(code)
  if (deleted) revalidateLiveSite(['/safaris', '/sitemap.xml', '/llms-full.txt'])
  return deleted
}

/* ---------- Destinations (Parks & Countries) ---------- */

export async function createDestination(input: {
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
}): Promise<Destination> {
  const created = isPostgresConfigured()
    ? await pgCreateDestination(input, seedBuilder)
    : fileStore.createDestination(input)
  revalidateLiveSite([
    '/destinations',
    `/destinations/${created.id}`,
    '/map',
    '/calendar',
    '/sitemap.xml',
    '/llms-full.txt',
  ])
  return created
}

export async function updateDestination(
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
): Promise<Destination | null> {
  const updated = isPostgresConfigured()
    ? await pgUpdateDestination(id, patch, seedBuilder)
    : fileStore.updateDestination(id, patch)
  if (updated) {
    revalidateLiveSite(['/destinations', `/destinations/${updated.id}`, '/calendar', '/llms-full.txt'])
  }
  return updated
}

export async function deleteDestination(id: string): Promise<boolean> {
  const deleted = isPostgresConfigured()
    ? await pgDeleteDestination(id, seedBuilder)
    : fileStore.deleteDestination(id)
  if (deleted) revalidateLiveSite(['/destinations', '/map', '/sitemap.xml'])
  return deleted
}

/* ---------- Experiences & Stays (Hubs) ---------- */

export async function createHubItem(
  kind: 'experiences' | 'stays',
  input: Omit<HubItem, 'id'> & { id?: string },
): Promise<HubItem> {
  const created = isPostgresConfigured()
    ? await pgCreateHubItem(kind, input, seedBuilder)
    : fileStore.createHubItem(kind, input)
  revalidateLiveSite(['/experiences', '/llms-full.txt'])
  return created
}

export async function updateHubItem(
  kind: 'experiences' | 'stays',
  id: string,
  patch: Partial<Omit<HubItem, 'id'>>,
): Promise<HubItem | null> {
  const updated = isPostgresConfigured()
    ? await pgUpdateHubItem(kind, id, patch, seedBuilder)
    : fileStore.updateHubItem(kind, id, patch)
  if (updated) revalidateLiveSite(['/experiences', '/llms-full.txt'])
  return updated
}

export async function deleteHubItem(kind: 'experiences' | 'stays', id: string): Promise<boolean> {
  const deleted = isPostgresConfigured()
    ? await pgDeleteHubItem(kind, id, seedBuilder)
    : fileStore.deleteHubItem(kind, id)
  if (deleted) revalidateLiveSite(['/experiences', '/llms-full.txt'])
  return deleted
}

/* ---------- Journal Articles ---------- */

export async function createArticle(input: {
  title: string
  category?: string
  body: string
  pic?: PicRef
}): Promise<Article> {
  const created = isPostgresConfigured()
    ? await pgCreateArticle(input, seedBuilder)
    : fileStore.createArticle(input)
  revalidateLiveSite(['/journal', `/journal/${created.id}`, '/sitemap.xml', '/llms-full.txt'])
  return created
}

export async function updateArticle(
  id: string,
  patch: Partial<Pick<Article, 'title' | 'body' | 'category' | 'pic'>>,
): Promise<Article | null> {
  const updated = isPostgresConfigured()
    ? await pgUpdateArticle(id, patch, seedBuilder)
    : fileStore.updateArticle(id, patch)
  if (updated) revalidateLiveSite(['/journal', `/journal/${updated.id}`, '/llms-full.txt'])
  return updated
}

export async function deleteArticle(id: string): Promise<boolean> {
  const deleted = isPostgresConfigured()
    ? await pgDeleteArticle(id, seedBuilder)
    : fileStore.deleteArticle(id)
  if (deleted) revalidateLiveSite(['/journal', '/sitemap.xml'])
  return deleted
}

/* ---------- FAQs, Reviews & Contact ---------- */

export async function replaceFaqs(faqs: FaqItem[]): Promise<FaqItem[]> {
  const updated = isPostgresConfigured()
    ? await pgReplaceFaqs(faqs, seedBuilder)
    : fileStore.replaceFaqs(faqs)
  revalidateLiveSite(['/guide/faq', '/journal', '/llms-full.txt'])
  return updated
}

export async function createReview(input: Omit<Review, 'id' | 'createdAt'>): Promise<Review> {
  const created = isPostgresConfigured()
    ? await pgCreateReview(input, seedBuilder)
    : fileStore.createReview(input)
  revalidateLiveSite(['/', '/journal', '/llms-full.txt'])
  return created
}

export async function updateReview(
  id: string,
  patch: Partial<Omit<Review, 'id' | 'createdAt'>>,
): Promise<Review | null> {
  const updated = isPostgresConfigured()
    ? await pgUpdateReview(id, patch, seedBuilder)
    : fileStore.updateReview(id, patch)
  if (updated) revalidateLiveSite(['/', '/journal', '/llms-full.txt'])
  return updated
}

export async function deleteReview(id: string): Promise<boolean> {
  const deleted = isPostgresConfigured()
    ? await pgDeleteReview(id, seedBuilder)
    : fileStore.deleteReview(id)
  if (deleted) revalidateLiveSite(['/', '/journal'])
  return deleted
}

export async function updateContact(patch: Partial<ContactInfo>): Promise<ContactInfo> {
  const updated = isPostgresConfigured()
    ? await pgUpdateContact(patch, seedBuilder)
    : fileStore.updateContact(patch)
  revalidateLiveSite(['/', '/contact', '/llms.txt', '/llms-full.txt'])
  return updated
}
