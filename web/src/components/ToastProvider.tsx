'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { CheckCircle, Info, WarningCircle, X } from '@phosphor-icons/react'

export type ToastTone = 'success' | 'info' | 'warning' | 'error'

export interface ToastInput {
  title: string
  description?: string
  tone?: ToastTone
  durationMs?: number
}

interface ToastItem extends Required<Pick<ToastInput, 'title' | 'tone'>> {
  id: string
  description?: string
  durationMs: number
  entering: boolean
  exiting: boolean
}

interface ToastContextValue {
  toast: (input: ToastInput | string) => void
  dismiss: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [hovered, setHovered] = useState(false)
  const timersRef = useRef<Map<string, number>>(new Map())

  const dismiss = useCallback((id: string) => {
    const existing = timersRef.current.get(id)
    if (existing) {
      window.clearTimeout(existing)
      timersRef.current.delete(id)
    }
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, exiting: true } : t)))
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 220)
  }, [])

  const scheduleDismiss = useCallback(
    (id: string, ms: number) => {
      const existing = timersRef.current.get(id)
      if (existing) window.clearTimeout(existing)
      const handle = window.setTimeout(() => {
        dismiss(id)
      }, ms)
      timersRef.current.set(id, handle)
    },
    [dismiss],
  )

  const toast = useCallback(
    (input: ToastInput | string) => {
      const normalized: ToastInput =
        typeof input === 'string' ? { title: input, tone: 'success' } : input
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      const durationMs = normalized.durationMs ?? 3400
      const item: ToastItem = {
        id,
        title: normalized.title,
        description: normalized.description,
        tone: normalized.tone ?? 'success',
        durationMs,
        entering: true,
        exiting: false,
      }

      setToasts((prev) => [item, ...prev].slice(0, 3))

      window.requestAnimationFrame(() => {
        setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, entering: false } : t)))
      })

      if (!hovered && document.visibilityState === 'visible') {
        scheduleDismiss(id, durationMs)
      }
    },
    [hovered, scheduleDismiss],
  )

  // Pause toast timers on hover or hidden tab (Sonner principle)
  useEffect(() => {
    const pauseAll = () => {
      timersRef.current.forEach((h) => window.clearTimeout(h))
      timersRef.current.clear()
    }
    const resumeAll = () => {
      toasts.forEach((t) => {
        if (!t.exiting && !timersRef.current.has(t.id)) {
          scheduleDismiss(t.id, Math.max(1500, t.durationMs * 0.65))
        }
      })
    }

    if (hovered) {
      pauseAll()
    } else {
      resumeAll()
    }

    const onVis = () => {
      if (document.visibilityState === 'hidden') pauseAll()
      else if (!hovered) resumeAll()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [hovered, toasts, scheduleDismiss])

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="pointer-events-none fixed top-[74px] right-4 z-[85] flex w-[min(340px,calc(100vw-32px))] flex-col gap-2 sm:top-[88px] sm:right-6"
      >
        {toasts.map((item, idx) => {
          const stackOffset = hovered ? 0 : Math.min(idx, 2) * 4
          const scale = hovered ? 1 : 1 - Math.min(idx, 2) * 0.03
          const translateY = item.entering ? -12 : item.exiting ? -8 : stackOffset

          return (
            <div
              key={item.id}
              role="status"
              style={{
                transform: `translateY(${translateY}px) scale(${item.entering ? 0.96 : scale})`,
                opacity: item.entering || item.exiting ? 0 : Math.max(0.65, 1 - idx * 0.14),
              }}
              className="sanctuary-toast pointer-events-auto relative flex items-start gap-3 rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8]/96 px-4 py-3.5 shadow-[0_14px_40px_rgba(29,28,25,0.14)] backdrop-blur-md"
            >
              <span className="mt-0.5 shrink-0">
                {item.tone === 'success' && (
                  <CheckCircle size={18} weight="fill" className="text-[#B87352]" />
                )}
                {item.tone === 'info' && (
                  <Info size={18} weight="regular" className="text-[#5E5850]" />
                )}
                {item.tone === 'warning' && (
                  <WarningCircle size={18} weight="fill" className="text-[#B87352]" />
                )}
                {item.tone === 'error' && (
                  <WarningCircle size={18} weight="fill" className="text-[#B84A39]" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-medium leading-snug text-[#262421]">{item.title}</p>
                {item.description && (
                  <p className="mt-0.5 text-[12.5px] leading-snug text-[#5E5850]">
                    {item.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
                className="tactile -mr-1 -mt-0.5 rounded-[3px] p-1 text-[#867E74] hover:bg-[#EAE4DA] hover:text-[#262421]"
              >
                <X size={14} weight="regular" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return ctx
}
