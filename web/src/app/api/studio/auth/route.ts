import { NextResponse } from 'next/server'
import {
  createSessionToken,
  isCurrentStudioRequestAuthenticated,
  isStudioAuthRequired,
  isStudioPasswordConfigured,
  STUDIO_COOKIE_NAME,
  STUDIO_SESSION_TTL_SEC,
  verifyStudioPassword,
} from '@/lib/studioAuth'

export const dynamic = 'force-dynamic'

export async function GET() {
  const authenticated = await isCurrentStudioRequestAuthenticated()
  return NextResponse.json(
    {
      authRequired: isStudioAuthRequired(),
      authenticated,
      passwordConfigured: isStudioPasswordConfigured(),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export async function POST(req: Request) {
  if (!isStudioAuthRequired()) {
    return NextResponse.json({ ok: true })
  }
  if (!isStudioPasswordConfigured()) {
    return NextResponse.json(
      { error: 'ADMIN_PASSWORD is not configured in environment variables yet.' },
      { status: 503 },
    )
  }

  try {
    const body = await req.json()
    const password = typeof body?.password === 'string' ? body.password : ''
    if (!verifyStudioPassword(password)) {
      return NextResponse.json({ error: 'Incorrect Studio password.' }, { status: 401 })
    }

    const token = createSessionToken()
    const res = NextResponse.json({ ok: true })
    res.cookies.set(STUDIO_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.VERCEL === '1' || process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: STUDIO_SESSION_TTL_SEC,
    })
    return res
  } catch {
    return NextResponse.json({ error: 'Invalid sign-in request.' }, { status: 400 })
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(STUDIO_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.VERCEL === '1' || process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  })
  return res
}
