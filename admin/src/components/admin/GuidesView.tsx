'use client'

import { photoUrl, storefrontUrl } from '@/lib/adminApi'
import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { COUNTRIES } from '@/data/studioData'
import { validPoint } from '@/lib/africaMap'
import type { AdminApiPayload, Guide, GuideMonth, JourneyNote, Trip } from '@/types/admin'
import { DirectoryView } from './DirectoryView'
import { LocationPicker } from './LocationPicker'

const field = 'block mt-1 w-full rounded-md border bg-background p-2 text-sm text-foreground'
type Photos = Record<string, string>

export function PhotoField({ photos, pic, change }: {photos: Photos, pic: number | null, change: (value: number) => void}) {
  return <div className="flex items-end gap-3">
    <label className="min-w-0 flex-1">Photograph
      <select className={field} value={pic ?? 0} onChange={e => change(Number(e.target.value))}>
        <option value={0}>{pic === null ? 'Use itinerary image' : 'Select a photo'}</option>
        {Object.entries(photos).map(([id, label]) => <option key={id} value={id}>P{id} · {label}</option>)}
      </select>
    </label>
    {!!pic && <img className="h-16 w-24 rounded-md object-cover" src={photoUrl(pic)} alt={photos[pic]} />}
  </div>
}

function useSave(onSaved: () => void) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function save(path: string, body: Guide | JourneyNote, create = false) {
    setBusy(true)
    setMessage('')
    try {
      const res = await fetch('/api/admin/' + path, {
        method: create ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.status === 409) throw Error(create ? 'This address is taken. Choose a distinct name.' : 'Another edit was saved. Refresh before editing again.')
      if (!res.ok) throw Error('Could not save. Check the fields, photograph and trip codes.')
      setMessage('Saved')
      onSaved()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to connect.')
    } finally {
      setBusy(false)
    }
  }
  return { save, busy, message }
}

