import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { SEED_REVIEWS } from './storeDefaults'
import type {
  Article,
  ContactInfo,
  Destination,
  Enquiry,
  FaqItem,
  HeroSlide,
  HomeContent,
  HubItem,
  MediaAssetItem,
  NewsletterSignup,
  Review,
  Trip,
} from './types'

export interface PersistedState {
  tripOverrides: Record<string, Partial<Trip>>
  customTrips: Trip[]
  deletedTripIds: string[]
  destinationOverrides: Record<string, Partial<Destination>>
  customDestinations: Destination[]
  deletedDestinationIds: string[]
  experienceOverrides: Record<string, Partial<HubItem>>
  customExperiences: HubItem[]
  deletedExperienceIds: string[]
  stayOverrides: Record<string, Partial<HubItem>>
  customStays: HubItem[]
  deletedStayIds: string[]
  articleOverrides: Record<string, Partial<Article>>
  customArticles: Article[]
  deletedArticleIds: string[]
  faqsOverride: FaqItem[] | null
  heroSlidesOverride: HeroSlide[] | null
  homeContentOverride: Partial<HomeContent>
  mediaAssets: MediaAssetItem[]
  contactOverride: Partial<ContactInfo>
  enquiries: Enquiry[]
  newsletter: NewsletterSignup[]
  reviews: Review[]
}

export const ROOT_DIR = process.cwd()
export const SEED_DIR = resolve(ROOT_DIR, 'data', 'seed')
export const DATA_DIR =
  process.env.NASHIVAI_DATA_DIR?.trim() ||
  (process.env.VERCEL === '1' ? resolve('/tmp', 'nashivai-studio-data') : resolve(ROOT_DIR, '.data'))
export const STORE_PATH = resolve(DATA_DIR, 'store.json')
export const UPLOADS_DIR = resolve(DATA_DIR, 'uploads')

export function defaultState(): PersistedState {
  return {
    tripOverrides: {},
    customTrips: [],
    deletedTripIds: [],
    destinationOverrides: {},
    customDestinations: [],
    deletedDestinationIds: [],
    experienceOverrides: {},
    customExperiences: [],
    deletedExperienceIds: [],
    stayOverrides: {},
    customStays: [],
    deletedStayIds: [],
    articleOverrides: {},
    customArticles: [],
    deletedArticleIds: [],
    faqsOverride: null,
    heroSlidesOverride: null,
    homeContentOverride: {},
    mediaAssets: [],
    contactOverride: {},
    enquiries: [],
    newsletter: [],
    reviews: SEED_REVIEWS,
  }
}

export function readState(): PersistedState {
  try {
    if (!existsSync(STORE_PATH)) return defaultState()
    const parsed = JSON.parse(readFileSync(STORE_PATH, 'utf8')) as Partial<PersistedState>
    return {
      ...defaultState(),
      ...parsed,
      tripOverrides: parsed.tripOverrides || {},
      customTrips: Array.isArray(parsed.customTrips) ? parsed.customTrips : [],
      deletedTripIds: Array.isArray(parsed.deletedTripIds) ? parsed.deletedTripIds : [],
      destinationOverrides: parsed.destinationOverrides || {},
      customDestinations: Array.isArray(parsed.customDestinations) ? parsed.customDestinations : [],
      deletedDestinationIds: Array.isArray(parsed.deletedDestinationIds)
        ? parsed.deletedDestinationIds
        : [],
      experienceOverrides: parsed.experienceOverrides || {},
      customExperiences: Array.isArray(parsed.customExperiences) ? parsed.customExperiences : [],
      deletedExperienceIds: Array.isArray(parsed.deletedExperienceIds)
        ? parsed.deletedExperienceIds
        : [],
      stayOverrides: parsed.stayOverrides || {},
      customStays: Array.isArray(parsed.customStays) ? parsed.customStays : [],
      deletedStayIds: Array.isArray(parsed.deletedStayIds) ? parsed.deletedStayIds : [],
      articleOverrides: parsed.articleOverrides || {},
      customArticles: Array.isArray(parsed.customArticles) ? parsed.customArticles : [],
      deletedArticleIds: Array.isArray(parsed.deletedArticleIds) ? parsed.deletedArticleIds : [],
      faqsOverride: Array.isArray(parsed.faqsOverride) ? parsed.faqsOverride : null,
      heroSlidesOverride: Array.isArray(parsed.heroSlidesOverride)
        ? parsed.heroSlidesOverride
        : null,
      homeContentOverride: parsed.homeContentOverride || {},
      mediaAssets: Array.isArray(parsed.mediaAssets) ? parsed.mediaAssets : [],
      contactOverride: parsed.contactOverride || {},
      enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : [],
      newsletter: Array.isArray(parsed.newsletter) ? parsed.newsletter : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : SEED_REVIEWS,
    }
  } catch {
    return defaultState()
  }
}

export function writeState(state: PersistedState) {
  mkdirSync(DATA_DIR, { recursive: true })
  writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf8')
}

export function saveUploadedMediaFile(
  kind: 'video' | 'image',
  ext: string,
  buffer: Buffer,
): { filename: string; url: string } {
  mkdirSync(UPLOADS_DIR, { recursive: true })
  const safeExt = ext.replace(/[^a-z0-9]/gi, '').toLowerCase()
  const filename = `${kind}-${Date.now()}-${randomBytes(4).toString('hex')}.${safeExt}`
  const target = resolve(UPLOADS_DIR, filename)
  writeFileSync(target, buffer)
  return { filename, url: `/api/media/${filename}` }
}

export function resolveUploadedFilePath(filename: string): string | null {
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return null
  const resolved = resolve(UPLOADS_DIR, filename)
  const base = resolve(UPLOADS_DIR)
  if (!resolved.startsWith(base + sep)) return null
  return existsSync(resolved) ? resolved : null
}

export function removeUploadedMediaFile(filename: string | undefined) {
  if (!filename) return
  const resolved = resolveUploadedFilePath(filename)
  if (!resolved) return
  try {
    unlinkSync(resolved)
  } catch {
    // Ignore missing file errors
  }
}
