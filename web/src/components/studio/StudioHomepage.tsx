'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Eye,
  EyeSlash,
  FilmStrip,
  FloppyDisk,
  Globe,
  House,
  Plus,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react'
import type {
  FooterResource,
  HeroSlide,
  HomeContent,
  MediaAssetItem,
  StudioPayload,
} from '@/lib/types'
import { useToast } from '../ToastProvider'
import { liveSiteUrl, STUDIO_INPUT_CLASS, STUDIO_TEXTAREA_CLASS } from './studioHelpers'
import { type PhotoChoice, StudioPhotoPicker } from './StudioPhotoPicker'

interface StudioHomepageProps {
  data: StudioPayload
  photoChoices: PhotoChoice[]
  storefrontHref: string
  onHomeUpdated: (result: {
    homeContent: HomeContent
    heroSlides: HeroSlide[]
    allHeroSlides: HeroSlide[]
  }) => void
  onMediaCreated: (asset: MediaAssetItem) => void
}

type HomeTab = 'videos' | 'sections' | 'resources'

export function StudioHomepage({
  data,
  photoChoices,
  storefrontHref,
  onHomeUpdated,
  onMediaCreated,
}: StudioHomepageProps) {
  const { toast } = useToast()
  const [tab, setTab] = useState<HomeTab>('videos')
  const [slides, setSlides] = useState<HeroSlide[]>(data.allHeroSlides)
  const [home, setHome] = useState<HomeContent>(data.homeContent)
  const [saving, setSaving] = useState(false)
  const [uploadingSlideIdx, setUploadingSlideIdx] = useState<number | null>(null)
  const videoFileInputRef = useRef<HTMLInputElement | null>(null)
  const uploadTargetRef = useRef<{ idx: number; field: 'video' | 'videoMobile' } | null>(null)

  useEffect(() => {
    setSlides(data.allHeroSlides)
    setHome(data.homeContent)
  }, [data.allHeroSlides, data.homeContent])

  const videoAssets = useMemo(
    () => data.mediaLibrary.filter((m) => m.kind === 'video'),
    [data.mediaLibrary],
  )

  const publishedTrips = useMemo(
    () => data.allTrips.filter((t) => t.status === 'published'),
    [data.allTrips],
  )

  const saveAll = async (nextHome = home, nextSlides = slides, label = 'Homepage updated live') => {
    if (nextSlides.length === 0) {
      toast({ title: 'Keep at least one hero video scene', tone: 'warning' })
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/studio/home', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ homeContent: nextHome, heroSlides: nextSlides }),
      })
      const json = await res.json()
      if (!res.ok) {
        toast({ title: json?.error || 'Could not save homepage changes', tone: 'error' })
        return
      }
      onHomeUpdated(json)
      toast({ title: label, description: 'Live immediately on the public site.', tone: 'success' })
    } catch {
      toast({ title: 'Network error while saving homepage', tone: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const updateSlide = (idx: number, patch: Partial<HeroSlide>) => {
    setSlides((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)))
  }

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= slides.length) return
    setSlides((prev) => {
      const copy = [...prev]
      const [item] = copy.splice(idx, 1)
      copy.splice(target, 0, item)
      return copy
    })
  }

  const addSlide = () => {
    const firstUnused =
      videoAssets.find((v) => !slides.some((s) => s.video === v.url)) || videoAssets[0]
    const next: HeroSlide = {
      id: `slide-${Date.now()}`,
      label: firstUnused?.label.split('(')[0].trim() || `Scene ${slides.length + 1}`,
      location: firstUnused?.label.split('(')[0].trim() || 'East Africa',
      coords: '',
      video: firstUnused?.url || '/media/hero-serengeti.mp4',
      videoMobile: firstUnused?.mobileUrl || '',
      poster: firstUnused?.poster || '/assets/72.webp',
      pic: 72,
      kicker: 'Private African safaris',
      headline: '',
      description: '',
      enabled: true,
    }
    setSlides((prev) => [...prev, next])
  }

  const removeSlide = (idx: number) => {
    if (slides.length <= 1) {
      toast({ title: 'At least one hero video is required', tone: 'warning' })
      return
    }
    setSlides((prev) => prev.filter((_, i) => i !== idx))
  }

  const triggerVideoUpload = (idx: number, field: 'video' | 'videoMobile') => {
    uploadTargetRef.current = { idx, field }
    videoFileInputRef.current?.click()
  }

  const handleVideoFileChange = async (file: File) => {
    const target = uploadTargetRef.current
    if (!target) return
    setUploadingSlideIdx(target.idx)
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
      const created = json as MediaAssetItem
      onMediaCreated(created)
      updateSlide(target.idx, { [target.field]: created.url })
      toast({
        title: 'Video uploaded',
        description: 'Click Save Hero & Videos to publish it live.',
        tone: 'success',
      })
    } catch {
      toast({ title: 'Video upload failed', tone: 'error' })
    } finally {
      setUploadingSlideIdx(null)
      if (videoFileInputRef.current) videoFileInputRef.current.value = ''
    }
  }

  const updateResource = (idx: number, patch: Partial<FooterResource>) => {
    setHome((prev) => ({
      ...prev,
      footerResources: prev.footerResources.map((r, i) => (i === idx ? { ...r, ...patch } : r)),
    }))
  }

  const moveResource = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= home.footerResources.length) return
    setHome((prev) => {
      const copy = [...prev.footerResources]
      const [item] = copy.splice(idx, 1)
      copy.splice(target, 0, item)
      return { ...prev, footerResources: copy }
    })
  }

  const addResource = () => {
    setHome((prev) => ({
      ...prev,
      footerResources: [
        ...prev.footerResources,
        {
          id: `res-${Date.now()}`,
          abbr: 'NEW',
          name: 'Tourism Organization Name',
          href: 'https://',
          icon: '/assets/lion-favicon.png',
        },
      ],
    }))
  }

  const removeResource = (idx: number) => {
    setHome((prev) => ({
      ...prev,
      footerResources: prev.footerResources.filter((_, i) => i !== idx),
    }))
  }

  const TABS: { id: HomeTab; label: string; count?: number; icon: typeof FilmStrip }[] = [
    { id: 'videos', label: 'Hero Videos & Headline', count: slides.length, icon: FilmStrip },
    { id: 'sections', label: 'Homepage Sections', icon: House },
    {
      id: 'resources',
      label: 'Footer Resources Slider',
      count: home.footerResources.length,
      icon: Globe,
    },
  ]

  return (
    <div className="space-y-6">
      <input
        ref={videoFileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleVideoFileChange(f)
        }}
      />

      {/* Sub-tabs + Live Preview Link */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(43,41,38,0.12)] pb-3">
        <div role="tablist" className="flex flex-wrap items-center gap-1.5">
          {TABS.map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`tactile inline-flex items-center gap-2 rounded-[4px] border px-3.5 py-2 text-[13px] ${
                  active
                    ? 'border-[#1D1C19] bg-[#1D1C19] font-normal text-[#FCFBF8]'
                    : 'border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.28)] hover:text-[#262421]'
                }`}
              >
                <Icon size={15} className={active ? 'text-[#E3A98A]' : 'text-[#867E74]'} />
                <span>{item.label}</span>
                {typeof item.count === 'number' && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 tabular-nums text-[10.5px] leading-none ${
                      active ? 'bg-white/15 text-[#F4F1EC]' : 'bg-[#EAE4DA] text-[#5E5850]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <a
          href={liveSiteUrl(storefrontHref, '/')}
          target="_blank"
          rel="noopener noreferrer"
          className="tactile inline-flex h-9 items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3 text-[12.5px] text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
        >
          <span>Open live homepage</span>
          <ArrowUpRight size={13} />
        </a>
      </div>

      {/* TAB 1: HERO VIDEOS & HEADLINE */}
      {tab === 'videos' && (
        <div className="space-y-6">
          <section className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 sm:p-6">
            <h2 className="font-editorial text-[24px] font-light text-[#262421]">
              Hero Title Overlay
            </h2>
            <p className="mt-0.5 text-[12.5px] font-light text-[#5E5850]">
              Displayed over the full-bleed wildlife cinema reels on the homepage.
            </p>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                  Main Hero Headline
                </label>
                <input
                  type="text"
                  value={home.heroHeadline}
                  onChange={(e) => setHome((p) => ({ ...p, heroHeadline: e.target.value }))}
                  className={STUDIO_INPUT_CLASS}
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                  Bottom Whisper Subtitle
                </label>
                <input
                  type="text"
                  value={home.heroSubheadline}
                  onChange={(e) => setHome((p) => ({ ...p, heroSubheadline: e.target.value }))}
                  className={STUDIO_INPUT_CLASS}
                />
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-editorial text-[26px] font-light text-[#262421]">
                  Homepage Hero Videos ({slides.length})
                </h2>
                <p className="text-[12.5px] font-light text-[#5E5850]">
                  Swap any video from the bundled HD wildlife reels, upload a new MP4/WebM clip, or paste a hosted video URL. Reorder or toggle chapters anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={addSlide}
                className="tactile inline-flex items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-3.5 py-2 text-[12.5px] text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
              >
                <Plus size={14} />
                <span>Add hero video</span>
              </button>
            </div>

            <div className="space-y-4">
              {slides.map((slide, idx) => (
                <article
                  key={slide.id}
                  className={`rounded-[4px] border bg-[#FCFBF8] p-4 sm:p-5 ${
                    slide.enabled === false
                      ? 'border-dashed border-[rgba(43,41,38,0.18)] opacity-70'
                      : 'border-[rgba(43,41,38,0.14)]'
                  }`}
                >
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(43,41,38,0.1)] pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EAE4DA] tabular-nums text-[11.5px] font-medium text-[#262421]">
                        {idx + 1}
                      </span>
                      <span className="font-editorial text-[21px] font-normal text-[#262421]">
                        {slide.label || slide.location || `Scene ${idx + 1}`}
                      </span>
                      <span
                        className={`rounded-[2px] px-2 py-0.5 text-[10.5px] font-medium ${
                          slide.enabled === false
                            ? 'bg-[#EAE4DA] text-[#867E74]'
                            : 'bg-[#6B7A5E]/14 text-[#4B5841]'
                        }`}
                      >
                        {slide.enabled === false ? 'Hidden' : 'Active'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSlide(idx, -1)}
                        aria-label="Move scene up"
                        className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] text-[#5E5850] hover:border-[#B87352] disabled:opacity-35"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === slides.length - 1}
                        onClick={() => moveSlide(idx, 1)}
                        aria-label="Move scene down"
                        className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] text-[#5E5850] hover:border-[#B87352] disabled:opacity-35"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSlide(idx, { enabled: slide.enabled === false })}
                        className="tactile inline-flex h-8 items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] px-2.5 text-[11.5px] text-[#5E5850] hover:border-[#B87352]"
                      >
                        {slide.enabled === false ? <Eye size={13} /> : <EyeSlash size={13} />}
                        <span>{slide.enabled === false ? 'Show' : 'Hide'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSlide(idx)}
                        aria-label="Delete scene"
                        className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.14)] text-[#867E74] hover:border-[#B84A39]/40 hover:text-[#B84A39]"
                      >
                        <Trash size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-5 lg:grid-cols-12">
                    {/* Live Video Preview */}
                    <div className="lg:col-span-4">
                      <div className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#1D1C19]">
                        <video
                          key={slide.video}
                          src={slide.video}
                          poster={slide.poster}
                          controls
                          muted
                          playsInline
                          preload="metadata"
                          className="aspect-video w-full object-cover"
                        />
                      </div>
                      <p className="mt-1.5 truncate font-mono text-[11px] text-[#867E74]">
                        {slide.video}
                      </p>
                    </div>

                    {/* Video & Metadata Controls */}
                    <div className="space-y-3.5 lg:col-span-8">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
                            Chapter Tab Label
                          </label>
                          <input
                            type="text"
                            value={slide.label}
                            onChange={(e) => updateSlide(idx, { label: e.target.value })}
                            placeholder="Serengeti"
                            className={STUDIO_INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
                            Location Caption
                          </label>
                          <input
                            type="text"
                            value={slide.location}
                            onChange={(e) => updateSlide(idx, { location: e.target.value })}
                            placeholder="Serengeti Plains"
                            className={STUDIO_INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
                            Coordinates
                          </label>
                          <input
                            type="text"
                            value={slide.coords}
                            onChange={(e) => updateSlide(idx, { coords: e.target.value })}
                            placeholder="2.33°S, 34.83°E"
                            className={STUDIO_INPUT_CLASS}
                          />
                        </div>
                      </div>

                      {/* Quick Pick from Library */}
                      <div>
                        <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
                          Choose from Video Library (auto-fills mobile reel &amp; poster)
                        </label>
                        <select
                          value={videoAssets.some((v) => v.url === slide.video) ? slide.video : ''}
                          onChange={(e) => {
                            const picked = videoAssets.find((v) => v.url === e.target.value)
                            if (!picked) return
                            updateSlide(idx, {
                              video: picked.url,
                              videoMobile: picked.mobileUrl || '',
                              poster: picked.poster || slide.poster,
                            })
                          }}
                          className={STUDIO_INPUT_CLASS}
                        >
                          <option value="">Custom video URL / uploaded file...</option>
                          {videoAssets.map((v) => (
                            <option key={v.id} value={v.url}>
                              {v.label} ({v.source === 'builtin' ? 'Bundled HD' : v.source})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
                            Desktop Video URL (MP4/WebM)
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={slide.video}
                              onChange={(e) => updateSlide(idx, { video: e.target.value })}
                              placeholder="/media/hero-serengeti.mp4 or https://..."
                              className={STUDIO_INPUT_CLASS}
                            />
                            <button
                              type="button"
                              disabled={uploadingSlideIdx === idx}
                              onClick={() => triggerVideoUpload(idx, 'video')}
                              className="tactile inline-flex h-9 shrink-0 items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC] px-2.5 text-[12px] text-[#262421] hover:border-[#B87352] hover:text-[#B87352] disabled:opacity-50"
                            >
                              <UploadSimple size={14} />
                              <span>{uploadingSlideIdx === idx ? '...' : 'Upload'}</span>
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
                            Mobile Video URL (optional)
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={slide.videoMobile}
                              onChange={(e) => updateSlide(idx, { videoMobile: e.target.value })}
                              placeholder="Leave blank to use desktop video"
                              className={STUDIO_INPUT_CLASS}
                            />
                            <button
                              type="button"
                              disabled={uploadingSlideIdx === idx}
                              onClick={() => triggerVideoUpload(idx, 'videoMobile')}
                              className="tactile inline-flex h-9 shrink-0 items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC] px-2.5 text-[12px] text-[#262421] hover:border-[#B87352] hover:text-[#B87352] disabled:opacity-50"
                            >
                              <UploadSimple size={14} />
                            </button>
                          </div>
                        </div>
                      </div>

                      <StudioPhotoPicker
                        label="Poster / Fallback Image"
                        value={slide.poster || slide.pic}
                        onChange={(next) =>
                          updateSlide(idx, {
                            poster: typeof next === 'string' ? next : `/assets/${next}.webp`,
                            pic: next,
                          })
                        }
                        choices={photoChoices}
                        onUploaded={onMediaCreated}
                        compact
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() => saveAll(home, slides, 'Homepage hero & videos saved live')}
                className="tactile inline-flex items-center gap-2 rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13.5px] text-white hover:bg-[#9F5F41] disabled:opacity-60"
              >
                <FloppyDisk size={15} />
                <span>{saving ? 'Saving...' : 'Save Hero & Videos'}</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: HOMEPAGE SECTIONS & SIGNATURE SAFARIS */}
      {tab === 'sections' && (
        <div className="max-w-[920px] space-y-6">
          {/* Signature Safaris Picker */}
          <section className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 sm:p-6">
            <h2 className="font-editorial text-[24px] font-light text-[#262421]">
              Signature Safaris Spread
            </h2>
            <p className="mt-0.5 text-[12.5px] font-light text-[#5E5850]">
              Choose the 4 safaris highlighted on the homepage (Slot 1 is the wide lead feature; Slots 2–4 are the portrait cards).
            </p>
            <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
              {[0, 1, 2, 3].map((slotIdx) => {
                const currentCode = home.featuredTripCodes[slotIdx] || ''
                return (
                  <div key={slotIdx}>
                    <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                      {slotIdx === 0 ? 'Lead Feature (Wide)' : `Portrait Card #${slotIdx}`}
                    </label>
                    <select
                      value={currentCode}
                      onChange={(e) => {
                        const next = [...home.featuredTripCodes]
                        while (next.length < 4) next.push('')
                        next[slotIdx] = e.target.value
                        setHome((p) => ({ ...p, featuredTripCodes: next.filter(Boolean) }))
                      }}
                      className={STUDIO_INPUT_CLASS}
                    >
                      {publishedTrips.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.id} · {t.title} ({t.days}d)
                        </option>
                      ))}
                    </select>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Sanctuary Promise Section */}
          <section className="space-y-4 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 sm:p-6">
            <div>
              <h2 className="font-editorial text-[24px] font-light text-[#262421]">
                Sanctuary Promise Spread
              </h2>
              <p className="mt-0.5 text-[12.5px] font-light text-[#5E5850]">
                The editorial brand story and photograph displayed below the Africa map preview.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#262421]">Heading</label>
              <input
                type="text"
                value={home.promiseHeading}
                onChange={(e) => setHome((p) => ({ ...p, promiseHeading: e.target.value }))}
                className={STUDIO_INPUT_CLASS}
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                First Paragraph
              </label>
              <textarea
                rows={3}
                value={home.promiseBody1}
                onChange={(e) => setHome((p) => ({ ...p, promiseBody1: e.target.value }))}
                className={STUDIO_TEXTAREA_CLASS}
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                Second Paragraph
              </label>
              <textarea
                rows={3}
                value={home.promiseBody2}
                onChange={(e) => setHome((p) => ({ ...p, promiseBody2: e.target.value }))}
                className={STUDIO_TEXTAREA_CLASS}
              />
            </div>

            <StudioPhotoPicker
              label="Editorial Photograph"
              value={home.promiseImage}
              onChange={(next) =>
                setHome((p) => ({
                  ...p,
                  promiseImage: typeof next === 'string' ? next : `/assets/${next}.webp`,
                }))
              }
              choices={photoChoices}
              onUploaded={onMediaCreated}
            />
          </section>

          {/* Closing Invitation Banner */}
          <section className="space-y-4 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 sm:p-6">
            <h2 className="font-editorial text-[24px] font-light text-[#262421]">
              Closing Invitation Banner
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[12px] font-medium text-[#262421]">Heading</label>
                <input
                  type="text"
                  value={home.closingHeading}
                  onChange={(e) => setHome((p) => ({ ...p, closingHeading: e.target.value }))}
                  className={STUDIO_INPUT_CLASS}
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                  Button Label
                </label>
                <input
                  type="text"
                  value={home.closingCtaLabel}
                  onChange={(e) => setHome((p) => ({ ...p, closingCtaLabel: e.target.value }))}
                  className={STUDIO_INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                Supporting Text
              </label>
              <textarea
                rows={2}
                value={home.closingBody}
                onChange={(e) => setHome((p) => ({ ...p, closingBody: e.target.value }))}
                className={STUDIO_TEXTAREA_CLASS}
              />
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() => saveAll(home, slides, 'Homepage sections saved live')}
              className="tactile inline-flex items-center gap-2 rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13.5px] text-white hover:bg-[#9F5F41] disabled:opacity-60"
            >
              <FloppyDisk size={15} />
              <span>{saving ? 'Saving...' : 'Save Homepage Sections'}</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: FOOTER TOURISM RESOURCES SLIDER */}
      {tab === 'resources' && (
        <div className="max-w-[960px] space-y-5">
          <section className="space-y-4 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-editorial text-[24px] font-light text-[#262421]">
                  Footer Tourism &amp; Conservation Slider
                </h2>
                <p className="mt-0.5 text-[12.5px] font-light text-[#5E5850]">
                  Controls the auto-gliding slider strip in the site footer. Add, edit, reorder, or remove any resource link.
                </p>
              </div>
              <button
                type="button"
                onClick={addResource}
                className="tactile inline-flex items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC] px-3.5 py-2 text-[12.5px] text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
              >
                <Plus size={14} />
                <span>Add resource</span>
              </button>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                  Section Heading
                </label>
                <input
                  type="text"
                  value={home.footerResourcesHeading}
                  onChange={(e) =>
                    setHome((p) => ({ ...p, footerResourcesHeading: e.target.value }))
                  }
                  className={STUDIO_INPUT_CLASS}
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#262421]">
                  Disclaimer Note
                </label>
                <input
                  type="text"
                  value={home.footerResourcesNote}
                  onChange={(e) => setHome((p) => ({ ...p, footerResourcesNote: e.target.value }))}
                  className={STUDIO_INPUT_CLASS}
                />
              </div>
            </div>
          </section>

          <div className="space-y-3">
            {home.footerResources.map((org, idx) => (
              <div
                key={org.id}
                className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-white p-0.5">
                      <img src={org.icon} alt="" className="h-full w-full object-contain" />
                    </span>
                    <span className="text-[13.5px] font-medium text-[#262421]">
                      {org.abbr || `Resource #${idx + 1}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveResource(idx, -1)}
                      aria-label="Move resource up"
                      className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] text-[#5E5850] disabled:opacity-35"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === home.footerResources.length - 1}
                      onClick={() => moveResource(idx, 1)}
                      aria-label="Move resource down"
                      className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] text-[#5E5850] disabled:opacity-35"
                    >
                      <ArrowDown size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeResource(idx)}
                      aria-label="Remove resource"
                      className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.14)] text-[#867E74] hover:border-[#B84A39]/40 hover:text-[#B84A39]"
                    >
                      <Trash size={12} />
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
                      Short Label
                    </label>
                    <input
                      type="text"
                      value={org.abbr}
                      onChange={(e) => updateResource(idx, { abbr: e.target.value })}
                      className={STUDIO_INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={org.name}
                      onChange={(e) => updateResource(idx, { name: e.target.value })}
                      className={STUDIO_INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] font-medium text-[#262421]">
                      Website URL
                    </label>
                    <input
                      type="url"
                      value={org.href}
                      onChange={(e) => updateResource(idx, { href: e.target.value })}
                      className={STUDIO_INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="mt-3">
                  <StudioPhotoPicker
                    label="Organization Emblem / Icon"
                    value={org.icon}
                    onChange={(next) =>
                      updateResource(idx, {
                        icon: typeof next === 'string' ? next : `/assets/${next}.webp`,
                      })
                    }
                    choices={photoChoices}
                    onUploaded={onMediaCreated}
                    compact
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() => saveAll(home, slides, 'Footer resources slider saved live')}
              className="tactile inline-flex items-center gap-2 rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13.5px] text-white hover:bg-[#9F5F41] disabled:opacity-60"
            >
              <FloppyDisk size={15} />
              <span>{saving ? 'Saving...' : 'Save Footer Resources'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
