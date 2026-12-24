export type PackageStatus = 'published' | 'draft' | 'retired'
export type EnquiryStatus = 'new' | 'in_progress' | 'replied' | 'archived'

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
  pic: number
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
  pic: number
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
  pic: number
  region: string
  summary: string
  notes: string
  linkedTrips: string[]
}

export interface HeroSlide {
  pic: number
  kicker: string
  headline: string
  description: string
  video: string
  videoMobile: string
  coords: string
  location: string
}

export interface Article {
  id: string
  title: string
  body: string
  pic: number
  readMinutes: number
  category: string
}

export interface FaqItem {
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

export interface CataloguePayload {
  trips: Trip[]
  countries: Destination[]
  parks: Destination[]
  experiences: HubItem[]
  stays: HubItem[]
  articles: Article[]
  faq: FaqItem[]
  heroSlides: HeroSlide[]
  reviews: Review[]
  contact: ContactInfo
}

export interface StudioPayload extends CataloguePayload {
  allTrips: Trip[]
  allReviews: Review[]
  enquiries: Enquiry[]
  newsletter: NewsletterSignup[]
}
