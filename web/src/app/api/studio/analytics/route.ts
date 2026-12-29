import { NextResponse } from 'next/server'
import { requireStudioApiAuth } from '@/lib/studioAuth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CACHE_TTL_MS = 5 * 60 * 1000
const SAVED_HEATMAPS = [
  { id: 'iDxXxroL', label: 'Homepage', path: '/', targetUrl: 'https://nashivaisafaris.com/' },
  {
    id: 'I8nJQzg5',
    label: 'Safaris Catalogue',
    path: '/safaris',
    targetUrl: 'https://nashivaisafaris.com/safaris',
  },
  {
    id: 'XxexCQ1l',
    label: 'Interactive Safari Map',
    path: '/map',
    targetUrl: 'https://nashivaisafaris.com/map',
  },
] as const
const HEATMAP_URLS = SAVED_HEATMAPS.map((h) => h.targetUrl)

export interface SavedHeatmapLink {
  id: string
  label: string
  path: string
  targetUrl: string
  posthogHref: string
}

export interface AnalyticsResponse {
  configured: boolean
  projectId: string
  posthogUrl: string
  days: number
  fetchedAt: string
  cached?: boolean
  error?: string
  heatmapUrls?: string[]
  savedHeatmaps?: SavedHeatmapLink[]
  kpis?: {
    visitors: number
    visitorsPrev: number
    pageviews: number
    pageviewsPrev: number
    safariViews: number
    safariViewsPrev: number
    enquiries: number
    enquiriesPrev: number
    avgPagesPerVisitor: number
    conversionRate: number
  }
  timeseries?: { day: string; visitors: number; pageviews: number }[]
  topPages?: { path: string; views: number; visitors: number }[]
  topSafaris?: { code: string; title: string; views: number }[]
  topCountries?: { code: string; country: string; visitors: number; pageviews: number }[]
  topSources?: { source: string; visitors: number }[]
  devices?: { device: string; visitors: number }[]
  recentSessions?: {
    sessionId: string
    startedAt: string
    durationSec: number
    eventsCount: number
    pageviews: number
    entryPath: string
    country: string
    device: string
  }[]
  topClicks?: {
    label: string
    path: string
    clicks: number
  }[]
}

declare global {
  var __nashivaiAnalyticsCache: Map<number, { ts: number; data: AnalyticsResponse }> | undefined
}

function getCache() {
  if (!globalThis.__nashivaiAnalyticsCache) {
    globalThis.__nashivaiAnalyticsCache = new Map()
  }
  return globalThis.__nashivaiAnalyticsCache
}

