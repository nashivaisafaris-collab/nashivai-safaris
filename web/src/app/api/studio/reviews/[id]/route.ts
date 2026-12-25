import { NextResponse } from 'next/server'
import { deleteReview, updateReview } from '@/lib/store'
import { requireStudioApiAuth } from '@/lib/studioAuth'

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  try {
    const { id } = await ctx.params
    const body = await req.json()
    const updated = await updateReview(id, body)
    if (!updated) return NextResponse.json({ error: 'Review not found.' }, { status: 404 })
    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: 'Invalid review update.' }, { status: 400 })
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  const { id } = await ctx.params
  const removed = await deleteReview(id)
  if (!removed) return NextResponse.json({ error: 'Review not found.' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
