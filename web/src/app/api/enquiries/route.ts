import { after, NextResponse } from 'next/server'
import { sendEnquiryNotificationEmails } from '@/lib/mail/resend'
import { notifyTeamOfEnquiry } from '@/lib/mail/teamNotifications'
import { broadcastAdminEvent } from '@/lib/realtime'
import { createEnquiry } from '@/lib/store'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    const reply = typeof body?.reply === 'string' ? body.reply.trim() : ''
    const kind = body?.kind === 'contact' ? 'contact' : 'planner'
    if (name.length < 2 || reply.length < 3) {
      return NextResponse.json({ error: 'Please provide your name and a valid email or WhatsApp number.' }, { status: 400 })
    }
    const created = await createEnquiry({
      kind,
      name,
      reply,
      message: typeof body?.message === 'string' ? body.message : '',
      packageCode: typeof body?.packageCode === 'string' && body.packageCode.trim() ? body.packageCode.trim().toUpperCase() : null,
      preferences: body?.preferences && typeof body.preferences === 'object' ? body.preferences : {},
    })
    after(() => broadcastAdminEvent('enquiry', { kind }))
    after(() => notifyTeamOfEnquiry(created))
    await sendEnquiryNotificationEmails(created).catch(() => {})
    return NextResponse.json({ ok: true, id: created.id, refCode: created.refCode, enquiry: created }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not submit enquiry. Please check your input.' }, { status: 400 })
  }
}
