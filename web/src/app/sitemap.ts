import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/seo'
import { getCatalogue } from '@/lib/store'
import { GUIDE_SLUGS } from '@/lib/travelGuide'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { trips, countries, parks, articles } = await getCatalogue()
  const now = new Date()

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${SITE_URL}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.85 },
    { url: `${SITE_URL}/safaris`, lastModified: now, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${SITE_URL}/destinations`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/calendar`, lastModified: now, changeFrequency: 'monthly', priority: 0.85 },
    { url: `${SITE_URL}/experiences`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${SITE_URL}/map`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/plan`, lastModified: now, changeFrequency: 'monthly', priority: 0.85 },
    { url: `${SITE_URL}/guide`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/journal`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/contact`, lastModified: now, changeFrequency: 'monthly', priority: 0.75 },
  ]

  const guideRoutes: MetadataRoute.Sitemap = GUIDE_SLUGS.map((slug) => ({
    url: `${SITE_URL}/guide/${slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: slug === 'faq' || slug === 'seasons' ? 0.8 : 0.72,
  }))

  const countryRoutes: MetadataRoute.Sitemap = countries.map((country) => ({
    url: `${SITE_URL}/destinations/${country.id}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.9,
  }))

  const parkRoutes: MetadataRoute.Sitemap = parks.map((park) => ({
    url: `${SITE_URL}/destinations/${park.id}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.8,
  }))

  const tripRoutes: MetadataRoute.Sitemap = trips.map((trip) => ({
    url: `${SITE_URL}/safaris/${trip.id}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.88,
  }))

  const articleRoutes: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${SITE_URL}/journal/${article.id}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.75,
  }))

  return [
    ...staticRoutes,
    ...guideRoutes,
    ...countryRoutes,
    ...parkRoutes,
    ...tripRoutes,
    ...articleRoutes,
  ]
}
