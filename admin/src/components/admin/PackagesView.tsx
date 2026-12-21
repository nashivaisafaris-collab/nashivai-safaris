'use client'

import { useMemo, useState } from 'react'
import { ExternalLink, Globe, Plus, Search, SlidersHorizontal } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { SearchableSelect, type SelectOption } from '@/components/ui/searchable-select'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { COUNTRIES, PACKAGE_STYLES, countryInfo } from '@/data/studioData'
import { fieldClass, storefrontUrl } from '@/lib/adminApi'
import type { PackageStatus, Trip } from '@/types/admin'
import { PhotoPicker } from './PhotoPicker'

interface PackagesViewProps {
  trips: Trip[]
  photos: Record<string, string>
  onInspectTrip: (trip: Trip) => void
  onStatusChange: (code: string, status: PackageStatus) => Promise<void>
  onCreated: (code: string) => void
  savingCode: string | null
}

const STATUS_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'published', label: 'Live', icon: <span className="size-1.5 rounded-full bg-emerald-500" /> },
  { value: 'draft', label: 'Hidden', icon: <span className="size-1.5 rounded-full bg-amber-500" /> },
  { value: 'retired', label: 'Retired', icon: <span className="size-1.5 rounded-full bg-muted-foreground/50" /> },
]

const STATUS_DOTS: Record<PackageStatus, { label: string; dot: string }> = {
  published: { label: 'Live', dot: 'bg-emerald-500' },
  draft: { label: 'Hidden', dot: 'bg-amber-500' },
  retired: { label: 'Retired', dot: 'bg-muted-foreground/50' },
}

