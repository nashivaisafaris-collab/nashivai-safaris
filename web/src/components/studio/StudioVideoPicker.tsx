'use client'

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  CaretDown,
  Check,
  FilmStrip,
  LinkSimple,
  MagnifyingGlass,
  Play,
  UploadSimple,
  X,
} from '@phosphor-icons/react'
import type { MediaAssetItem } from '@/lib/types'
import { useToast } from '../ToastProvider'
import { formatBytes, formatUploadOptimization, type UploadOptimizationInfo } from './studioHelpers'

interface StudioVideoPickerProps {
  label?: string
  value: string
  videos: MediaAssetItem[]
  onChange: (url: string, matched?: MediaAssetItem) => void
  onUploaded?: (asset: MediaAssetItem) => void
  allowClear?: boolean
  clearLabel?: string
  placeholder?: string
  kindHint?: 'desktop' | 'mobile'
}

function prettifyVideoLabel(url: string): string {
  const clean = url.trim()
  if (!clean) return 'Select video…'
  const file = clean.split('/').pop() || clean
  const base = file.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim()
  return base ? base.replace(/\b\w/g, (ch) => ch.toUpperCase()) : 'Custom Video'
}

export function StudioVideoPicker({
  label = 'Video',
  value,
  videos,
  onChange,
  onUploaded,
  allowClear = false,
  clearLabel = 'Use desktop video automatically',
  placeholder = 'Choose from video library…',
  kindHint = 'desktop',
}: StudioVideoPickerProps) {
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [showCustomUrl, setShowCustomUrl] = useState(false)
  const [customInput, setCustomInput] = useState('')
  const [uploading, setUploading] = useState(false)
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({})
  const [openUp, setOpenUp] = useState(false)

  const rootRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const searchRef = useRef<HTMLInputElement | null>(null)
  const fileRef = useRef<HTMLInputElement | null>(null)

  const matched = useMemo(() => {
    const clean = value.trim()
    if (!clean) return undefined
    return (
      videos.find((v) => v.url === clean) ||
      videos.find((v) => v.mobileUrl === clean)
    )
  }, [value, videos])

  const displayTitle = value.trim()
    ? matched
      ? kindHint === 'mobile' && matched.mobileUrl === value.trim()
        ? `${matched.label} (Mobile Reel)`
        : matched.label
      : prettifyVideoLabel(value)
    : allowClear
      ? clearLabel
      : placeholder

  const displaySub = value.trim()
    ? matched
      ? [
          matched.source === 'builtin'
            ? 'Bundled HD'
            : matched.source === 'upload'
              ? 'Uploaded'
              : 'External',
          matched.sizeBytes ? formatBytes(matched.sizeBytes) : null,
          kindHint === 'desktop' && matched.mobileUrl ? 'Mobile reel ready' : null,
        ]
          .filter(Boolean)
          .join(' · ')
      : value.startsWith('http')
        ? 'External video URL'
        : 'Video clip'
    : 'Automatic'

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return videos
    return videos.filter((v) =>
      `${v.label} ${v.url} ${v.mobileUrl || ''} ${v.source}`.toLowerCase().includes(q),
    )
  }, [videos, query])

  const updatePosition = () => {
    const el = triggerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const estHeight = 360
    const spaceBelow = window.innerHeight - rect.bottom - 12
    const spaceAbove = rect.top - 12
    const flipUp = spaceBelow < estHeight && spaceAbove > spaceBelow
    const menuWidth = Math.max(rect.width, 350)
    const maxWidth = window.innerWidth - 16
    const clampedWidth = Math.min(menuWidth, maxWidth)
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - clampedWidth - 8))
    const triggerFont = window.getComputedStyle(el).fontFamily

    setOpenUp(flipUp)
    setMenuStyle({
      position: 'fixed',
      left,
      width: clampedWidth,
      fontFamily: triggerFont,
      ...(flipUp
        ? { bottom: window.innerHeight - rect.top + 6 }
        : { top: rect.bottom + 6 }),
    })
  }

  useLayoutEffect(() => {
    if (!open) return
    updatePosition()
    window.setTimeout(() => searchRef.current?.focus(), 0)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (
        rootRef.current &&
        !rootRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    const onViewport = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return
      updatePosition()
    }
    document.addEventListener('mousedown', onOutside)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('resize', onViewport)
    window.addEventListener('scroll', onViewport, true)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('resize', onViewport)
      window.removeEventListener('scroll', onViewport, true)
    }
  }, [open])

  const handleUpload = async (file: File) => {
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('label', file.name.replace(/\.[^.]+$/, ''))
      const res = await fetch('/api/studio/media', { method: 'POST', body: fd })
      const json = await res.json()
      if (!res.ok) {
        toast({ title: json?.error || 'Could not upload video', tone: 'error' })
        return
      }
      const created = json as MediaAssetItem & { optimization?: UploadOptimizationInfo }
      onUploaded?.(created)
      onChange(created.url, created)
      setOpen(false)
      toast({
        title: 'Video uploaded and selected',
        description: formatUploadOptimization(created.optimization),
        tone: 'success',
      })
    } catch {
      toast({ title: 'Video upload failed', tone: 'error' })
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const applyCustomUrl = () => {
    const raw = customInput.trim()
    if (!raw) return
    onChange(raw, undefined)
    setCustomInput('')
    setShowCustomUrl(false)
    setOpen(false)
  }

  const menu =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            role="dialog"
            aria-label={label || 'Choose video'}
            style={{
              ...menuStyle,
              transformOrigin: openUp ? 'bottom center' : 'top center',
            }}
            className="z-[140] flex max-h-[400px] flex-col overflow-hidden rounded-[6px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] shadow-[0_18px_44px_-8px_rgba(29,28,25,0.26)]"
          >
            <div className="flex items-center gap-2 border-b border-[rgba(43,41,38,0.1)] p-2.5">
              <div className="relative flex-1">
                <MagnifyingGlass
                  size={13}
                  className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[#635B52]"
                />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search wildlife videos…"
                  className="h-8.5 w-full rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/75 pr-7 pl-7.5 text-[12.5px] text-[#1F1D1A] placeholder-[#6E665D] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear video search"
                    className="absolute top-1/2 right-2 -translate-y-1/2 p-0.5 text-[#635B52] hover:text-[#1F1D1A]"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="tactile inline-flex h-8.5 shrink-0 items-center gap-1 rounded-[4px] bg-[#B87352] px-2.5 text-[12px] font-medium text-white hover:bg-[#9F5F41] disabled:opacity-50"
              >
                <UploadSimple size={13} />
                <span>{uploading ? '…' : 'Upload'}</span>
              </button>
            </div>

            <div className="no-scrollbar flex-1 space-y-1 overflow-y-auto p-2">
              {allowClear && !query && (
                <button
                  type="button"
                  onClick={() => {
                    onChange('', undefined)
                    setOpen(false)
                  }}
                  className={`tactile flex w-full items-center justify-between rounded-[5px] px-2.5 py-2 text-left text-[12.5px] ${
                    !value.trim()
                      ? 'bg-[#EAE4DA] font-medium text-[#1F1D1A]'
                      : 'text-[#635B52] hover:bg-[#F4F1EC] hover:text-[#1F1D1A]'
                  }`}
                >
                  <span>{clearLabel}</span>
                  {!value.trim() && <Check size={13} weight="bold" className="text-[#B87352]" />}
                </button>
              )}

              {filtered.length === 0 ? (
                <div className="py-8 text-center text-[12.5px] text-[#635B52]">
                  No videos matched “{query}”.
                </div>
              ) : (
                filtered.map((vid) => {
                  const targetUrl =
                    kindHint === 'mobile' && vid.mobileUrl ? vid.mobileUrl : vid.url
                  const selected = value.trim() === targetUrl || value.trim() === vid.url
                  return (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() => {
                        onChange(targetUrl, vid)
                        setOpen(false)
                      }}
                      className={`tactile flex w-full items-center gap-2.5 rounded-[5px] p-1.5 text-left transition-colors ${
                        selected
                          ? 'bg-[#EAE4DA]/90 text-[#1F1D1A]'
                          : 'text-[#1F1D1A] hover:bg-[#F4F1EC]'
                      }`}
                    >
                      <div className="relative h-11 w-18 shrink-0 overflow-hidden rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#1D1C19]">
                        {vid.poster ? (
                          <img
                            src={vid.poster}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover opacity-90"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#F4F1EC]/60">
                            <FilmStrip size={16} />
                          </div>
                        )}
                        <span className="absolute right-1 bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#1D1C19]/80 text-[#FCFBF8]">
                          <Play size={8} weight="fill" />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-[#1F1D1A]">
                          {vid.label}
                        </span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#635B52]">
                          <span>
                            {vid.source === 'builtin'
                              ? 'Bundled HD'
                              : vid.source === 'upload'
                                ? 'Uploaded'
                                : 'External'}
                          </span>
                          {vid.sizeBytes ? (
                            <>
                              <span>·</span>
                              <span className="tabular-nums">{formatBytes(vid.sizeBytes)}</span>
                            </>
                          ) : null}
                          {vid.mobileUrl ? (
                            <>
                              <span>·</span>
                              <span>Mobile reel</span>
                            </>
                          ) : null}
                        </span>
                      </div>
                      {selected && (
                        <Check size={14} weight="bold" className="mr-1 shrink-0 text-[#B87352]" />
                      )}
                    </button>
                  )
                })
              )}
            </div>

            <div className="border-t border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/65 px-2.5 py-2">
              {!showCustomUrl ? (
                <button
                  type="button"
                  onClick={() => {
                    setCustomInput(value.startsWith('http') ? value : '')
                    setShowCustomUrl(true)
                  }}
                  className="tactile inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#5E5850] hover:text-[#B87352]"
                >
                  <LinkSimple size={12} />
                  <span>Paste external video URL…</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        applyCustomUrl()
                      }
                    }}
                    placeholder="https://…/video.mp4"
                    className="h-8 flex-1 rounded-[4px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-2.5 text-[12px] text-[#1F1D1A] outline-none focus:border-[#B87352]"
                  />
                  <button
                    type="button"
                    onClick={applyCustomUrl}
                    className="tactile h-8 rounded-[4px] bg-[#1D1C19] px-2.5 text-[11.5px] font-medium text-white hover:bg-[#35322E]"
                  >
                    Use
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCustomUrl(false)}
                    className="tactile h-8 rounded-[4px] px-1.5 text-[#635B52] hover:text-[#1F1D1A]"
                    aria-label="Cancel custom URL"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body,
        )
      : null

  return (
    <div ref={rootRef} className="space-y-1.5">
      {label && <label className="block text-[12.5px] font-medium text-[#1F1D1A]">{label}</label>}

      <div className="flex items-center gap-2">
        <button
          ref={triggerRef}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={label || 'Choose video'}
          onClick={() => {
            if (!open) updatePosition()
            setOpen((prev) => !prev)
          }}
          className="tactile flex min-h-[52px] min-w-0 flex-1 items-center justify-between gap-2.5 rounded-[5px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] p-1.5 pr-3 text-left outline-none hover:border-[rgba(43,41,38,0.34)] focus:border-[#B87352] focus:ring-2 focus:ring-[#B87352]/15"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="relative flex h-10 w-15 shrink-0 items-center justify-center overflow-hidden rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#1D1C19] text-[#F4F1EC]/70">
              {matched?.poster ? (
                <img
                  src={matched.poster}
                  alt=""
                  className="h-full w-full object-cover opacity-90"
                />
              ) : (
                <FilmStrip size={16} />
              )}
              {value.trim() && (
                <span className="absolute right-1 bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#1D1C19]/80 text-white">
                  <Play size={8} weight="fill" />
                </span>
              )}
            </span>
            <span className="min-w-0">
              <span
                className={`block truncate text-[13px] font-medium ${
                  value.trim() ? 'text-[#1F1D1A]' : 'text-[#6E665D]'
                }`}
              >
                {displayTitle}
              </span>
              <span className="block truncate text-[11px] text-[#635B52]">{displaySub}</span>
            </span>
          </span>
          <CaretDown
            size={13}
            weight="bold"
            className={`shrink-0 text-[#635B52] transition-transform duration-150 ${
              open ? 'rotate-180 text-[#B87352]' : ''
            }`}
          />
        </button>

        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          title="Upload a new MP4 or WebM video"
          className="tactile inline-flex h-[52px] shrink-0 items-center gap-1.5 rounded-[5px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC] px-3 text-[12.5px] font-medium text-[#1F1D1A] hover:border-[#B87352] hover:text-[#B87352] disabled:opacity-50"
        >
          <UploadSimple size={14} />
          <span className="hidden sm:inline">{uploading ? '…' : 'Upload'}</span>
        </button>

        <input
          ref={fileRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) handleUpload(f)
          }}
        />
      </div>

      {menu}
    </div>
  )
}
