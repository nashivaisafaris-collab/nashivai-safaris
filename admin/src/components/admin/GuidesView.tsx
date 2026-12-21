'use client'

import { storefrontUrl } from '@/lib/adminApi'
import { useMemo, useState } from 'react'
import { Plus, Search, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SearchableSelect, type SelectOption } from '@/components/ui/searchable-select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { COUNTRIES } from '@/data/studioData'
import { validPoint } from '@/lib/africaMap'
import type { AdminApiPayload, Guide, GuideMonth, JourneyNote, Trip } from '@/types/admin'
import { DirectoryView } from './DirectoryView'
import { LocationPicker } from './LocationPicker'
import { PhotoPicker } from './PhotoPicker'

const field = 'block mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs transition-[border-color,box-shadow] duration-150 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25'
type Photos = Record<string, string>

export const PhotoField = PhotoPicker

const SEASON_OPTIONS: SelectOption[] = [
  { value: 'peak', label: 'Peak', icon: <span className="size-2 rounded-full bg-emerald-500" /> },
  { value: 'great', label: 'Great', icon: <span className="size-2 rounded-full bg-teal-500" /> },
  { value: 'good', label: 'Good', icon: <span className="size-2 rounded-full bg-amber-500" /> },
  { value: 'green', label: 'Green', icon: <span className="size-2 rounded-full bg-lime-600" /> },
]

