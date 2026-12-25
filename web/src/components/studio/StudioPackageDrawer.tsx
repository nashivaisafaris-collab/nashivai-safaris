'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, FloppyDisk, Plus, Trash, X } from '@phosphor-icons/react'
import { getCountryFlagSrc } from '@/lib/africanCountries'
import { SAFARI_ROUTES } from '@/lib/routeMaps'
import type { Destination, MediaAssetItem, PackageStatus, PicRef, Trip } from '@/lib/types'
import { CustomSelect, type SelectOption } from '../CustomSelect'
import { useToast } from '../ToastProvider'
import { liveSiteUrl, STUDIO_INPUT_CLASS, STUDIO_TEXTAREA_CLASS } from './studioHelpers'
import { type PhotoChoice, StudioPhotoPicker } from './StudioPhotoPicker'
import { StudioRouteMapEditor } from './StudioRouteMapEditor'
import { StudioUnsavedBadge } from './StudioUnsavedBar'

const STYLES: SelectOption[] = [
  'Camping Safari',
  'Mid-Range Lodge',
  'Luxury Lodge',
  'Great Migration',
  'Photography Safari',
  'Mountain Trek',
  'Day Experience',
].map((s) => ({ value: s, label: s }))

const PACKAGE_STATUS_OPTIONS: SelectOption[] = [
  { value: 'published', label: 'Published', dotClassName: 'bg-[#4B5841]' },
  { value: 'draft', label: 'Draft', dotClassName: 'bg-[#B87352]' },
  { value: 'retired', label: 'Retired', dotClassName: 'bg-[#867E74]' },
]

type DrawerTab = 'basics' | 'itinerary' | 'inclusions' | 'map'

interface StudioPackageDrawerProps {
  open: boolean
  editing: Trip | null
  countries: Destination[]
  parks: Destination[]
  photoChoices: PhotoChoice[]
  storefrontHref: string
  onClose: () => void
  onCreated: (trip: Trip) => void
  onUpdated: (trip: Trip) => void
  onDeleted: (code: string) => void
  onMediaCreated: (asset: MediaAssetItem) => void
}

