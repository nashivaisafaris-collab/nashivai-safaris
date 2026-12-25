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
import { getJournalCoverSrc } from '@/lib/travelGuide'
import type { Article, MediaAssetItem, PicRef } from '@/lib/types'
import { CustomSelect, type SelectOption } from '../CustomSelect'
import { useToast } from '../ToastProvider'
import { liveSiteUrl, STUDIO_INPUT_CLASS, STUDIO_TEXTAREA_CLASS } from './studioHelpers'
import { type PhotoChoice, StudioPhotoPicker } from './StudioPhotoPicker'
import { StudioUnsavedBadge } from './StudioUnsavedBar'

const CATEGORIES = ['Field Notes', 'Migration', 'Mountain', 'Primates', 'Coast', 'Planning']
const CATEGORY_OPTIONS: SelectOption[] = CATEGORIES.map((c) => ({ value: c, label: c }))

interface StudioJournalEditorProps {
  articles: Article[]
  photoChoices: PhotoChoice[]
  storefrontHref: string
  onCreated: (article: Article) => void
  onUpdated: (article: Article) => void
  onDeleted: (id: string) => void
  onMediaCreated: (asset: MediaAssetItem) => void
}

export function StudioJournalEditor({
  articles,
  photoChoices,
  storefrontHref,
  onCreated,
  onUpdated,
  onDeleted,
  onMediaCreated,
}: StudioJournalEditorProps) {
  const { toast } = useToast()
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<Article | null>(null)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Field Notes')
  const [pic, setPic] = useState<PicRef>(130)
  const [body, setBody] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const categories = useMemo(() => {
    const set = new Set<string>(CATEGORIES)
    articles.forEach((a) => set.add(a.category))
    return ['All', ...Array.from(set)]
  }, [articles])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return articles.filter((a) => {
      if (categoryFilter !== 'All' && a.category !== categoryFilter) return false
      if (!q) return true
      return `${a.id} ${a.title} ${a.category} ${a.body}`.toLowerCase().includes(q)
    })
  }, [articles, categoryFilter, query])

  const isDirty = useMemo(() => {
    if (!drawerOpen) return false
    if (editing) {
      return (
        title !== editing.title ||
        category !== editing.category ||
        String(pic) !== String(editing.pic) ||
        body !== editing.body
      )
    }
    return Boolean(title.trim() || body.trim())
  }, [drawerOpen, editing, title, category, pic, body])

  const openCreate = () => {
    setEditing(null)
    setTitle('')
    setCategory('Field Notes')
    setPic(130)
    setBody('')
    setDrawerOpen(true)
  }

  const openEdit = (article: Article) => {
    setEditing(article)
    setTitle(article.title)
    setCategory(article.category)
    setPic(article.pic)
    setBody(article.body)
    setDrawerOpen(true)
  }

  const saveStory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (title.trim().length < 3 || body.trim().length < 20) {
      toast({ title: 'Enter a title and at least 20 characters of story copy', tone: 'warning' })
      return
    }
    setSaving(true)
    try {
      if (editing) {
        const res = await fetch(`/api/studio/articles/${editing.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: title.trim(), category, pic, body: body.trim() }),
        })
        if (!res.ok) throw new Error('Update failed')
        const updated = (await res.json()) as Article
        onUpdated(updated)
        toast({ title: `Saved ${updated.id}`, tone: 'success' })
      } else {
        const res = await fetch('/api/studio/articles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: title.trim(), category, pic, body: body.trim() }),
        })
        if (!res.ok) throw new Error('Create failed')
        const created = (await res.json()) as Article
        onCreated(created)
        toast({ title: `Published ${created.id}`, tone: 'success' })
      }
      setDrawerOpen(false)
    } catch {
      toast({ title: 'Could not save journal story', tone: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const removeStory = async (id: string) => {
    try {
      const res = await fetch(`/api/studio/articles/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Delete failed')
      onDeleted(id)
      setConfirmDeleteId(null)
      if (editing?.id === id) setDrawerOpen(false)
      toast({ title: `Deleted ${id}`, tone: 'info' })
    } catch {
      toast({ title: 'Could not delete story', tone: 'error' })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <MagnifyingGlass
            size={14}
            weight="light"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search journal stories..."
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
          <div className="flex flex-wrap items-center gap-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`tactile rounded-[3px] border px-2.5 py-1 text-[12px] ${
                  categoryFilter === cat
                    ? 'border-[#1D1C19] bg-[#1D1C19] text-white'
                    : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/60 font-light text-[#5E5850]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="tactile inline-flex h-9 items-center gap-1.5 rounded-[3px] bg-[#B87352] px-3.5 text-[12.5px] text-white hover:bg-[#9F5F41]"
          >
            <Plus size={14} />
            <span>New story</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
        <table className="w-full min-w-[720px] border-collapse text-left text-[13.5px]">
          <thead>
            <tr className="border-b border-[rgba(43,41,38,0.12)] text-[12px] font-light text-[#867E74]">
              <th className="px-4 py-3 font-normal">Story</th>
              <th className="px-3 py-3 font-normal">Category</th>
              <th className="px-3 py-3 font-normal">Read</th>
              <th className="px-4 py-3 text-right font-normal">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[rgba(43,41,38,0.08)]">
            {filtered.map((article) => (
              <tr key={article.id} className="hover:bg-[#F4F1EC]/55">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={getJournalCoverSrc(article.id, article.pic)}
                      alt={article.title}
                      loading="lazy"
                      className="h-10 w-14 shrink-0 rounded-[3px] border border-[rgba(43,41,38,0.1)] bg-[#EAE4DA] object-cover"
                    />
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => openEdit(article)}
                        className="flex items-center gap-2 text-left hover:text-[#B87352]"
                      >
                        <span className="font-mono text-[11.5px] font-medium text-[#8C4E31]">
                          {article.id}
                        </span>
                        <span className="truncate font-normal text-[#262421]">{article.title}</span>
                      </button>
                      <p className="mt-0.5 line-clamp-1 max-w-[440px] text-[12px] font-light text-[#5E5850]">
                        {article.body}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <span className="rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] px-2 py-0.5 text-[11.5px] font-light text-[#5E5850]">
                    {article.category}
                  </span>
                </td>
                <td className="px-3 py-3 tabular-nums text-[12.5px] font-light text-[#5E5850]">
                  {article.readMinutes} min
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(article)}
                      className="tactile inline-flex items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-2.5 py-1.5 text-[12px] text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                    >
                      <PencilSimple size={12} />
                      Edit
                    </button>
                    <a
                      href={liveSiteUrl(storefrontHref, `/journal/${article.id}`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tactile inline-flex items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-2.5 py-1.5 text-[12px] text-[#5E5850] hover:border-[#B87352]"
                    >
                      <span>View</span>
                      <ArrowUpRight size={12} />
                    </a>
                    {confirmDeleteId === article.id ? (
                      <button
                        type="button"
                        onClick={() => removeStory(article.id)}
                        className="tactile rounded-[3px] bg-[#B84A39] px-2 py-1.5 text-[11.5px] text-white"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(article.id)}
                        aria-label={`Delete ${article.title}`}
                        className="tactile rounded-[3px] border border-[rgba(43,41,38,0.14)] p-1.5 text-[#867E74] hover:border-[#B84A39]/40 hover:text-[#B84A39]"
                      >
                        <Trash size={13} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Slide-over Journal Editor */}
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
          onSubmit={saveStory}
          data-open={drawerOpen}
          className="sanctuary-drawer-right relative z-10 flex h-full w-full max-w-[540px] flex-col border-l border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-[rgba(43,41,38,0.12)] px-6 py-5">
            <div>
              <span className="font-mono text-[11.5px] font-medium text-[#8C4E31]">
                {editing ? editing.id : 'New Field Journal Story'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-editorial text-[26px] font-light text-[#262421]">
                  {editing ? 'Edit Journal Story' : 'Write Journal Story'}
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
              <label className="mb-1 block text-[12px] font-medium text-[#262421]">Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={STUDIO_INPUT_CLASS}
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#262421]">Category</label>
              <CustomSelect
                size="md"
                ariaLabel="Journal story category"
                value={category}
                options={CATEGORY_OPTIONS}
                onChange={setCategory}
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
              <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                Story Body (separate paragraphs with blank lines; start subheadings with ##)
              </label>
              <textarea
                rows={12}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className={STUDIO_TEXTAREA_CLASS}
              />
            </div>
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
