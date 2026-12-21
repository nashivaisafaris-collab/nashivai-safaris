'use client'

import { useState } from 'react'
import { ExternalLink, Plus, Star, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { fieldClass, storefrontUrl } from '@/lib/adminApi'
import type { ReviewRecord } from '@/types/admin'

interface ReviewsEditorProps {
  reviews: ReviewRecord[]
  onSaved: () => void
}

const BLANK_REVIEW = {
  id: '',
  guestName: '',
  country: '',
  rating: 5,
  tripTitle: '',
  travelDate: '',
  quote: '',
  source: 'Direct',
  published: true,
}

export function ReviewsEditor({ reviews, onSaved }: ReviewsEditorProps) {
  const [draft, setDraft] = useState<typeof BLANK_REVIEW | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function saveReview(e: React.FormEvent) {
    e.preventDefault()
    if (!draft) return
    setBusy(true)
    setError('')
    try {
      const isEdit = Boolean(draft.id)
      const res = await fetch(isEdit ? `/api/admin/reviews/${draft.id}` : '/api/admin/reviews', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guestName: draft.guestName,
          country: draft.country,
          rating: Number(draft.rating),
          tripTitle: draft.tripTitle,
          travelDate: draft.travelDate,
          quote: draft.quote,
          source: draft.source,
          published: draft.published,
        }),
      })
      if (!res.ok) throw new Error('Could not save review. Check guest name and quote (minimum 10 characters).')
      setDraft(null)
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save review.')
    } finally {
      setBusy(false)
    }
  }

  async function togglePublished(r: ReviewRecord) {
    setBusy(true)
    try {
      const res = await fetch(`/api/admin/reviews/${r.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...r, published: !r.published }),
      })
      if (res.ok) onSaved()
    } finally {
      setBusy(false)
    }
  }

  async function deleteReview(id: string) {
    if (!confirm('Delete this guest review permanently?')) return
    setBusy(true)
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setDraft(null)
        onSaved()
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Verified Guest Reviews ({reviews.length})</CardTitle>
            <CardDescription>
              Published reviews appear live on the storefront <code className="text-xs">/reviews</code> page.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="studio-press" asChild>
              <a href={storefrontUrl('/reviews')} target="_blank" rel="noreferrer">
                View live page <ExternalLink className="size-3.5" />
              </a>
            </Button>
            <Button size="sm" className="studio-press" onClick={() => { setError(''); setDraft(BLANK_REVIEW) }}>
              <Plus className="size-4" /> Add review
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {reviews.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12 text-center">
              <Star className="size-8 text-muted-foreground/40" />
              <h3 className="mt-3 text-sm font-semibold">No guest reviews added yet</h3>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Add verified traveller stories from direct guests or Tripadvisor to display them on /reviews.
              </p>
              <Button size="sm" variant="outline" className="studio-press mt-4" onClick={() => setDraft(BLANK_REVIEW)}>
                <Plus className="size-3.5" /> Add first guest review
              </Button>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {reviews.map((r) => (
                <div key={r.id} className="studio-card flex flex-col justify-between gap-3 rounded-lg border p-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm tracking-wider text-amber-600 dark:text-amber-400">
                        {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className="text-[10px]">{r.source}</Badge>
                        <Badge variant={r.published ? 'default' : 'secondary'} className="text-[10px]">
                          {r.published ? 'Live' : 'Hidden'}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-sm leading-relaxed text-foreground">“{r.quote}”</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t pt-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{r.guestName}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {[r.country, r.tripTitle, r.travelDate].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" disabled={busy} onClick={() => togglePublished(r)}>
                        {r.published ? 'Hide' : 'Publish'}
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs" onClick={() => { setError(''); setDraft({ ...r }) }}>
                        Edit
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Sheet open={Boolean(draft)} onOpenChange={(o) => !o && !busy && setDraft(null)}>
        {draft && (
          <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
            <SheetHeader>
              <SheetTitle>{draft.id ? 'Edit Guest Review' : 'Add Guest Review'}</SheetTitle>
              <SheetDescription>Published reviews appear immediately on /reviews.</SheetDescription>
            </SheetHeader>
            <form className="space-y-4 px-5 pb-6 text-sm" onSubmit={saveReview}>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">Guest name
                  <Input required minLength={2} maxLength={100} placeholder="e.g. Claire & Thomas M."
                    value={draft.guestName} onChange={(e) => setDraft({ ...draft, guestName: e.target.value })} />
                </label>
                <label className="block">Country / origin
                  <Input maxLength={80} placeholder="e.g. United Kingdom"
                    value={draft.country} onChange={(e) => setDraft({ ...draft, country: e.target.value })} />
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block">Rating
                  <select className={fieldClass} value={draft.rating}
                    onChange={(e) => setDraft({ ...draft, rating: Number(e.target.value) })}>
                    {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}
                  </select>
                </label>
                <label className="block">Source
                  <select className={fieldClass} value={draft.source}
                    onChange={(e) => setDraft({ ...draft, source: e.target.value })}>
                    <option value="Direct">Direct</option>
                    <option value="Tripadvisor">Tripadvisor</option>
                    <option value="Google">Google</option>
                    <option value="SafariBookings">SafariBookings</option>
                  </select>
                </label>
                <label className="block">Travel date
                  <Input maxLength={40} placeholder="e.g. Aug 2026"
                    value={draft.travelDate} onChange={(e) => setDraft({ ...draft, travelDate: e.target.value })} />
                </label>
              </div>
              <label className="block">Trip / route taken
                <Input maxLength={140} placeholder="e.g. 7-Day Great Migration Safari"
                  value={draft.tripTitle} onChange={(e) => setDraft({ ...draft, tripTitle: e.target.value })} />
              </label>
              <label className="block">Guest review quote
                <textarea required minLength={10} maxLength={1500} rows={5} className={fieldClass}
                  placeholder="Share the guest's experience in their own words..."
                  value={draft.quote} onChange={(e) => setDraft({ ...draft, quote: e.target.value })} />
              </label>
              <label className="flex items-center gap-2 text-xs font-medium">
                <input type="checkbox" checked={draft.published}
                  onChange={(e) => setDraft({ ...draft, published: e.target.checked })} />
                Publish live on /reviews immediately
              </label>
              {error && <p className="text-xs text-destructive">{error}</p>}
              <div className="sticky bottom-0 flex items-center gap-3 border-t bg-background py-3">
                <Button className="studio-press" disabled={busy}>
                  {busy ? 'Saving…' : 'Save review'}
                </Button>
                {draft.id && (
                  <Button type="button" variant="ghost" size="sm"
                    className="ml-auto text-destructive hover:bg-destructive/10 hover:text-destructive"
                    disabled={busy} onClick={() => deleteReview(draft.id)}>
                    <Trash2 className="size-3.5" /> Delete
                  </Button>
                )}
              </div>
            </form>
          </SheetContent>
        )}
      </Sheet>
    </div>
  )
}
