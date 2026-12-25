import { NextResponse } from 'next/server'
import { getIndexNowKey } from '@/lib/indexNow'

export const dynamic = 'force-dynamic'

/**
 * Root-level IndexNow verification key file (`https://nashivaisafaris.com/indexnow-key.txt`).
 * Hosting at the root directory authorizes IndexNow submissions for every route on the site.
 */
export async function GET() {
  const key = getIndexNowKey()
  if (!key) {
    return new NextResponse('IndexNow key not configured.', { status: 404 })
  }
  return new NextResponse(key, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  })
}