export function PackagesView({
  trips,
  photos,
  onInspectTrip,
  onStatusChange,
  onCreated,
  savingCode,
}: PackagesViewProps) {
  const [query, setQuery] = useState('')
  const [countryFilter, setCountryFilter] = useState('all')
  const [category, setCategory] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [createErr, setCreateErr] = useState('')
  const [draft, setDraft] = useState({
    country: 'tanzania',
    title: '',
    category: 'Private safari',
    days: 5,
    pic: Number(Object.keys(photos)[0] || 72),
    fromPrice: '',
    stops: '',
    intro: '',
  })

  const categories = useMemo(
    () => Array.from(new Set([...PACKAGE_STYLES, ...trips.map((t) => t.type)])).sort(),
    [trips],
  )

  const countryFilterOptions: SelectOption[] = useMemo(
    () => [
      { value: 'all', label: 'All countries' },
      ...COUNTRIES.map((c) => ({
        value: c.id,
        label: c.name,
        hint: c.region,
        icon: <img src={`/assets/${c.flag}.svg`} alt="" className="h-3 w-4 rounded-[2px] border border-border/60 object-cover" />,
      })),
    ],
    [],
  )

  const styleFilterOptions: SelectOption[] = useMemo(
    () => [
      { value: 'all', label: 'All styles' },
      ...categories.map((cat) => ({ value: cat, label: cat })),
    ],
    [categories],
  )

  const formCountryOptions = useMemo(() => countryFilterOptions.slice(1), [countryFilterOptions])
  const formStyleOptions = useMemo(() => styleFilterOptions.slice(1), [styleFilterOptions])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return trips.filter((t) => {
      const cId = t.country || 'tanzania'
      if (countryFilter !== 'all' && cId !== countryFilter) return false
      if (category !== 'all' && t.type !== category) return false
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (!q) return true
      const cName = countryInfo(cId).name
      return `${t.id} ${t.title} ${t.type} ${cName} ${(t.stops || []).join(' ')}`.toLowerCase().includes(q)
    })
  }, [trips, query, countryFilter, category, statusFilter])

  const hasFilters =
    Boolean(query) || countryFilter !== 'all' || category !== 'all' || statusFilter !== 'all'

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setCreateErr('')
    try {
      const priceNum = draft.fromPrice.trim() === '' ? null : Number(draft.fromPrice)
      if (priceNum !== null && (!Number.isInteger(priceNum) || priceNum < 0)) {
        throw new Error('Price must be a whole USD amount or left blank.')
      }
      const res = await fetch('/api/admin/packages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          country: draft.country,
          title: draft.title.trim(),
          category: draft.category,
          days: Number(draft.days),
          pic: draft.pic,
          fromPrice: priceNum,
          stops: draft.stops.split(',').map((s) => s.trim()).filter(Boolean),
          intro: draft.intro.trim(),
          status: 'published',
        }),
      })
      if (!res.ok) throw new Error('Could not create package. Verify title, days, and photo.')
      const { code } = await res.json()
      setCreating(false)
      setDraft({ ...draft, title: '', fromPrice: '', stops: '', intro: '' })
      onCreated(code)
    } catch (err) {
      setCreateErr(err instanceof Error ? err.message : 'Unable to create package.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Card>
        <CardHeader className="space-y-4 border-b">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1 md:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search packages..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SearchableSelect
                aria-label="Filter by country"
                value={countryFilter}
                onValueChange={setCountryFilter}
                options={countryFilterOptions}
                leadingIcon={<Globe className="size-3.5" />}
                searchPlaceholder="Search country..."
                className="w-[162px]"
              />

              <SearchableSelect
                aria-label="Filter by style"
                value={category}
                onValueChange={setCategory}
                options={styleFilterOptions}
                leadingIcon={<SlidersHorizontal className="size-3.5" />}
                searchPlaceholder="Search style..."
                className="w-[162px]"
              />

              <SearchableSelect
                aria-label="Filter by status"
                value={statusFilter}
                onValueChange={setStatusFilter}
                options={STATUS_OPTIONS}
                searchable={false}
                className="w-[136px]"
              />

              {hasFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setQuery('')
                    setCountryFilter('all')
                    setCategory('all')
                    setStatusFilter('all')
                  }}
                >
                  Reset
                </Button>
              )}

              <Button size="sm" className="studio-press" onClick={() => setCreating(true)}>
                <Plus className="size-4" />
                New package
              </Button>
            </div>
          </div>

          <div className="text-xs text-muted-foreground">
            <strong className="text-foreground tabular-nums">{filtered.length}</strong> of{' '}
            <strong className="text-foreground tabular-nums">{trips.length}</strong> packages
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium">No matching packages</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Package</TableHead>
                  <TableHead>Country</TableHead>
                  <TableHead>Style</TableHead>
                  <TableHead>Days</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-6 text-right" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((trip) => {
                  const c = countryInfo(trip.country)
                  return (
                    <TableRow key={trip.id}>
                      <TableCell className="max-w-[340px] pl-6">
                        <div className="flex items-center gap-3">
                          <img
                            src={`/assets/${trip.pic}.webp`}
                            alt={trip.title}
                            className="size-11 shrink-0 rounded-md border object-cover"
                            loading="lazy"
                          />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onInspectTrip(trip)}
                              className="block max-w-full truncate text-left font-semibold hover:underline"
                            >
                              <span className="mr-1.5 font-mono text-xs font-normal text-muted-foreground">
                                {trip.id}
                              </span>
                              {trip.title}
                            </button>
                            <p className="truncate text-xs text-muted-foreground">
                              {trip.stops?.join(' · ') || `${trip.route.length} itinerary days`}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap">
                          <img src={`/assets/${c.flag}.svg`} alt="" className="h-3 w-4 rounded-[2px] border border-border/60 object-cover" />
                          {c.name}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{trip.type}</Badge>
                      </TableCell>
                      <TableCell className="tabular-nums">{trip.days}d</TableCell>
                      <TableCell className="tabular-nums font-medium">
                        {trip.fromPrice ? `$${trip.fromPrice.toLocaleString('en-US')}` : 'On request'}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={trip.status}
                          disabled={savingCode === trip.id}
                          onValueChange={(val) => onStatusChange(trip.id, val as PackageStatus)}
                        >
                          <SelectTrigger className="h-8 w-[112px] text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {(['published', 'draft', 'retired'] as const).map((st) => (
                              <SelectItem key={st} value={st}>
                                <span className="inline-flex items-center gap-2">
                                  <span className={`size-1.5 rounded-full ${STATUS_DOTS[st].dot}`} />
                                  {STATUS_DOTS[st].label}
                                </span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="pr-6 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button variant="ghost" size="sm" className="studio-press" onClick={() => onInspectTrip(trip)}>
                            Edit
                          </Button>
                          {trip.status === 'published' && (
                            <Button variant="ghost" size="icon" asChild className="size-8">
                              <a href={storefrontUrl(`/safaris/${trip.id.toLowerCase()}`)} target="_blank" rel="noopener noreferrer" aria-label={`Open ${trip.id}`}>
                                <ExternalLink className="size-3.5" />
                              </a>
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create New Package Sheet */}
      <Sheet open={creating} onOpenChange={(o) => !busy && setCreating(o)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>New Package</SheetTitle>
            <SheetDescription>Creates a live package you can edit right away.</SheetDescription>
          </SheetHeader>
          <form className="space-y-4 px-5 pb-6 text-sm" onSubmit={handleCreate}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <span className="block text-sm">Country</span>
                <SearchableSelect
                  aria-label="Country"
                  value={draft.country}
                  onValueChange={(country) => setDraft({ ...draft, country })}
                  options={formCountryOptions}
                  searchPlaceholder="Search country..."
                />
              </div>
              <div className="space-y-1">
                <span className="block text-sm">Style</span>
                <SearchableSelect
                  aria-label="Style"
                  value={draft.category}
                  onValueChange={(category) => setDraft({ ...draft, category })}
                  options={formStyleOptions}
                  searchPlaceholder="Search or type style..."
                  allowCustom
                />
              </div>
            </div>
            <label className="block">Title
              <Input className="mt-1" required minLength={3} maxLength={140} placeholder="e.g. 6-Day Serengeti Highlights"
                value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">Days
                <Input className="mt-1" type="number" min={1} max={21} required value={draft.days}
                  onChange={(e) => setDraft({ ...draft, days: Number(e.target.value) })} />
              </label>
              <label className="block">From price (USD)
                <Input className="mt-1" inputMode="numeric" placeholder="Optional" value={draft.fromPrice}
                  onChange={(e) => setDraft({ ...draft, fromPrice: e.target.value })} />
              </label>
            </div>
            <label className="block">Stops <span className="text-xs text-muted-foreground">(comma-separated)</span>
              <Input className="mt-1" placeholder="Arusha, Tarangire, Serengeti" value={draft.stops}
                onChange={(e) => setDraft({ ...draft, stops: e.target.value })} />
            </label>
            <PhotoPicker photos={photos} pic={draft.pic} label="Cover photo" change={(pic) => setDraft({ ...draft, pic })} />
            <label className="block">Intro
              <textarea required rows={3} maxLength={2500} className={fieldClass}
                placeholder="Short trip overview..."
                value={draft.intro} onChange={(e) => setDraft({ ...draft, intro: e.target.value })} />
            </label>
            {createErr && <p className="text-xs text-destructive">{createErr}</p>}
            <div className="sticky bottom-0 flex items-center gap-3 border-t bg-background py-3">
              <Button className="studio-press" disabled={busy || !draft.pic}>
                {busy ? 'Creating…' : 'Create package'}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </>
  )
}
