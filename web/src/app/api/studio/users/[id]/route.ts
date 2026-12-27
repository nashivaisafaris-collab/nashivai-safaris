import { NextResponse } from 'next/server'
import {
  deleteAdminUser,
  getAdminUser,
  isValidEmail,
  normalizeEmail,
  updateAdminUser,
} from '@/lib/adminUsers'
import { sendTeamWelcomeEmail } from '@/lib/mail/teamNotifications'
import { requireStudioApiAuth } from '@/lib/studioAuth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  try {
    const { id } = await ctx.params
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>
    const patch: Partial<{
      name: string
      email: string
      notifyEnquiries: boolean
      notifyMail: boolean
    }> = {}

    if (typeof body.name === 'string') {
      patch.name = body.name.trim()
    }
    if (typeof body.email === 'string') {
      const email = normalizeEmail(body.email)
      if (!isValidEmail(email)) {
        return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
      }
      patch.email = email
    }
    if (typeof body.notifyEnquiries === 'boolean') {
      patch.notifyEnquiries = body.notifyEnquiries
    }
    if (typeof body.notifyMail === 'boolean') {
      patch.notifyMail = body.notifyMail
    }

    const updated = await updateAdminUser(id, patch)
    if (!updated) return NextResponse.json({ error: 'User not found.' }, { status: 404 })
    return NextResponse.json({ user: updated })
  } catch (err) {
    if ((err as { code?: string })?.code === 'duplicate') {
      return NextResponse.json({ error: 'This email is already on the team.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Invalid user update.' }, { status: 400 })
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  const { id } = await ctx.params
  const removed = await deleteAdminUser(id)
  if (!removed) return NextResponse.json({ error: 'User not found.' }, { status: 404 })
  return NextResponse.json({ ok: true })
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  try {
    const { id } = await ctx.params
    const body = (await req.json().catch(() => ({}))) as { action?: string }
    if (body.action !== 'welcome') {
      return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 })
    }
    const existing = await getAdminUser(id)
    if (!existing) return NextResponse.json({ error: 'User not found.' }, { status: 404 })
    const welcomeSent = await sendTeamWelcomeEmail(existing)
    const user = welcomeSent ? (await getAdminUser(id)) || existing : existing
    return NextResponse.json({ user, welcomeSent })
  } catch {
    return NextResponse.json({ error: 'Could not resend welcome email.' }, { status: 400 })
  }
}
