import { NextResponse } from 'next/server'
import { addNewsletter } from '@/lib/store'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const email = typeof body?.email === 'string' ? body.email.trim() : ''
    const name = typeof body?.name === 'string' ? body.name.trim() : 'Traveller'
    if (!/^\S+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })
    }
    const saved = await addNewsletter(email, name || 'Traveller')
    return NextResponse.json({ ok: true, entry: saved }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Unable to subscribe right now.' }, { status: 400 })
  }
}
