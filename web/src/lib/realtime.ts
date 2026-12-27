const REALTIME_TOPIC = 'nashivai-admin'

export type AdminRealtimeEvent = 'mail' | 'enquiry'

export async function broadcastAdminEvent(
  event: AdminRealtimeEvent,
  payload: Record<string, unknown> = {},
): Promise<void> {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '')
  const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim()
  if (!url || !key) return

  try {
    await fetch(`${url}/realtime/v1/api/broadcast`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        messages: [
          {
            topic: REALTIME_TOPIC,
            event,
            payload: { ...payload, at: new Date().toISOString() },
          },
        ],
      }),
      signal: AbortSignal.timeout(3000),
    })
  } catch {
    // Non-blocking best-effort broadcast; polling remains the fallback.
  }
}
