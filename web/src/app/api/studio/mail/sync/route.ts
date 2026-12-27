import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { syncImapMailbox } from '@/lib/mail/imap'
import { getMailFolderCounts } from '@/lib/mail/store'
import { isCurrentStudioRequestAuthenticated } from '@/lib/studioAuth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function isAuthorized(req: Request): Promise<boolean> {
  if (await isCurrentStudioRequestAuthenticated()) return true
  const secret = (process.env.CRON_SECRET || '').trim()
  if (!secret) return false
  const header = req.headers.get('authorization') || ''
  const expected = `Bearer ${secret}`
  const a = Buffer.from(header)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

async function runSync(req: Request) {
  if (!(await isAuthorized(req))) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  }
  const result = await syncImapMailbox(35)
  const counts = await getMailFolderCounts()
  return NextResponse.json({ ...result, counts })
}

export async function GET(req: Request) {
  return runSync(req)
}

export async function POST(req: Request) {
  return runSync(req)
}
