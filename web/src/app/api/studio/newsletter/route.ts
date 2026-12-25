import { NextResponse } from 'next/server'
import { deleteNewsletter, markNewsletterRead } from '@/lib/store'
import { requireStudioApiAuth } from '@/lib/studioAuth'

export async function PATCH(req: Request) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  try {
    const body = await req.json().catch(() => ({}))
    const email = typeof body?.email === 'string' ? body.email : undefined
    const updated = await markNewsletterRead(email)
    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: 'Could not update newsletter state.' }, { status: 400 })
  }
}

export async function DELETE(req: Request) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  try {
    const url = new URL(req.url)
    const email = url.searchParams.get('email') || ''
    if (!email) return NextResponse.json({ error: 'Email is required.' }, { status: 400 })
    const ok = await deleteNewsletter(email)
    if (!ok) return NextResponse.json({ error: 'Subscriber not found.' }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Could not remove subscriber.' }, { status: 400 })
  }
}
