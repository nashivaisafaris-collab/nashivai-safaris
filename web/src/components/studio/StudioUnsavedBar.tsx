'use client'

import { useEffect } from 'react'
import { FloppyDisk } from '@phosphor-icons/react'

interface StudioUnsavedBarProps {
  dirty: boolean
  saving?: boolean
  message?: string
  saveLabel?: string
  cancelLabel?: string
  onCancel: () => void
  onSave?: () => void
  /** When true, Save button acts as type="submit" for an enclosing <form> */
  submitForm?: boolean
}

export function StudioUnsavedBar({
  dirty,
  saving = false,
  message = 'Unsaved changes',
  saveLabel = 'Save live',
  cancelLabel = 'Cancel',
  onCancel,
  onSave,
  submitForm = false,
}: StudioUnsavedBarProps) {
  useEffect(() => {
    if (!dirty || !onSave) return
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (!saving) onSave()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dirty, saving, onSave])

  if (!dirty) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky bottom-4 z-40 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8]/96 px-4 py-3 text-[#1F1D1A] shadow-[0_12px_34px_rgba(29,28,25,0.14)] backdrop-blur-md"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#B87352] ring-4 ring-[#B87352]/16"
        />
        <span className="truncate text-[13.5px] font-medium text-[#1F1D1A]">{message}</span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className="tactile inline-flex h-9 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-4 text-[13px] font-medium text-[#46403A] hover:border-[rgba(43,41,38,0.34)] hover:text-[#1F1D1A] disabled:opacity-50"
        >
          {cancelLabel}
        </button>

        <button
          type={submitForm ? 'submit' : 'button'}
          disabled={saving}
          onClick={submitForm ? undefined : onSave}
          className="tactile inline-flex h-9 items-center gap-1.5 rounded-[4px] bg-[#B87352] px-4 text-[13px] font-medium text-white hover:bg-[#9F5F41] disabled:opacity-60"
        >
          <FloppyDisk size={15} />
          <span>{saving ? 'Saving...' : saveLabel}</span>
        </button>
      </div>
    </div>
  )
}

export function StudioUnsavedBadge({ dirty }: { dirty: boolean }) {
  if (!dirty) return null
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B87352]/40 bg-[#B87352]/12 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#9A5536]">
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#B87352]" />
      <span>Unsaved changes</span>
    </span>
  )
}
