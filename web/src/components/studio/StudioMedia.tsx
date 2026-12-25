'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  Copy,
  FilmStrip,
  Images,
  LinkSimple,
  MagnifyingGlass,
  Plus,
  Trash,
  UploadSimple,
  X,
} from '@phosphor-icons/react'
import { assetPath } from '@/lib/format'
import type { MediaAssetItem, PicRef, StudioPayload } from '@/lib/types'
import { useToast } from '../ToastProvider'
import {
  formatBytes,
  formatUploadOptimization,
  liveSiteUrl,
  STUDIO_INPUT_CLASS,
  type UploadOptimizationInfo,
} from './studioHelpers'
import type { PhotoChoice } from './StudioPhotoPicker'

export type MediaUsageKind =
  | 'Safari'
  | 'Destination'
  | 'Experience'
  | 'Stay'
  | 'Journal'
  | 'Hero'

export interface MediaUsage {
  kind: MediaUsageKind
  label: string
  id: string
  href: string
  packageCode?: string
}

export interface StudioPhotoAsset {
  key: string
  pic: PicRef
  code: string
  path: string
  primaryLabel: string
  primaryKind: MediaUsageKind
  mediaAssetId?: string
  usages: MediaUsage[]
  categories: Set<'safaris' | 'destinations' | 'hubs' | 'editorial' | 'uploads'>
}

export function collectUniquePhotos(data: StudioPayload): StudioPhotoAsset[] {
  const byPath = new Map<string, StudioPhotoAsset>()

  const addUsage = (
    pic: PicRef | undefined,
    usage: MediaUsage,
    category: 'safaris' | 'destinations' | 'hubs' | 'editorial' | 'uploads',
    mediaAssetId?: string,
  ) => {
    if (pic === undefined || pic === null || pic === '') return
    const resolvedPath = assetPath(pic)
    let entry = byPath.get(resolvedPath)
    if (!entry) {
      const code =
        typeof pic === 'number'
          ? `P${String(pic).padStart(3, '0')}`
          : resolvedPath.split('/').pop()?.slice(0, 14) || 'IMG'
      entry = {
        key: resolvedPath,
        pic,
        code,
        path: resolvedPath,
        primaryLabel: usage.label,
        primaryKind: usage.kind,
        mediaAssetId,
        usages: [],
        categories: new Set(),
      }
      byPath.set(resolvedPath, entry)
    }
    if (mediaAssetId && !entry.mediaAssetId) entry.mediaAssetId = mediaAssetId
    entry.categories.add(category)
    const exists = entry.usages.some((u) => u.kind === usage.kind && u.id === usage.id)
    if (!exists) entry.usages.push(usage)
  }

  for (const item of data.mediaLibrary) {
    if (item.kind !== 'image') continue
    addUsage(
      item.url,
      { kind: 'Hero', label: item.label, id: item.id, href: '/' },
      'uploads',
      item.id,
    )
  }

  for (const dest of [...data.countries, ...data.parks]) {
    addUsage(
      dest.pic,
      {
        kind: 'Destination',
        label: dest.name,
        id: dest.id,
        href: `/destinations/${dest.id}`,
      },
      'destinations',
    )
  }

  for (const exp of data.experiences) {
    addUsage(
      exp.pic,
      { kind: 'Experience', label: exp.name, id: exp.id, href: '/experiences' },
      'hubs',
    )
  }

  for (const stay of data.stays) {
    addUsage(
      stay.pic,
      { kind: 'Stay', label: stay.name, id: stay.id, href: `/experiences?tab=stays#${stay.id}` },
      'hubs',
    )
  }

  for (const trip of data.allTrips) {
    addUsage(
      trip.pic,
      {
        kind: 'Safari',
        label: `${trip.id} · ${trip.title}`,
        id: trip.id,
        href: `/safaris/${trip.id}`,
        packageCode: trip.id,
      },
      'safaris',
    )
  }

  for (const article of data.articles) {
    addUsage(
      article.pic,
      { kind: 'Journal', label: article.title, id: article.id, href: `/journal/${article.id}` },
      'editorial',
    )
  }

  for (const slide of data.allHeroSlides) {
    addUsage(
      slide.poster || slide.pic,
      { kind: 'Hero', label: `${slide.label} Poster`, id: slide.id, href: '/' },
      'editorial',
    )
  }

  for (const vid of data.mediaLibrary) {
    if (vid.kind === 'video' && vid.poster) {
      addUsage(
        vid.poster,
        { kind: 'Hero', label: `${vid.label} Poster`, id: `poster-${vid.id}`, href: '/' },
        'editorial',
      )
    }
  }

  if (data.homeContent?.promiseImage) {
    addUsage(
      data.homeContent.promiseImage,
      { kind: 'Hero', label: 'Homepage Story Photograph', id: 'home-story', href: '/' },
      'editorial',
    )
  }

  for (const res of data.homeContent?.footerResources || []) {
    if (res.icon) {
      addUsage(
        res.icon,
        { kind: 'Hero', label: `${res.abbr || res.name} Emblem`, id: `org-${res.id}`, href: '/' },
        'editorial',
      )
    }
  }

  return Array.from(byPath.values()).sort((a, b) => {
    const aNum = typeof a.pic === 'number' ? a.pic : -1
    const bNum = typeof b.pic === 'number' ? b.pic : -1
    if (aNum === -1 && bNum !== -1) return -1
    if (aNum !== -1 && bNum === -1) return 1
    return aNum - bNum || a.path.localeCompare(b.path)
  })
}

