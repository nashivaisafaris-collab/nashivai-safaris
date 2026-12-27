import { after, NextResponse } from 'next/server'
import { mirrorFlagsBatchToImap, syncMailFolderChangesToImap } from '@/lib/mail/imap'
import {
  type BulkMailAction,
  bulkUpdateMailThreads,
  getMailFolderCounts,
} from '@/lib/mail/store'
import { requireStudioApiAuth } from '@/lib/studioAuth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const VALID_ACTIONS = new Set<BulkMailAction>([
  'read',
  'unread',
  'star',
  'unstar',
  'archive',
  'inbox',
  'trash',
  'delete',
])

export async function POST(req: Request) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied

  try {
    const body = (await req.json()) as {
      threadIds?: unknown
      action?: unknown
    }
    const rawAction = typeof body?.action === 'string' ? body.action.trim().toLowerCase() : ''
    if (!VALID_ACTIONS.has(rawAction as BulkMailAction)) {
      return NextResponse.json({ error: 'Invalid bulk mail action.' }, { status: 400 })
    }
    if (!Array.isArray(body?.threadIds)) {
      return NextResponse.json({ error: 'threadIds must be an array.' }, { status: 400 })
    }
    const threadIds = body.threadIds.filter((v): v is string => typeof v === 'string')
    const action = rawAction as BulkMailAction

    const result = await bulkUpdateMailThreads(threadIds, action)
    if (result.affectedMessages.length > 0) {
      after(async () => {
        if (action === 'read' || action === 'unread') {
          await mirrorFlagsBatchToImap(result.affectedMessages, { isRead: action === 'read' })
        } else if (action === 'star' || action === 'unstar') {
          await mirrorFlagsBatchToImap(result.affectedMessages, { isStarred: action === 'star' })
        } else {
          await syncMailFolderChangesToImap(result.affectedMessages, action)
        }
      })
    }

    const counts = await getMailFolderCounts()
    return NextResponse.json({
      ok: true,
      action: result.action,
      count: result.count,
      counts,
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not update selected conversations.' },
      { status: 500 },
    )
  }
}
