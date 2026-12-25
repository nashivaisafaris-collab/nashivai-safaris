import { SITE_URL } from './seo'

/**
 * Optional real-time IndexNow ping (Bing / ChatGPT Search index / Yandex / Seznam).
 * Activates automatically whenever INDEXNOW_KEY is configured in production env.
 * Never throws or delays CMS mutations.
 */
export function getIndexNowKey(): string {
  return (process.env.INDEXNOW_KEY || '').trim()
}

export function pingIndexNow(paths: string[] = ['/']): void {
  const key = getIndexNowKey()
  if (!key) return

  let host: string
  try {
    host = new URL(SITE_URL).host
  } catch {
    return
  }
  if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) return

  const urlList = Array.from(
    new Set(
      paths
        .filter(Boolean)
        .map((p) => (p.startsWith('http') ? p : `${SITE_URL}${p.startsWith('/') ? p : `/${p}`}`)),
    ),
  )
  if (urlList.length === 0) return

  void fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host,
      key,
      keyLocation: `${SITE_URL}/indexnow-key.txt`,
      urlList,
    }),
    signal: AbortSignal.timeout(4000),
  }).catch(() => {
    // Non-blocking best-effort notification
  })
}
