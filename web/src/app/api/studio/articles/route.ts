import { NextResponse } from 'next/server'
import { createArticle } from '@/lib/store'
import { isSafeMediaUrl } from '@/lib/storeDefaults'
import { requireStudioApiAuth } from '@/lib/studioAuth'
import type { PicRef } from '@/lib/types'

function parsePic(value: unknown): PicRef | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (/^\d+$/.test(trimmed)) return Number(trimmed)
    if (isSafeMediaUrl(trimmed)) return trimmed
  }
  return undefined
}

export async function POST(req: Request) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied

  try {
    const body = await req.json()
    const title = typeof body?.title === 'string' ? body.title.trim() : ''
    const text = typeof body?.body === 'string' ? body.body.trim() : ''
    if (title.length < 3 || text.length < 20) {
      return NextResponse.json(
        { error: 'Story title (3+ chars) and article body (20+ chars) are required.' },
        { status: 400 },
      )
    }

    const created = createArticle({
      title,
      body: text,
      category: typeof body.category === 'string' ? body.category.trim() : undefined,
      pic: parsePic(body.pic),
    })
    return NextResponse.json(created, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not create journal story.' }, { status: 400 })
  }
}
