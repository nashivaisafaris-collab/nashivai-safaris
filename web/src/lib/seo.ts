import type { Metadata } from 'next'
import { getCountryName } from './africanCountries'
import { assetPath, formatDaysLabel, getPeakWindowLabel } from './format'
import type {
  Article,
  ContactInfo,
  Destination,
  FaqItem,
  HubItem,
  PicRef,
  Review,
  Trip,
} from './types'

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://nashivaisafaris.com'
).replace(/\/$/, '')

export const SITE_NAME = 'Nashivai Safaris'
export const DEFAULT_OG_IMAGE = '/media/posters/hero-serengeti.webp'

export function absoluteUrl(path = '/'): string {
  if (/^https?:\/\//i.test(path)) return path
  const clean = path.startsWith('/') ? path : `/${path}`
  return `${SITE_URL}${clean}`
}

export function absoluteAssetUrl(pic?: PicRef | null): string {
  const rel = pic !== undefined && pic !== null ? assetPath(pic) : DEFAULT_OG_IMAGE
  return absoluteUrl(rel)
}

export function truncateMeta(text: string, maxLen = 158): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= maxLen) return clean
  const slice = clean.slice(0, maxLen - 1)
  const lastSpace = slice.lastIndexOf(' ')
  return `${(lastSpace > 80 ? slice.slice(0, lastSpace) : slice).trimEnd()}…`
}

export function buildPageMetadata(input: {
  title: string
  description: string
  path: string
  image?: PicRef | string
  type?: 'website' | 'article'
  keywords?: string[]
  noTitleSuffix?: boolean
}): Metadata {
  const url = absoluteUrl(input.path)
  const imgUrl = input.image ? absoluteAssetUrl(input.image) : absoluteUrl(DEFAULT_OG_IMAGE)
  const description = truncateMeta(input.description, 160)
  const ogTitle = input.noTitleSuffix ? input.title : `${input.title} · ${SITE_NAME}`

  return {
    title: input.noTitleSuffix ? { absolute: input.title } : input.title,
    description,
    ...(input.keywords && input.keywords.length > 0 ? { keywords: input.keywords } : {}),
    alternates: { canonical: url },
    openGraph: {
      type: input.type || 'website',
      siteName: SITE_NAME,
      locale: 'en_US',
      url,
      title: ogTitle,
      description,
      images: [
        {
          url: imgUrl,
          width: 1600,
          height: 900,
          alt: input.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description,
      images: [imgUrl],
    },
  }
}

/* ---------- JSON-LD Entity Graph Builders ---------- */

const ORG_ID = `${SITE_URL}/#organization`
const WEBSITE_ID = `${SITE_URL}/#website`

export function buildOrganizationAndWebsiteJsonLd(
  contact: ContactInfo,
  countries: Destination[],
  reviews: Review[],
): Record<string, unknown> {
  const sameAs = [contact.instagram, contact.linkedin, contact.tripadvisor].filter(
    (u): u is string => typeof u === 'string' && /^https?:\/\//i.test(u.trim()),
  )

  const avgRating =
    reviews.length > 0
      ? Number(
          (reviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / reviews.length).toFixed(
            2,
          ),
        )
      : undefined

  const organization: Record<string, unknown> = {
    '@type': ['TravelAgency', 'Organization'],
    '@id': ORG_ID,
    name: SITE_NAME,
    url: SITE_URL,
    logo: {
      '@type': 'ImageObject',
      url: absoluteUrl('/assets/lion-favicon.png'),
    },
    image: absoluteUrl(DEFAULT_OG_IMAGE),
    description:
      'Private tailor-made African safaris, Kilimanjaro treks, gorilla trekking, and Zanzibar coastal retreats guided by Nashivai Safaris from Arusha, Tanzania.',
    email: contact.email,
    telephone: contact.phone,
    priceRange: '$$$',
    address: {
      '@type': 'PostalAddress',
      streetAddress: contact.address,
      addressLocality: 'Arusha',
      addressRegion: 'Arusha Region',
      addressCountry: 'TZ',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: -3.3869,
      longitude: 36.683,
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: contact.phone,
        contactType: 'reservations',
        email: contact.email,
        availableLanguage: ['English', 'Swahili'],
        areaServed: countries.map((c) => c.name),
      },
      ...(contact.usPhone
        ? [
            {
              '@type': 'ContactPoint',
              telephone: contact.usPhone,
              contactType: 'customer service',
              availableLanguage: ['English'],
              areaServed: ['US', 'CA'],
            },
          ]
        : []),
    ],
    areaServed: countries.map((c) => ({
      '@type': 'Country',
      name: c.name,
    })),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(reviews.length > 0 && avgRating
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: avgRating,
            bestRating: 5,
            worstRating: 1,
            reviewCount: reviews.length,
          },
          review: reviews.slice(0, 6).map((r) => ({
            '@type': 'Review',
            author: { '@type': 'Person', name: r.guestName },
            reviewRating: {
              '@type': 'Rating',
              ratingValue: r.rating || 5,
              bestRating: 5,
            },
            reviewBody: r.quote,
            name: r.tripTitle || 'Private African Safari',
          })),
        }
      : {}),
  }

  const website: Record<string, unknown> = {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: SITE_URL,
    name: SITE_NAME,
    publisher: { '@id': ORG_ID },
    inLanguage: 'en',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/safaris?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [organization, website],
  }
}

