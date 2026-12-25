'use client'

import { useMemo, useState } from 'react'
import { Eye, EyeSlash, FloppyDisk, PencilSimple, Plus, Star, Trash, X } from '@phosphor-icons/react'
import type { Review } from '@/lib/types'
import { CustomSelect, type SelectOption } from '../CustomSelect'
import { useToast } from '../ToastProvider'
import { StudioUnsavedBadge } from './StudioUnsavedBar'

const RATING_OPTIONS: SelectOption[] = [5, 4, 3, 2, 1].map((n) => ({
  value: String(n),
  label: `${n} ${n === 1 ? 'Star' : 'Stars'}`,
}))

const SOURCE_OPTIONS: SelectOption[] = ['Direct', 'TripAdvisor', 'Google', 'SafariBookings'].map(
  (s) => ({ value: s, label: s }),
)

interface StudioReviewsProps {
  reviews: Review[]
  onCreated: (rev: Review) => void
  onUpdated: (rev: Review) => void
  onDeleted: (id: string) => void
}

const INPUT_CLASS =
  'h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 px-3 text-[13px] text-[#262421] placeholder-[#867E74] outline-none transition-colors duration-150 focus:border-[#B87352] focus:bg-[#FCFBF8]'

export function StudioReviews({
  reviews,
  onCreated,
  onUpdated,
  onDeleted,
}: StudioReviewsProps) {
  const { toast } = useToast()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'published' | 'hidden'>('all')
  const [guestName, setGuestName] = useState('')
  const [country, setCountry] = useState('')
  const [tripTitle, setTripTitle] = useState('')
  const [travelDate, setTravelDate] = useState('')
  const [rating, setRating] = useState(5)
  const [source, setSource] = useState('Direct')
  const [quote, setQuote] = useState('')
  const [published, setPublished] = useState(true)
  const [saving, setSaving] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const editingReview = useMemo(
    () => (editingId ? reviews.find((r) => r.id === editingId) || null : null),
    [editingId, reviews],
  )

  const isDirty = useMemo(() => {
    if (editingReview) {
      return (
        guestName !== editingReview.guestName ||
        country !== (editingReview.country || '') ||
        tripTitle !== (editingReview.tripTitle || '') ||
        travelDate !== (editingReview.travelDate || '') ||
        rating !== editingReview.rating ||
        source !== (editingReview.source || 'Direct') ||
        quote !== editingReview.quote ||
        published !== editingReview.published
      )
    }
    return Boolean(
      guestName.trim() || country.trim() || tripTitle.trim() || travelDate.trim() || quote.trim(),
    )
  }, [editingReview, guestName, country, tripTitle, travelDate, rating, source, quote, published])

  const filteredReviews = useMemo(() => {
    if (filter === 'published') return reviews.filter((r) => r.published)
    if (filter === 'hidden') return reviews.filter((r) => !r.published)
    return reviews
  }, [reviews, filter])

  const resetForm = () => {
    setEditingId(null)
    setGuestName('')
    setCountry('')
    setTripTitle('')
    setTravelDate('')
    setRating(5)
    setSource('Direct')
    setQuote('')
    setPublished(true)
  }

  const startEdit = (rev: Review) => {
    setEditingId(rev.id)
    setGuestName(rev.guestName)
    setCountry(rev.country || '')
    setTripTitle(rev.tripTitle || '')
    setTravelDate(rev.travelDate || '')
    setRating(rev.rating)
    setSource(rev.source || 'Direct')
    setQuote(rev.quote)
    setPublished(rev.published)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (guestName.trim().length < 2 || quote.trim().length < 10) {
      toast({ title: 'Enter guest name and quote (10+ characters)', tone: 'warning' })
      return
    }
    setSaving(true)
    const payload = {
      guestName: guestName.trim(),
      country: country.trim(),
      tripTitle: tripTitle.trim(),
      travelDate: travelDate.trim(),
      rating,
      source,
      quote: quote.trim(),
      published,
    }

    try {
      if (editingId) {
        const res = await fetch(`/api/studio/reviews/${editingId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        if (!res.ok) throw new Error('Failed')
        const updated = (await res.json()) as Review
        onUpdated(updated)
        resetForm()
        toast({ title: 'Review changes saved', tone: 'success' })
      } else {
        const res = await fetch('/api/studio/reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        if (!res.ok) throw new Error('Failed')
        const created = (await res.json()) as Review
        onCreated(created)
        resetForm()
        toast({ title: 'Guest review published', tone: 'success' })
      }
    } catch {
      toast({ title: 'Could not save guest review', tone: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const togglePublished = async (rev: Review) => {
    try {
      const res = await fetch(`/api/studio/reviews/${rev.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ published: !rev.published }),
      })
      if (!res.ok) throw new Error('Failed')
      const updated = (await res.json()) as Review
      onUpdated(updated)
      if (editingId === rev.id) setPublished(updated.published)
      toast({
        title: updated.published ? 'Visible on public site' : 'Hidden from public site',
        tone: 'info',
      })
    } catch {
      toast({ title: 'Could not update visibility', tone: 'error' })
    }
  }

  const removeReview = async (id: string) => {
    try {
      const res = await fetch(`/api/studio/reviews/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed')
      onDeleted(id)
      setConfirmId(null)
      if (editingId === id) resetForm()
      toast({ title: 'Review deleted', tone: 'info' })
    } catch {
      toast({ title: 'Could not delete review', tone: 'error' })
    }
  }

  const publishedCount = reviews.filter((r) => r.published).length
  const hiddenCount = reviews.length - publishedCount

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Create / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="min-w-0 space-y-4 self-start rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-6 lg:sticky lg:top-20 lg:col-span-5"
      >
        <div className="flex items-start justify-between gap-2 border-b border-[rgba(43,41,38,0.1)] pb-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-editorial text-[26px] font-light leading-tight text-[#262421]">
                {editingId ? 'Edit Guest Review' : 'Add Guest Review'}
              </h2>
              <StudioUnsavedBadge dirty={isDirty} />
            </div>
            <p className="mt-0.5 text-[12.5px] font-light text-[#5E5850]">
              {editingId
                ? 'Update details and save directly to the live storefront.'
                : 'Publish verified guest reflections to the homepage and journal.'}
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              aria-label="Cancel editing review"
              className="tactile flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.14)] text-[#5E5850] hover:bg-[#EAE4DA]"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#262421]">Guest Name</label>
            <input
              type="text"
              required
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Nora & Liam"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#262421]">Country</label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="Canada"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#262421]">Safari Taken</label>
            <input
              type="text"
              value={tripTitle}
              onChange={(e) => setTripTitle(e.target.value)}
              placeholder="7 Days Serengeti"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#262421]">Travel Date</label>
            <input
              type="text"
              value={travelDate}
              onChange={(e) => setTravelDate(e.target.value)}
              placeholder="October 2026"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#262421]">Rating</label>
            <CustomSelect
              size="md"
              ariaLabel="Review rating"
              value={String(rating)}
              options={RATING_OPTIONS}
              onChange={(val) => setRating(Number(val))}
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[#262421]">Source</label>
            <CustomSelect
              size="md"
              ariaLabel="Review source"
              value={source}
              options={SOURCE_OPTIONS}
              onChange={setSource}
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-medium text-[#262421]">Guest Quote</label>
          <textarea
            rows={4}
            required
            value={quote}
            onChange={(e) => setQuote(e.target.value)}
            placeholder="Write the verified guest reflection..."
            className="w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 p-3 text-[13px] font-light text-[#262421] placeholder-[#867E74] outline-none transition-colors duration-150 focus:border-[#B87352] focus:bg-[#FCFBF8]"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 text-[12.5px] font-light text-[#5E5850]">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
            className="h-4 w-4 rounded-[2px] border-[rgba(43,41,38,0.3)] accent-[#B87352]"
          />
          <span>Published on public storefront</span>
        </label>

        {(isDirty || !editingId) && (
          <div className="flex items-center justify-end gap-2 pt-1">
            {(editingId || isDirty) && (
              <button
                type="button"
                onClick={() => {
                  resetForm()
                  toast({ title: 'Review draft cleared', tone: 'info' })
                }}
                className="tactile rounded-[4px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-4 py-2 text-[13px] font-medium text-[#46403A] hover:text-[#1F1D1A]"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={saving || !isDirty}
              className="tactile inline-flex items-center justify-center gap-1.5 rounded-[4px] bg-[#B87352] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#9F5F41] disabled:opacity-50"
            >
              {editingId ? <FloppyDisk size={15} /> : <Plus size={15} />}
              {saving ? 'Saving...' : editingId ? 'Save live' : 'Publish review'}
            </button>
          </div>
        )}
      </form>

      {/* Existing Reviews List */}
      <div className="min-w-0 space-y-3.5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All', count: reviews.length },
                { id: 'published', label: 'Published', count: publishedCount },
                { id: 'hidden', label: 'Hidden', count: hiddenCount },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`tactile inline-flex items-center gap-1.5 rounded-[3px] border px-3 py-1.5 text-[12.5px] ${
                    active
                      ? 'border-[#1D1C19] bg-[#1D1C19] text-[#FCFBF8]'
                      : 'border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="tabular-nums text-[11px] opacity-75">{tab.count}</span>
                </button>
              )
            })}
          </div>
          <span className="tabular-nums text-[12px] font-light text-[#867E74]">
            {filteredReviews.length} shown
          </span>
        </div>

        {filteredReviews.length === 0 ? (
          <div className="rounded-[4px] border border-dashed border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-6 py-12 text-center text-[13.5px] font-light text-[#867E74]">
            No reviews in this filter.
          </div>
        ) : (
          filteredReviews.map((rev) => {
            const isEditing = editingId === rev.id
            return (
              <div
                key={rev.id}
                className={`rounded-[4px] border bg-[#FCFBF8] p-5 transition-colors duration-150 ${
                  isEditing
                    ? 'border-[#B87352] bg-[#FCFBF8]'
                    : 'border-[rgba(43,41,38,0.12)]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-[#262421]">{rev.guestName}</span>
                    {rev.country && (
                      <span className="text-[12.5px] font-light text-[#867E74]">
                        · {rev.country}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-0.5 text-[#B87352]">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} size={12} weight="fill" />
                      ))}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEdit(rev)}
                      className={`tactile inline-flex items-center gap-1 rounded-[3px] border px-2.5 py-1 text-[11.5px] ${
                        isEditing
                          ? 'border-[#B87352] bg-[#B87352]/12 text-[#8C4E31]'
                          : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] text-[#262421] hover:border-[#B87352]'
                      }`}
                    >
                      <PencilSimple size={12} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => togglePublished(rev)}
                      className={`tactile inline-flex items-center gap-1 rounded-[3px] border px-2.5 py-1 text-[11.5px] ${
                        rev.published
                          ? 'border-[#6B7A5E]/40 bg-[#6B7A5E]/12 text-[#4B5841]'
                          : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] text-[#867E74]'
                      }`}
                    >
                      {rev.published ? <Eye size={13} /> : <EyeSlash size={13} />}
                      {rev.published ? 'Published' : 'Hidden'}
                    </button>

                    {confirmId === rev.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => removeReview(rev.id)}
                          className="tactile rounded-[3px] bg-[#B84A39] px-2.5 py-1 text-[11.5px] text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(null)}
                          className="tactile rounded-[3px] px-2 py-1 text-[11.5px] text-[#5E5850]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmId(rev.id)}
                        aria-label={`Delete review by ${rev.guestName}`}
                        className="tactile rounded-[3px] border border-[rgba(43,41,38,0.14)] p-1.5 text-[#867E74] hover:border-[#B84A39]/40 hover:text-[#B84A39]"
                      >
                        <Trash size={13} />
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-3 font-editorial text-[20px] font-light italic leading-snug text-[#262421]">
                  &ldquo;{rev.quote}&rdquo;
                </p>
                <div className="mt-2.5 text-[12px] font-light text-[#867E74]">
                  {rev.tripTitle} {rev.travelDate ? `· ${rev.travelDate}` : ''} · {rev.source}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
