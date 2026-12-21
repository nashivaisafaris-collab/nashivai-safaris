export type PackageStatus = 'draft' | 'published' | 'retired'
export type EnquiryStatus = 'new' | 'in_progress' | 'replied' | 'archived'

export interface TripRateTable {
  headers: string[]
  rows: string[][]
}

export interface TripLogistics {
  title: string
  body: string
}

export interface GuideMonth {
  tag: string
  tone: string
  heading: string
  tip: string
  description: string
  routes: string[]
}

export interface Guide {
  id: string
  revision: number
  name: string
  country: string
  region: string
  summary: string
  notes: string
  pic: number
  linkedTrips: string[]
  months?: GuideMonth[]
  lat?: number
  lng?: number
}

export interface JourneyNote {
  area: string
  transfer: string
  stay: string
  style: string
  pic: number | null
}

export interface Trip {
  journey: Record<number, JourneyNote>
  dayMeta?: { stay?: string }[]
  id: string
  title: string
  type: string
  days: number
  status: PackageStatus
  pic: number
  country?: string
  intro?: string
  route: [string, string[]][]
  includes?: string[]
  excludes?: string[]
  lodging?: string[][]
  highlights?: string[]
  bestTime?: string
  fromPrice?: number
  rateIntro?: string
  rates?: TripRateTable | null
  notes?: string[]
  logistics?: TripLogistics[]
  stops?: string[]
  style?: string
  contentRevision?: number
}

export interface EnquiryRecord {
  id: string
  refCode: string | null
  submitted_at: string
  kind: 'contact' | 'planner'
  package_code: string | null
  name: string
  reply: string
  message: string
  status: EnquiryStatus
  isRead: boolean
  adminNotes: string
  updatedAt?: string
  preferences: {
    countries?: string[]
    places?: string[]
    style?: string
    month?: string
    arrival?: string
    departure?: string
    group?: string
    adults?: number
    children?: number
    duration?: string
    budget?: string
  }
}

export interface NewsletterRecord {
  email: string
  name: string
  requested_at: string
  isRead: boolean
}

export interface ReviewRecord {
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

export interface ContactSettings {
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

export interface HubEntry {
  id: string
  name: string
  pic: number
  region: string
  summary: string
  notes: string
  linkedTrips: string[]
}

export interface PolicyEntry {
  title: string
  heading1: string
  body1: string
  heading2: string
  body2: string
}

export interface HeroSlide {
  pic: number
  kicker: string
  headline: string
  description: string
}

export interface AdminApiPayload {
  destinations: Guide[]
  stays: HubEntry[]
  experiences: HubEntry[]
  trips: Record<string, Trip>
  articles: [id: string, title: string, body: string, photo: number][]
  photos: Record<string, string>
  uploadedPhotoIds?: number[]
  reviews: ReviewRecord[]
  faq: string[]
  faqAnswers: string[]
  settings: {
    contact: ContactSettings
    policies: Record<string, PolicyEntry>
    heroSlides: HeroSlide[]
    revisions: {
      contact: number
      faq: number
      stays: number
      experiences: number
      articles: number
      policies: number
      hero: number
    }
  }
  databaseConnected?: boolean
  enquiries: EnquiryRecord[]
  newsletter: NewsletterRecord[]
}

export type AdminSectionId =
  | 'dashboard'
  | 'inbox'
  | 'packages'
  | 'parks'
  | 'hubs'
  | 'media'
  | 'website'
