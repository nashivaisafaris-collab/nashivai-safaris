'use client'

import { useMemo, useState } from 'react'
import {
  ArrowUpRight,
  FloppyDisk,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Trash,
  X,
} from '@phosphor-icons/react'
import { assetPath } from '@/lib/format'
import type { HubItem, MediaAssetItem, PicRef, Trip } from '@/lib/types'
import { useToast } from '../ToastProvider'
import { liveSiteUrl, STUDIO_INPUT_CLASS, STUDIO_TEXTAREA_CLASS } from './studioHelpers'
import { type PhotoChoice, StudioPhotoPicker } from './StudioPhotoPicker'
import { StudioTripPicker } from './StudioTripPicker'
import { StudioUnsavedBadge } from './StudioUnsavedBar'

interface StudioHubsProps {
  experiences: HubItem[]
  stays: HubItem[]
  trips: Trip[]
  photoChoices: PhotoChoice[]
  storefrontHref: string
  onInspectPackage?: (code: string) => void
  onCreated: (kind: 'experiences' | 'stays', item: HubItem) => void
  onUpdated: (kind: 'experiences' | 'stays', item: HubItem) => void
  onDeleted: (kind: 'experiences' | 'stays', id: string) => void
  onMediaCreated: (asset: MediaAssetItem) => void
}

