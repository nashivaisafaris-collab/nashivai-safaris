'use client'

import posthog from 'posthog-js'

export function trackEvent(event: string, properties?: Record<string, unknown>) {
  if (typeof window === 'undefined') return
  try {
    if (!posthog.__loaded) return
    posthog.capture(event, properties)
  } catch {
    // Non-blocking analytics capture
  }
}