const COUNTRY_OPTIONS: SelectOption[] = COUNTRIES.map((c) => ({
  value: c.id,
  label: c.name,
  hint: c.region,
  icon: <img src={`/assets/${c.flag}.svg`} alt="" className="h-3 w-4 rounded-[2px] border border-border/60 object-cover" />,
}))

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
      if (res.status === 409) throw Error(create ? 'Name already exists. Pick another.' : 'Updated elsewhere. Refresh and retry.')
      if (!res.ok) throw Error('Could not save. Check the fields.')
      setMessage('Saved.')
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
    ['area', 'Map label', 90], ['transfer', 'Transfer', 120],
    ['stay', 'Stay', 180], ['style', 'Style', 80],
  ] as const
  async function saveDayCopy() {
    const paragraphs = body.split(/\n+/).map((s) => s.trim()).filter(Boolean)
    if (!heading.trim() || !paragraphs.length) return setDayMsg('Add a heading and description.')
    setDayBusy(true); setDayMsg('')
    try {
      const res = await fetch(`/api/admin/itinerary/${trip.id}/${day}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: heading.trim(), paragraphs }),
      })
      if (!res.ok) throw Error('Could not save.')
      setDayMsg('Saved.')
      onSaved()
    } catch (error) {
      setDayMsg(error instanceof Error ? error.message : 'Connection failed.')
    } finally {
      setDayBusy(false)
    }
  }
  return <details className="mt-4 rounded-lg border p-3 text-foreground">
    <summary className="cursor-pointer font-semibold">Edit day</summary>
    <div className="mt-3 space-y-2 border-b pb-4">
      <label className="block">Heading
        <Input value={heading} maxLength={180} onChange={e => setHeading(e.target.value)} />
      </label>
      <label className="block">Description <span className="text-xs text-muted-foreground">(blank line = new paragraph)</span>
        <textarea className={field} rows={4} value={body} onChange={e => setBody(e.target.value)} />
      </label>
      <div className="flex items-center gap-3">
        <Button type="button" size="sm" variant="secondary" disabled={dayBusy} onClick={saveDayCopy}>
          {dayBusy ? 'Saving…' : 'Save text'}
        </Button>
        <span role="status" className="text-xs text-muted-foreground">{dayMsg}</span>
      </div>
    </div>
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      {fields.map(([key, name, max], i) => (i < 2 || day < trip.days) &&
        <label key={key}>{name}
          <Input value={value[key]} placeholder={key === 'stay' ? trip.dayMeta?.[day - 1]?.stay : ''}
            maxLength={max} onChange={e => setValue({...value, [key]: e.target.value})} />
        </label>)}
    </div>
    {day < trip.days && (
      <div className="mt-3">
        <PhotoPicker
          photos={photos}
          pic={value.pic}
          label="Day photo"
          emptyLabel="Use default photo"
          change={pic => setValue({...value, pic: pic || null})}
        />
      </div>
    )}
    <Button size="sm" className="mt-3" disabled={busy}
      onClick={() => save('journeys/' + trip.id + '/' + day, value)}>Save stay &amp; map</Button>
    <span role="status" className="ml-3 text-xs text-muted-foreground">{message}</span>
  </details>
}

function MonthFields({ months, change, trips }: {
  months: GuideMonth[], change: (value: GuideMonth[]) => void, trips: Trip[]
}) {
  const [month, setMonth] = useState(0)
  const row = months[month]
  const edit = (patch: Partial<GuideMonth>) => change(months.map((m, i) => i === month ? {...m, ...patch} : m))
  const monthOptions: SelectOption[] = useMemo(
    () =>
      months.map((m, i) => ({
        value: String(i),
        label: new Date(2026, i, 1).toLocaleString('en', { month: 'long' }),
        hint: m.tag,
      })),
    [months],
  )
  return <fieldset className="space-y-3 rounded-lg border p-4">
    <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Monthly guide</legend>
    <SearchableSelect
      aria-label="Month"
      value={String(month)}
      onValueChange={(v) => setMonth(Number(v))}
      options={monthOptions}
      searchPlaceholder="Search month..."
    />
    <div className="grid grid-cols-2 gap-3">
      <label className="block">Tag<Input className="mt-1" value={row.tag} maxLength={24} required onChange={e => edit({tag:e.target.value})} /></label>
      <div className="space-y-1">
        <span className="block text-sm">Season</span>
        <SearchableSelect
          aria-label="Season"
          value={row.tone}
          onValueChange={(tone) => edit({ tone })}
          options={SEASON_OPTIONS}
          searchable={false}
        />
      </div>
    </div>
    <label className="block">Short tip<textarea className={field} value={row.tip} required maxLength={240}
      onChange={e => edit({tip:e.target.value})} /></label>
    <label className="block">Heading<Input className="mt-1" required value={row.heading} maxLength={100} onChange={e => edit({heading:e.target.value})} /></label>
    <label className="block">Details<textarea className={field} value={row.description} required maxLength={300}
      onChange={e => edit({description:e.target.value})} /></label>
    <TripChoices trips={trips} value={row.routes} change={routes => edit({routes})} max={4} />
  </fieldset>
}

export function TripChoices({ trips, value, change, max = 80 }: {
  trips: Trip[], value: string[], change: (codes: string[]) => void, max?: number
}) {
  const [filter, setFilter] = useState('')
  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase()
    const list = q
      ? trips.filter((t) => `${t.id} ${t.title} ${t.type}`.toLowerCase().includes(q))
      : trips
    return [...list].sort((a, b) => Number(value.includes(b.id)) - Number(value.includes(a.id)))
  }, [trips, filter, value])

  return <fieldset className="space-y-2">
    <legend className="text-sm font-medium">Linked packages ({value.length})</legend>
    <div className="overflow-hidden rounded-lg border">
      <div className="flex items-center gap-2 border-b bg-muted/25 px-2.5 py-1.5">
        <Search className="size-3.5 shrink-0 text-muted-foreground" />
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search packages..."
          className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground outline-none"
        />
      </div>
      <div className="max-h-44 space-y-1 overflow-y-auto p-2">
        {visible.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">No matching packages</p>
        ) : (
          visible.map(t => (
            <label key={t.id} className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-xs hover:bg-muted/60">
              <input type="checkbox" checked={value.includes(t.id)} disabled={!value.includes(t.id) && value.length >= max}
                onChange={e => change(e.target.checked ? [...value, t.id] : value.filter(code => code !== t.id))} />
              <span className="font-mono text-[11px] text-muted-foreground">{t.id}</span>
              <span className="truncate">{t.title}</span>
            </label>
          ))
        )}
      </div>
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
    <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Map pin</legend>
    <p className="text-xs text-muted-foreground">Click the map to place this pin.</p>
    <LocationPicker points={places.filter(p => p.id !== draft.id)} value={draft} country={draft.country}
      onChange={change} />
    <div className="grid grid-cols-2 gap-3">
      <label>Latitude<Input className="mt-1" type="number" step="0.0001" min={-38} max={38} value={draft.lat ?? ''} required
        onChange={e => change({ lat: num(e.target.value), lng: draft.lng })} /></label>
      <label>Longitude<Input className="mt-1" type="number" step="0.0001" min={-26} max={60} value={draft.lng ?? ''} required
        onChange={e => change({ lat: draft.lat, lng: num(e.target.value) })} /></label>
    </div>
    {!ok && <p className="text-xs text-destructive">Click the map to set coordinates.</p>}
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
      <Button variant={mode === 'map' ? 'default' : 'outline'} className="studio-press" onClick={() => setMode('map')}>Map</Button>
      <Button variant={mode === 'countries' ? 'default' : 'outline'} className="studio-press" onClick={() => setMode('countries')}>Countries</Button>
      <Button className="studio-press ml-auto" onClick={() => {if (mode === 'countries') setMode('places'); setDraft(blank)}}>
        <Plus className="size-4" /> Add place
      </Button>
      {!draft && <span role="status" className="text-xs text-muted-foreground">{message}</span>}
    </div>
    {mode === 'map' ? <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        {places.length - missing}/{places.length} pinned. Click any pin to edit.{' '}
        <a className="underline hover:text-foreground" href={storefrontUrl('/map')} target="_blank" rel="noreferrer">Open live map</a>
      </p>
      <LocationPicker points={places} onPick={id => setDraft(places.find(g => g.id === id) || null)} className="h-[min(640px,70vh)]" />
    </div> :
    <DirectoryView key={String(profiles)} items={items} tripsMap={data.trips} onInspectTrip={onInspectTrip}
      placeholder="Search places..." onEdit={id => setDraft(items.find(g => g.id === id) || null)} />}
    <Sheet open={!!draft} onOpenChange={open => {if (!open && !busy) setDraft(null)}}>
      {draft && <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{draft.id ? 'Edit ' + draft.name : 'Add place'}</SheetTitle>
          <SheetDescription>Changes go live on save.</SheetDescription>
        </SheetHeader>
        <form className="space-y-4 px-5 pb-6 text-sm" onSubmit={e => {
          e.preventDefault()
          save(draft.id ? 'guides/' + draft.id : 'guides', draft, !draft.id)
        }}>
          <label className="block">Name<Input className="mt-1" required value={draft.name} maxLength={80}
            onChange={e => setDraft({...draft, name:e.target.value})} /></label>
          {!draft.months && (
            <div className="space-y-1">
              <span className="block text-sm">Country</span>
              <SearchableSelect
                aria-label="Country"
                value={draft.country}
                onValueChange={(country) => setDraft({ ...draft, country })}
                options={COUNTRY_OPTIONS}
                searchPlaceholder="Search country..."
              />
            </div>
          )}
          <label className="block">{draft.months ? 'Featured region' : 'Region'}
            <Input className="mt-1" value={draft.region} required maxLength={90} onChange={e => setDraft({...draft, region:e.target.value})} /></label>
          <PhotoPicker photos={data.photos} pic={draft.pic} change={pic => setDraft({...draft, pic})} />
          {!draft.months && <PointField draft={draft} places={places}
            change={({ lat, lng }) => setDraft({...draft, lat, lng})} />}
          <label className="block">Summary<textarea required className={field} rows={3} maxLength={550}
            value={draft.summary} onChange={e => setDraft({...draft, summary:e.target.value})} /></label>
          <label className="block">Notes<textarea required className={field} rows={4} maxLength={1200}
            value={draft.notes} onChange={e => setDraft({...draft, notes:e.target.value})} /></label>
          {draft.months ? <MonthFields months={draft.months} change={months => setDraft({...draft, months})}
            trips={trips.filter(t => (t.country || 'tanzania') === draft.id)} /> :
            <TripChoices trips={trips} value={draft.linkedTrips} change={linkedTrips => setDraft({...draft, linkedTrips})} />}
          <div className="sticky bottom-0 flex items-center gap-3 border-t bg-background py-3">
            <Button className="studio-press" disabled={!draft.pic || !pointOk || busy}>{busy ? 'Saving…' : 'Save'}</Button>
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
