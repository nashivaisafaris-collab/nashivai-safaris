'use client'

import { ArrowUpRight, CalendarClock, Inbox, MapPin, Package, Plus, Star } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { validPoint } from '@/lib/africaMap'
import type { AdminApiPayload, AdminSectionId, Trip } from '@/types/admin'

interface OverviewViewProps {
  data: AdminApiPayload
  onNavigate: (section: AdminSectionId) => void
  onOpenInbox: (enquiryId?: string) => void
  onInspectTrip: (trip: Trip) => void
}

const chartConfig = {
  count: { label: 'Packages', color: 'var(--chart-1)' },
  avgDays: { label: 'Avg. Days', color: 'var(--chart-2)' },
} satisfies ChartConfig

export function OverviewView({ data, onNavigate, onOpenInbox }: OverviewViewProps) {
  const tripList = Object.values(data.trips)
  const publishedCount = tripList.filter((t) => t.status === 'published').length
  const hiddenCount = tripList.length - publishedCount
  const places = data.destinations.filter((d) => !d.months)
  const pinnedPlaces = places.filter((p) => validPoint(p.lat, p.lng)).length
  const unreadEnquiries = data.enquiries.filter((e) => !e.isRead).length
  const publishedReviews = data.reviews.filter((r) => r.published).length

  const categoryMap = new Map<string, { category: string; count: number; totalDays: number }>()
  for (const t of tripList.filter((x) => x.status === 'published')) {
    const key = t.type || 'Other'
    const entry = categoryMap.get(key) || { category: key, count: 0, totalDays: 0 }
    entry.count += 1
    entry.totalDays += t.days
    categoryMap.set(key, entry)
  }
  const chartData = [...categoryMap.values()]
    .map((c) => ({
      category: c.category,
      count: c.count,
      avgDays: Math.round((c.totalDays / c.count) * 10) / 10,
    }))
    .sort((a, b) => b.count - a.count)

  const recentActivity = [
    ...data.enquiries.map((e) => ({
      key: 'e:' + e.id,
      enquiryId: e.id,
      label: e.name,
      sub: e.kind === 'planner' ? `Safari plan${e.package_code ? ' · ' + e.package_code : ''}` : 'Contact message',
      status: e.status.replace('_', ' '),
      unread: !e.isRead,
      at: e.submitted_at,
    })),
    ...data.newsletter.map((n) => ({
      key: 'n:' + n.email,
      enquiryId: undefined,
      label: n.name,
      sub: n.email,
      status: 'newsletter',
      unread: !n.isRead,
      at: n.requested_at,
    })),
  ]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 5)

  return (
    <div className="min-w-0 space-y-6">
      {/* KPI Metrics Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="studio-card-click min-w-0 cursor-pointer" onClick={() => onNavigate('inbox')}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Guest Enquiries</CardTitle>
            <Inbox className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold tabular-nums">{data.enquiries.length}</span>
              {unreadEnquiries > 0 && (
                <Badge className="bg-amber-600/15 text-[11px] font-semibold text-amber-800 hover:bg-amber-600/20 dark:bg-amber-400/20 dark:text-amber-300">
                  {unreadEnquiries} unread
                </Badge>
              )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {data.newsletter.length} newsletter {data.newsletter.length === 1 ? 'subscriber' : 'subscribers'}
            </p>
          </CardContent>
        </Card>

        <Card className="studio-card-click min-w-0 cursor-pointer" onClick={() => onNavigate('packages')}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Safari Packages</CardTitle>
            <Package className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">{publishedCount}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              Live on site{hiddenCount > 0 ? ` · ${hiddenCount} hidden` : ' across 6 countries'}
            </p>
          </CardContent>
        </Card>

        <Card className="studio-card-click min-w-0 cursor-pointer" onClick={() => onNavigate('parks')}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Map Destinations</CardTitle>
            <MapPin className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">{pinnedPlaces}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              {places.length} parks &amp; regions · 6 country calendars
            </p>
          </CardContent>
        </Card>

        <Card className="studio-card-click min-w-0 cursor-pointer" onClick={() => onNavigate('website')}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Editorial &amp; Reviews</CardTitle>
            <Star className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">{data.articles.length}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              Journal stories · {publishedReviews} reviews · {data.faq.length} FAQs
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid: Activity + Mix Chart */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="min-w-0 lg:col-span-5">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="text-base">Recent Activity</CardTitle>
              <CardDescription>Latest safari requests &amp; newsletter signups</CardDescription>
            </div>
            <Button variant="ghost" size="sm" className="studio-press" onClick={() => onOpenInbox()}>
              Open inbox
              <ArrowUpRight className="size-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-10 text-center">
                <CalendarClock className="size-7 text-muted-foreground/50" />
                <p className="mt-2 text-sm font-medium">No submissions yet</p>
                <p className="mt-1 max-w-[240px] text-xs text-muted-foreground">
                  New safari plan requests, contact messages, and newsletter signups will appear here in real time.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {recentActivity.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onOpenInbox(item.enquiryId)}
                    className="studio-card-click flex w-full items-start justify-between gap-3 rounded-lg border p-3 text-left"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${item.unread ? 'bg-amber-500' : 'bg-transparent'}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{item.label}</p>
                        <p className="truncate text-xs text-muted-foreground">{item.sub}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Badge variant="secondary" className="text-[10px] capitalize">
                        {item.status}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {new Date(item.at).toLocaleDateString()}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 lg:col-span-7">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="text-base">Published Catalogue Mix</CardTitle>
              <CardDescription>Live safari packages and average duration by travel style</CardDescription>
            </div>
            <Button variant="ghost" size="sm" className="studio-press" onClick={() => onNavigate('packages')}>
              Manage packages
              <ArrowUpRight className="size-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="min-w-0">
            <ChartContainer config={chartConfig} className="h-[250px] w-full">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="category" tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} allowDecimals={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="count" fill="var(--color-count)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="avgDays" fill="var(--color-avgDays)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Quick Actions</CardTitle>
          <CardDescription>Jump directly to common publishing workflows</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2.5">
          <Button variant="outline" size="sm" className="studio-press" onClick={() => onNavigate('packages')}>
            <Plus className="size-3.5" /> Add or edit package
          </Button>
          <Button variant="outline" size="sm" className="studio-press" onClick={() => onNavigate('parks')}>
            <MapPin className="size-3.5" /> Pin destination on map
          </Button>
          <Button variant="outline" size="sm" className="studio-press" onClick={() => onNavigate('media')}>
            <Plus className="size-3.5" /> Upload WebP photo
          </Button>
          <Button variant="outline" size="sm" className="studio-press" onClick={() => onNavigate('website')}>
            <Star className="size-3.5" /> Manage reviews, hero &amp; stories
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
