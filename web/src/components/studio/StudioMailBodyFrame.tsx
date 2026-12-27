'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

interface StudioMailBodyFrameProps {
  srcDoc: string
  title: string
}

export function StudioMailBodyFrame({ srcDoc, title }: StudioMailBodyFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const [height, setHeight] = useState(320)

  const measure = useCallback(() => {
    try {
      const doc = iframeRef.current?.contentDocument
      if (!doc) return
      const bodyH = doc.body?.scrollHeight || 0
      const docH = doc.documentElement?.scrollHeight || 0
      const next = Math.min(Math.max(Math.max(bodyH, docH) + 4, 140), 6000)
      setHeight(next)
    } catch {
      // Ignore cross-origin or detached document errors
    }
  }, [])

  useEffect(() => {
    let observer: ResizeObserver | null = null
    let imgElements: HTMLImageElement[] = []
    let disposed = false

    const attach = () => {
      if (disposed) return
      measure()
      try {
        const doc = iframeRef.current?.contentDocument
        if (!doc) return

        if (doc.body && typeof ResizeObserver !== 'undefined') {
          observer?.disconnect()
          observer = new ResizeObserver(() => measure())
          observer.observe(doc.body)
        }

        for (const img of imgElements) {
          img.removeEventListener('load', measure)
          img.removeEventListener('error', measure)
        }
        imgElements = Array.from(doc.querySelectorAll('img'))
        for (const img of imgElements) {
          img.addEventListener('load', measure)
          img.addEventListener('error', measure)
        }
      } catch {
        // Ignore cross-origin or detached document errors
      }
    }

    const iframe = iframeRef.current
    if (iframe) {
      iframe.addEventListener('load', attach)
      attach()
    }
    window.addEventListener('resize', measure)

    return () => {
      disposed = true
      iframe?.removeEventListener('load', attach)
      window.removeEventListener('resize', measure)
      observer?.disconnect()
      for (const img of imgElements) {
        img.removeEventListener('load', measure)
        img.removeEventListener('error', measure)
      }
    }
  }, [srcDoc, measure])

  return (
    <iframe
      ref={iframeRef}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      scrolling="no"
      title={title}
      srcDoc={srcDoc}
      onLoad={measure}
      className="block w-full border-0 bg-white"
      style={{ height }}
    />
  )
}
