'use client'

import { useEffect, useRef, useState } from 'react'

interface EditorialRevealProps {
  children: React.ReactNode
  className?: string
}

export function EditorialReveal({ children, className = '' }: EditorialRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const el = ref.current
    if (reduced || !el) {
      setVisible(true)
      return
    }

    const rect = el.getBoundingClientRect()
    // Only animate elements that start below the initial viewport fold
    if (rect.top < window.innerHeight * 0.92) {
      setVisible(true)
      return
    }

    setVisible(false)
    let revealed = false
    const reveal = () => {
      if (revealed) return
      revealed = true
      setVisible(true)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight)) {
          reveal()
          observer.disconnect()
        }
      },
      { rootMargin: '160px 0px', threshold: 0 },
    )
    observer.observe(el)

    // Safety fallback so media can never remain hidden on fast scrolls or unusual viewports
    const onScroll = () => {
      const r = el.getBoundingClientRect()
      if (r.top < window.innerHeight + 120) {
        reveal()
        window.removeEventListener('scroll', onScroll)
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <div ref={ref} data-visible={visible} className={`clip-reveal ${className}`}>
      {children}
    </div>
  )
}
