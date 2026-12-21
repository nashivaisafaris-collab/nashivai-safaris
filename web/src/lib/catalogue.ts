import { cache } from 'react'

// Server-side catalogue loader for Next.js App Router SSR & dynamic SEO metadata.
export interface CatalogueTrip {
  id: string
  title: string
  type: string
  days: number
  pic: number
  country?: string
  intro?: string
  fromPrice?: number
  stops?: string[]
  route: [string, string[]][]
}

export interface CatalogueGuide {
  id: string
  name: string
  country: string
  region: string
  summary: string
  notes: string
  pic: number
  linkedTrips: string[]
  months?: unknown[]
  lat?: number
  lng?: number
}

export interface CatalogueHub {
  id: string
  name: string
  pic: number
  region: string
  summary: string
  notes: string
  linkedTrips: string[]
}

export interface CataloguePayload {
  trips: Record<string, CatalogueTrip>
  destinations: CatalogueGuide[]
  experiences: CatalogueHub[]
  stays: CatalogueHub[]
  articles: [id: string, title: string, body: string, pic: number][]
  photos: Record<string, string>
  reviews?: unknown[]
  faq: string[]
  faqAnswers: string[]
  settings?: {
    contact?: Record<string, string>
    policies?: Record<string, { title: string; heading1: string; body1: string; heading2: string; body2: string }>
    heroSlides?: { pic: number; kicker: string; headline: string; description: string }[]
  }
}

export const getCatalogue = cache(async (): Promise<CataloguePayload> => {
  const apiOrigin = process.env.NASHIVAI_API_ORIGIN
  if (apiOrigin) {
    const res = await fetch(`${apiOrigin}/api/catalogue`, { cache: 'no-store' })
    if (!res.ok) {
      throw new Error(`Catalogue fetch failed (${res.status})`)
    }
    return (await res.json()) as CataloguePayload
  }

  // Direct in-process load on Vercel (uses live PostgreSQL when DATABASE_URL is set, or repo seed manifests otherwise)
  const [{ catalogue }, { settingsData }] = await Promise.all([
    import('../../../server/db.mjs'),
    import('../../../server/content.mjs'),
  ])
  const [data, content] = await Promise.all([catalogue(), settingsData()])
  return { ...data, ...content } as unknown as CataloguePayload
})
