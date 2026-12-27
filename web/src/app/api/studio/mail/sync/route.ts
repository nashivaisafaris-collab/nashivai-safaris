import { timingSafeEqual } from 'node:crypto'
import { after, NextResponse } from 'next/server'
import { syncImapMailboxAuto } from '@/lib/mail/imap'
import { getMailFolderCounts } from '@/lib/mail/store'
import { broadcastAdminEvent } from '@/lib/realtime'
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
  const url = new URL(req.url)
  const isAuto = url.searchParams.get('auto') === '1'
  const result = await syncImapMailboxAuto({ force: !isAuto, minIntervalMs: 60_000 })
  if (result.synced > 0) {
    after(() => broadcastAdminEvent('mail', { synced: result.synced }))
  }
  const counts = await getMailFolderCounts()
  return NextResponse.json({ ...result, counts })
}

export async function GET(req: Request) {
  return runSync(req)
}

export async function POST(req: Request) {
  return runSync(req)
}
