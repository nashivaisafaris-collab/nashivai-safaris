'use client'

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { PACKAGE_STYLES } from '@/data/studioData'
import { fieldClass, lines, useAdminSave } from '@/lib/adminApi'
import type { Trip } from '@/types/admin'
import { PhotoPicker } from './PhotoPicker'

const listFields = [
  ['highlights', 'Highlights'],
  ['includes', 'Included'],
  ['excludes', 'Not included'],
  ['notes', 'Notes'],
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
  const styleOptions = useMemo(
    () =>
      Array.from(new Set([...PACKAGE_STYLES, value.type].filter(Boolean)))
        .sort()
        .map((s) => ({ value: s, label: s })),
    [value.type],
  )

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
          <Input className="mt-1" required minLength={3} maxLength={140} value={value.title} onChange={(e) => set({ title: e.target.value })} />
        </label>
        <div className="space-y-1">
          <span className="block text-sm">Style</span>
          <SearchableSelect
            aria-label="Style"
            value={value.type}
            onValueChange={(type) => set({ type })}
            options={styleOptions}
            searchPlaceholder="Search or type..."
            allowCustom
          />
        </div>
      </div>
      <PhotoPicker photos={photos} pic={value.pic} label="Cover photo" change={(pic) => set({ pic })} />
      <label className="block">Intro
        <textarea className={fieldClass} rows={3} maxLength={2500} value={value.intro} onChange={(e) => set({ intro: e.target.value })} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">From price (USD)
          <Input className="mt-1" inputMode="numeric" placeholder="Optional" value={value.price} onChange={(e) => set({ price: e.target.value })} />
          {!priceOk && <span className="text-xs text-destructive">Whole dollars only.</span>}
        </label>
        <label className="block">Best time
          <textarea className={fieldClass} rows={2} maxLength={1000} value={value.bestTime} onChange={(e) => set({ bestTime: e.target.value })} />
        </label>
      </div>
      <label className="block">Rate notes
        <textarea className={fieldClass} rows={2} maxLength={1000} value={value.rateIntro} onChange={(e) => set({ rateIntro: e.target.value })} />
      </label>
      {listFields.map(([key, label]) => (
        <label key={key} className="block">{label} <span className="text-xs text-muted-foreground">(one per line)</span>
          <textarea className={fieldClass} rows={3} value={value[key]} onChange={(e) => set({ [key]: e.target.value })} />
        </label>
      ))}
      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t bg-background py-3">
        <Button className="studio-press" disabled={busy || !priceOk || !value.pic}>
          {busy ? 'Saving…' : 'Save'}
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
            Reset
          </Button>
        )}
        <span role="status" className="text-xs text-muted-foreground">{message}</span>
      </div>
    </form>
  )
}
