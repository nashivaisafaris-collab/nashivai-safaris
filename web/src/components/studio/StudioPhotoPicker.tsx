'use client'

import { useMemo, useRef, useState } from 'react'
import { Check, Images, MagnifyingGlass, UploadSimple, X } from '@phosphor-icons/react'
import { assetPath } from '@/lib/format'
import type { MediaAssetItem, PicRef } from '@/lib/types'
import { useToast } from '../ToastProvider'
import { STUDIO_INPUT_CLASS } from './studioHelpers'

export interface PhotoChoice {
  value: PicRef
  path: string
  label: string
}

interface StudioPhotoPickerProps {
  label?: string
  value: PicRef
  onChange: (next: PicRef) => void
  choices: PhotoChoice[]
  onUploaded?: (asset: MediaAssetItem) => void
  compact?: boolean
}

export function StudioPhotoPicker({
  label = 'Cover Photo',
  value,
  onChange,
  choices,
  onUploaded,
  compact = false,
}: StudioPhotoPickerProps) {
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement | null>(null)

  const previewUrl = assetPath(value)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return choices.slice(0, 60)
    return choices
      .filter((c) => `${c.value} ${c.path} ${c.label}`.toLowerCase().includes(q))
      .slice(0, 60)
  }, [choices, query])

  const handleUpload = async (file: File) => {
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('label', file.name.replace(/\.[^.]+$/, ''))
      const res = await fetch('/api/studio/media', { method: 'POST', body: fd })
      const json = await res.json()
      if (!res.ok) {
        toast({ title: json?.error || 'Could not upload photo', tone: 'error' })
        return
      }
      const created = json as MediaAssetItem
      onUploaded?.(created)
      onChange(created.url)
      toast({ title: 'Photo uploaded and selected', tone: 'success' })
    } catch {
      toast({ title: 'Upload failed', tone: 'error' })
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="space-y-1.5">
      {label && <label className="block text-[12px] font-medium text-[#262421]">{label}</label>}

      <div className="flex items-center gap-2.5">
        <div
          className={`shrink-0 overflow-hidden rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#EAE4DA] ${
            compact ? 'h-9 w-12' : 'h-12 w-16'
          }`}
        >
          <img src={previewUrl} alt="" className="h-full w-full object-cover" />
        </div>

        <input
          type="text"
          value={String(value ?? '')}
          onChange={(e) => {
            const raw = e.target.value
            onChange(/^\d+$/.test(raw.trim()) ? Number(raw.trim()) : raw)
          }}
          placeholder="Photo ID (e.g. 130) or /assets/... or https://..."
          className={STUDIO_INPUT_CLASS}
        />

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          title="Browse photo library"
          className="tactile inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC] px-2.5 text-[12px] text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
        >
          <Images size={14} />
          <span className="hidden sm:inline">Pick</span>
        </button>

        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          title="Upload image"
          className="tactile inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-2.5 text-[12px] text-[#5E5850] hover:border-[#B87352] hover:text-[#B87352] disabled:opacity-50"
        >
          <UploadSimple size={14} />
          <span className="hidden sm:inline">{uploading ? '...' : 'Upload'}</span>
        </button>

        <input
          ref={fileRef}
          type="file"
          accept="image/webp,image/jpeg,image/png,image/gif"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) handleUpload(f)
          }}
        />
      </div>

      {open && (
        <div className="rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] p-3 shadow-[0_12px_32px_rgba(29,28,25,0.12)]">
          <div className="mb-2.5 flex items-center gap-2">
            <div className="relative flex-1">
              <MagnifyingGlass
                size={13}
                className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[#867E74]"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search photos by label, safari, park, or ID..."
                className="h-8 w-full rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/55 pr-2 pl-7 text-[12px] text-[#262421] outline-none focus:border-[#B87352]"
              />
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close photo picker"
              className="flex h-8 w-8 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA]"
            >
              <X size={14} />
            </button>
          </div>

          <div className="grid max-h-56 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4 md:grid-cols-5">
            {filtered.map((item) => {
              const selected = assetPath(item.value) === previewUrl
              return (
                <button
                  key={`${item.value}-${item.path}`}
                  type="button"
                  onClick={() => {
                    onChange(item.value)
                    setOpen(false)
                  }}
                  title={item.label}
                  className={`group relative overflow-hidden rounded-[3px] border text-left ${
                    selected
                      ? 'border-[#B87352] ring-2 ring-[#B87352]/30'
                      : 'border-[rgba(43,41,38,0.12)] hover:border-[#B87352]'
                  }`}
                >
                  <div className="aspect-[4/3] w-full bg-[#EAE4DA]">
                    <img
                      src={item.path}
                      alt={item.label}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="truncate bg-[#FCFBF8] px-1.5 py-1 text-[10px] text-[#5E5850]">
                    {item.label}
                  </div>
                  {selected && (
                    <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#B87352] text-white">
                      <Check size={10} weight="bold" />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
