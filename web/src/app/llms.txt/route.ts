import { NextResponse } from 'next/server'
import { getCountryName } from '@/lib/africanCountries'
import { formatDaysLabel, formatUsd, getPeakWindowLabel } from '@/lib/format'
import { SITE_NAME, SITE_URL } from '@/lib/seo'
import { getCatalogue } from '@/lib/store'
import { GUIDE_PAGES, GUIDE_SLUGS } from '@/lib/travelGuide'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { trips, countries, parks, stays, experiences, articles, contact, homeContent } =
    await getCatalogue()

  const featuredCodes = new Set(homeContent.featuredTripCodes.map((c) => c.toUpperCase()))
  const signatureTrips = trips.filter((t) => featuredCodes.has(t.id.toUpperCase())).slice(0, 6)
  const sampleTrips = signatureTrips.length > 0 ? signatureTrips : trips.slice(0, 6)

  const lines: string[] = [
    `# ${SITE_NAME}`,
    '',
    `> Private, tailor-made African safaris, Kilimanjaro treks, gorilla trekking, and Zanzibar coastal retreats operated from Arusha, Tanzania (${contact.address}) with a US office in ${contact.usOffice}.`,
    '',
    `- Website: ${SITE_URL}`,
    `- Email: ${contact.email}`,
    `- Tanzania Phone / WhatsApp: ${contact.phone} (https://wa.me/${contact.whatsapp})`,
    ...(contact.usPhone ? [`- US Office (${contact.usOffice}): ${contact.usPhone}`] : []),
    `- Full machine-readable catalog (Markdown): ${SITE_URL}/llms-full.txt`,
    `- Live JSON API: ${SITE_URL}/api/catalogue`,
    `- XML Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
    '## Core Pages',
    `- [About Nashivai Safaris (Our Story, Team & Conservation)](${SITE_URL}/about): Founded in Arusha in 2019 with one vehicle; safari specialists, driver-guides, responsible travel commitments, and Arusha & US offices.`,
    `- [All Private Safaris (${trips.length} itineraries)](${SITE_URL}/safaris): Filter by country, duration, style, and indicative USD rate.`,
    `- [Safari Destinations (${countries.length} countries, ${parks.length} reserves)](${SITE_URL}/destinations): Country guides and mapped national parks.`,
    `- [12-Month Safari Calendar](${SITE_URL}/calendar): Month-by-month wildlife seasons, Great Migration movements, and recommended routes.`,
    `- [Experiences, Safari Lodges & Hotels (${experiences.length} experiences, ${stays.length} stays)](${SITE_URL}/experiences): Hand-picked camps, luxury lodges, coastal resorts, and field activities.`,
    `- [Interactive Africa Safari Map](${SITE_URL}/map): Explore mapped reserves, coordinates, and linked safari circuits.`,
    `- [Tailor-Made Trip Planner](${SITE_URL}/plan): Custom itinerary builder and direct enquiry desk.`,
    `- [Travel Guide & FAQs](${SITE_URL}/guide): Seasons, flights, visas, packing, equipment, health, booking terms, and FAQs.`,
    `- [Field Journal (${articles.length} stories)](${SITE_URL}/journal): First-hand safari planning notes and destination essays.`,
    `- [Contact & Offices](${SITE_URL}/contact): Direct Arusha HQ & US office contacts.`,
    '',
    '## Safari Countries & Peak Windows',
    ...countries.map(
      (c) =>
        `- [${c.name}](${SITE_URL}/destinations/${c.id}): Peak ${getPeakWindowLabel(c)} · ${c.highlight || c.region}`,
    ),
    '',
    '## Signature Safari Itineraries',
    ...sampleTrips.map(
      (t) =>
        `- [${t.id} · ${t.title}](${SITE_URL}/safaris/${t.id}): ${formatDaysLabel(t.days)} · ${getCountryName(t.country)} · ${t.style} · From ${formatUsd(t.fromPrice)} pp · Stops: ${t.stops.join(', ')}`,
    ),
    '',
    '## Essential Travel Guide Topics',
    ...GUIDE_SLUGS.map((slug) => {
      const title =
        slug in GUIDE_PAGES
          ? GUIDE_PAGES[slug as keyof typeof GUIDE_PAGES].title
          : slug === 'booking'
            ? 'Booking & Cancellation Terms'
            : 'Frequently Asked Questions'
      return `- [${title}](${SITE_URL}/guide/${slug})`
    }),
    '',
    '## Optional / Extended Knowledge',
    `- [Complete Catalog for AI Agents (${trips.length} safaris, ${parks.length} reserves, ${stays.length} stays, FAQs & Reviews)](${SITE_URL}/llms-full.txt)`,
  ]

  return new NextResponse(`${lines.join('\n')}\n`, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      'X-Robots-Tag': 'index, follow',
    },
  })
}
