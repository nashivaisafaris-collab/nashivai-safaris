'use client'

import React, { useEffect, useRef } from 'react'

function buildFoliageMarkup(veinColor: string, shadeColor: string) {
  return [
    `<path d="M13 33C-1 24 4 9 25 2c-4 9 7 24-12 31Z"/>
     <path d="M13 33C10 19 21 12 25 2c-4 9 7 24-12 31Z" fill="${shadeColor}" opacity=".24"/>
     <g fill="none" stroke="${veinColor}" stroke-linecap="round">
       <path d="M13 33C10 19 21 12 25 2" stroke-width="1.25"/>
       <path d="M13 28Q8 24 7 19m6 8q7-3 10-8m-8 2q-4-4-3-10m3 9q6-2 8-7m-4 1-1-6" stroke-width=".9" opacity=".8"/>
     </g>
     <path d="M13 33q0 3-3 6" fill="none" stroke="currentColor" stroke-linecap="round"/>`,
    `<path d="M7 34C1 14 19 15 27 1c-1 14-5 30-20 33Z"/>
     <path d="M7 34C10 22 24 16 27 1c-1 14-5 30-20 33Z" fill="${shadeColor}" opacity=".24"/>
     <path d="M7 34C10 22 24 16 27 1M10 28l-1-6m2 5 8-4m-3-2v-6m1 5 6-5"
       fill="none" stroke="${veinColor}" stroke-width="1" stroke-linecap="round" opacity=".9"/>
     <path d="M7 33q0 3-2 6" fill="none" stroke="currentColor" stroke-linecap="round"/>`,
    `<path d="M6 39Q18 26 19 8" stroke="currentColor" fill="none" stroke-linecap="round"/>
     <path d="M19 10Q16 4 23 0q2 7-4 10ZM18 16Q10 15 11 5q8 4 7 11ZM16 23Q7 22 6 12q9 2 10 11ZM12 30Q3 30 2 20q9 1 10 10Z"/>
     <path d="M18 16Q20 8 29 9q-2 7-11 7ZM16 23q5-8 14-5-4 7-14 5ZM12 30q5-7 15-3-5 6-15 3Z"/>
     <path d="M19 14l7-4m-9 12 9-3m-12 11 9-2M16 21l-7-6m3 14-7-6"
       fill="none" stroke="${veinColor}" stroke-width="1" opacity=".75"/>`,
  ]
}

export function FooterLeaves({
  colors = ['#B87352', '#8B9467', '#D6B083', '#7A6B58', '#C98A64'],
  veinColor = '#F4F1EC',
  shadeColor = '#1D1C19',
}: {
  colors?: string[]
  veinColor?: string
  shadeColor?: string
}) {
  const layerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const layer = layerRef.current
    const footer = layer?.closest('footer')
    if (!layer || !footer || typeof Element === 'undefined' || !Element.prototype.animate) return

    const motionPref = window.matchMedia('(prefers-reduced-motion: reduce)')
    const foliage = buildFoliageMarkup(veinColor, shadeColor)
    const between = (min: number, max: number) => min + Math.random() * (max - min)
    const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)]
    let last: { x: number; y: number; time: number; spacing: number } | null = null

    const onMotionChange = () => {
      if (motionPref.matches) layer.replaceChildren()
    }
    const onLeave = () => {
      last = null
    }
    const onMove = (event: PointerEvent) => {
      if (
        event.pointerType !== 'mouse' ||
        event.buttons ||
        motionPref.matches ||
        layer.childElementCount >= 28
      ) {
        return
      }
      const { clientX: x, clientY: y, timeStamp: time } = event
      const dx = last ? x - last.x : 0
      const dy = last ? y - last.y : 0
      if (last && (time - last.time < 82 || Math.hypot(dx, dy) < last.spacing)) return
      const wind = last ? Math.max(-1, Math.min(1, dx / Math.max(1, time - last.time))) : 0
      last = { x, y, time, spacing: between(28, 46) }

      const bounds = layer.getBoundingClientRect()
      const size = between(25, 41)
      const leaf = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      leaf.setAttribute('viewBox', '0 0 32 40')
      leaf.setAttribute('fill', 'currentColor')
      leaf.style.position = 'absolute'
      leaf.style.pointerEvents = 'none'
      leaf.style.color = pick(colors)
      leaf.style.width = `${size * 0.8}px`
      leaf.style.height = `${size}px`
      leaf.style.left = `${x - bounds.left - size * 0.4}px`
      leaf.style.top = `${y - bounds.top - size * 0.5}px`
      leaf.style.willChange = 'transform, opacity'
      leaf.innerHTML = pick(foliage)
      layer.append(leaf)

      const phase = between(0, 2 * Math.PI)
      const sway = between(14, 34)
      const cycles = between(1, 1.65) * 2 * Math.PI
      const fall = between(150, 245)
      const turn = pick([-1, 1]) * between(85, 205)
      const drift = wind * 38 + between(-22, 22)
      const frames = Array.from({ length: 33 }, (_, i) => {
        const t = i / 32
        const wave = phase + t * cycles
        const across = drift * (1 - Math.exp(-5 * t)) + sway * (Math.sin(wave) - Math.sin(phase))
        const down = fall * t * (0.55 + 0.45 * t) - 14 * Math.sin(t * Math.PI)
        const angle = (phase * 180) / Math.PI + turn * t + 40 * Math.cos(wave)
        const tilt = 56 * Math.sin(wave * 1.5)
        return {
          transform: `translate3d(${across}px, ${down}px, 0) rotate(${angle}deg) rotateY(${tilt}deg)`,
          opacity: 0.68 * Math.min(1, t * 12, (1 - t) * 2.3),
        }
      })
      leaf.animate(frames, { duration: between(1750, 2300) }).onfinish = () => leaf.remove()
    }

    motionPref.addEventListener('change', onMotionChange)
    footer.addEventListener('pointerleave', onLeave)
    footer.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      motionPref.removeEventListener('change', onMotionChange)
      footer.removeEventListener('pointerleave', onLeave)
      footer.removeEventListener('pointermove', onMove)
      layer.replaceChildren()
    }
  }, [colors, veinColor, shadeColor])

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
    />
  )
}
