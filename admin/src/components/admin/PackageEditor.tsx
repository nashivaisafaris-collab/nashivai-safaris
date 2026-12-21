'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { fieldClass, lines, useAdminSave } from '@/lib/adminApi'
import type { Trip } from '@/types/admin'
import { PhotoField } from './GuidesView'

const listFields = [
  ['highlights', 'Highlights', 20],
  ['includes', 'Included', 40],
  ['excludes', 'Not included', 40],
  ['notes', 'Important trip notes', 30],
] as const

function initial(trip: Trip) {
  return {
    title: trip.title,
    type: trip.type,
    pic: trip.pic,
    intro: trip.intro || '',
    price: trip.fromPrice ? String(trip.fromPrice) : '',
    bestTime: trip.bestTime || '',
    rateIntro: trip.rateIntro || '',
    highlights: (trip.highlights || []).join('\n'),
    includes: (trip.includes || []).join('\n'),
    excludes: (trip.excludes || []).join('\n'),
    notes: (trip.notes || []).join('\n'),
  }
}

export function PackageEditor({ trip, photos, onSaved }: { trip: Trip; photos: Record<string, string>; onSaved: () => void }) {
  const [value, setValue] = useState(() => initial(trip))
  const { save, busy, message } = useAdminSave(onSaved)
  const revision = trip.contentRevision || 0
  const price = value.price.trim() === '' ? null : Number(value.price)
  const priceOk = price === null || (Number.isInteger(price) && price >= 0)
  const set = (patch: Partial<typeof value>) => setValue({ ...value, ...patch })

  return (
    <form
      className="space-y-4 text-sm"
      onSubmit={(e) => {
        e.preventDefault()
        const para = (s: string) => s.replace(/\s*\n\s*/g, ' ').trim()
        save('package-content/' + trip.id, {
          revision,
          title: para(value.title),
          type: para(value.type),
          pic: value.pic,
          intro: para(value.intro),
          fromPrice: price,
          bestTime: para(value.bestTime),
          rateIntro: para(value.rateIntro),
          highlights: lines(value.highlights),
          includes: lines(value.includes),
          excludes: lines(value.excludes),
          notes: lines(value.notes),
        })
      }}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block sm:col-span-2">Title
          <Input required minLength={3} maxLength={140} value={value.title} onChange={(e) => set({ title: e.target.value })} />
        </label>
        <label className="block">Travel style
          <Input required minLength={2} maxLength={60} value={value.type} onChange={(e) => set({ type: e.target.value })} />
        </label>
      </div>
      <PhotoField photos={photos} pic={value.pic} change={(pic) => set({ pic })} />
      <label className="block">Introduction
        <textarea className={fieldClass} rows={3} maxLength={2500} value={value.intro} onChange={(e) => set({ intro: e.target.value })} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">From price (USD per person)
          <Input inputMode="numeric" placeholder="On request" value={value.price} onChange={(e) => set({ price: e.target.value })} />
          {!priceOk && <span className="text-xs text-destructive">Whole dollars only, or leave blank.</span>}
        </label>
        <label className="block">Best time to go
          <textarea className={fieldClass} rows={2} maxLength={1000} value={value.bestTime} onChange={(e) => set({ bestTime: e.target.value })} />
        </label>
      </div>
      <label className="block">Rate notes
        <textarea className={fieldClass} rows={2} maxLength={1000} value={value.rateIntro} onChange={(e) => set({ rateIntro: e.target.value })} />
      </label>
      {listFields.map(([key, label, max]) => (
        <label key={key} className="block">{label} <span className="text-xs text-muted-foreground">(one per line, up to {max})</span>
          <textarea className={fieldClass} rows={3} value={value[key]} onChange={(e) => set({ [key]: e.target.value })} />
        </label>
      ))}
      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t bg-background py-3">
        <Button className="studio-press" disabled={busy || !priceOk || !value.pic}>
          {busy ? 'Saving…' : 'Save package'}
        </Button>
        {revision > 0 && (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => {
              if (confirm('Revert saved edits for ' + trip.id + ' back to default copy?')) {
                save('package-content/' + trip.id, { revision, reset: true })
              }
            }}
          >
            Reset edits
          </Button>
        )}
        <span role="status" className="text-xs text-muted-foreground">{message}</span>
      </div>
    </form>
  )
}
