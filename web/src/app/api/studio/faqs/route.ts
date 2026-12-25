import { NextResponse } from 'next/server'
import { replaceFaqs } from '@/lib/store'
import { requireStudioApiAuth } from '@/lib/studioAuth'
import type { FaqItem } from '@/lib/types'

export async function PUT(req: Request) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied

  try {
    const body = await req.json()
    if (!Array.isArray(body?.faqs)) {
      return NextResponse.json({ error: 'Expected an array of FAQs.' }, { status: 400 })
    }
    const valid: FaqItem[] = body.faqs.filter(
      (item: unknown): item is FaqItem =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as FaqItem).q === 'string' &&
        typeof (item as FaqItem).a === 'string',
    )
    const saved = await replaceFaqs(valid)
    return NextResponse.json(saved)
  } catch {
    return NextResponse.json({ error: 'Could not update FAQs.' }, { status: 400 })
  }
}