export function buildBreadcrumbJsonLd(
  items: { name: string; path: string }[],
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export function buildTouristTripJsonLd(trip: Trip): Record<string, unknown> {
  const url = absoluteUrl(`/safaris/${trip.id}`)
  const countryName = getCountryName(trip.country)

  return {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    '@id': `${url}#trip`,
    name: trip.title,
    alternateName: `${trip.id} · ${trip.title}`,
    description:
      trip.intro ||
      `${formatDaysLabel(trip.days)} private ${trip.style.toLowerCase()} in ${countryName} visiting ${trip.stops.join(', ')}.`,
    url,
    image: absoluteAssetUrl(trip.pic),
    touristType: [trip.style, trip.type, `${countryName} Safari`],
    provider: { '@id': ORG_ID },
    ...(trip.stops.length > 0 ? { keywords: trip.stops.join(', ') } : {}),
    ...(typeof trip.fromPrice === 'number' && trip.fromPrice > 0
      ? {
          offers: {
            '@type': 'Offer',
            url,
            price: trip.fromPrice,
            priceCurrency: 'USD',
            availability: 'https://schema.org/InStock',
            validFrom: new Date().toISOString().slice(0, 10),
            seller: { '@id': ORG_ID },
          },
        }
      : {}),
    ...(Array.isArray(trip.route) && trip.route.length > 0
      ? {
          itinerary: {
            '@type': 'ItemList',
            numberOfItems: trip.route.length,
            itemListElement: trip.route.map(([dayTitle, paragraphs], idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              name: dayTitle,
              ...(Array.isArray(paragraphs) && paragraphs.length > 0
                ? { description: truncateMeta(paragraphs.join(' '), 280) }
                : {}),
            })),
          },
        }
      : {}),
  }
}

export function buildDestinationJsonLd(
  dest: Destination,
  relatedTrips: Trip[],
): Record<string, unknown> {
  const url = absoluteUrl(`/destinations/${dest.id}`)
  const isCountry = Array.isArray(dest.months) && dest.months.length > 0
  const countryName = getCountryName(dest.country)
  const peakWindow = isCountry ? getPeakWindowLabel(dest) : undefined

  return {
    '@context': 'https://schema.org',
    '@type': 'TouristDestination',
    '@id': `${url}#destination`,
    name: dest.name,
    description:
      dest.summary ||
      dest.highlight ||
      `${dest.name} safari destination in ${countryName}${peakWindow ? ` (best time: ${peakWindow})` : ''}.`,
    url,
    image: absoluteAssetUrl(dest.pic),
    touristType: ['Wildlife Safari', 'Luxury Travel', 'Nature & Conservation'],
    ...(typeof dest.lat === 'number' && typeof dest.lng === 'number'
      ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: dest.lat,
            longitude: dest.lng,
          },
        }
      : {}),
    containedInPlace: {
      '@type': 'Country',
      name: countryName,
    },
    ...(relatedTrips.length > 0
      ? {
          subjectOf: relatedTrips.slice(0, 8).map((t) => ({
            '@type': 'TouristTrip',
            name: t.title,
            url: absoluteUrl(`/safaris/${t.id}`),
          })),
        }
      : {}),
  }
}

export function buildArticleJsonLd(article: Article, imageUrl: string): Record<string, unknown> {
  const url = absoluteUrl(`/journal/${article.id}`)
  const words = article.body.split(/\s+/).filter(Boolean).length

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: article.title,
    description: truncateMeta(article.body.replace(/^##\s+/gm, ''), 160),
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    image: absoluteUrl(imageUrl),
    articleSection: article.category,
    wordCount: words,
    timeRequired: `PT${Math.max(3, article.readMinutes)}M`,
    inLanguage: 'en',
    author: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
  }
}

export function buildFaqJsonLd(faq: FaqItem[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  }
}

export function buildTripsCollectionJsonLd(trips: Trip[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `African Safari Itineraries (${trips.length} Private Routes)`,
    url: absoluteUrl('/safaris'),
    isPartOf: { '@id': WEBSITE_ID },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: trips.length,
      itemListElement: trips.slice(0, 24).map((t, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: absoluteUrl(`/safaris/${t.id}`),
        name: `${t.title} (${formatDaysLabel(t.days)})`,
      })),
    },
  }
}

export function buildExperiencesAndStaysJsonLd(
  experiences: HubItem[],
  stays: HubItem[],
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Safari Experiences, Lodges & Hotels across East & Southern Africa',
    url: absoluteUrl('/experiences'),
    isPartOf: { '@id': WEBSITE_ID },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: stays.length + experiences.length,
      itemListElement: [
        ...stays.map((s, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'LodgingBusiness',
            name: s.name,
            description: s.summary,
            image: absoluteAssetUrl(s.pic),
            url: absoluteUrl(`/experiences?tab=stays#${s.id}`),
            areaServed: s.region,
          },
        })),
        ...experiences.map((e, idx) => ({
          '@type': 'ListItem',
          position: stays.length + idx + 1,
          item: {
            '@type': 'TouristAttraction',
            name: e.name,
            description: e.summary,
            image: absoluteAssetUrl(e.pic),
            url: absoluteUrl(`/experiences#${e.id}`),
          },
        })),
      ],
    },
  }
}