export function StudioHubs({
  experiences,
  stays,
  trips,
  photoChoices,
  storefrontHref,
  onInspectPackage,
  onCreated,
  onUpdated,
  onDeleted,
  onMediaCreated,
}: StudioHubsProps) {
  const { toast } = useToast()
  const [tab, setTab] = useState<'experiences' | 'stays'>('experiences')
  const [query, setQuery] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<HubItem | null>(null)
  const [name, setName] = useState('')
  const [region, setRegion] = useState('')
  const [pic, setPic] = useState<PicRef>('')
  const [summary, setSummary] = useState('')
  const [notes, setNotes] = useState('')
  const [linkedTrips, setLinkedTrips] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const tripMap = useMemo(() => {
    const map = new Map<string, Trip>()
    trips.forEach((t) => map.set(t.id.toUpperCase(), t))
    return map
  }, [trips])

  const source = tab === 'experiences' ? experiences : stays

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return source
    return source.filter((item) =>
      `${item.name} ${item.region} ${item.summary} ${item.notes} ${item.linkedTrips.join(' ')}`
        .toLowerCase()
        .includes(q),
    )
  }, [source, query])

  const isDirty = useMemo(() => {
    if (!drawerOpen) return false
    if (editing) {
      return (
        name !== editing.name ||
        region !== editing.region ||
        String(pic) !== String(editing.pic) ||
        summary !== editing.summary ||
        notes !== (editing.notes || '') ||
        JSON.stringify(linkedTrips) !== JSON.stringify(editing.linkedTrips)
      )
    }
    return Boolean(
      name.trim() ||
        region.trim() ||
        pic !== '' ||
        summary.trim() ||
        notes.trim() ||
        linkedTrips.length > 0,
    )
  }, [drawerOpen, editing, name, region, pic, summary, notes, linkedTrips])

  const openCreate = () => {
    setEditing(null)
    setName('')
    setRegion('')
    setPic('')
    setSummary('')
    setNotes('')
    setLinkedTrips([])
    setDrawerOpen(true)
  }

  const openEdit = (item: HubItem) => {
    setEditing(item)
    setName(item.name)
    setRegion(item.region)
    setPic(item.pic)
    setSummary(item.summary)
    setNotes(item.notes || '')
    setLinkedTrips([...item.linkedTrips])
    setDrawerOpen(true)
  }

  const saveHub = async (e: React.FormEvent) => {
    e.preventDefault()
    if (name.trim().length < 2) return
    setSaving(true)

    try {
      if (editing) {
        const res = await fetch(`/api/studio/hubs/${editing.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: tab,
            name: name.trim(),
            region: region.trim(),
            pic,
            summary: summary.trim(),
            notes: notes.trim(),
            linkedTrips,
          }),
        })
        if (!res.ok) throw new Error('Update failed')
        const updated = (await res.json()) as HubItem
        onUpdated(tab, updated)
        toast({ title: `Updated ${updated.name}`, tone: 'success' })
      } else {
        const res = await fetch('/api/studio/hubs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: tab,
            name: name.trim(),
            region: region.trim(),
            pic,
            summary: summary.trim(),
            notes: notes.trim(),
            linkedTrips,
          }),
        })
        if (!res.ok) throw new Error('Create failed')
        const created = (await res.json()) as HubItem
        onCreated(tab, created)
        toast({ title: `Added ${created.name}`, tone: 'success' })
      }
      setDrawerOpen(false)
    } catch {
      toast({ title: 'Could not save changes', tone: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const removeHub = async (id: string) => {
    try {
      const res = await fetch(`/api/studio/hubs/${id}?kind=${tab}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Delete failed')
      onDeleted(tab, id)
      setConfirmDeleteId(null)
      toast({ title: 'Removed item', tone: 'info' })
    } catch {
      toast({ title: 'Could not remove item', tone: 'error' })
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" className="inline-flex items-center gap-1 rounded-[4px] bg-[#EAE4DA]/80 p-1">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'experiences'}
            onClick={() => setTab('experiences')}
            className={`tactile rounded-[3px] px-3.5 py-1.5 text-[13px] ${
              tab === 'experiences'
                ? 'bg-[#FCFBF8] font-medium text-[#262421] shadow-[0_1px_2px_rgba(29,28,25,0.08)]'
                : 'font-light text-[#5E5850]'
            }`}
          >
            Experiences <span className="ml-1 tabular-nums text-[11.5px] text-[#867E74]">({experiences.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'stays'}
            onClick={() => setTab('stays')}
            className={`tactile rounded-[3px] px-3.5 py-1.5 text-[13px] ${
              tab === 'stays'
                ? 'bg-[#FCFBF8] font-medium text-[#262421] shadow-[0_1px_2px_rgba(29,28,25,0.08)]'
                : 'font-light text-[#5E5850]'
            }`}
          >
            Stays &amp; Hotels <span className="ml-1 tabular-nums text-[11.5px] text-[#867E74]">({stays.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-[240px]">
            <MagnifyingGlass
              size={14}
              weight="light"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === 'experiences' ? 'Search experiences...' : 'Search stays, lodges & hotels...'
              }
              className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/55 pr-8 pl-8.5 text-[13px] font-light text-[#262421] placeholder-[#867E74] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[#867E74]"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="tactile inline-flex h-9 items-center gap-1.5 rounded-[3px] bg-[#B87352] px-3.5 text-[12.5px] text-white hover:bg-[#9F5F41]"
          >
            <Plus size={14} />
            <span>Add {tab === 'experiences' ? 'experience' : 'stay / hotel'}</span>
          </button>

          <a
            href={liveSiteUrl(
              storefrontHref,
              tab === 'stays' ? '/experiences?tab=stays' : '/experiences',
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="tactile inline-flex h-9 items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 text-[12.5px] text-[#262421] hover:border-[#B87352]"
          >
            <span>Preview</span>
            <ArrowUpRight size={13} />
          </a>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((item) => (
          <article
            key={item.id}
            className="editorial-card flex flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EAE4DA]">
              <img
                src={assetPath(item.pic)}
                alt={item.name}
                loading="lazy"
                className="editorial-img h-full w-full object-cover"
              />
              <span className="absolute top-3 left-3 rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8]/92 px-2.5 py-0.5 text-[11px] font-medium text-[#262421]">
                {item.region}
              </span>
              <span className="absolute top-3 right-3 rounded-[3px] bg-[#1D1C19]/80 px-2 py-0.5 tabular-nums text-[10.5px] text-[#F4F1EC]">
                {item.linkedTrips.length} {item.linkedTrips.length === 1 ? 'safari' : 'safaris'}
              </span>
            </div>

            <div className="flex flex-1 flex-col p-5">
              <h3 className="font-editorial text-[24px] font-light leading-tight text-[#262421]">
                {item.name}
              </h3>
              <p className="mt-2 line-clamp-3 text-[13px] font-light leading-relaxed text-[#5E5850]">
                {item.summary}
              </p>

              {item.linkedTrips.length > 0 && (
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {item.linkedTrips.slice(0, 6).map((code) => {
                    const trip = tripMap.get(code.toUpperCase())
                    return onInspectPackage && trip ? (
                      <button
                        key={code}
                        type="button"
                        onClick={() => onInspectPackage(trip.id)}
                        className="tactile rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-2 py-0.5 font-mono text-[11px] text-[#8C4E31] hover:border-[#B87352]"
                      >
                        {code}
                      </button>
                    ) : (
                      <span
                        key={code}
                        className="rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-2 py-0.5 font-mono text-[11px] text-[#5E5850]"
                      >
                        {code}
                      </span>
                    )
                  })}
                </div>
              )}

              <div className="mt-auto flex items-center justify-between gap-2 border-t border-[rgba(43,41,38,0.1)] pt-3.5">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="tactile inline-flex items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 py-1.5 text-[12px] text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                >
                  <PencilSimple size={12} />
                  <span>Edit</span>
                </button>

                {confirmDeleteId === item.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => removeHub(item.id)}
                      className="tactile rounded-[3px] bg-[#B84A39] px-2.5 py-1 text-[11.5px] text-white"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="tactile px-2 py-1 text-[11.5px] text-[#5E5850]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    aria-label={`Delete ${item.name}`}
                    className="tactile rounded-[3px] border border-[rgba(43,41,38,0.14)] p-1.5 text-[#867E74] hover:border-[#B84A39]/40 hover:text-[#B84A39]"
                  >
                    <Trash size={13} />
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Slide-Over Edit/Create Drawer */}
      <div
        role="dialog"
        aria-modal={drawerOpen}
        aria-hidden={!drawerOpen}
        className={`fixed inset-0 z-[75] flex justify-end ${
          drawerOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <div
          data-open={drawerOpen}
          onClick={() => setDrawerOpen(false)}
          className="sanctuary-backdrop fixed inset-0 bg-[#1D1C19]/45 backdrop-blur-[2px]"
        />
        <form
          onSubmit={saveHub}
          data-open={drawerOpen}
          className="sanctuary-drawer-right relative z-10 flex h-full w-full max-w-[480px] flex-col border-l border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-[rgba(43,41,38,0.12)] px-6 py-5">
            <div>
              <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#8C4E31]">
                {tab === 'experiences' ? 'Safari Experience' : 'Stay, Lodge or Hotel'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-editorial text-[26px] font-light text-[#262421]">
                  {editing
                    ? `Edit ${editing.name}`
                    : `Add ${tab === 'experiences' ? 'Experience' : 'Stay / Hotel'}`}
                </h2>
                <StudioUnsavedBadge dirty={isDirty} />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="tactile flex h-9 w-9 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA]"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#262421]">Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={STUDIO_INPUT_CLASS}
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                {tab === 'experiences' ? 'Region / Tag' : 'Region / Location'}
              </label>
              <input
                type="text"
                value={region}
                placeholder={tab === 'stays' ? 'e.g. Tanzania · Central Serengeti' : 'e.g. Wildlife'}
                onChange={(e) => setRegion(e.target.value)}
                className={STUDIO_INPUT_CLASS}
              />
            </div>

            <StudioPhotoPicker
              label="Cover Photo"
              value={pic}
              onChange={setPic}
              choices={photoChoices}
              onUploaded={onMediaCreated}
            />

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#262421]">Summary</label>
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className={STUDIO_TEXTAREA_CLASS}
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                Specialist Notes
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={STUDIO_TEXTAREA_CLASS}
              />
            </div>

            <StudioTripPicker
              mode="multi"
              label="Linked Safaris"
              trips={trips}
              values={linkedTrips}
              emptyMessage="No safaris linked yet."
              placeholder="Search and add linked safaris…"
              onChange={setLinkedTrips}
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-6 py-4">
            {isDirty || !editing ? (
              <>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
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
                  <span>{saving ? 'Saving...' : 'Save live'}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="tactile rounded-[4px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-4 py-2 text-[13px] font-medium text-[#46403A] hover:text-[#1F1D1A]"
              >
                Close
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
