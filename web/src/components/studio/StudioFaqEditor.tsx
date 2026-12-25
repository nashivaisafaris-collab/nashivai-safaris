'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  FloppyDisk,
  MagnifyingGlass,
  Plus,
  Trash,
  X,
} from '@phosphor-icons/react'
import type { FaqItem } from '@/lib/types'
import { useToast } from '../ToastProvider'
import { liveSiteUrl, STUDIO_INPUT_CLASS, STUDIO_TEXTAREA_CLASS } from './studioHelpers'
import { StudioUnsavedBar } from './StudioUnsavedBar'

interface StudioFaqEditorProps {
  faqs: FaqItem[]
  storefrontHref: string
  onSaved: (faqs: FaqItem[]) => void
}

export function StudioFaqEditor({ faqs, storefrontHref, onSaved }: StudioFaqEditorProps) {
  const { toast } = useToast()
  const [items, setItems] = useState<FaqItem[]>(faqs)
  const [query, setQuery] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setItems(faqs)
  }, [faqs])

  const dirty = useMemo(() => JSON.stringify(items) !== JSON.stringify(faqs), [items, faqs])

  const discardChanges = () => {
    setItems(faqs)
    toast({ title: 'FAQ changes discarded', tone: 'info' })
  }

  const indexed = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => !q || `${item.q} ${item.a}`.toLowerCase().includes(q))
  }, [items, query])

  const updateItem = (idx: number, patch: Partial<FaqItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)))
  }

  const addItem = () => {
    setItems((prev) => [{ q: '', a: '' }, ...prev])
    setQuery('')
  }

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx))
  }

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= items.length) return
    setItems((prev) => {
      const copy = [...prev]
      const [moved] = copy.splice(idx, 1)
      copy.splice(target, 0, moved)
      return copy
    })
  }

  const saveAll = async () => {
    const valid = items.filter((it) => it.q.trim() && it.a.trim())
    if (valid.length === 0) {
      toast({ title: 'Add at least one complete FAQ question and answer', tone: 'warning' })
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/studio/faqs', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ faqs: valid }),
      })
      if (!res.ok) throw new Error('Failed')
      const saved = (await res.json()) as FaqItem[]
      onSaved(saved)
      toast({ title: `Saved ${saved.length} FAQs live`, tone: 'success' })
    } catch {
      toast({ title: 'Could not save FAQs', tone: 'error' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <MagnifyingGlass
            size={14}
            weight="light"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search all ${items.length} FAQs...`}
            className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/55 pr-8 pl-8.5 text-[13px] font-light text-[#262421] placeholder-[#867E74] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[#867E74]"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addItem}
            className="tactile inline-flex h-9 items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC] px-3 text-[12.5px] text-[#262421] hover:border-[#B87352]"
          >
            <Plus size={14} />
            <span>Add FAQ</span>
          </button>

          {dirty && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={discardChanges}
                className="tactile inline-flex h-9 items-center rounded-[4px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-3 text-[12.5px] font-medium text-[#46403A] hover:border-[rgba(43,41,38,0.35)] hover:text-[#1F1D1A] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={saveAll}
                className="tactile inline-flex h-9 items-center gap-1.5 rounded-[4px] bg-[#B87352] px-4 text-[12.5px] font-medium text-white hover:bg-[#9F5F41] disabled:opacity-60"
              >
                <FloppyDisk size={14} />
                <span>{saving ? 'Saving...' : 'Save live'}</span>
              </button>
            </>
          )}

          <a
            href={liveSiteUrl(storefrontHref, '/guide/faq')}
            target="_blank"
            rel="noopener noreferrer"
            className="tactile inline-flex h-9 items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-3 text-[12.5px] text-[#5E5850] hover:border-[#B87352] hover:text-[#B87352]"
          >
            <span>Live FAQ</span>
            <ArrowUpRight size={13} />
          </a>
        </div>
      </div>

      <div className="space-y-3">
        {indexed.map(({ item, idx }) => (
          <div
            key={idx}
            className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4"
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="tabular-nums text-[11.5px] font-medium text-[#867E74]">
                FAQ #{idx + 1}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveItem(idx, -1)}
                  aria-label="Move FAQ up"
                  className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] text-[#5E5850] disabled:opacity-35"
                >
                  <ArrowUp size={12} />
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => moveItem(idx, 1)}
                  aria-label="Move FAQ down"
                  className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] text-[#5E5850] disabled:opacity-35"
                >
                  <ArrowDown size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  aria-label="Delete FAQ"
                  className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.14)] text-[#867E74] hover:border-[#B84A39]/40 hover:text-[#B84A39]"
                >
                  <Trash size={12} />
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <input
                type="text"
                value={item.q}
                onChange={(e) => updateItem(idx, { q: e.target.value })}
                placeholder="Question..."
                className={`${STUDIO_INPUT_CLASS} font-medium`}
              />
              <textarea
                rows={3}
                value={item.a}
                onChange={(e) => updateItem(idx, { a: e.target.value })}
                placeholder="Clear, helpful answer..."
                className={STUDIO_TEXTAREA_CLASS}
              />
            </div>
          </div>
        ))}
      </div>

      <StudioUnsavedBar
        dirty={dirty}
        saving={saving}
        message="FAQ list has unsaved changes"
        saveLabel="Save live"
        onCancel={discardChanges}
        onSave={saveAll}
      />
    </div>
  )
}
