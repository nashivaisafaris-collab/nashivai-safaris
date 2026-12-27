export type PackageStatus = 'published' | 'draft' | 'retired'
export type EnquiryStatus = 'new' | 'in_progress' | 'replied' | 'archived'
export type PicRef = number | string

export interface RateTable {
  headers: string[]
  rows: string[][]
}

export interface DayMeta {
  meals: string
  stay: string
  trek: string
}

export interface LogisticsEntry {
  title: string
  body: string
}

export interface TripRouteMapConfig {
  area: string
  points: string[]
  start?: string
}

export interface Trip {
  id: string
  title: string
  type: string
  days: number
  pic: PicRef
  intro: string
  route: [string, string[]][]
  includes: string[]
  excludes: string[]
  lodging: (string | string[])[]
  dayMeta: DayMeta[]
  highlights: string[]
  bestTime: string
  fromPrice: number | null
  rateIntro: string
  rates: RateTable | null
  stayTable: RateTable | null
  tipping: string | string[]
  notes: string[]
  logistics: (string | LogisticsEntry)[]
  stops: string[]
  style: string
  country: string
  status: PackageStatus
  routeMap?: TripRouteMapConfig
}

export interface MonthSeason {
  tip: string
  tag: string
  tone: 'peak' | 'great' | 'good' | 'green' | string
  heading: string
  description: string
  routes: string[]
}

export interface Destination {
  id: string
  country: string
  name: string
  pic: PicRef
  region: string
  summary: string
  notes: string
  flag?: string
  area?: string
  highlight?: string
  linkedTrips: string[]
  months?: MonthSeason[]
  lat?: number
  lng?: number
}

export interface HubItem {
  id: string
  name: string
  pic: PicRef
  region: string
  summary: string
  notes: string
  linkedTrips: string[]
}

export interface HeroSlide {
  id: string
  label: string
  pic: PicRef
  kicker: string
  headline: string
  description: string
  video: string
  videoMobile: string
  poster?: string
  coords: string
  location: string
  enabled?: boolean
}

export interface FooterResource {
  id: string
  abbr: string
  name: string
  href: string
  icon: string
}

export interface HomeContent {
  heroHeadline: string
  heroSubheadline: string
  featuredTripCodes: string[]
  promiseHeading: string
  promiseBody1: string
  promiseBody2: string
  promiseImage: string
  closingHeading: string
  closingBody: string
  closingCtaLabel: string
  footerResourcesHeading: string
  footerResourcesNote: string
  footerResources: FooterResource[]
}

export interface Article {
  id: string
  title: string
  body: string
  pic: PicRef
  readMinutes: number
  category: string
}

export interface FaqItem {
  id?: string
  q: string
  a: string
}

export interface Review {
  id: string
  guestName: string
  country: string
  rating: number
  tripTitle: string
  travelDate: string
  quote: string
  source: string
  published: boolean
  createdAt: string
}

export interface ContactInfo {
  phone: string
  officePhone: string
  whatsapp: string
  email: string
  address: string
  usOffice: string
  usPhone: string
  instagram: string
  linkedin: string
  tripadvisor: string
}

export interface EnquiryPreferences {
  countries?: string[]
  places?: string[]
  style?: string
  month?: string
  group?: string
  adults?: number
  children?: number
  duration?: string
  budget?: string
  arrival?: string
  departure?: string
}

export interface Enquiry {
  id: string
  refCode: string
  submittedAt: string
  kind: 'planner' | 'contact'
  packageCode: string | null
  name: string
  reply: string
  message: string
  preferences: EnquiryPreferences
  status: EnquiryStatus
  isRead: boolean
  adminNotes: string
  updatedAt: string
}

export interface NewsletterSignup {
  email: string
  name: string
  requestedAt: string
  isRead: boolean
}

export interface MediaAssetItem {
  id: string
  kind: 'video' | 'image'
  label: string
  url: string
  mobileUrl?: string
  poster?: string
  filename?: string
  sizeBytes?: number
  source: 'builtin' | 'upload' | 'external'
  createdAt?: string
}

export interface CataloguePayload {
  trips: Trip[]
  countries: Destination[]
  parks: Destination[]
  experiences: HubItem[]
  stays: HubItem[]
  articles: Article[]
  faq: FaqItem[]
  heroSlides: HeroSlide[]
  homeContent: HomeContent
  reviews: Review[]
  contact: ContactInfo
}

export interface DatabaseStatus {
  engine: 'postgres' | 'file'
  connected: boolean
  target: 'local' | 'supabase' | 'remote' | 'file'
  label: string
}

export interface StudioPayload extends CataloguePayload {
  allTrips: Trip[]
  allReviews: Review[]
  allHeroSlides: HeroSlide[]
  enquiries: Enquiry[]
  newsletter: NewsletterSignup[]
  mediaLibrary: MediaAssetItem[]
  database?: DatabaseStatus
}

export interface AdminUser {
  id: string
  name: string
  email: string
  notifyEnquiries: boolean
  notifyMail: boolean
  lastNotifiedAt: string | null
  createdAt: string
  updatedAt: string
}
