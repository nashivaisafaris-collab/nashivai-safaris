import { NextResponse } from 'next/server'
import { updateContact } from '@/lib/store'
import { requireStudioApiAuth } from '@/lib/studioAuth'

export async function PATCH(req: Request) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  try {
    const body = await req.json()
    const updated = await updateContact(body)
    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: 'Could not update contact settings.' }, { status: 400 })
  }
}
