'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  ArrowCounterClockwise,
  ArrowSquareOut,
  ChartLineUp,
  Compass,
  CursorClick,
  Desktop,
  Eye,
  Flame,
  Globe,
  Path,
  Tray,
  Users,
} from '@phosphor-icons/react'
import type { AnalyticsResponse } from '@/app/api/studio/analytics/route'
import { formatDateShort } from '@/lib/format'
import type { StudioPayload } from '@/lib/types'
import { resolveCountryIso, StudioWorldDensityMap } from './StudioWorldDensityMap'

const REPLAYS_PAGE_SIZE = 5

function formatDuration(sec: number): string {
  if (sec < 60) return `${sec}s`
  const mins = Math.floor(sec / 60)
  const rem = sec % 60
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`
}

interface StudioAnalyticsProps {
  data: StudioPayload
  onInspectPackage: (code: string) => void
  onOpenInbox: () => void
}

const RANGES: { days: 7 | 30 | 90; label: string }[] = [
  { days: 7, label: '7d' },
  { days: 30, label: '30d' },
  { days: 90, label: '90d' },
]

function DeltaBadge({ current, prev }: { current: number; prev: number }) {
  if (prev <= 0) return null
  const pct = Math.round(((current - prev) / prev) * 100)
  if (!Number.isFinite(pct) || pct === 0) return null
  const up = pct > 0
  return (
    <span
      className={`rounded-full px-2 py-0.5 tabular-nums text-[11px] font-semibold ${
        up ? 'bg-[#3F7A4D]/12 text-[#2F623B]' : 'bg-[#B84A39]/12 text-[#933526]'
      }`}
    >
      {up ? `+${pct}%` : `${pct}%`}
    </span>
  )
}

function BreakdownList({
  title,
  icon: Icon,
  rows,
  emptyLabel,
  activeKey,
  onHoverKey,
}: {
  title: string
  icon: typeof Globe
  rows: {
    key: string
    label: string
    sub?: string
    value: number
    hoverKey?: string
    onClick?: () => void
  }[]
  emptyLabel: string
  activeKey?: string | null
  onHoverKey?: (key: string | null) => void
}) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <div className="flex h-full flex-col rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-5">
      <div className="flex items-center gap-2 border-b border-[rgba(43,41,38,0.09)] pb-3">
        <Icon size={16} className="text-[#B87352]" />
        <h3 className="text-[14.5px] font-semibold text-[#1F1D1A]">{title}</h3>
      </div>
      {rows.length === 0 ? (
        <p className="py-8 text-center text-[12.5px] text-[#635B52]">{emptyLabel}</p>
      ) : (
        <div
          className="mt-3 space-y-2.5"
          onMouseLeave={onHoverKey ? () => onHoverKey(null) : undefined}
        >
          {rows.map((row) => {
            const widthPct = Math.max(4, Math.round((row.value / max) * 100))
            const isHighlighted = Boolean(activeKey && row.hoverKey && activeKey === row.hoverKey)
            const inner = (
              <>
                <div className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="truncate font-medium text-[#262421]">{row.label}</span>
                  <span className="shrink-0 tabular-nums text-[#5E5850]">
                    {row.value.toLocaleString()}
                    {row.sub ? ` · ${row.sub}` : ''}
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                  <div
                    className={`h-full rounded-full transition-[width,background-color] duration-200 ${
                      isHighlighted ? 'bg-[#8C4E31]' : 'bg-[#B87352]/80'
                    }`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </>
            )
            return row.onClick ? (
              <button
                key={row.key}
                type="button"
                onClick={row.onClick}
                onMouseEnter={
                  onHoverKey && row.hoverKey ? () => onHoverKey(row.hoverKey!) : undefined
                }
                className={`block w-full rounded-[4px] p-1 text-left transition-colors ${
                  isHighlighted ? 'bg-[#F4F1EC]' : 'hover:bg-[#F4F1EC]'
                }`}
              >
                {inner}
              </button>
            ) : (
              <div
                key={row.key}
                onMouseEnter={
                  onHoverKey && row.hoverKey ? () => onHoverKey(row.hoverKey!) : undefined
                }
                className={`rounded-[4px] px-1.5 py-1 transition-colors ${
                  isHighlighted
                    ? 'bg-[#F4F1EC]'
                    : onHoverKey && row.hoverKey
                      ? 'hover:bg-[#F4F1EC]/70'
                      : ''
                }`}
              >
                {inner}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function StudioAnalytics({ data, onInspectPackage, onOpenInbox }: StudioAnalyticsProps) {
  const [days, setDays] = useState<7 | 30 | 90>(30)
  const [loading, setLoading] = useState(true)
  const [report, setReport] = useState<AnalyticsResponse | null>(null)
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const [hoveredCountryCode, setHoveredCountryCode] = useState<string | null>(null)
  const [replaysPage, setReplaysPage] = useState(0)

  const loadAnalytics = useCallback(async (targetDays: 7 | 30 | 90, refresh = false) => {
    setLoading(true)
    setReplaysPage(0)
    try {
      const qs = new URLSearchParams({ days: String(targetDays) })
      if (refresh) qs.set('refresh', '1')
      const res = await fetch(`/api/studio/analytics?${qs.toString()}`, { cache: 'no-store' })
      if (!res.ok) throw new Error('Failed to load analytics')
      const json = (await res.json()) as AnalyticsResponse
      setReport(json)
    } catch {
      setReport({
        configured: false,
        projectId: '840431',
        posthogUrl: 'https://us.posthog.com/project/840431',
        days: targetDays,
        fetchedAt: new Date().toISOString(),
        error: 'Could not reach analytics endpoint.',
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadAnalytics(days)
  }, [days, loadAnalytics])

  const dbEnquiriesInRange = data.enquiries.filter((e) => {
    const t = new Date(e.submittedAt).getTime()
    return Number.isFinite(t) && Date.now() - t <= days * 86_400_000
  }).length

  const posthogUrl = report?.posthogUrl || 'https://us.posthog.com/project/840431'
  const kpis = report?.kpis
  const series = report?.timeseries || []
  const maxViews = Math.max(1, ...series.map((d) => d.pageviews))
  const hoveredDay = hoveredIdx !== null ? series[hoveredIdx] : null

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] p-0.5">
            {RANGES.map((r) => (
              <button
                key={r.days}
                type="button"
                onClick={() => setDays(r.days)}
                className={`rounded-[3px] px-3 py-1 text-[12.5px] font-medium transition-colors ${
                  days === r.days
                    ? 'bg-[#FCFBF8] text-[#1F1D1A] shadow-sm'
                    : 'text-[#5E5850] hover:text-[#1F1D1A]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAnalytics(days, true)}
            className="tactile inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-2.5 text-[12px] font-medium text-[#35322E] hover:border-[#B87352] disabled:opacity-55"
          >
            <ArrowCounterClockwise size={13} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          {report?.cached && (
            <span className="text-[11.5px] text-[#635B52]">Cached (5m)</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <a
            href={`${posthogUrl}/replay/home`}
            target="_blank"
            rel="noopener noreferrer"
            className="tactile inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-2.5 text-[12px] font-medium text-[#262421] hover:border-[#B87352]"
          >
            <Eye size={13} className="text-[#8C4E31]" />
            <span>Replays</span>
          </a>
          <a
            href={`${posthogUrl}/heatmaps`}
            target="_blank"
            rel="noopener noreferrer"
            className="tactile inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-2.5 text-[12px] font-medium text-[#262421] hover:border-[#B87352]"
          >
            <Flame size={13} className="text-[#8C4E31]" />
            <span>Heatmaps</span>
          </a>
          <a
            href={posthogUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tactile inline-flex h-8 items-center gap-1.5 rounded-[4px] bg-[#1D1C19] px-3 text-[12px] font-medium text-white hover:bg-[#35322E]"
          >
            <span>Open PostHog</span>
            <ArrowSquareOut size={13} />
          </a>
        </div>
      </div>

      {/* Not Configured Notice */}
      {!loading && report && !report.configured && (
        <div className="rounded-[6px] border border-[#B87352]/35 bg-[#FCFBF8] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-[680px] space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#B87352]/12 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8C4E31]">
                Live Tracking Active on Storefront
              </div>
              <h2 className="font-editorial text-[24px] font-semibold text-[#1F1D1A]">
                Connect PostHog Read Key for Live Charts
              </h2>
              <p className="text-[13.5px] leading-relaxed text-[#46403A]">
                Visitors, pageviews, safari views, heatmaps, session replays, and web vitals are already streaming to PostHog project <code className="rounded bg-[#F4F1EC] px-1.5 py-0.5 font-mono text-[12px]">{report.projectId}</code>. Add a read-only <code className="rounded bg-[#F4F1EC] px-1.5 py-0.5 font-mono text-[12px]">POSTHOG_PERSONAL_API_KEY</code> (scoped to <code className="font-mono text-[11.5px]">query:read</code>) in Vercel environment variables to display live traffic charts directly in this Admin tab.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenInbox}
              className="tactile rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3.5 py-2 text-[12.5px] font-medium text-[#1F1D1A] hover:border-[#B87352]"
            >
              View Enquiries ({dbEnquiriesInRange} in {days}d)
            </button>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-[5px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/70 p-4">
              <div className="text-[11.5px] font-medium text-[#635B52]">Enquiries ({days}d, DB)</div>
              <div className="mt-1 tabular-nums text-[26px] font-semibold text-[#1F1D1A]">{dbEnquiriesInRange}</div>
            </div>
            <div className="rounded-[5px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/70 p-4">
              <div className="text-[11.5px] font-medium text-[#635B52]">Total Newsletter Signups</div>
              <div className="mt-1 tabular-nums text-[26px] font-semibold text-[#1F1D1A]">{data.newsletter.length}</div>
            </div>
            <div className="rounded-[5px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/70 p-4">
              <div className="text-[11.5px] font-medium text-[#635B52]">Published Safaris</div>
              <div className="mt-1 tabular-nums text-[26px] font-semibold text-[#1F1D1A]">
                {data.allTrips.filter((t) => t.status === 'published').length}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error State */}
      {!loading && report?.error && (
        <div className="rounded-[6px] border border-[#B84A39]/30 bg-[#FBECE9] px-4 py-3 text-[13px] text-[#8E2F21]">
          {report.error}
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-[116px] animate-pulse rounded-[6px] border border-[rgba(43,41,38,0.1)] bg-[#FCFBF8]" />
          ))}
        </div>
      )}

      {/* Live Analytics Dashboard */}
      {!loading && report?.configured && kpis && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-5">
              <div className="flex items-center justify-between text-[#635B52]">
                <span className="text-[13px] font-medium">Unique Visitors</span>
                <Users size={18} className="text-[#B87352]" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2.5">
                <span className="tabular-nums text-[30px] font-semibold leading-none text-[#1F1D1A]">
                  {kpis.visitors.toLocaleString()}
                </span>
                <DeltaBadge current={kpis.visitors} prev={kpis.visitorsPrev} />
              </div>
              <div className="mt-2 text-[12px] text-[#5E5850]">
                {kpis.avgPagesPerVisitor} pages per visitor
              </div>
            </div>

            <div className="rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-5">
              <div className="flex items-center justify-between text-[#635B52]">
                <span className="text-[13px] font-medium">Pageviews</span>
                <ChartLineUp size={18} className="text-[#B87352]" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2.5">
                <span className="tabular-nums text-[30px] font-semibold leading-none text-[#1F1D1A]">
                  {kpis.pageviews.toLocaleString()}
                </span>
                <DeltaBadge current={kpis.pageviews} prev={kpis.pageviewsPrev} />
              </div>
              <div className="mt-2 text-[12px] text-[#5E5850]">
                Last {days} days (storefront only)
              </div>
            </div>

            <div className="rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-5">
              <div className="flex items-center justify-between text-[#635B52]">
                <span className="text-[13px] font-medium">Safari Package Views</span>
                <Path size={18} className="text-[#B87352]" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2.5">
                <span className="tabular-nums text-[30px] font-semibold leading-none text-[#1F1D1A]">
                  {kpis.safariViews.toLocaleString()}
                </span>
                <DeltaBadge current={kpis.safariViews} prev={kpis.safariViewsPrev} />
              </div>
              <div className="mt-2 text-[12px] text-[#5E5850]">
                Custom event: <code className="font-mono text-[11px]">safari_viewed</code>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenInbox}
              className="tactile rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-5 text-left hover:border-[#B87352]"
            >
              <div className="flex items-center justify-between text-[#635B52]">
                <span className="text-[13px] font-medium">Enquiries &amp; Conversion</span>
                <Tray size={18} className="text-[#B87352]" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2.5">
                <span className="tabular-nums text-[30px] font-semibold leading-none text-[#1F1D1A]">
                  {Math.max(kpis.enquiries, dbEnquiriesInRange).toLocaleString()}
                </span>
                <DeltaBadge current={kpis.enquiries} prev={kpis.enquiriesPrev} />
              </div>
              <div className="mt-2 text-[12px] text-[#5E5850]">
                {kpis.conversionRate}% visitor-to-enquiry rate
              </div>
            </button>
          </div>

          {/* Daily Traffic Chart + Funnel */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-5 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-semibold text-[#1F1D1A]">Daily Traffic</h3>
                  <p className="text-[12px] text-[#635B52]">
                    {hoveredDay
                      ? `${hoveredDay.day}: ${hoveredDay.visitors} visitors, ${hoveredDay.pageviews} pageviews`
                      : `Hover any bar to inspect daily visitors and pageviews (${days}d)`}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11.5px] text-[#5E5850]">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-[2px] bg-[#E3D5CA]" />
                    Pageviews
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-[2px] bg-[#B87352]" />
                    Visitors
                  </span>
                </div>
              </div>

              {series.length === 0 ? (
                <div className="flex h-[180px] items-center justify-center text-[13px] text-[#635B52]">
                  No traffic recorded yet for this range.
                </div>
              ) : (
                <div className="mt-4 flex h-[180px] items-end gap-1 border-b border-[rgba(43,41,38,0.12)] pb-1">
                  {series.map((d, i) => {
                    const pvH = Math.max(4, Math.round((d.pageviews / maxViews) * 100))
                    const vH = Math.max(d.visitors > 0 ? 4 : 0, Math.round((d.visitors / maxViews) * 100))
                    return (
                      <div
                        key={d.day}
                        onMouseEnter={() => setHoveredIdx(i)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        className="group relative flex h-full flex-1 items-end justify-center"
                      >
                        <div
                          className="relative flex w-full max-w-[26px] items-end rounded-t-[2px] bg-[#E3D5CA] transition-colors group-hover:bg-[#D5BFA9]"
                          style={{ height: `${pvH}%` }}
                        >
                          <div
                            className="w-full rounded-t-[2px] bg-[#B87352] transition-colors group-hover:bg-[#9F5F41]"
                            style={{ height: `${pvH > 0 ? Math.min(100, Math.round((vH / pvH) * 100)) : 0}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-5 lg:col-span-4">
              <div className="flex items-center gap-2 border-b border-[rgba(43,41,38,0.09)] pb-3">
                <CursorClick size={16} className="text-[#B87352]" />
                <h3 className="text-[14.5px] font-semibold text-[#1F1D1A]">Conversion Funnel</h3>
              </div>
              <div className="mt-4 space-y-3.5">
                {[
                  { label: 'Storefront visitors', value: kpis.visitors, pct: 100 },
                  {
                    label: 'Viewed a safari',
                    value: kpis.safariViews,
                    pct: kpis.visitors > 0 ? Math.min(100, Math.round((kpis.safariViews / kpis.visitors) * 100)) : 0,
                  },
                  {
                    label: 'Submitted enquiry',
                    value: Math.max(kpis.enquiries, dbEnquiriesInRange),
                    pct:
                      kpis.visitors > 0
                        ? Math.min(100, Math.round((Math.max(kpis.enquiries, dbEnquiriesInRange) / kpis.visitors) * 100))
                        : 0,
                  },
                ].map((step) => (
                  <div key={step.label}>
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="font-medium text-[#262421]">{step.label}</span>
                      <span className="tabular-nums text-[#5E5850]">
                        {step.value.toLocaleString()} ({step.pct}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                      <div
                        className="h-full rounded-full bg-[#B87352]"
                        style={{ width: `${Math.max(step.value > 0 ? 4 : 0, step.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Breakdowns + Visitor Density Map */}
          <div className="grid gap-5 lg:grid-cols-2">
            <BreakdownList
              title="Top Pages"
              icon={ChartLineUp}
              emptyLabel="No pageviews captured yet."
              rows={(report.topPages || []).map((p) => ({
                key: p.path,
                label: p.path,
                sub: `${p.visitors} visitors`,
                value: p.views,
              }))}
            />
            <BreakdownList
              title="Top Viewed Safaris"
              icon={Path}
              emptyLabel="No safari views captured yet."
              rows={(report.topSafaris || []).map((s) => ({
                key: `${s.code}-${s.title}`,
                label: s.code ? `${s.code} · ${s.title}` : s.title,
                value: s.views,
                onClick: s.code ? () => onInspectPackage(s.code) : undefined,
              }))}
            />
            <BreakdownList
              title="Top Countries"
              icon={Globe}
              emptyLabel="No country data captured yet."
              activeKey={hoveredCountryCode}
              onHoverKey={setHoveredCountryCode}
              rows={(report.topCountries || []).slice(0, 8).map((c) => {
                const iso = resolveCountryIso(c)
                return {
                  key: `${c.code || iso || c.country}-${c.country}`,
                  hoverKey: iso || undefined,
                  label: c.country,
                  value: c.visitors,
                }
              })}
            />
            <StudioWorldDensityMap
              countries={report.topCountries || []}
              posthogUrl={posthogUrl}
              hoveredCode={hoveredCountryCode}
              onHoverCode={setHoveredCountryCode}
            />
            <BreakdownList
              title="Traffic Sources"
              icon={Compass}
              emptyLabel="No referrer data captured yet."
              rows={(report.topSources || []).map((s) => ({
                key: `src-${s.source}`,
                label: s.source,
                value: s.visitors,
              }))}
            />
            <BreakdownList
              title="Devices"
              icon={Desktop}
              emptyLabel="No device data captured yet."
              rows={(report.devices || []).map((d) => ({
                key: `dev-${d.device}`,
                label: d.device,
                value: d.visitors,
              }))}
            />
          </div>

          {/* Session Replays & Heatmaps Row */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-5">
              <div className="flex items-center justify-between gap-2 border-b border-[rgba(43,41,38,0.09)] pb-3">
                <div className="flex items-center gap-2">
                  <Eye size={16} className="text-[#B87352]" />
                  <h3 className="text-[14.5px] font-semibold text-[#1F1D1A]">
                    Recent Session Replays
                  </h3>
                </div>
                <a
                  href={`${posthogUrl}/replay/home`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[12px] font-medium text-[#8C4E31] hover:underline"
                >
                  View all replays
                </a>
              </div>
              {!report.recentSessions || report.recentSessions.length === 0 ? (
                <p className="py-8 text-center text-[12.5px] text-[#635B52]">
                  No recorded sessions yet in this range.
                </p>
              ) : (() => {
                const allSessions = report.recentSessions
                const totalPages = Math.max(1, Math.ceil(allSessions.length / REPLAYS_PAGE_SIZE))
                const safePage = Math.min(replaysPage, totalPages - 1)
                const startIdx = safePage * REPLAYS_PAGE_SIZE
                const visibleSessions = allSessions.slice(startIdx, startIdx + REPLAYS_PAGE_SIZE)
                return (
                  <>
                    <div className="mt-2 divide-y divide-[rgba(43,41,38,0.08)]">
                      {visibleSessions.map((s) => (
                        <div
                          key={s.sessionId}
                          className="flex items-center justify-between gap-3 py-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] font-medium text-[#1F1D1A]">
                              <span className="truncate">{s.country}</span>
                              <span className="text-[#867E74]">·</span>
                              <span className="text-[#5E5850]">{s.device}</span>
                              <span className="rounded-[2px] bg-[#F4F1EC] px-1.5 py-0.5 font-mono text-[10.5px] text-[#46403A]">
                                {s.entryPath}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[11.5px] text-[#635B52]">
                              {formatDuration(s.durationSec)} · {s.pageviews}{' '}
                              {s.pageviews === 1 ? 'page' : 'pages'} · {s.eventsCount}{' '}
                              {s.eventsCount === 1 ? 'event' : 'events'} ·{' '}
                              {formatDateShort(s.startedAt)}
                            </div>
                          </div>
                          <a
                            href={`${posthogUrl}/replay/${encodeURIComponent(s.sessionId)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="tactile inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-2.5 py-1 text-[11.5px] font-medium text-[#1F1D1A] hover:border-[#B87352]"
                          >
                            <Eye size={12} className="text-[#8C4E31]" />
                            <span>Watch</span>
                          </a>
                        </div>
                      ))}
                    </div>
                    {totalPages > 1 && (
                      <div className="mt-3 flex items-center justify-between border-t border-[rgba(43,41,38,0.08)] pt-2.5 text-[12px] text-[#5E5850]">
                        <span className="tabular-nums">
                          {startIdx + 1}-{Math.min(startIdx + REPLAYS_PAGE_SIZE, allSessions.length)} of{' '}
                          {allSessions.length}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={safePage === 0}
                            onClick={() => setReplaysPage((p) => Math.max(0, p - 1))}
                            className="tactile rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-2.5 py-1 text-[11.5px] font-medium text-[#262421] hover:border-[#B87352] disabled:opacity-45"
                          >
                            Previous
                          </button>
                          <button
                            type="button"
                            disabled={safePage >= totalPages - 1}
                            onClick={() => setReplaysPage((p) => Math.min(totalPages - 1, p + 1))}
                            className="tactile rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-2.5 py-1 text-[11.5px] font-medium text-[#262421] hover:border-[#B87352] disabled:opacity-45"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )
              })()}
            </div>

            <div className="rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-5">
              <div className="flex items-center justify-between gap-2 border-b border-[rgba(43,41,38,0.09)] pb-3">
                <div className="flex items-center gap-2">
                  <Flame size={16} className="text-[#B87352]" />
                  <h3 className="text-[14.5px] font-semibold text-[#1F1D1A]">
                    Heatmaps &amp; Top Clicks
                  </h3>
                </div>
                <a
                  href={`${posthogUrl}/heatmaps`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[12px] font-medium text-[#8C4E31] hover:underline"
                >
                  Open Heatmaps
                </a>
              </div>

              <div className="mt-3 space-y-1.5">
                <div className="text-[10.5px] font-semibold tracking-[0.06em] uppercase text-[#867E74]">
                  Tracked Heatmap Pages (3/3 Free Plan)
                </div>
                {(report.savedHeatmaps || [
                  {
                    id: 'iDxXxroL',
                    label: 'Homepage',
                    path: '/',
                    targetUrl: 'https://nashivaisafaris.com/',
                    posthogHref: `${posthogUrl}/heatmaps/iDxXxroL`,
                  },
                  {
                    id: 'I8nJQzg5',
                    label: 'Safaris Catalogue',
                    path: '/safaris',
                    targetUrl: 'https://nashivaisafaris.com/safaris',
                    posthogHref: `${posthogUrl}/heatmaps/I8nJQzg5`,
                  },
                  {
                    id: 'XxexCQ1l',
                    label: 'Interactive Safari Map',
                    path: '/map',
                    targetUrl: 'https://nashivaisafaris.com/map',
                    posthogHref: `${posthogUrl}/heatmaps/XxexCQ1l`,
                  },
                ]).map((hm) => (
                  <div
                    key={hm.id}
                    className="flex items-center justify-between gap-2 rounded-[4px] border border-[rgba(43,41,38,0.09)] bg-[#F4F1EC]/55 px-3 py-1.5"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-mono text-[12px] text-[#262421]">
                        {hm.path}
                      </span>
                      <span className="hidden truncate text-[11.5px] text-[#635B52] sm:inline">
                        {hm.label}
                      </span>
                    </div>
                    <a
                      href={hm.posthogHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 text-[11.5px] font-medium text-[#8C4E31] hover:underline"
                    >
                      View heatmap
                    </a>
                  </div>
                ))}
              </div>

              <div className="mt-4 border-t border-[rgba(43,41,38,0.09)] pt-3">
                <div className="mb-2 text-[10.5px] font-semibold tracking-[0.06em] uppercase text-[#867E74]">
                  Most Clicked Elements
                </div>
                {!report.topClicks || report.topClicks.length === 0 ? (
                  <p className="py-3 text-[12px] text-[#635B52]">
                    Click activity will appear here as visitors browse the site.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {report.topClicks.slice(0, 5).map((click, idx) => (
                      <div
                        key={`${click.label}-${click.path}-${idx}`}
                        className="flex items-center justify-between gap-2 text-[12.5px]"
                      >
                        <div className="min-w-0 flex-1 truncate text-[#262421]">
                          <span className="font-medium">{click.label}</span>
                          <span className="ml-1.5 font-mono text-[11px] text-[#867E74]">
                            {click.path}
                          </span>
                        </div>
                        <span className="shrink-0 tabular-nums text-[#5E5850]">
                          {click.clicks} {click.clicks === 1 ? 'click' : 'clicks'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