export function buildPhotoChoices(data: StudioPayload): PhotoChoice[] {
  return collectUniquePhotos(data).map((item) => ({
    value: item.pic,
    path: item.path,
    label: item.primaryLabel,
    category: item.categories.has('uploads') ? 'Uploaded' : item.primaryKind,
  }))
}

interface StudioMediaProps {
  data: StudioPayload
  storefrontHref: string
  onInspectPackage?: (code: string) => void
  onMediaCreated: (asset: MediaAssetItem) => void
  onMediaDeleted: (id: string) => void
  onAddVideoToHero?: (video: MediaAssetItem) => void
}

type CategoryFilter =
  | 'all'
  | 'uploads'
  | 'safaris'
  | 'destinations'
  | 'hubs'
  | 'editorial'

const CATEGORY_TABS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'All photos' },
  { id: 'uploads', label: 'Uploaded' },
  { id: 'safaris', label: 'Safaris' },
  { id: 'destinations', label: 'Destinations' },
  { id: 'hubs', label: 'Experiences & Stays' },
  { id: 'editorial', label: 'Journal & Hero' },
]

export function StudioMedia({
  data,
  storefrontHref,
  onInspectPackage,
  onMediaCreated,
  onMediaDeleted,
  onAddVideoToHero,
}: StudioMediaProps) {
  const { toast } = useToast()
  const [mediaTab, setMediaTab] = useState<'videos' | 'photos'>('videos')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [limit, setLimit] = useState(25)
  const [active, setActive] = useState<StudioPhotoAsset | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [urlFormOpen, setUrlFormOpen] = useState(false)
  const [extUrl, setExtUrl] = useState('')
  const [extLabel, setExtLabel] = useState('')
  const [extPoster, setExtPoster] = useState('')
  const [portraitIds, setPortraitIds] = useState<Record<string, boolean>>({
    'builtin-video-elephants': true,
  })
  const fileRef = useRef<HTMLInputElement | null>(null)

  const videos = useMemo(
    () => data.mediaLibrary.filter((m) => m.kind === 'video'),
    [data.mediaLibrary],
  )
  const allPhotos = useMemo(() => collectUniquePhotos(data), [data])

  const filteredVideos = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return videos
    return videos.filter((v) => `${v.label} ${v.url} ${v.source}`.toLowerCase().includes(q))
  }, [videos, query])

  const filteredPhotos = useMemo(() => {
    const q = query.trim().toLowerCase()
    return allPhotos.filter((asset) => {
      if (category !== 'all' && !asset.categories.has(category)) return false
      if (!q) return true
      const hay = `${asset.code} ${asset.pic} ${asset.path} ${asset.usages
        .map((u) => `${u.kind} ${u.label} ${u.id}`)
        .join(' ')}`.toLowerCase()
      return hay.includes(q)
    })
  }, [allPhotos, category, query])

  const visiblePhotos = filteredPhotos.slice(0, limit)

  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])

  const copyValue = async (value: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKey(key)
      toast({ title: `Copied ${label}`, description: value, tone: 'success' })
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1600)
    } catch {
      toast({ title: 'Could not copy to clipboard', tone: 'error' })
    }
  }

  const handleUploadFile = async (file: File) => {
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('label', file.name.replace(/\.[^.]+$/, ''))
      const res = await fetch('/api/studio/media', { method: 'POST', body: fd })
      const json = await res.json()
      if (!res.ok) {
        toast({ title: json?.error || 'Could not upload file', tone: 'error' })
        return
      }
      const created = json as MediaAssetItem & { optimization?: UploadOptimizationInfo }
      onMediaCreated(created)
      setMediaTab(created.kind === 'video' ? 'videos' : 'photos')
      toast({
        title: `Uploaded ${created.label}`,
        description: formatUploadOptimization(created.optimization),
        tone: 'success',
      })
    } catch {
      toast({ title: 'Upload failed', tone: 'error' })
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const handleAddExternalUrl = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!extUrl.trim()) return
    setUploading(true)
    try {
      const res = await fetch('/api/studio/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: mediaTab === 'videos' ? 'video' : 'image',
          url: extUrl.trim(),
          label: extLabel.trim() || extUrl.trim().split('/').pop() || 'External asset',
          ...(extPoster.trim() ? { poster: extPoster.trim() } : {}),
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        toast({ title: json?.error || 'Invalid media URL', tone: 'error' })
        return
      }
      onMediaCreated(json as MediaAssetItem)
      setExtUrl('')
      setExtLabel('')
      setExtPoster('')
      setUrlFormOpen(false)
      toast({ title: 'Added to media library', tone: 'success' })
    } catch {
      toast({ title: 'Could not add external URL', tone: 'error' })
    } finally {
      setUploading(false)
    }
  }

  const removeCustomAsset = async (id: string) => {
    try {
      const res = await fetch(`/api/studio/media/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed')
      onMediaDeleted(id)
      toast({ title: 'Removed media asset', tone: 'info' })
    } catch {
      toast({ title: 'Could not remove media asset', tone: 'error' })
    }
  }

  return (
    <div className="space-y-5">
      <input
        ref={fileRef}
        type="file"
        accept={
          mediaTab === 'videos'
            ? 'video/mp4,video/webm,video/quicktime'
            : 'image/webp,image/jpeg,image/png,image/gif'
        }
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleUploadFile(f)
        }}
      />

      {/* Top Toolbar: Videos vs Photos + Upload / External URL */}
      <div className="space-y-3 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-[4px] bg-[#EAE4DA]/80 p-1">
              <button
                type="button"
                onClick={() => setMediaTab('videos')}
                className={`tactile inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-[12.5px] ${
                  mediaTab === 'videos'
                    ? 'bg-[#FCFBF8] font-medium text-[#262421] shadow-[0_1px_2px_rgba(29,28,25,0.08)]'
                    : 'font-light text-[#5E5850]'
                }`}
              >
                <FilmStrip size={14} className="text-[#B87352]" />
                <span>Videos ({videos.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setMediaTab('photos')}
                className={`tactile inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-[12.5px] ${
                  mediaTab === 'photos'
                    ? 'bg-[#FCFBF8] font-medium text-[#262421] shadow-[0_1px_2px_rgba(29,28,25,0.08)]'
                    : 'font-light text-[#5E5850]'
                }`}
              >
                <Images size={14} className="text-[#B87352]" />
                <span>Photos ({allPhotos.length})</span>
              </button>
            </div>

            <div className="relative min-w-[220px] flex-1 sm:w-[280px]">
              <MagnifyingGlass
                size={14}
                weight="light"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setLimit(25)
                }}
                placeholder={
                  mediaTab === 'videos' ? 'Search wildlife videos...' : 'Search photos by code or usage...'
                }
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
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="tactile inline-flex h-9 items-center gap-1.5 rounded-[3px] bg-[#B87352] px-3.5 text-[12.5px] text-white hover:bg-[#9F5F41] disabled:opacity-60"
            >
              <UploadSimple size={14} />
              <span>
                {uploading
                  ? 'Uploading...'
                  : mediaTab === 'videos'
                    ? 'Upload MP4 / WebM'
                    : 'Upload Photo'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setUrlFormOpen((p) => !p)}
              className="tactile inline-flex h-9 items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC] px-3 text-[12.5px] text-[#262421] hover:border-[#B87352]"
            >
              <LinkSimple size={14} />
              <span>Add URL</span>
            </button>
          </div>
        </div>

        {urlFormOpen && (
          <form
            onSubmit={handleAddExternalUrl}
            className="grid gap-2.5 border-t border-[rgba(43,41,38,0.1)] pt-3 sm:grid-cols-4"
          >
            <input
              type="text"
              required
              value={extLabel}
              onChange={(e) => setExtLabel(e.target.value)}
              placeholder={mediaTab === 'videos' ? 'Video title (e.g. Crater Dawn)' : 'Photo label'}
              className={STUDIO_INPUT_CLASS}
            />
            <input
              type="url"
              required
              value={extUrl}
              onChange={(e) => setExtUrl(e.target.value)}
              placeholder={
                mediaTab === 'videos' ? 'https://.../film.mp4' : 'https://.../photo.webp'
              }
              className={`${STUDIO_INPUT_CLASS} sm:col-span-2`}
            />
            <div className="flex gap-1.5">
              <button
                type="submit"
                disabled={uploading}
                className="tactile flex-1 rounded-[3px] bg-[#1D1C19] px-3 text-[12.5px] text-white hover:bg-[#35322E]"
              >
                Save URL
              </button>
              <button
                type="button"
                onClick={() => setUrlFormOpen(false)}
                className="tactile rounded-[3px] border border-[rgba(43,41,38,0.16)] px-2.5 text-[12px] text-[#5E5850]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {mediaTab === 'photos' && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[rgba(43,41,38,0.08)] pt-3">
            {CATEGORY_TABS.map((tab) => {
              const activeTab = category === tab.id
              const count =
                tab.id === 'all'
                  ? allPhotos.length
                  : allPhotos.filter((a) => a.categories.has(tab.id as never)).length
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setCategory(tab.id)
                    setLimit(25)
                  }}
                  className={`tactile inline-flex items-center gap-1.5 rounded-[3px] border px-3 py-1.5 text-[12px] ${
                    activeTab
                      ? 'border-[#1D1C19] bg-[#1D1C19] text-[#FCFBF8]'
                      : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/60 font-light text-[#5E5850]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="tabular-nums text-[11px] opacity-75">{count}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* VIDEOS TAB */}
      {mediaTab === 'videos' && (
        <div className="grid grid-flow-dense items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredVideos.map((vid) => {
            const onHero = data.allHeroSlides.some((s) => s.video === vid.url)
            const isPortrait = Boolean(portraitIds[vid.id])
            return (
              <article
                key={vid.id}
                className={`flex flex-col overflow-hidden rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] ${
                  isPortrait ? 'md:row-span-2 md:h-full' : 'self-start'
                }`}
              >
                <div
                  className={`relative bg-[#1D1C19] ${
                    isPortrait ? 'aspect-[9/14] w-full flex-1' : 'aspect-video w-full'
                  }`}
                >
                  <video
                    src={vid.url}
                    poster={vid.poster}
                    controls
                    muted
                    playsInline
                    preload="metadata"
                    onLoadedMetadata={(e) => {
                      const v = e.currentTarget
                      if (v.videoWidth > 0 && v.videoHeight > 0) {
                        const tall = v.videoHeight > v.videoWidth
                        setPortraitIds((prev) =>
                          prev[vid.id] === tall ? prev : { ...prev, [vid.id]: tall },
                        )
                      }
                    }}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-2.5 left-2.5 rounded-[4px] bg-[#1D1C19]/82 px-2 py-0.5 text-[10.5px] font-medium text-[#F4F1EC] backdrop-blur-sm">
                    {vid.source === 'builtin'
                      ? 'Bundled HD'
                      : vid.source === 'upload'
                        ? 'Uploaded'
                        : 'External URL'}
                  </span>
                  {onHero && (
                    <span className="absolute top-2.5 right-2.5 rounded-[4px] bg-[#B87352] px-2 py-0.5 text-[10.5px] font-medium text-white">
                      On Homepage
                    </span>
                  )}
                </div>

                <div className="flex flex-col p-4">
                  <h3 className="text-[14.5px] font-semibold text-[#1F1D1A]">{vid.label}</h3>
                  <p className="mt-0.5 truncate font-mono text-[11px] font-normal text-[#635B52]">
                    {vid.url}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px] text-[#635B52]">
                    {vid.sizeBytes && <span>{formatBytes(vid.sizeBytes)}</span>}
                    {vid.mobileUrl && <span>· Mobile reel included</span>}
                    {isPortrait && <span>· Portrait</span>}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-3.5">
                    {onAddVideoToHero && (
                      <button
                        type="button"
                        onClick={() => onAddVideoToHero(vid)}
                        className="tactile inline-flex flex-1 items-center justify-center gap-1 rounded-[4px] bg-[#B87352] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#9F5F41]"
                      >
                        <Plus size={12} />
                        <span>Use on Hero</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => copyValue(vid.url, `vid-${vid.id}`, vid.label)}
                      className="tactile inline-flex items-center gap-1 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-2.5 py-1.5 text-[12px] font-medium text-[#1F1D1A] hover:border-[#B87352]"
                    >
                      {copiedKey === `vid-${vid.id}` ? <Check size={12} /> : <Copy size={12} />}
                      <span>Copy URL</span>
                    </button>
                    {vid.source !== 'builtin' && (
                      <button
                        type="button"
                        onClick={() => removeCustomAsset(vid.id)}
                        aria-label={`Delete ${vid.label}`}
                        className="tactile rounded-[4px] border border-[rgba(43,41,38,0.14)] p-1.5 text-[#635B52] hover:border-[#B84A39]/40 hover:text-[#B84A39]"
                      >
                        <Trash size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* PHOTOS TAB */}
      {mediaTab === 'photos' && (
        <>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {visiblePhotos.map((asset) => {
              const copyId = `grid-${asset.key}`
              const isCopied = copiedKey === copyId
              return (
                <div
                  key={asset.key}
                  className="editorial-card group flex flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]"
                >
                  <button
                    type="button"
                    onClick={() => setActive(asset)}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAE4DA] text-left"
                  >
                    <img
                      src={asset.path}
                      alt={asset.primaryLabel}
                      loading="lazy"
                      decoding="async"
                      className="editorial-img h-full w-full object-cover"
                    />
                    <span className="absolute top-2 left-2 rounded-[3px] bg-[#FCFBF8]/90 px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#262421] backdrop-blur-sm">
                      {asset.code}
                    </span>
                    <span className="absolute right-2 bottom-2 rounded-[3px] bg-[#1D1C19]/78 px-1.5 py-0.5 tabular-nums text-[10px] text-[#F4F1EC]">
                      {asset.usages.length} {asset.usages.length === 1 ? 'use' : 'uses'}
                    </span>
                  </button>

                  <div className="flex flex-1 items-center justify-between gap-2 p-2.5">
                    <button
                      type="button"
                      onClick={() => setActive(asset)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-[12px] font-normal text-[#262421] group-hover:text-[#B87352]">
                        {asset.primaryLabel}
                      </p>
                      <p className="truncate font-mono text-[10.5px] font-light text-[#867E74]">
                        {asset.path}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => copyValue(asset.path, copyId, asset.code)}
                      aria-label={`Copy path ${asset.path}`}
                      className="tactile flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] text-[#5E5850] hover:border-[#B87352]"
                    >
                      {isCopied ? <Check size={13} className="text-[#4B5841]" /> : <Copy size={13} />}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {visiblePhotos.length < filteredPhotos.length && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setLimit((prev) => prev + 25)}
                className="tactile rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-5 py-2 text-[13px] text-[#262421] hover:border-[#B87352]"
              >
                Load more ({filteredPhotos.length - visiblePhotos.length} remaining)
              </button>
            </div>
          )}
        </>
      )}

      {/* Photo Inspector Modal */}
      <div
        role="dialog"
        aria-modal={Boolean(active)}
        aria-hidden={!active}
        className={`fixed inset-0 z-[80] flex items-center justify-center p-4 ${
          active ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <div
          data-open={Boolean(active)}
          onClick={() => setActive(null)}
          className="sanctuary-backdrop fixed inset-0 bg-[#1D1C19]/50 backdrop-blur-[2px]"
        />

        <div
          data-open={Boolean(active)}
          className="sanctuary-modal relative z-10 flex max-h-[88vh] w-full max-w-[780px] flex-col overflow-hidden rounded-[6px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] shadow-[0_24px_64px_rgba(29,28,25,0.28)]"
        >
          {active && (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-[rgba(43,41,38,0.12)] px-5 py-4">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="rounded-[3px] border border-[#B87352]/35 bg-[#B87352]/10 px-2 py-0.5 font-mono text-[12px] font-medium text-[#8C4E31]">
                    {active.code}
                  </span>
                  <span className="truncate font-mono text-[12px] font-light text-[#5E5850]">
                    {active.path}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  className="tactile flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA]"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                <div className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#EAE4DA]">
                  <img
                    src={active.path}
                    alt={active.primaryLabel}
                    className="max-h-[46vh] w-full object-contain"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyValue(active.path, `path-${active.key}`, 'asset path')}
                    className="tactile inline-flex items-center gap-1.5 rounded-[3px] bg-[#B87352] px-3.5 py-1.5 text-[12.5px] text-white hover:bg-[#9F5F41]"
                  >
                    {copiedKey === `path-${active.key}` ? <Check size={13} /> : <Copy size={13} />}
                    Copy path ({active.path})
                  </button>
                  {active.mediaAssetId && (
                    <button
                      type="button"
                      onClick={() => {
                        removeCustomAsset(active.mediaAssetId!)
                        setActive(null)
                      }}
                      className="tactile inline-flex items-center gap-1.5 rounded-[3px] border border-[#B84A39]/35 px-3 py-1.5 text-[12.5px] text-[#B84A39] hover:bg-[#B84A39]/10"
                    >
                      <Trash size={13} />
                      Delete uploaded image
                    </button>
                  )}
                </div>

                <div>
                  <h3 className="text-[12px] font-medium tracking-[0.04em] uppercase text-[#867E74]">
                    Used across the site ({active.usages.length})
                  </h3>
                  <div className="mt-2.5 divide-y divide-[rgba(43,41,38,0.08)] rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/50">
                    {active.usages.map((usage) => (
                      <div
                        key={`${usage.kind}-${usage.id}`}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[13px]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="shrink-0 rounded-[2px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-2 py-0.5 text-[11px] font-medium text-[#5E5850]">
                            {usage.kind}
                          </span>
                          <span className="truncate text-[#262421]">{usage.label}</span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {usage.packageCode && onInspectPackage && (
                            <button
                              type="button"
                              onClick={() => {
                                setActive(null)
                                onInspectPackage(usage.packageCode!)
                              }}
                              className="tactile text-[12px] text-[#8C4E31] hover:underline"
                            >
                              Edit
                            </button>
                          )}
                          <a
                            href={liveSiteUrl(storefrontHref, usage.href)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="tactile inline-flex items-center gap-1 text-[12px] text-[#5E5850] hover:text-[#B87352]"
                          >
                            <span>View</span>
                            <ArrowUpRight size={12} />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
