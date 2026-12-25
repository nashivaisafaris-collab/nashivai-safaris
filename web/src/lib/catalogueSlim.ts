import type { Article, CataloguePayload, Trip } from './types'

/**
 * Strips heavy itinerary-detail-only fields (day-by-day paragraphs, rate tables,
 * inclusions, exclusions, lodging matrices, route maps) so listing pages and
 * WorkspaceContext only serialize fields they actually render.
 */
export function slimTripForListing(trip: Trip): Trip {
  return {
    id: trip.id,
    title: trip.title,
    type: trip.type,
    days: trip.days,
    pic: trip.pic,
    intro: trip.intro,
    route: Array.isArray(trip.route)
      ? trip.route.slice(0, 8).map(([dayTitle]) => [dayTitle, []])
      : [],
    includes: [],
    excludes: [],
    lodging: [],
    dayMeta: [],
    highlights: Array.isArray(trip.highlights) ? trip.highlights.slice(0, 4) : [],
    bestTime: trip.bestTime,
    fromPrice: trip.fromPrice,
    rateIntro: '',
    rates: null,
    stayTable: null,
    tipping: '',
    notes: [],
    logistics: [],
    stops: Array.isArray(trip.stops) ? trip.stops : [],
    style: trip.style,
    country: trip.country,
    status: trip.status,
  }
}

export function slimArticleForCard(article: Article, maxChars = 260): Article {
  const cleanBody = article.body.trim()
  return {
    ...article,
    body: cleanBody.length > maxChars ? `${cleanBody.slice(0, maxChars).trimEnd()}…` : cleanBody,
  }
}

/**
 * Minimal catalogue slice serialized by StorefrontLayout into WorkspaceProvider.
 * Keeps everything read by AppShell, EditorialSearch, QuickPeekDrawer,
 * CompareModal, ShortlistDrawer, and TripCard while omitting detail essays,
 * full itinerary prose, FAQs, reviews, hero slides, and experiences.
 */
export function toWorkspaceCatalogue(catalogue: CataloguePayload): CataloguePayload {
  return {
    trips: catalogue.trips.map(slimTripForListing),
    countries: catalogue.countries,
    parks: catalogue.parks,
    experiences: [],
    stays: catalogue.stays,
    articles: catalogue.articles.map((a) => ({ ...a, body: '' })),
    faq: [],
    heroSlides: [],
    homeContent: catalogue.homeContent,
    reviews: [],
    contact: catalogue.contact,
  }
}
