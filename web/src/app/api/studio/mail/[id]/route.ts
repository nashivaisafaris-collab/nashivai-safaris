import { after, NextResponse } from 'next/server'
import { mirrorFlagsBatchToImap, syncMailFolderChangesToImap } from '@/lib/mail/imap'
import {
  type AffectedMailRef,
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

function toAffectedRefs(
  items: {
    id: string
    imapFolder: string | null
    imapUid: number | null
    messageIdHeader: string | null
    folder: MailFolder
  }[],
): AffectedMailRef[] {
  return items.map((m) => ({
    id: m.id,
    imapFolder: m.imapFolder,
    imapUid: m.imapUid,
    messageIdHeader: m.messageIdHeader,
    folder: m.folder,
  }))
}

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
      const refs = toAffectedRefs(updated)
      after(async () => {
        if (typeof patch.isRead === 'boolean' || typeof patch.isStarred === 'boolean') {
          await mirrorFlagsBatchToImap(refs, {
            isRead: patch.isRead,
            isStarred: patch.isStarred,
          })
        }
        if (patch.folder === 'trash' || patch.folder === 'archive' || patch.folder === 'inbox') {
          await syncMailFolderChangesToImap(refs, patch.folder)
        }
      })
      const counts = await getMailFolderCounts()
      return NextResponse.json({ ok: true, updated, counts })
    }

    const updated = await patchMailMessage(id, patch)
    if (!updated) {
      return NextResponse.json({ error: 'Message not found.' }, { status: 404 })
    }
    const refs = toAffectedRefs([updated])
    after(async () => {
      if (typeof patch.isRead === 'boolean' || typeof patch.isStarred === 'boolean') {
        await mirrorFlagsBatchToImap(refs, {
          isRead: patch.isRead,
          isStarred: patch.isStarred,
        })
      }
      if (patch.folder === 'trash' || patch.folder === 'archive' || patch.folder === 'inbox') {
        await syncMailFolderChangesToImap(refs, patch.folder)
      }
    })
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
    if (result.affectedMessages.length > 0) {
      after(async () => {
        await syncMailFolderChangesToImap(
          result.affectedMessages,
          result.action === 'deleted' ? 'delete' : 'trash',
        )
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
      { error: err instanceof Error ? err.message : 'Could not delete mail.' },
      { status: 500 },
    )
  }
}
