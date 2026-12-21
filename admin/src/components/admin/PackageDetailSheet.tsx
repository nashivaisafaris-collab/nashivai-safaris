'use client'

import { useState } from 'react'
import { CalendarDays, CheckCircle2, ExternalLink, MapPin, Plus, Sparkles, Trash2, XCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { countryInfo } from '@/data/studioData'
import { fieldClass, storefrontUrl } from '@/lib/adminApi'
import type { PackageStatus, Trip } from '@/types/admin'
import { JourneyEditor } from './GuidesView'
import { PackageEditor } from './PackageEditor'

interface PackageDetailSheetProps {
  trip: Trip | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onStatusChange: (code: string, status: PackageStatus) => Promise<void>
  savingCode: string | null
  photos: Record<string, string>
  onSaved: () => void
}

export function statusBadgeVariant(status: PackageStatus): 'default' | 'secondary' | 'outline' {
  if (status === 'published') return 'default'
  if (status === 'draft') return 'secondary'
  return 'outline'
}

export function PackageDetailSheet({
  trip,
  open,
  onOpenChange,
  onStatusChange,
  savingCode,
  photos,
  onSaved,
}: PackageDetailSheetProps) {
  const [addingDay, setAddingDay] = useState(false)
  const [newDayTitle, setNewDayTitle] = useState('')
  const [newDayBody, setNewDayBody] = useState('')
  const [dayBusy, setDayBusy] = useState(false)

  if (!trip) return null
  const c = countryInfo(trip.country)

  async function handleAddDay(e: React.FormEvent) {
    e.preventDefault()
    if (!trip) return
    const paragraphs = newDayBody.split(/\n+/).map((s) => s.trim()).filter(Boolean)
    if (!newDayTitle.trim() || !paragraphs.length) return
    setDayBusy(true)
    try {
      const res = await fetch(`/api/admin/itinerary/${trip.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newDayTitle.trim(), paragraphs }),
      })
      if (res.ok) {
        setAddingDay(false)
        setNewDayTitle('')
        setNewDayBody('')
        onSaved()
      }
    } finally {
      setDayBusy(false)
    }
  }

  async function handleDeleteDay(dayNum: number) {
    if (!trip || trip.route.length <= 1) return
    if (!confirm(`Remove Day ${dayNum} from ${trip.id}?`)) return
    setDayBusy(true)
    try {
      const res = await fetch(`/api/admin/itinerary/${trip.id}/${dayNum}`, { method: 'DELETE' })
      if (res.ok) onSaved()
    } finally {
      setDayBusy(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <SheetHeader className="border-b px-6 py-5 text-left">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="font-mono text-xs">{trip.id}</Badge>
            <Badge variant="outline" className="gap-1.5 text-xs">
              <img src={`/assets/${c.flag}.svg`} alt="" className="h-3 w-4 rounded-[2px] object-cover" />
              {c.name}
            </Badge>
            <Badge variant="secondary">{trip.type}</Badge>
            <Badge variant={statusBadgeVariant(trip.status)}>
              {trip.status === 'published' ? 'Live' : trip.status === 'draft' ? 'Hidden' : 'Retired'}
            </Badge>
          </div>
          <SheetTitle className="mt-1.5 text-lg leading-snug">{trip.title}</SheetTitle>
          <SheetDescription className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5" />
              {trip.days} {trip.days === 1 ? 'day' : 'days'}
            </span>
            {trip.fromPrice ? (
              <span className="font-semibold text-foreground tabular-nums">
                From ${trip.fromPrice.toLocaleString('en-US')} pp
              </span>
            ) : null}
            {trip.stops?.length ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" />
                {trip.stops.join(' · ')}
              </span>
            ) : null}
          </SheetDescription>
        </SheetHeader>

        <div className="flex items-center justify-between gap-3 border-b bg-muted/30 px-6 py-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Status</span>
            <Select
              value={trip.status}
              disabled={savingCode === trip.id}
              onValueChange={(val) => onStatusChange(trip.id, val as PackageStatus)}
            >
              <SelectTrigger className="h-8 w-28 bg-background text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="published">
                  <span className="inline-flex items-center gap-2"><span className="size-1.5 rounded-full bg-emerald-500" />Live</span>
                </SelectItem>
                <SelectItem value="draft">
                  <span className="inline-flex items-center gap-2"><span className="size-1.5 rounded-full bg-amber-500" />Hidden</span>
                </SelectItem>
                <SelectItem value="retired">
                  <span className="inline-flex items-center gap-2"><span className="size-1.5 rounded-full bg-muted-foreground/50" />Retired</span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          {trip.status === 'published' && (
            <Button variant="outline" size="sm" className="studio-press" asChild>
              <a href={storefrontUrl(`/safaris/${trip.id.toLowerCase()}`)} target="_blank" rel="noopener noreferrer">
                View page
                <ExternalLink className="size-3.5" />
              </a>
            </Button>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="space-y-5 p-6">
            <div className="overflow-hidden rounded-lg border bg-muted">
              <img src={`/assets/${trip.pic}.webp`} alt={trip.title} className="h-44 w-full object-cover" />
            </div>

            <Tabs defaultValue="edit">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="edit">Details</TabsTrigger>
                <TabsTrigger value="route">Days ({trip.route.length})</TabsTrigger>
                <TabsTrigger value="preview">Preview</TabsTrigger>
              </TabsList>

              <TabsContent value="edit" className="mt-4">
                <PackageEditor key={trip.id + ':' + (trip.contentRevision || 0)} trip={trip} photos={photos} onSaved={onSaved} />
              </TabsContent>

              <TabsContent value="route" className="mt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    Expand any day to edit text, stay, or photo.
                  </p>
                  <Button size="sm" variant="outline" className="studio-press" onClick={() => setAddingDay((v) => !v)}>
                    <Plus className="size-3.5" /> Add day
                  </Button>
                </div>

                {addingDay && (
                  <form onSubmit={handleAddDay} className="space-y-3 rounded-lg border bg-muted/25 p-4 text-sm">
                    <div className="font-semibold">Day {trip.route.length + 1}</div>
                    <label className="block">Heading
                      <Input className="mt-1" required maxLength={180} placeholder={`Day ${trip.route.length + 1}: ...`}
                        value={newDayTitle} onChange={(e) => setNewDayTitle(e.target.value)} />
                    </label>
                    <label className="block">Description
                      <textarea required rows={3} className={fieldClass} placeholder="Describe the day's route and camp..."
                        value={newDayBody} onChange={(e) => setNewDayBody(e.target.value)} />
                    </label>
                    <div className="flex gap-2">
                      <Button size="sm" disabled={dayBusy}>{dayBusy ? 'Adding…' : 'Add day'}</Button>
                      <Button size="sm" type="button" variant="ghost" onClick={() => setAddingDay(false)}>Cancel</Button>
                    </div>
                  </form>
                )}

                {trip.route.map(([heading, paragraphs], idx) => (
                  <div key={`${trip.id}-${idx}-${heading}`} className="rounded-lg border bg-card p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-mono text-[10px]">
                          Day {idx + 1}
                        </Badge>
                        <h4 className="text-sm font-semibold">{heading}</h4>
                      </div>
                      {trip.route.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7 text-muted-foreground hover:text-destructive"
                          disabled={dayBusy}
                          onClick={() => handleDeleteDay(idx + 1)}
                          aria-label={`Remove Day ${idx + 1}`}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      )}
                    </div>
                    <div className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
                      {paragraphs.map((p, pi) => <p key={pi}>{p}</p>)}
                    </div>
                    <JourneyEditor
                      key={`${trip.id}:${idx + 1}:${JSON.stringify(trip.journey[idx + 1] || '')}`}
                      trip={trip}
                      day={idx + 1}
                      photos={photos}
                      onSaved={onSaved}
                    />
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="preview" className="mt-4 space-y-4">
                {trip.intro && <p className="text-sm leading-relaxed text-muted-foreground">{trip.intro}</p>}

                {trip.highlights && trip.highlights.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <Sparkles className="size-3.5" /> Highlights
                    </h4>
                    <ul className="space-y-1.5 text-sm">
                      {trip.highlights.map((h, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {trip.rates?.rows?.length ? (
                  <>
                    <Separator />
                    <div className="overflow-hidden rounded-lg border">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-muted/60">
                          <tr>
                            {trip.rates.headers.map((h, i) => <th key={i} className="px-3 py-2 font-semibold">{h}</th>)}
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {trip.rates.rows.map((row, ri) => (
                            <tr key={ri}>
                              {row.map((cell, ci) => <td key={ci} className="px-3 py-2 tabular-nums">{cell}</td>)}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : null}

                {trip.includes?.length ? (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Included ({trip.includes.length})
                    </h4>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      {trip.includes.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {trip.excludes?.length ? (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Not included ({trip.excludes.length})
                    </h4>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      {trip.excludes.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <XCircle className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/70" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