function getPostHogConfig() {
  const apiKey = (process.env.POSTHOG_PERSONAL_API_KEY || '').trim()
  const projectId = (process.env.POSTHOG_PROJECT_ID || '840431').trim()
  const rawHost = (process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com').trim()
  const uiHost = rawHost.includes('eu.') ? 'https://eu.posthog.com' : 'https://us.posthog.com'
  const posthogUrl = `${uiHost}/project/${projectId}`
  return { apiKey, projectId, uiHost, posthogUrl }
}

async function runHogQl(
  uiHost: string,
  projectId: string,
  apiKey: string,
  query: string,
): Promise<(string | number | null)[][]> {
  const res = await fetch(`${uiHost}/api/projects/${encodeURIComponent(projectId)}/query/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(12_000),
    body: JSON.stringify({
      query: {
        kind: 'HogQLQuery',
        query,
      },
    }),
  })
  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`PostHog query HTTP ${res.status}: ${errText.slice(0, 140)}`)
  }
  const json = (await res.json()) as { results?: (string | number | null)[][] }
  return Array.isArray(json.results) ? json.results : []
}

function toNum(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

export async function GET(req: Request) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied

  const url = new URL(req.url)
  const rawDays = Number(url.searchParams.get('days') || '30')
  const days = rawDays === 7 ? 7 : rawDays === 90 ? 90 : 30
  const forceRefresh = url.searchParams.get('refresh') === '1'
  const { apiKey, projectId, uiHost, posthogUrl } = getPostHogConfig()
  const savedHeatmaps: SavedHeatmapLink[] = SAVED_HEATMAPS.map((h) => ({
    ...h,
    posthogHref: `${posthogUrl}/heatmaps/${h.id}`,
  }))

  if (!apiKey) {
    const payload: AnalyticsResponse = {
      configured: false,
      projectId,
      posthogUrl,
      days,
      heatmapUrls: HEATMAP_URLS,
      savedHeatmaps,
      fetchedAt: new Date().toISOString(),
    }
    return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } })
  }

  const cache = getCache()
  const hit = cache.get(days)
  if (!forceRefresh && hit && Date.now() - hit.ts < CACHE_TTL_MS) {
    return NextResponse.json({ ...hit.data, cached: true }, { headers: { 'Cache-Control': 'no-store' } })
  }

  try {
    const prevDays = days * 2
    const [
      kpiRows,
      seriesRows,
      pageRows,
      safariRows,
      countryRows,
      sourceRows,
      deviceRows,
      sessionRows,
      clickRows,
    ] = await Promise.all([
      runHogQl(
        uiHost,
        projectId,
        apiKey,
        `SELECT
          count(DISTINCT if(timestamp >= now() - interval ${days} day, distinct_id, NULL)) AS visitors,
          count(DISTINCT if(timestamp >= now() - interval ${prevDays} day AND timestamp < now() - interval ${days} day, distinct_id, NULL)) AS visitors_prev,
          countIf(event = '$pageview' AND timestamp >= now() - interval ${days} day) AS pageviews,
          countIf(event = '$pageview' AND timestamp >= now() - interval ${prevDays} day AND timestamp < now() - interval ${days} day) AS pageviews_prev,
          countIf(event = 'safari_viewed' AND timestamp >= now() - interval ${days} day) AS safari_views,
          countIf(event = 'safari_viewed' AND timestamp >= now() - interval ${prevDays} day AND timestamp < now() - interval ${days} day) AS safari_views_prev,
          countIf(event IN ('safari_brief_submitted', 'contact_enquiry_submitted') AND timestamp >= now() - interval ${days} day) AS enquiries,
          countIf(event IN ('safari_brief_submitted', 'contact_enquiry_submitted') AND timestamp >= now() - interval ${prevDays} day AND timestamp < now() - interval ${days} day) AS enquiries_prev
        FROM events
        WHERE timestamp >= now() - interval ${prevDays} day`,
      ),
      runHogQl(
        uiHost,
        projectId,
        apiKey,
        `SELECT
          toString(toDate(timestamp)) AS day,
          count(DISTINCT distinct_id) AS visitors,
          countIf(event = '$pageview') AS pageviews
        FROM events
        WHERE timestamp >= now() - interval ${days} day
        GROUP BY day
        ORDER BY day ASC`,
      ),
      runHogQl(
        uiHost,
        projectId,
        apiKey,
        `SELECT
          coalesce(nullIf(properties.$pathname, ''), '/') AS path,
          count() AS views,
          count(DISTINCT distinct_id) AS visitors
        FROM events
        WHERE event = '$pageview' AND timestamp >= now() - interval ${days} day
        GROUP BY path
        ORDER BY views DESC
        LIMIT 8`,
      ),
      runHogQl(
        uiHost,
        projectId,
        apiKey,
        `SELECT
          coalesce(toString(properties.code), '') AS code,
          coalesce(toString(properties.title), toString(properties.code), 'Safari') AS title,
          count() AS views
        FROM events
        WHERE event = 'safari_viewed' AND timestamp >= now() - interval ${days} day
        GROUP BY code, title
        ORDER BY views DESC
        LIMIT 8`,
      ),
      runHogQl(
        uiHost,
        projectId,
        apiKey,
        `SELECT
          max(coalesce(nullIf(upper(toString(properties.$geoip_country_code)), ''), '')) AS code,
          coalesce(nullIf(properties.$geoip_country_name, ''), 'Unknown') AS country,
          count(DISTINCT distinct_id) AS visitors,
          countIf(event = '$pageview') AS pageviews
        FROM events
        WHERE timestamp >= now() - interval ${days} day
        GROUP BY country
        ORDER BY visitors DESC
        LIMIT 250`,
      ),
      runHogQl(
        uiHost,
        projectId,
        apiKey,
        `SELECT
          if(coalesce(toString(properties.$referring_domain), '') IN ('', '$direct'), 'Direct', toString(properties.$referring_domain)) AS source,
          count(DISTINCT distinct_id) AS visitors
        FROM events
        WHERE event = '$pageview' AND timestamp >= now() - interval ${days} day
        GROUP BY source
        ORDER BY visitors DESC
        LIMIT 8`,
      ),
      runHogQl(
        uiHost,
        projectId,
        apiKey,
        `SELECT
          coalesce(nullIf(properties.$device_type, ''), 'Unknown') AS device,
          count(DISTINCT distinct_id) AS visitors
        FROM events
        WHERE timestamp >= now() - interval ${days} day
        GROUP BY device
        ORDER BY visitors DESC
        LIMIT 6`,
      ),
      runHogQl(
        uiHost,
        projectId,
        apiKey,
        `SELECT
          toString(properties.$session_id) AS session_id,
          toString(min(timestamp)) AS started_at,
          dateDiff('second', min(timestamp), max(timestamp)) AS duration_sec,
          count() AS events_count,
          countIf(event = '$pageview') AS pageviews,
          argMin(coalesce(nullIf(properties.$pathname, ''), '/'), timestamp) AS entry_path,
          any(coalesce(nullIf(properties.$geoip_country_name, ''), 'Unknown')) AS country,
          any(coalesce(nullIf(properties.$device_type, ''), 'Unknown')) AS device
        FROM events
        WHERE timestamp >= now() - interval ${days} day AND coalesce(toString(properties.$session_id), '') != ''
        GROUP BY session_id
        ORDER BY max(timestamp) DESC
        LIMIT 25`,
      ).catch(() => []),
      runHogQl(
        uiHost,
        projectId,
        apiKey,
        `SELECT
          coalesce(nullIf(trim(toString(properties.$el_text)), ''), nullIf(elements_chain_texts[1], ''), 'Interactive element') AS label,
          coalesce(nullIf(properties.$pathname, ''), '/') AS path,
          count() AS clicks
        FROM events
        WHERE event = '$autocapture' AND timestamp >= now() - interval ${days} day
        GROUP BY label, path
        ORDER BY clicks DESC
        LIMIT 8`,
      ).catch(() => []),
    ])

    const kpi = kpiRows[0] || []
    const visitors = toNum(kpi[0])
    const visitorsPrev = toNum(kpi[1])
    const pageviews = toNum(kpi[2])
    const pageviewsPrev = toNum(kpi[3])
    const safariViews = toNum(kpi[4])
    const safariViewsPrev = toNum(kpi[5])
    const enquiries = toNum(kpi[6])
    const enquiriesPrev = toNum(kpi[7])

    const payload: AnalyticsResponse = {
      configured: true,
      projectId,
      posthogUrl,
      days,
      heatmapUrls: HEATMAP_URLS,
      savedHeatmaps,
      fetchedAt: new Date().toISOString(),
      kpis: {
        visitors,
        visitorsPrev,
        pageviews,
        pageviewsPrev,
        safariViews,
        safariViewsPrev,
        enquiries,
        enquiriesPrev,
        avgPagesPerVisitor: visitors > 0 ? Number((pageviews / visitors).toFixed(1)) : 0,
        conversionRate: visitors > 0 ? Number(((enquiries / visitors) * 100).toFixed(1)) : 0,
      },
      timeseries: seriesRows.map((r) => ({
        day: String(r[0] || ''),
        visitors: toNum(r[1]),
        pageviews: toNum(r[2]),
      })),
      topPages: pageRows.map((r) => ({
        path: String(r[0] || '/'),
        views: toNum(r[1]),
        visitors: toNum(r[2]),
      })),
      topSafaris: safariRows.map((r) => ({
        code: String(r[0] || ''),
        title: String(r[1] || 'Safari'),
        views: toNum(r[2]),
      })),
      topCountries: countryRows.map((r) => ({
        code: String(r[0] || '').trim().toUpperCase(),
        country: String(r[1] || 'Unknown'),
        visitors: toNum(r[2]),
        pageviews: toNum(r[3]),
      })),
      topSources: sourceRows.map((r) => ({
        source: String(r[0] || 'Direct'),
        visitors: toNum(r[1]),
      })),
      devices: deviceRows.map((r) => ({
        device: String(r[0] || 'Unknown'),
        visitors: toNum(r[1]),
      })),
      recentSessions: sessionRows
        .map((r) => ({
          sessionId: String(r[0] || ''),
          startedAt: String(r[1] || ''),
          durationSec: Math.max(0, toNum(r[2])),
          eventsCount: toNum(r[3]),
          pageviews: toNum(r[4]),
          entryPath: String(r[5] || '/'),
          country: String(r[6] || 'Unknown'),
          device: String(r[7] || 'Unknown'),
        }))
        .filter((s) => s.sessionId),
      topClicks: clickRows.map((r) => ({
        label: String(r[0] || 'Element').slice(0, 60),
        path: String(r[1] || '/'),
        clicks: toNum(r[2]),
      })),
    }

    cache.set(days, { ts: Date.now(), data: payload })
    return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } })
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        projectId,
        posthogUrl,
        days,
        heatmapUrls: HEATMAP_URLS,
        savedHeatmaps,
        fetchedAt: new Date().toISOString(),
        error: err instanceof Error ? err.message : 'Failed to query PostHog analytics.',
      } satisfies AnalyticsResponse,
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}
