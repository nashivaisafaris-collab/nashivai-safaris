import { NextResponse } from 'next/server'
import { getCountryName } from '@/lib/africanCountries'
import { formatDaysLabel, formatUsd, getPeakWindowLabel } from '@/lib/format'
import { SITE_NAME, SITE_URL } from '@/lib/seo'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { trips, countries, parks, experiences, stays, articles, faq, reviews, contact } =
    await getCatalogue()

  const lines: string[] = [
    `# ${SITE_NAME} — Complete Knowledge Base for AI Assistants & Search Agents`,
    '',
    `> Updated live from ${SITE_NAME}'s database. All prices are indicative per-person USD rates for private tailor-made itineraries. Travelers can request bespoke adjustments via ${SITE_URL}/plan or WhatsApp https://wa.me/${contact.whatsapp}.`,
    '',
    '## Organization & Direct Booking Contacts',
    `- Brand: ${SITE_NAME}`,
    `- Headquarters: ${contact.address}`,
    `- US Office: ${contact.usOffice}${contact.usPhone ? ` (${contact.usPhone})` : ''}`,
    `- Reservations Email: ${contact.email}`,
    `- Phone / WhatsApp: ${contact.phone} / ${contact.officePhone}`,
    `- Official Profiles: Instagram (${contact.instagram}), LinkedIn (${contact.linkedin}), TripAdvisor (${contact.tripadvisor})`,
    '',
    `## Safari Countries (${countries.length})`,
    ...countries.map(
      (c) =>
        `### ${c.name} (${SITE_URL}/destinations/${c.id})\n- Region: ${c.region}\n- Peak Wildlife Window: ${getPeakWindowLabel(c)}\n- Overview: ${c.summary || c.highlight || ''}`,
    ),
    '',
    `## All Private Safari Itineraries (${trips.length})`,
    '| Code | Title | Country | Duration | Style | From Rate (USD) | Best Window | Key Stops | URL |',
    '|---|---|---|---|---|---:|---|---|---|',
    ...trips.map(
      (t) =>
        `| ${t.id} | ${t.title.replace(/\|/g, '/')} | ${getCountryName(t.country)} | ${formatDaysLabel(t.days)} | ${t.style} | ${formatUsd(t.fromPrice)} | ${(t.bestTime || 'Year-round').replace(/\|/g, '/')} | ${t.stops.join(', ').replace(/\|/g, '/')} | ${SITE_URL}/safaris/${t.id} |`,
    ),
    '',
    `## Mapped National Parks & Reserves (${parks.length})`,
    ...parks.map(
      (p) =>
        `- **${p.name}** (${getCountryName(p.country)} · ${p.region}${typeof p.lat === 'number' && typeof p.lng === 'number' ? ` · ${p.lat.toFixed(2)}, ${p.lng.toFixed(2)}` : ''}): ${p.summary} [Guide](${SITE_URL}/destinations/${p.id})`,
    ),
    '',
    `## Hand-Picked Safari Lodges, Camps & Hotels (${stays.length})`,
    ...stays.map(
      (s) =>
        `- **${s.name}** (${s.region}): ${s.summary}${s.linkedTrips.length > 0 ? ` · Linked safaris: ${s.linkedTrips.join(', ')}` : ''} [View](${SITE_URL}/experiences?tab=stays#${s.id})`,
    ),
    '',
    `## Signature Safari Experiences (${experiences.length})`,
    ...experiences.map(
      (e) =>
        `- **${e.name}** (${e.region}): ${e.summary}${e.linkedTrips.length > 0 ? ` · Linked safaris: ${e.linkedTrips.join(', ')}` : ''} [View](${SITE_URL}/experiences#${e.id})`,
    ),
    '',
    `## Frequently Asked Questions (${faq.length})`,
    ...faq.flatMap((item) => [`### ${item.q}`, item.a, '']),
    `## Field Journal Articles (${articles.length})`,
    ...articles.map(
      (a) =>
        `- [${a.title}](${SITE_URL}/journal/${a.id}) (${a.category}, ${a.readMinutes} min read)`,
    ),
    '',
    ...(reviews.length > 0
      ? [
          `## Verified Guest Reviews (${reviews.length})`,
          ...reviews.map(
            (r) =>
              `- **${r.guestName}** (${r.country} · ${r.rating}/5 · ${r.tripTitle || 'Safari'}): "${r.quote}"`,
          ),
          '',
        ]
      : []),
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
