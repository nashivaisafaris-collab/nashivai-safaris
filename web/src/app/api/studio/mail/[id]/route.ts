import { NextResponse } from 'next/server'
import { mirrorFlagsToImap } from '@/lib/mail/imap'
import {
  deleteMailMessageOrThread,
  getMailFolderCounts,
  patchMailMessage,
  patchMailThread,
} from '@/lib/mail/store'
import type { MailFolder } from '@/lib/mail/types'
import { requireStudioApiAuth } from '@/lib/studioAuth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const VALID_FOLDERS = new Set<MailFolder>(['inbox', 'sent', 'drafts', 'archive', 'trash'])

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied

  try {
    const { id } = await ctx.params
    const body = (await req.json()) as {
      scope?: 'message' | 'thread'
      isRead?: boolean
      isStarred?: boolean
      folder?: string
    }
    const patch: { isRead?: boolean; isStarred?: boolean; folder?: MailFolder } = {}
    if (typeof body.isRead === 'boolean') patch.isRead = body.isRead
    if (typeof body.isStarred === 'boolean') patch.isStarred = body.isStarred
    if (body.folder && VALID_FOLDERS.has(body.folder as MailFolder)) {
      patch.folder = body.folder as MailFolder
    }

    if (body.scope === 'thread') {
      const updated = await patchMailThread(id, patch)
      if (typeof patch.isRead === 'boolean' || typeof patch.isStarred === 'boolean') {
        for (const msg of updated) {
          if (msg.imapFolder && msg.imapUid) {
            void mirrorFlagsToImap(msg.imapFolder, msg.imapUid, {
              isRead: patch.isRead,
              isStarred: patch.isStarred,
            })
          }
        }
      }
      const counts = await getMailFolderCounts()
      return NextResponse.json({ ok: true, updated, counts })
    }

    const updated = await patchMailMessage(id, patch)
    if (!updated) {
      return NextResponse.json({ error: 'Message not found.' }, { status: 404 })
    }
    if (
      updated.imapFolder &&
      updated.imapUid &&
      (typeof patch.isRead === 'boolean' || typeof patch.isStarred === 'boolean')
    ) {
      void mirrorFlagsToImap(updated.imapFolder, updated.imapUid, {
        isRead: patch.isRead,
        isStarred: patch.isStarred,
      })
    }
    const counts = await getMailFolderCounts()
    return NextResponse.json({ ok: true, message: updated, counts })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not update mail.' },
      { status: 500 },
    )
  }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied

  try {
    const { id } = await ctx.params
    const { searchParams } = new URL(req.url)
    const scope = searchParams.get('scope') === 'thread' ? 'thread' : 'message'
    const result = await deleteMailMessageOrThread(
      scope === 'thread' ? { threadId: id } : { id },
    )
    const counts = await getMailFolderCounts()
    return NextResponse.json({ ok: true, ...result, counts })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not delete mail.' },
      { status: 500 },
    )
  }
}
