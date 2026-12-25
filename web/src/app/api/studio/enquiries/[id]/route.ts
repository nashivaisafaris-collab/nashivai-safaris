import { NextResponse } from 'next/server'
import { deleteEnquiry, updateEnquiry } from '@/lib/store'
import { requireStudioApiAuth } from '@/lib/studioAuth'
import type { EnquiryStatus } from '@/lib/types'

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  try {
    const { id } = await ctx.params
    const body = await req.json()
    const patch: { status?: EnquiryStatus; isRead?: boolean; adminNotes?: string } = {}
    if (body.status && ['new', 'in_progress', 'replied', 'archived'].includes(body.status)) {
      patch.status = body.status as EnquiryStatus
    }
    if (typeof body.isRead === 'boolean') patch.isRead = body.isRead
    if (typeof body.adminNotes === 'string') patch.adminNotes = body.adminNotes

    const updated = await updateEnquiry(id, patch)
    if (!updated) return NextResponse.json({ error: 'Enquiry not found.' }, { status: 404 })
    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: 'Invalid enquiry update.' }, { status: 400 })
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  const { id } = await ctx.params
  const removed = await deleteEnquiry(id)
  if (!removed) return NextResponse.json({ error: 'Enquiry not found.' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
