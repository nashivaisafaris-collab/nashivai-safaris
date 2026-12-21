import { useState } from 'react'

const STOREFRONT_ORIGIN = (process.env.NEXT_PUBLIC_STOREFRONT_ORIGIN || '').replace(/\/$/, '')

export function storefrontUrl(path = '/') {
  const normalized = path.startsWith('/') ? path : '/' + path
  return STOREFRONT_ORIGIN ? STOREFRONT_ORIGIN + normalized : normalized
}

export function photoUrl(id: number | string) {
  const version = [267, 274, 278, 284].includes(Number(id)) ? '?v=2' : ''
  return '/assets/' + id + '.webp' + version
}

export function useAdminSave(onSaved: () => void) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)

  async function save(
    path: string,
    body?: unknown,
    method: 'PATCH' | 'POST' | 'DELETE' = 'PATCH',
  ): Promise<boolean> {
    setBusy(true)
    setMessage('')
    setIsError(false)
    try {
      const res = await fetch('/api/admin/' + path, {
        method,
        headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      })
      if (res.status === 401) {
        throw new Error('Your Studio session expired. Please sign in again.')
      }
      if (res.status === 409) {
        throw new Error('Another edit was saved first. Refresh and try again.')
      }
      if (!res.ok) {
        let serverError = ''
        try {
          const payload = (await res.json()) as { error?: string }
          if (payload?.error) serverError = payload.error
        } catch {}
        throw new Error(serverError || 'Could not save changes. Please verify all fields.')
      }
      setMessage(method === 'DELETE' ? 'Removed.' : 'Saved and live.')
      onSaved()
      return true
    } catch (error) {
      setIsError(true)
      setMessage(error instanceof Error ? error.message : 'Connection failed.')
      return false
    } finally {
      setBusy(false)
    }
  }

  return { save, busy, message, isError }
}

export const lines = (text: string) =>
  text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)

export const fieldClass =
  'block mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs transition-[border-color,box-shadow] duration-150 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25'
