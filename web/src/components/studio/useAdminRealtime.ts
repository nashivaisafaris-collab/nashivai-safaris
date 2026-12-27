'use client'

import { useEffect, useRef, useState } from 'react'

export type AdminRealtimeStatus = 'off' | 'connecting' | 'live'

export type AdminRealtimeHandler = (
  event: 'mail' | 'enquiry',
  payload: Record<string, unknown>,
) => void

const REALTIME_TOPIC = 'nashivai-admin'

export function useAdminRealtime(onEvent: AdminRealtimeHandler): AdminRealtimeStatus {
  const [status, setStatus] = useState<AdminRealtimeStatus>('off')
  const handlerRef = useRef<AdminRealtimeHandler>(onEvent)

  useEffect(() => {
    handlerRef.current = onEvent
  }, [onEvent])

  useEffect(() => {
    const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim()
    const supabaseAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim()
    if (!supabaseUrl || !supabaseAnonKey) {
      setStatus('off')
      return
    }

    let cancelled = false
    let cleanup: (() => void) | null = null

    setStatus('connecting')

    void import('@supabase/supabase-js')
      .then(({ createClient }) => {
        if (cancelled) return

        const client = createClient(supabaseUrl, supabaseAnonKey, {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
          },
        })

        const channel = client
          .channel(REALTIME_TOPIC, { config: { broadcast: { self: false } } })
          .on('broadcast', { event: '*' }, (msg) => {
            const eventName = msg.event
            if (eventName !== 'mail' && eventName !== 'enquiry') return
            const payload =
              msg.payload && typeof msg.payload === 'object'
                ? (msg.payload as Record<string, unknown>)
                : {}
            handlerRef.current(eventName, payload)
          })
          .subscribe((state) => {
            if (cancelled) return
            if (state === 'SUBSCRIBED') {
              setStatus('live')
            } else if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT' || state === 'CLOSED') {
              setStatus('off')
            }
          })

        cleanup = () => {
          void client.removeChannel(channel)
        }
      })
      .catch(() => {
        if (!cancelled) setStatus('off')
      })

    return () => {
      cancelled = true
      cleanup?.()
    }
  }, [])

  return status
}