function splitLines(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

export function StudioPackageDrawer({
  open,
  editing,
  countries,
  parks,
  photoChoices,
  storefrontHref,
  onClose,
  onCreated,
  onUpdated,
  onDeleted,
  onMediaCreated,
}: StudioPackageDrawerProps) {
  const { toast } = useToast()
  const [tab, setTab] = useState<DrawerTab>('basics')
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const countryOptions = useMemo<SelectOption[]>(
    () =>
      countries.map((c) => ({
        value: c.id,
        label: c.name,
        flagSrc: getCountryFlagSrc(c.id, c.flag),
      })),
    [countries],
  )

  const [code, setCode] = useState('')
  const [title, setTitle] = useState('')
  const [country, setCountry] = useState('')
  const [daysText, setDaysText] = useState('')
  const [fromPrice, setFromPrice] = useState('')
  const [style, setStyle] = useState('')
  const [status, setStatus] = useState<PackageStatus>('published')
  const [bestTime, setBestTime] = useState('')
  const [pic, setPic] = useState<PicRef>('')
  const [intro, setIntro] = useState('')
  const [stopsText, setStopsText] = useState('')
  const [highlightsText, setHighlightsText] = useState('')
  const [routeDays, setRouteDays] = useState<{ title: string; details: string }[]>([])
  const [includesText, setIncludesText] = useState('')
  const [excludesText, setExcludesText] = useState('')
  const [notesText, setNotesText] = useState('')
  const [rateIntro, setRateIntro] = useState('')
  const [routeArea, setRouteArea] = useState('auto')
  const [routeStart, setRouteStart] = useState('')
  const [routePoints, setRoutePoints] = useState<string[]>([])
  const initialSnapRef = useRef('')

  const currentSnap = useMemo(
    () =>
      JSON.stringify({
        code,
        title,
        country,
        daysText,
        fromPrice,
        style,
        status,
        bestTime,
        pic,
        intro,
        stopsText,
        highlightsText,
        routeDays,
        includesText,
        excludesText,
        notesText,
        rateIntro,
        routeArea,
        routeStart,
        routePoints,
      }),
    [
      code,
      title,
      country,
      daysText,
      fromPrice,
      style,
      status,
      bestTime,
      pic,
      intro,
      stopsText,
      highlightsText,
      routeDays,
      includesText,
      excludesText,
      notesText,
      rateIntro,
      routeArea,
      routeStart,
      routePoints,
    ],
  )

  const isDirty = open && initialSnapRef.current !== '' && currentSnap !== initialSnapRef.current

  useEffect(() => {
    if (!open) return
    setTab('basics')
    setConfirmDelete(false)
    if (editing) {
      setCode(editing.id)
      setTitle(editing.title)
      setCountry(editing.country)
      setDaysText(String(editing.days))
      setFromPrice(editing.fromPrice !== null ? String(editing.fromPrice) : '')
      setStyle(editing.style)
      setStatus(editing.status)
      setBestTime(editing.bestTime || '')
      setPic(editing.pic)
      setIntro(editing.intro || '')
      setStopsText(editing.stops.join(', '))
      setHighlightsText(editing.highlights.join('\n'))
      setRouteDays(
        editing.route.map(([dayTitle, bullets]) => ({
          title: dayTitle,
          details: bullets.join('\n'),
        })),
      )
      setIncludesText(editing.includes.join('\n'))
      setExcludesText(editing.excludes.join('\n'))
      setNotesText(editing.notes.join('\n'))
      setRateIntro(editing.rateIntro || '')
      const fallbackRoute = SAFARI_ROUTES[editing.id.toUpperCase()]
      const nextArea = editing.routeMap?.area || 'auto'
      const nextStart = editing.routeMap?.start ?? fallbackRoute?.[2] ?? ''
      const nextPoints = editing.routeMap?.points?.length
        ? [...editing.routeMap.points]
        : fallbackRoute?.[1]
          ? fallbackRoute[1].trim().split(/\s+/).filter(Boolean)
          : [...editing.stops]
      setRouteArea(nextArea)
      setRouteStart(nextStart)
      setRoutePoints(nextPoints)
      initialSnapRef.current = JSON.stringify({
        code: editing.id,
        title: editing.title,
        country: editing.country,
        daysText: String(editing.days),
        fromPrice: editing.fromPrice !== null ? String(editing.fromPrice) : '',
        style: editing.style,
        status: editing.status,
        bestTime: editing.bestTime || '',
        pic: editing.pic,
        intro: editing.intro || '',
        stopsText: editing.stops.join(', '),
        highlightsText: editing.highlights.join('\n'),
        routeDays: editing.route.map(([dayTitle, bullets]) => ({
          title: dayTitle,
          details: bullets.join('\n'),
        })),
        includesText: editing.includes.join('\n'),
        excludesText: editing.excludes.join('\n'),
        notesText: editing.notes.join('\n'),
        rateIntro: editing.rateIntro || '',
        routeArea: nextArea,
        routeStart: nextStart,
        routePoints: nextPoints,
      })
    } else {
      setCode('')
      setTitle('')
      setCountry('')
      setDaysText('')
      setFromPrice('')
      setStyle('')
      setStatus('published')
      setBestTime('')
      setPic('')
      setIntro('')
      setStopsText('')
      setHighlightsText('')
      setRouteDays([])
      setIncludesText('')
      setExcludesText('')
      setNotesText('')
      setRateIntro('')
      setRouteArea('auto')
      setRouteStart('')
      setRoutePoints([])
      initialSnapRef.current = JSON.stringify({
        code: '',
        title: '',
        country: '',
        daysText: '',
        fromPrice: '',
        style: '',
        status: 'published',
        bestTime: '',
        pic: '',
        intro: '',
        stopsText: '',
        highlightsText: '',
        routeDays: [],
        includesText: '',
        excludesText: '',
        notesText: '',
        rateIntro: '',
        routeArea: 'auto',
        routeStart: '',
        routePoints: [],
      })
    }
  }, [open, editing])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (title.trim().length < 3) {
      setTab('basics')
      toast({ title: 'Enter a safari title (3+ characters)', tone: 'warning' })
      return
    }
    if (!country) {
      setTab('basics')
      toast({ title: 'Select a country', tone: 'warning' })
      return
    }
    const parsedDays = Number(daysText)
    if (!daysText.trim() || !Number.isFinite(parsedDays) || parsedDays < 1 || parsedDays > 30) {
      setTab('basics')
      toast({ title: 'Enter duration in days (1 to 30)', tone: 'warning' })
      return
    }
    if (!style) {
      setTab('basics')
      toast({ title: 'Select a safari style', tone: 'warning' })
      return
    }
    if (!pic) {
      setTab('basics')
      toast({ title: 'Select or upload a cover photograph', tone: 'warning' })
      return
    }
    setSaving(true)
    const parsedPrice = fromPrice.trim() === '' ? null : Number(fromPrice)
    const parsedPoints = routePoints.map((s) => s.trim()).filter(Boolean)
    const stops = stopsText
      .split(/[,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    const route: [string, string[]][] = routeDays
      .map((d): [string, string[]] => [d.title.trim(), splitLines(d.details)])
      .filter(([dayTitle]) => dayTitle.length > 0)

    const payload = {
      ...(code.trim() ? { code: code.trim().toUpperCase() } : {}),
      title: title.trim(),
      country,
      days: Math.round(parsedDays),
      fromPrice: parsedPrice !== null && Number.isFinite(parsedPrice) ? parsedPrice : null,
      style,
      status,
      bestTime: bestTime.trim(),
      pic,
      intro: intro.trim(),
      stops,
      highlights: splitLines(highlightsText),
      includes: splitLines(includesText),
      excludes: splitLines(excludesText),
      notes: splitLines(notesText),
      rateIntro: rateIntro.trim(),
      route,
      ...(parsedPoints.length > 0
        ? {
            routeMap: {
              area: routeArea || 'auto',
              points: parsedPoints,
              ...(routeStart.trim() ? { start: routeStart.trim() } : {}),
            },
          }
        : {}),
    }

    try {
      if (editing) {
        const res = await fetch(`/api/studio/packages/${editing.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        if (!res.ok) throw new Error('Failed')
        const updated = (await res.json()) as Trip
        onUpdated(updated)
        toast({ title: `Saved ${updated.id}`, description: 'Live on the public website.', tone: 'success' })
      } else {
        const res = await fetch('/api/studio/packages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        if (!res.ok) throw new Error('Failed')
        const created = (await res.json()) as Trip
        onCreated(created)
        toast({ title: `Published new safari ${created.id}`, tone: 'success' })
      }
      onClose()
    } catch {
      toast({ title: 'Could not save safari package', tone: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!editing) return
    setSaving(true)
    try {
      const res = await fetch(`/api/studio/packages/${editing.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed')
      onDeleted(editing.id)
      onClose()
      toast({ title: `Deleted package ${editing.id}`, tone: 'info' })
    } catch {
      toast({ title: 'Could not delete package', tone: 'error' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal={open}
      aria-hidden={!open}
      aria-label={editing ? `Edit ${editing.id}` : 'Create Safari Package'}
      className={`fixed inset-0 z-[75] flex justify-end ${
        open ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <div
        data-open={open}
        onClick={onClose}
        className="sanctuary-backdrop fixed inset-0 bg-[#1D1C19]/45 backdrop-blur-[2px]"
      />
      <form
        onSubmit={save}
        noValidate
        data-open={open}
        className="sanctuary-drawer-right relative z-10 flex h-full w-full max-w-[560px] flex-col border-l border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[rgba(43,41,38,0.12)] px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[12px] font-medium text-[#8C4E31]">
                {editing ? editing.id : 'New Safari Package'}
              </span>
              {editing && (
                <a
                  href={liveSiteUrl(storefrontHref, `/safaris/${editing.id}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-[11.5px] font-light text-[#5E5850] hover:text-[#B87352]"
                >
                  <span>View live</span>
                  <ArrowUpRight size={11} />
                </a>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-editorial text-[25px] font-light text-[#262421]">
                {editing ? 'Edit Safari Package' : 'Create Safari Package'}
              </h2>
              <StudioUnsavedBadge dirty={isDirty} />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="tactile flex h-9 w-9 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA]"
          >
            <X size={18} />
          </button>
        </div>

        {/* Editor Tabs */}
        <div className="flex gap-1 border-b border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/70 px-6 py-2">
          {(
            [
              { id: 'basics', label: 'Basics & Photo' },
              { id: 'itinerary', label: `Itinerary (${routeDays.length})` },
              { id: 'inclusions', label: 'Inclusions' },
              { id: 'map', label: 'Route Map' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`tactile rounded-[3px] px-2.5 py-1.5 text-[12px] ${
                tab === t.id
                  ? 'bg-[#FCFBF8] font-medium text-[#262421] shadow-[0_1px_2px_rgba(29,28,25,0.08)]'
                  : 'font-light text-[#5E5850] hover:text-[#262421]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {tab === 'basics' && (
            <>
              <div className="grid grid-cols-3 gap-3">
                {!editing && (
                  <div>
                    <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                      Code (optional)
                    </label>
                    <input
                      type="text"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="Auto"
                      className={`${STUDIO_INPUT_CLASS} font-mono uppercase`}
                    />
                  </div>
                )}
                <div className={editing ? 'col-span-3' : 'col-span-2'}>
                  <label className="mb-1 block text-[12px] font-medium text-[#262421]">Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter safari title..."
                    className={STUDIO_INPUT_CLASS}
                  />
                </div>
              </div>

              <StudioPhotoPicker
                label="Cover Photograph"
                value={pic}
                onChange={setPic}
                choices={photoChoices}
                onUploaded={onMediaCreated}
                placeholder="Choose or upload a cover photo..."
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#262421]">Country</label>
                  <CustomSelect
                    size="md"
                    ariaLabel="Safari country"
                    placeholder="Select country..."
                    value={country}
                    options={countryOptions}
                    onChange={setCountry}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#262421]">Status</label>
                  <CustomSelect
                    size="md"
                    ariaLabel="Safari publishing status"
                    value={status}
                    options={PACKAGE_STATUS_OPTIONS}
                    onChange={(v) => setStatus(v as PackageStatus)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#262421]">Days</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    required
                    value={daysText}
                    onChange={(e) => setDaysText(e.target.value)}
                    placeholder="e.g. 7"
                    className={`${STUDIO_INPUT_CLASS} tabular-nums`}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                    From Price (USD)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={fromPrice}
                    onChange={(e) => setFromPrice(e.target.value)}
                    placeholder="Tailored"
                    className={`${STUDIO_INPUT_CLASS} tabular-nums`}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#262421]">Style</label>
                  <CustomSelect
                    size="md"
                    ariaLabel="Safari style"
                    placeholder="Select style..."
                    value={style}
                    options={STYLES}
                    onChange={setStyle}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#262421]">Best Season</label>
                <input
                  type="text"
                  value={bestTime}
                  onChange={(e) => setBestTime(e.target.value)}
                  placeholder="e.g. June to October"
                  className={STUDIO_INPUT_CLASS}
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                  Overview Intro
                </label>
                <textarea
                  rows={4}
                  value={intro}
                  onChange={(e) => setIntro(e.target.value)}
                  placeholder="Short editorial introduction for this safari..."
                  className={STUDIO_TEXTAREA_CLASS}
                />
              </div>
            </>
          )}

          {tab === 'itinerary' && (
            <>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                  Key Parks / Stops (comma-separated)
                </label>
                <input
                  type="text"
                  value={stopsText}
                  onChange={(e) => setStopsText(e.target.value)}
                  placeholder="e.g. Park 1, Park 2, Park 3"
                  className={STUDIO_INPUT_CLASS}
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                  Highlights (one per line)
                </label>
                <textarea
                  rows={4}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  placeholder="One highlight per line..."
                  className={STUDIO_TEXTAREA_CLASS}
                />
              </div>

              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-[12px] font-medium text-[#262421]">
                    Day-by-Day Itinerary ({routeDays.length})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setRouteDays((prev) => [
                        ...prev,
                        { title: `Day ${prev.length + 1} · `, details: '' },
                      ])
                    }
                    className="tactile inline-flex items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-2.5 py-1 text-[11.5px] text-[#262421] hover:border-[#B87352]"
                  >
                    <Plus size={12} />
                    Add day
                  </button>
                </div>

                {routeDays.length === 0 && (
                  <div className="rounded-[4px] border border-dashed border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/45 px-4 py-5 text-center text-[12.5px] text-[#5E5850]">
                    No itinerary days added yet. Click <span className="font-medium text-[#262421]">Add day</span> above to start building Day 1.
                  </div>
                )}

                {routeDays.map((day, idx) => (
                  <div
                    key={idx}
                    className="space-y-2 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/55 p-3"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={day.title}
                        onChange={(e) =>
                          setRouteDays((prev) =>
                            prev.map((d, i) => (i === idx ? { ...d, title: e.target.value } : d)),
                          )
                        }
                        placeholder={`Day ${idx + 1} heading`}
                        className={STUDIO_INPUT_CLASS}
                      />
                      <button
                        type="button"
                        onClick={() => setRouteDays((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove day"
                        className="tactile flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.14)] text-[#867E74] hover:text-[#B84A39]"
                      >
                        <Trash size={13} />
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      value={day.details}
                      onChange={(e) =>
                        setRouteDays((prev) =>
                          prev.map((d, i) => (i === idx ? { ...d, details: e.target.value } : d)),
                        )
                      }
                      placeholder="Day details (one paragraph or bullet per line)..."
                      className={STUDIO_TEXTAREA_CLASS}
                    />
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'inclusions' && (
            <>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                  Included (one per line)
                </label>
                <textarea
                  rows={5}
                  value={includesText}
                  onChange={(e) => setIncludesText(e.target.value)}
                  placeholder="One inclusion per line..."
                  className={STUDIO_TEXTAREA_CLASS}
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                  Excluded (one per line)
                </label>
                <textarea
                  rows={4}
                  value={excludesText}
                  onChange={(e) => setExcludesText(e.target.value)}
                  placeholder="One exclusion per line..."
                  className={STUDIO_TEXTAREA_CLASS}
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                  Rate Introduction Note
                </label>
                <textarea
                  rows={2}
                  value={rateIntro}
                  onChange={(e) => setRateIntro(e.target.value)}
                  placeholder="Optional pricing notes..."
                  className={STUDIO_TEXTAREA_CLASS}
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                  Additional Notes (one per line)
                </label>
                <textarea
                  rows={3}
                  value={notesText}
                  onChange={(e) => setNotesText(e.target.value)}
                  placeholder="One note per line..."
                  className={STUDIO_TEXTAREA_CLASS}
                />
              </div>
            </>
          )}

          {tab === 'map' && (
            <StudioRouteMapEditor
              parks={parks}
              routeArea={routeArea}
              routeStart={routeStart}
              routePoints={routePoints}
              dayTitles={routeDays.map((d) => d.title)}
              onAreaChange={setRouteArea}
              onStartChange={setRouteStart}
              onPointsChange={setRoutePoints}
            />
          )}
        </div>

        <div className="flex items-center justify-between gap-2.5 border-t border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-6 py-4">
          <div>
            {editing &&
              (confirmDelete ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={remove}
                    className="tactile rounded-[3px] bg-[#B84A39] px-3 py-1.5 text-[12px] text-white"
                  >
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="tactile px-2 py-1.5 text-[12px] text-[#5E5850]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="tactile inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1.5 text-[12px] text-[#867E74] hover:text-[#B84A39]"
                >
                  <Trash size={14} />
                  Delete
                </button>
              ))}
          </div>

          <div className="flex items-center gap-2">
            {isDirty || !editing ? (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  className="tactile rounded-[4px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-4 py-2 text-[13px] font-medium text-[#46403A] hover:text-[#1F1D1A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="tactile inline-flex items-center gap-1.5 rounded-[4px] bg-[#B87352] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#9F5F41] disabled:opacity-60"
                >
                  <FloppyDisk size={15} />
                  {saving ? 'Saving...' : editing ? 'Save live' : 'Create safari'}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="tactile rounded-[4px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-4 py-2 text-[13px] font-medium text-[#46403A] hover:text-[#1F1D1A]"
              >
                Close
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  )
}
