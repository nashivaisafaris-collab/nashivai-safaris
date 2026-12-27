'use client'

import { useEffect, useState } from 'react'
import { ArrowSquareOut, DownloadSimple, FileText, X } from '@phosphor-icons/react'
import type { MailAttachmentMeta } from '@/lib/mail/types'

interface StudioMailAttachmentModalProps {
  attachment: MailAttachmentMeta | null
  onClose: () => void
}

function getPreviewKind(att: MailAttachmentMeta): 'pdf' | 'image' | 'text' | 'video' | 'other' {
  const mime = (att.contentType || '').split(';')[0].trim().toLowerCase()
  const name = (att.filename || '').toLowerCase()
  if (mime === 'application/pdf' || name.endsWith('.pdf')) return 'pdf'
  if (['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'].includes(mime)) {
    return 'image'
  }
  if (mime === 'video/mp4' || name.endsWith('.mp4')) return 'video'
  if (mime === 'text/plain' || mime === 'text/csv' || name.endsWith('.txt') || name.endsWith('.csv')) {
    return 'text'
  }
  return 'other'
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

export function StudioMailAttachmentModal({
  attachment,
  onClose,
}: StudioMailAttachmentModalProps) {
  const [textContent, setTextContent] = useState<string>('')
  const [loadingText, setLoadingText] = useState(false)

  useEffect(() => {
    if (!attachment) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [attachment, onClose])

  useEffect(() => {
    if (!attachment || getPreviewKind(attachment) !== 'text') {
      setTextContent('')
      setLoadingText(false)
      return
    }
    let active = true
    setLoadingText(true)
    fetch(`/api/studio/mail/attachments/${encodeURIComponent(attachment.id)}?inline=1`)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('Failed'))))
      .then((txt) => {
        if (active) setTextContent(txt)
      })
      .catch(() => {
        if (active) setTextContent('Could not load text preview.')
      })
      .finally(() => {
        if (active) setLoadingText(false)
      })
    return () => {
      active = false
    }
  }, [attachment])

  if (!attachment) return null

  const kind = getPreviewKind(attachment)
  const baseUrl = `/api/studio/mail/attachments/${encodeURIComponent(attachment.id)}`
  const inlineUrl = `${baseUrl}?inline=1`
  const badgeLabel = kind === 'pdf' ? 'PDF' : kind === 'image' ? 'IMAGE' : kind === 'text' ? 'TEXT' : kind === 'video' ? 'VIDEO' : 'FILE'

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${attachment.filename}`}
      className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-6"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#1D1C19]/65 backdrop-blur-[2px]"
      />
      <div className="relative z-10 flex max-h-[92vh] w-full max-w-[960px] flex-col overflow-hidden rounded-[8px] border border-[rgba(43,41,38,0.2)] bg-[#FCFBF8] shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-4 py-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span
              className={`shrink-0 rounded-[3px] px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.04em] ${
                kind === 'pdf'
                  ? 'bg-[#B84A39]/14 text-[#9A3323]'
                  : 'bg-[#B87352]/14 text-[#8C4E31]'
              }`}
            >
              {badgeLabel}
            </span>
            <span className="truncate text-[13.5px] font-semibold text-[#1F1D1A]">
              {attachment.filename}
            </span>
            <span className="shrink-0 tabular-nums text-[12px] text-[#635B52]">
              ({formatFileSize(attachment.sizeBytes)})
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {kind !== 'other' && (
              <a
                href={inlineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-2.5 text-[12px] font-medium text-[#262421] hover:border-[#B87352]"
              >
                <ArrowSquareOut size={13} />
                <span className="hidden sm:inline">Open</span>
              </a>
            )}
            <a
              href={baseUrl}
              download={attachment.filename}
              className="tactile inline-flex h-8 items-center gap-1.5 rounded-[4px] bg-[#B87352] px-3 text-[12px] font-medium text-white hover:bg-[#9F5F41]"
            >
              <DownloadSimple size={13} weight="bold" />
              <span>Download</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="tactile flex h-8 w-8 items-center justify-center rounded-[4px] text-[#5E5850] hover:bg-[#EAE4DA] hover:text-[#1F1D1A]"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Viewer Body */}
        <div className="flex min-h-[260px] flex-1 items-center justify-center overflow-auto bg-[#EAE4DA]/55">
          {kind === 'pdf' && (
            <iframe
              src={inlineUrl}
              title={`PDF preview: ${attachment.filename}`}
              className="h-[78vh] w-full border-0 bg-white"
            />
          )}

          {kind === 'image' && (
            <div className="flex max-h-[78vh] w-full items-center justify-center p-4">
              <img
                src={inlineUrl}
                alt={attachment.filename}
                className="max-h-[74vh] max-w-full rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-white object-contain shadow-sm"
              />
            </div>
          )}

          {kind === 'video' && (
            <div className="flex w-full items-center justify-center p-4">
              <video
                src={inlineUrl}
                controls
                className="max-h-[74vh] max-w-full rounded-[4px] bg-black"
              />
            </div>
          )}

          {kind === 'text' && (
            <div className="h-[74vh] w-full overflow-auto bg-white p-5">
              {loadingText ? (
                <p className="text-[13px] text-[#635B52]">Loading preview...</p>
              ) : (
                <pre className="whitespace-pre-wrap font-mono text-[12.5px] leading-relaxed text-[#262421]">
                  {textContent}
                </pre>
              )}
            </div>
          )}

          {kind === 'other' && (
            <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-[8px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#8C4E31]">
                <FileText size={24} />
              </span>
              <div>
                <p className="text-[14.5px] font-semibold text-[#1F1D1A]">{attachment.filename}</p>
                <p className="mt-1 text-[12.5px] text-[#635B52]">
                  Inline preview is not available for this file type ({formatFileSize(attachment.sizeBytes)}).
                </p>
              </div>
              <a
                href={baseUrl}
                download={attachment.filename}
                className="tactile inline-flex h-9 items-center gap-1.5 rounded-[4px] bg-[#B87352] px-4 text-[13px] font-medium text-white hover:bg-[#9F5F41]"
              >
                <DownloadSimple size={15} weight="bold" />
                <span>Download file</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
