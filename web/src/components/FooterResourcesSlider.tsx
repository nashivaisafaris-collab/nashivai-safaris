'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, CaretLeft, CaretRight, Pause, Play } from '@phosphor-icons/react'
import type { FooterResource } from '@/lib/types'

interface FooterResourcesSliderProps {
  heading: string
  note: string
  resources: FooterResource[]
}

const AUTO_SCROLL_PX_PER_SEC = 28

export function FooterResourcesSlider({
  heading,
  note,
  resources,
}: FooterResourcesSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null)
  const pauseUntilRef = useRef<number>(0)
  const hoverPausedRef = useRef<boolean>(false)
  const focusPausedRef = useRef<boolean>(false)
  const [userPaused, setUserPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  const shouldLoop = resources.length > 1
  const items = shouldLoop ? [...resources, ...resources] : resources

  useEffect(() => {
    if (!shouldLoop || userPaused || reducedMotion) return
    let rafId = 0
    let lastTs = 0
    let remainder = 0

    const step = (ts: number) => {
      if (lastTs === 0) lastTs = ts
      const dt = Math.min(64, ts - lastTs)
      lastTs = ts

      const el = trackRef.current
      const isPaused =
        document.hidden ||
        hoverPausedRef.current ||
        focusPausedRef.current ||
        performance.now() < pauseUntilRef.current

      if (el && !isPaused) {
        const half = el.scrollWidth / 2
        if (half > el.clientWidth + 4) {
          remainder += (AUTO_SCROLL_PX_PER_SEC * dt) / 1000
          const delta = Math.floor(remainder)
          if (delta >= 1) {
            remainder -= delta
            el.scrollLeft += delta
            if (el.scrollLeft >= half) {
              el.scrollLeft -= half
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(step)
    }

    rafId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(rafId)
  }, [shouldLoop, userPaused, reducedMotion])

  const nudge = useCallback(
    (direction: 'prev' | 'next') => {
      const el = trackRef.current
      if (!el) return
      pauseUntilRef.current = performance.now() + 2600
      const stepPx = Math.max(270, Math.round(el.clientWidth * 0.55))

      if (shouldLoop) {
        const half = el.scrollWidth / 2
        if (direction === 'prev' && el.scrollLeft < stepPx) {
          el.scrollLeft += half
        } else if (direction === 'next' && el.scrollLeft + stepPx >= half) {
          el.scrollLeft -= half
        }
      }

      el.scrollBy({
        left: direction === 'next' ? stepPx : -stepPx,
        behavior: 'smooth',
      })
    },
    [shouldLoop],
  )

  if (resources.length === 0) return null

  return (
    <div className="mt-12 border-t border-white/12 pt-9">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-[11.5px] font-medium tracking-[0.08em] uppercase text-[#C8C1B6]">
          {heading}
        </h3>

        {shouldLoop && (
          <div className="flex items-center gap-1.5">
            {!reducedMotion && (
              <button
                type="button"
                onClick={() => setUserPaused((p) => !p)}
                aria-label={userPaused ? 'Resume resources slider' : 'Pause resources slider'}
                title={userPaused ? 'Resume auto-scroll' : 'Pause auto-scroll'}
                className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] border border-white/14 bg-white/[0.04] text-[#C8C1B6] hover:border-[#B87352] hover:text-[#E3A98A]"
              >
                {userPaused ? <Play size={13} weight="fill" /> : <Pause size={13} weight="fill" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => nudge('prev')}
              aria-label="Scroll tourism resources left"
              className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] border border-white/14 bg-white/[0.04] text-[#DFD8CE] hover:border-[#B87352] hover:text-[#E3A98A]"
            >
              <CaretLeft size={14} />
            </button>
            <button
              type="button"
              onClick={() => nudge('next')}
              aria-label="Scroll tourism resources right"
              className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] border border-white/14 bg-white/[0.04] text-[#DFD8CE] hover:border-[#B87352] hover:text-[#E3A98A]"
            >
              <CaretRight size={14} />
            </button>
          </div>
        )}
      </div>

      <div
        className="relative mt-5"
        onMouseEnter={() => {
          hoverPausedRef.current = true
        }}
        onMouseLeave={() => {
          hoverPausedRef.current = false
        }}
        onFocusCapture={() => {
          focusPausedRef.current = true
        }}
        onBlurCapture={() => {
          focusPausedRef.current = false
        }}
        onTouchStart={() => {
          pauseUntilRef.current = performance.now() + 4000
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-8 bg-gradient-to-r from-[#1D1C19] to-transparent sm:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-8 bg-gradient-to-l from-[#1D1C19] to-transparent sm:block"
        />

        <div
          ref={trackRef}
          role="region"
          aria-label={heading}
          className="no-scrollbar flex gap-3 overflow-x-auto pb-1"
        >
          {items.map((org, idx) => {
            const isClone = shouldLoop && idx >= resources.length
            return (
              <a
                key={`${org.id}-${idx}`}
                href={org.href}
                target="_blank"
                rel="noreferrer"
                aria-hidden={isClone || undefined}
                tabIndex={isClone ? -1 : undefined}
                className="tactile group flex w-[256px] shrink-0 items-center gap-3 rounded-[4px] border border-white/10 bg-white/[0.03] px-3.5 py-2.5 hover:border-[#B87352]/55 hover:bg-white/[0.06] sm:w-[274px]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-[#FCFBF8] p-1">
                  <img
                    src={org.icon}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium text-[#F4F1EC] group-hover:text-[#E3A98A]">
                    {org.abbr}
                  </span>
                  <span className="block truncate text-[11.5px] font-light text-[#968E83]">
                    {org.name}
                  </span>
                </span>
                <ArrowUpRight
                  size={14}
                  className="shrink-0 text-[#968E83] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#E3A98A]"
                />
              </a>
            )
          })}
        </div>
      </div>

      {note && (
        <p className="mt-4 text-[12px] font-light text-[#968E83]">{note}</p>
      )}
    </div>
  )
}