export function JourneyEditor({ trip, day, photos, onSaved }: {
  trip: Trip, day: number, photos: Photos, onSaved: () => void
}) {
  const [value, setValue] = useState<JourneyNote>(trip.journey[day] ||
    { area: '', transfer: '', stay: '', style: '', pic: null })
  const [heading, setHeading] = useState(trip.route[day - 1]?.[0] || '')
  const [body, setBody] = useState((trip.route[day - 1]?.[1] || []).join('\n\n'))
  const [dayBusy, setDayBusy] = useState(false)
  const [dayMsg, setDayMsg] = useState('')
  const { save, busy, message } = useSave(onSaved)
  const fields = [
    ['area', 'Map label', 90], ['transfer', 'Travel time or transfer', 120],
    ['stay', 'Overnight stay', 180], ['style', 'Comfort level', 80],
  ] as const
  async function saveDayCopy() {
    const paragraphs = body.split(/\n+/).map((s) => s.trim()).filter(Boolean)
    if (!heading.trim() || !paragraphs.length) return setDayMsg('Heading and at least one paragraph are required.')
    setDayBusy(true); setDayMsg('')
    try {
      const res = await fetch(`/api/admin/itinerary/${trip.id}/${day}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: heading.trim(), paragraphs }),
      })
      if (!res.ok) throw Error('Could not save day text. Check length and formatting.')
      setDayMsg('Saved')
      onSaved()
    } catch (error) {
      setDayMsg(error instanceof Error ? error.message : 'Unable to connect.')
    } finally {
      setDayBusy(false)
    }
  }
  return <details className="mt-4 rounded-lg border p-3 text-foreground">
    <summary className="cursor-pointer font-semibold">Edit day text, map &amp; stay details</summary>
    <div className="mt-3 space-y-2 border-b pb-4">
      <label className="block">Day heading
        <Input value={heading} maxLength={180} onChange={e => setHeading(e.target.value)} />
      </label>
      <label className="block">Day description <span className="text-xs text-muted-foreground">(blank line starts a new paragraph)</span>
        <textarea className={field} rows={4} value={body} onChange={e => setBody(e.target.value)} />
      </label>
      <div className="flex items-center gap-3">
        <Button type="button" size="sm" variant="secondary" disabled={dayBusy} onClick={saveDayCopy}>
          {dayBusy ? 'Saving…' : 'Save day text'}
        </Button>
        <span role="status" className="text-xs">{dayMsg}</span>
      </div>
    </div>
    <p className="my-2 text-xs text-muted-foreground">Leave map/stay fields blank to use the itinerary defaults. Labels keep the same map position.</p>
    <div className="grid gap-3 sm:grid-cols-2">
      {fields.map(([key, name, max], i) => (i < 2 || day < trip.days) &&
        <label key={key}>{name}
          <Input value={value[key]} placeholder={key === 'stay' ? trip.dayMeta?.[day - 1]?.stay : ''}
            maxLength={max} onChange={e => setValue({...value, [key]: e.target.value})} />
        </label>)}
    </div>
    {day < trip.days && <PhotoField photos={photos} pic={value.pic} change={pic => setValue({...value, pic: pic || null})} />}
    <Button size="sm" className="mt-3" disabled={busy}
      onClick={() => save('journeys/' + trip.id + '/' + day, value)}>Save map &amp; stay</Button>
    <span role="status" className="ml-3 text-sm">{message}</span>
  </details>
}

function MonthFields({ months, change, trips }: {
  months: GuideMonth[], change: (value: GuideMonth[]) => void, trips: Trip[]
}) {
  const [month, setMonth] = useState(0)
  const row = months[month]
  const edit = (patch: Partial<GuideMonth>) => change(months.map((m, i) => i === month ? {...m, ...patch} : m))
  return <fieldset className="space-y-3 rounded-lg border p-4">
    <legend>Seasonal recommendations</legend>
    <select aria-label="Month" className={field} value={month} onChange={e => setMonth(Number(e.target.value))}>
      {months.map((_, i) => <option key={i} value={i}>
        {new Date(2026, i, 1).toLocaleString('en', {month: 'long'})}</option>)}
    </select>
    <div className="grid grid-cols-2 gap-3">
      <label>Calendar label<Input value={row.tag} maxLength={24} required onChange={e => edit({tag:e.target.value})} /></label>
      <label>Season<select className={field} value={row.tone} onChange={e => edit({tone:e.target.value})}>
        {['peak','great','good','green'].map(k => <option key={k}>{k}</option>)}</select></label>
    </div>
    <label className="block">Calendar note<textarea className={field} value={row.tip} required maxLength={240}
      onChange={e => edit({tip:e.target.value})} /></label>
    <label className="block">Wildlife heading<Input required value={row.heading} maxLength={100} onChange={e => edit({heading:e.target.value})} /></label>
    <label className="block">Description<textarea className={field} value={row.description} required maxLength={300}
      onChange={e => edit({description:e.target.value})} /></label>
    <TripChoices trips={trips} value={row.routes} change={routes => edit({routes})} max={4} />
  </fieldset>
}

export function TripChoices({ trips, value, change, max = 80 }: {
  trips: Trip[], value: string[], change: (codes: string[]) => void, max?: number
}) {
  return <fieldset><legend className="mb-2">Linked trips ({value.length})</legend>
    <div className="max-h-40 space-y-2 overflow-y-auto rounded-md border p-3">
      {trips.map(t => <label key={t.id} className="flex items-start gap-2 text-xs">
        <input type="checkbox" checked={value.includes(t.id)} disabled={!value.includes(t.id) && value.length >= max}
          onChange={e => change(e.target.checked ? [...value, t.id] : value.filter(code => code !== t.id))} />
        {t.id} · {t.title}
      </label>)}
    </div>
  </fieldset>
}

const blank: Guide = { id:'', name:'', country:'tanzania', region:'', summary:'', notes:'', pic:0, revision:0, linkedTrips:[] }

function PointField({ draft, places, change }: {
  draft: Guide, places: Guide[], change: (point: { lat?: number, lng?: number }) => void
}) {
  const ok = validPoint(draft.lat, draft.lng)
  const num = (v: string) => v.trim() === '' ? undefined : Number(v)
  return <fieldset className="space-y-2 rounded-lg border p-3">
    <legend className="px-1">Map point</legend>
    <p className="text-xs text-muted-foreground">Click the map where this place is. The point appears on the public safari map and opens this guide.</p>
    <LocationPicker points={places.filter(p => p.id !== draft.id)} value={draft} country={draft.country}
      onChange={change} />
    <div className="grid grid-cols-2 gap-3">
      <label>Latitude<Input type="number" step="0.0001" min={-38} max={38} value={draft.lat ?? ''} required
        onChange={e => change({ lat: num(e.target.value), lng: draft.lng })} /></label>
      <label>Longitude<Input type="number" step="0.0001" min={-26} max={60} value={draft.lng ?? ''} required
        onChange={e => change({ lat: draft.lat, lng: num(e.target.value) })} /></label>
    </div>
    {!ok && <p className="text-xs text-destructive">Place the point on the map before saving.</p>}
  </fieldset>
}

export function GuidesView({ data, onSaved, onInspectTrip }: {
  data: AdminApiPayload, onSaved: () => void, onInspectTrip: (trip: Trip) => void
}) {
  const [draft, setDraft] = useState<Guide | null>(null)
  const [mode, setMode] = useState<'places' | 'countries' | 'map'>('places')
  const profiles = mode === 'countries'
  const { save, busy, message } = useSave(() => { setDraft(null); onSaved() })
  const places = data.destinations.filter(g => !g.months)
  const items = data.destinations.filter(g => Boolean(g.months) === profiles)
    .map(g => ({...g, publicPath: (profiles ? '/' : '/destinations/') + g.id}))
  const trips = Object.values(data.trips)
  const missing = places.filter(p => !validPoint(p.lat, p.lng)).length
  const pointOk = !draft || Boolean(draft.months) || validPoint(draft.lat, draft.lng)
  return <>
    <div className="flex flex-wrap items-center gap-2">
      <Button variant={mode === 'places' ? 'default' : 'outline'} className="studio-press" onClick={() => setMode('places')}>Places ({places.length})</Button>
      <Button variant={mode === 'map' ? 'default' : 'outline'} className="studio-press" onClick={() => setMode('map')}>Africa Map</Button>
      <Button variant={mode === 'countries' ? 'default' : 'outline'} className="studio-press" onClick={() => setMode('countries')}>Countries &amp; Seasons</Button>
      <Button className="studio-press ml-auto" onClick={() => {if (mode === 'countries') setMode('places'); setDraft(blank)}}>
        <Plus className="size-4" /> Add destination
      </Button>
      {!draft && <span role="status" className="text-sm">{message}</span>}
    </div>
    {mode === 'map' ? <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        {places.length - missing} of {places.length} places are on the public <a className="underline" href={storefrontUrl('/map')} target="_blank" rel="noreferrer">safari map</a>.
        {missing > 0 && ` ${missing} need a point: open them from Places and click the map.`} Click a point to edit it.
      </p>
      <LocationPicker points={places} onPick={id => setDraft(places.find(g => g.id === id) || null)} className="h-[min(640px,70vh)]" />
    </div> :
    <DirectoryView key={String(profiles)} items={items} tripsMap={data.trips} onInspectTrip={onInspectTrip}
      placeholder="Search destinations" onEdit={id => setDraft(items.find(g => g.id === id) || null)} />}
    <Sheet open={!!draft} onOpenChange={open => {if (!open && !busy) setDraft(null)}}>
      {draft && <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{draft.id ? 'Edit ' + draft.name : 'Add destination'}</SheetTitle>
          <SheetDescription>Saving updates the public guide and planner on the next page load.</SheetDescription>
        </SheetHeader>
        <form className="space-y-4 px-5 pb-6 text-sm" onSubmit={e => {
          e.preventDefault()
          save(draft.id ? 'guides/' + draft.id : 'guides', draft, !draft.id)
        }}>
          <label className="block">Name<Input required value={draft.name} maxLength={80}
            onChange={e => setDraft({...draft, name:e.target.value})} /></label>
          {!draft.months && <label className="block">Country<select className={field} value={draft.country}
            onChange={e => setDraft({...draft, country:e.target.value})}>
            {COUNTRIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
          <label className="block">{draft.months ? 'Featured region' : 'Region'}
            <Input value={draft.region} required maxLength={90} onChange={e => setDraft({...draft, region:e.target.value})} /></label>
          <PhotoField photos={data.photos} pic={draft.pic} change={pic => setDraft({...draft, pic})} />
          {!draft.months && <PointField draft={draft} places={places}
            change={({ lat, lng }) => setDraft({...draft, lat, lng})} />}
          <label className="block">Introduction<textarea required className={field} rows={3} maxLength={550}
            value={draft.summary} onChange={e => setDraft({...draft, summary:e.target.value})} /></label>
          <label className="block">Planning notes<textarea required className={field} rows={4} maxLength={1200}
            value={draft.notes} onChange={e => setDraft({...draft, notes:e.target.value})} /></label>
          {draft.months ? <MonthFields months={draft.months} change={months => setDraft({...draft, months})}
            trips={trips.filter(t => (t.country || 'tanzania') === draft.id)} /> :
            <TripChoices trips={trips} value={draft.linkedTrips} change={linkedTrips => setDraft({...draft, linkedTrips})} />}
          <div className="sticky bottom-0 flex items-center gap-3 border-t bg-background py-3">
            <Button className="studio-press" disabled={!draft.pic || !pointOk || busy}>{busy ? 'Saving…' : 'Save destination'}</Button>
            {draft.id && !draft.months && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="ml-auto text-destructive hover:bg-destructive/10 hover:text-destructive"
                disabled={busy}
                onClick={async () => {
                  if (!confirm(`Delete ${draft.name} from destinations and the Africa map?`)) return
                  const res = await fetch('/api/admin/guides/' + encodeURIComponent(draft.id), { method: 'DELETE' })
                  if (res.ok) {
                    setDraft(null)
                    onSaved()
                  }
                }}
              >
                <Trash2 className="size-3.5" /> Delete
              </Button>
            )}
            <span role="status" className="text-xs text-muted-foreground">{message !== 'Saved' && message}</span>
          </div>
        </form>
      </SheetContent>}
    </Sheet>
  </>
}
