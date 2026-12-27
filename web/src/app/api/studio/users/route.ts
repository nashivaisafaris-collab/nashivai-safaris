import { NextResponse } from 'next/server'
import {
  createAdminUser,
  getAdminUser,
  isValidEmail,
  listAdminUsers,
  normalizeEmail,
} from '@/lib/adminUsers'
import { isPostgresConfigured } from '@/lib/db'
import { sendTeamWelcomeEmail } from '@/lib/mail/teamNotifications'
import { requireStudioApiAuth } from '@/lib/studioAuth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  try {
    const users = await listAdminUsers()
    return NextResponse.json({
      users,
      databaseReady: isPostgresConfigured(),
      emailReady: Boolean((process.env.RESEND_API_KEY || '').trim()),
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not load users.' },
      { status: 500 },
    )
  }
}

export async function POST(req: Request) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>
    const email = normalizeEmail(typeof body.email === 'string' ? body.email : '')
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
    }
    const rawName = typeof body.name === 'string' ? body.name.trim() : ''
    const name = rawName || email.split('@')[0] || 'Team Member'
    const notifyEnquiries =
      typeof body.notifyEnquiries === 'boolean' ? body.notifyEnquiries : true
    const notifyMail = typeof body.notifyMail === 'boolean' ? body.notifyMail : true

    const created = await createAdminUser({
      name,
      email,
      notifyEnquiries,
      notifyMail,
    })
    const welcomeSent = await sendTeamWelcomeEmail(created)
    const user = welcomeSent ? (await getAdminUser(created.id)) || created : created

    return NextResponse.json({ user, welcomeSent }, { status: 201 })
  } catch (err) {
    const code = (err as { code?: string })?.code
    if (code === 'duplicate') {
      return NextResponse.json({ error: 'This email is already on the team.' }, { status: 409 })
    }
    const msg = err instanceof Error ? err.message : 'Could not add user.'
    if (msg.includes('DATABASE_URL')) {
      return NextResponse.json({ error: msg }, { status: 503 })
    }
    return NextResponse.json({ error: msg }, { status: 400 })
  }
}
