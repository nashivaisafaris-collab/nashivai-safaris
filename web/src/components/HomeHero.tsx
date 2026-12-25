'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { assetPath } from '@/lib/format'
import type { HeroSlide } from '@/lib/types'

interface HomeHeroProps {
  slides: HeroSlide[]
  headline?: string
  subheadline?: string
}

const FALLBACK_ADVANCE_MS = 9000

function videoPosterPath(videoPath: string): string {
  if (!videoPath.startsWith('/media/')) return ''
  const file = videoPath.split('/').pop() || ''
  const base = file.replace(/\.mp4$/i, '')
  return base ? `/media/posters/${base}.webp` : ''
}

export function HomeHero({
  slides,
  headline = 'Where the wild slows you down.',
  subheadline = 'Private safaris guided by Nashivai',
}: HomeHeroProps) {
  const [activeIdx, setActiveIdx] = useState(0)
  const [isMobile, setIsMobile] = useState(false)
  const [videoFailed, setVideoFailed] = useState<Record<string, boolean>>({})
  const [videoReady, setVideoReady] = useState<Record<string, boolean>>({})
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([])

  const chapters = slides.filter((s) => s.enabled !== false)
  const effectiveChapters = chapters.length > 0 ? chapters : slides
  const safeIdx = effectiveChapters.length > 0 ? activeIdx % effectiveChapters.length : 0
  const activeSlide = effectiveChapters[safeIdx] || effectiveChapters[0]
  const activeSrc = activeSlide
    ? isMobile && activeSlide.videoMobile
      ? activeSlide.videoMobile
      : activeSlide.video
    : ''
  const activeReady = Boolean(activeSrc && (videoReady[activeSrc] || videoFailed[activeSrc]))

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(max-width: 767px)')
    const sync = () => setIsMobile(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  const advanceNext = useCallback(() => {
    if (effectiveChapters.length < 2) return
    setActiveIdx((prev) => (prev + 1) % effectiveChapters.length)
  }, [effectiveChapters.length])

  useEffect(() => {
    videoRefs.current.forEach((vid, idx) => {
      if (!vid) return
      if (idx === safeIdx) {
        try {
          vid.currentTime = 0
        } catch {
          // Ignore seek errors before metadata loads
        }
        const playPromise = vid.play()
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {})
        }
      } else {
        vid.pause()
      }
    })
  }, [safeIdx, isMobile, effectiveChapters.length])

  useEffect(() => {
    if (!activeSlide || effectiveChapters.length < 2) return
    if (!videoFailed[activeSrc]) return
    const timer = window.setTimeout(advanceNext, FALLBACK_ADVANCE_MS)
    return () => window.clearTimeout(timer)
  }, [activeSlide, activeSrc, videoFailed, effectiveChapters.length, advanceNext])

  return (
    <section className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-hidden bg-[#1D1C19] text-white">
      {/* Full-bleed crossfading HD wildlife film layers */}
      <div className="absolute inset-0">
        {effectiveChapters.map((slide, idx) => {
          const isActive = idx === safeIdx
          const src = isMobile && slide.videoMobile ? slide.videoMobile : slide.video
          const poster = slide.poster || videoPosterPath(src) || assetPath(slide.pic)
          const failed = videoFailed[src]
          const ready = videoReady[src]
          const nextIdx = (safeIdx + 1) % Math.max(1, effectiveChapters.length)
          // Only attach src on active slide immediately; defer next slide until active is ready
          const shouldAttachVideo = isActive || (activeReady && idx === nextIdx)
          return (
            <div
              key={`${slide.id}-${idx}`}
              aria-hidden={!isActive}
              style={{
                opacity: isActive ? 1 : 0,
                transition: 'opacity 760ms var(--ease-in-out)',
              }}
              className="pointer-events-none absolute inset-0"
            >
              {/* Immediate high-priority poster layer for instant LCP on first paint */}
              {(!ready || failed) && (
                <img
                  src={poster}
                  alt={isActive ? slide.location : ''}
                  fetchPriority={isActive ? 'high' : 'low'}
                  loading={isActive ? 'eager' : 'lazy'}
                  decoding={isActive ? 'sync' : 'async'}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}
              {!failed && shouldAttachVideo && (
                <video
                  key={src}
                  ref={(el) => {
                    videoRefs.current[idx] = el
                  }}
                  src={src}
                  autoPlay={isActive}
                  muted
                  loop={effectiveChapters.length <= 1}
                  playsInline
                  preload={isActive ? 'auto' : 'metadata'}
                  poster={poster}
                  onCanPlay={() =>
                    setVideoReady((prev) => (prev[src] ? prev : { ...prev, [src]: true }))
                  }
                  onEnded={() => {
                    if (idx === safeIdx) advanceNext()
                  }}
                  onError={() => setVideoFailed((prev) => ({ ...prev, [src]: true }))}
                  className="relative h-full w-full object-cover"
                />
              )}
            </div>
          )
        })}

        {/* Subtle editorial scrims preserving sharp detail while keeping typography legible */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#1D1C19]/48 via-[#1D1C19]/14 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-[#1D1C19]/10" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-[#1D1C19]/64 via-[#1D1C19]/20 to-transparent" />
      </div>

      {/* Top spacer for fixed transparent header */}
      <div className="h-[76px] shrink-0" />

      {/* Centered poetic editorial headline */}
      <div className="relative z-10 mx-auto flex max-w-[820px] flex-1 flex-col items-center justify-center px-6 text-center">
        <h1 className="pb-1 font-editorial text-[34px] font-light leading-[1.08] tracking-[-0.01em] text-white drop-shadow-[0_2px_20px_rgba(29,28,25,0.3)] sm:text-[46px] lg:text-[58px]">
          {headline}
        </h1>
      </div>

      {/* Quiet bottom whisper & minimal scene chapter selector */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-col items-center gap-5 px-5 pb-9 text-center sm:px-8 sm:pb-11">
        <p className="text-[13.5px] font-light tracking-[0.04em] text-white/92 sm:text-[14.5px]">
          {subheadline}
        </p>

        {effectiveChapters.length > 1 && (
          <div
            role="tablist"
            aria-label="Wildlife film scenes"
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 sm:gap-x-8"
          >
            {effectiveChapters.map((slide, idx) => {
              const active = idx === safeIdx
              const label = slide.label || slide.location
              return (
                <button
                  key={`${slide.id}-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveIdx(idx)}
                  className={`tactile group flex flex-col items-center gap-1.5 py-1 text-[12.5px] font-light tracking-[0.03em] ${
                    active ? 'text-white' : 'text-white/65 hover:text-white/95'
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`h-[1.5px] rounded-full transition-[width,background-color] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                      active ? 'w-7 bg-[#E3A98A]' : 'w-2 bg-white/35 group-hover:w-4'
                    }`}
                  />
                </button>
              )
            })}
          </div>
        )}

        <span className="sr-only">{activeSlide?.location}</span>
      </div>
    </section>
  )
}
