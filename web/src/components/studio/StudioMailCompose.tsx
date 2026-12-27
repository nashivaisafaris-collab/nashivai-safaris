import { useRef, useState } from 'react'
import {
  FloppyDisk,
  Minus,
  Paperclip,
  PaperPlaneRight,
  WarningCircle,
  X,
} from '@phosphor-icons/react'
import type { ComposeMailDraft, MailConfigStatus, MailFolderCounts } from '@/lib/mail/types'
import { CustomSelect, type SelectOption } from '../CustomSelect'
import { useToast } from '../ToastProvider'

export const SAFARI_MAIL_TEMPLATES: { id: string; label: string; subject: string; body: string }[] = [
  {
    id: 'quote_followup',
    label: 'Safari quote follow-up',
    subject: 'Following up on your Nashivai Safaris quote',
    body:
      'Asante for reaching out to Nashivai Safaris.\n\n' +
      'We have reviewed your preferred dates and route ideas and prepared an initial private safari outline. ' +
      'Please let us know your preferred accommodation tier (mid-range lodge, luxury tented camp, or private camping) and we will refine exact camp availability and rates.\n\n' +
      'Warm regards,\nNashivai Safaris Team\nArusha, Tanzania',
  },
  {
    id: 'itinerary_ready',
    label: 'Custom itinerary ready',
    subject: 'Your custom Nashivai Safaris itinerary is ready',
    body:
      'Hello,\n\n' +
      'Thank you for your patience. Your bespoke safari itinerary is now ready for review, including day-by-day drives, lodge pairings, park fees, and private 4x4 guiding.\n\n' +
      'Please take a look and let us know any pacing or lodge adjustments you would like us to make. Once you are happy with the plan, we will place provisional holds on the camps for you.\n\n' +
      'Warm regards,\nNashivai Safaris Team\nArusha, Tanzania',
  },
  {
    id: 'availability_check',
    label: 'Checking lodge availability',
    subject: 'Checking camp availability for your safari dates',
    body:
      'Asante for your note.\n\n' +
      'We are checking live availability directly with our partner camps and lodges for your dates and will come back to you with confirmed options within 24 hours.\n\n' +
      'Warm regards,\nNashivai Safaris Team\nArusha, Tanzania',
  },
  {
    id: 'call_invite',
    label: 'Schedule planning call',
    subject: 'Let us schedule your Nashivai Safaris planning call',
    body:
      'Asante for sharing your travel plans.\n\n' +
      'Would a quick 20-minute video or WhatsApp call work well to walk through the route, parks, and seasonal highlights together? Share two times that suit your timezone and we will send an invite.\n\n' +
      'Warm regards,\nNashivai Safaris Team\nArusha, Tanzania',
  },
  {
    id: 'booking_confirmation',
    label: 'Booking confirmation & deposit',
    subject: 'Booking confirmation and deposit details',
    body:
      'Congratulations, your Nashivai Safaris journey is provisionally reserved.\n\n' +
      'To secure all lodges, park permits, and internal flights:\n' +
      '- Deposit due: 30% within 7 days of confirmation\n' +
      '- Final balance: due 45 days before arrival\n' +
      '- Please share passport full names and any dietary preferences\n\n' +
      'Reply to this email with your preferred payment option (bank transfer or card link) and we will send the invoice right away.\n\n' +
      'Warm regards,\nNashivai Safaris Team\nArusha, Tanzania',
  },
  {
    id: 'pre_departure',
    label: 'Pre-departure packing & visa',
    subject: 'Pre-departure guide for your upcoming safari',
    body:
      'Your safari is coming up soon and our team in Arusha is excited to welcome you.\n\n' +
      'A few helpful reminders before you fly:\n' +
      '- Travel with soft-sided duffel bags (15 kg limit for bush flights)\n' +
      '- Pack neutral layers, a warm fleece for early crater drives, sun protection, and binoculars\n' +
      '- Confirm your e-Visa and travel insurance are saved offline\n' +
      '- Share your final flight arrival number and landing time when ready\n\n' +
      'Let us know if you have any last-minute questions.\n\n' +
      'Warm regards,\nNashivai Safaris Team\nArusha, Tanzania',
  },
  {
    id: 'arrival_pickup',
    label: 'Airport pickup & welcome',
    subject: 'Welcome details and airport transfer',
    body:
      'Karibu Tanzania! We look forward to welcoming you on arrival.\n\n' +
      'Your Nashivai Safaris guide will be waiting directly outside the arrivals hall holding a signboard with your name and our lion emblem. ' +
      'From there, we will handle your luggage, transfer you comfortably to your hotel in Arusha, and give you a relaxed briefing ahead of your first morning.\n\n' +
      'If your flight schedule shifts in any way, simply reply here or message us on WhatsApp and we will adjust automatically.\n\n' +
      'Safe travels,\nNashivai Safaris Team\nArusha, Tanzania',
  },
  {
    id: 'post_safari_review',
    label: 'Post-safari thank you & review',
    subject: 'Asante for travelling with Nashivai Safaris',
    body:
      'Asante sana for choosing Nashivai Safaris for your time in the wild.\n\n' +
      'We hope you are settling back home with wonderful memories of the landscapes, wildlife, and guiding crew. ' +
      'If you have two minutes, we would be grateful to hear how everything went, and feel free to share a short review so future travellers can plan with confidence.\n\n' +
      'Whenever you are ready for your next East or Southern Africa journey, we are right here in Arusha.\n\n' +
      'Warm regards,\nNashivai Safaris Team\nArusha, Tanzania',
  },
  {
    id: 'partner_inquiry',
    label: 'Partnership / agency reply',
    subject: 'Thank you for connecting with Nashivai Safaris',
    body:
      'Hello,\n\n' +
      'Thank you for reaching out to Nashivai Safaris in Arusha. We appreciate you thinking of us and have shared your message with our partnerships desk.\n\n' +
      'If you have a concise overview, brochure, or proposed collaboration details, feel free to send them along in this thread and our team will follow up if there is a strong fit.\n\n' +
      'Warm regards,\nNashivai Safaris Team\nArusha, Tanzania',
  },
]

export const SAFARI_MAIL_TEMPLATE_OPTIONS: SelectOption[] = SAFARI_MAIL_TEMPLATES.map((t) => ({
  value: t.id,
  label: t.label,
}))

interface LocalAttachment {
  filename: string
  contentType: string
  sizeBytes: number
  base64: string
}

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024

interface StudioMailComposeProps {
  draft: ComposeMailDraft
  config: MailConfigStatus | null
  onClose: () => void
  onSent: (counts?: MailFolderCounts) => void
  onDraftSaved: () => void
}

export function StudioMailCompose({
  draft,
  config,
  onClose,
  onSent,
  onDraftSaved,
}: StudioMailComposeProps) {
  const { toast } = useToast()
  const fileRef = useRef<HTMLInputElement | null>(null)
  const lastAutoSubjectRef = useRef<string>('')
  const [minimized, setMinimized] = useState(false)
  const [showCcBcc, setShowCcBcc] = useState(Boolean(draft.cc || draft.bcc))
  const [to, setTo] = useState(draft.to || '')
  const [cc, setCc] = useState(draft.cc || '')
  const [bcc, setBcc] = useState(draft.bcc || '')
  const [subject, setSubject] = useState(draft.subject || '')
  const [bodyText, setBodyText] = useState(draft.bodyText || '')
  const [templateId, setTemplateId] = useState('')
  const [attachments, setAttachments] = useState<LocalAttachment[]>([])
  const [sending, setSending] = useState(false)
  const [savingDraft, setSavingDraft] = useState(false)

  const handleApplyTemplate = (id: string) => {
    setTemplateId(id)
    const tpl = SAFARI_MAIL_TEMPLATES.find((t) => t.id === id)
    if (!tpl) return
    setBodyText(tpl.body)
    if (
      tpl.subject &&
      (!subject.trim() || subject.trim() === lastAutoSubjectRef.current)
    ) {
      setSubject(tpl.subject)
      lastAutoSubjectRef.current = tpl.subject
    }
  }

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const next: LocalAttachment[] = []
    for (const file of Array.from(files)) {
      if (file.size > MAX_UPLOAD_BYTES) {
        toast({ title: `${file.name} exceeds 8 MB limit`, tone: 'warning' })
        continue
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(new Error('Read failed'))
        reader.readAsDataURL(file)
      })
      next.push({
        filename: file.name,
        contentType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        base64: dataUrl.split(',')[1] || '',
      })
    }
    setAttachments((prev) => [...prev, ...next])
    if (fileRef.current) fileRef.current.value = ''
  }

  const handleSaveDraft = async () => {
    setSavingDraft(true)
    try {
      const res = await fetch('/api/studio/mail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draft: true,
          draftId: draft.draftId,
          to,
          cc,
          bcc,
          subject,
          bodyText,
          threadId: draft.threadId,
          enquiryRef: draft.enquiryRef,
          attachments,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error || 'Could not save draft')
      toast({ title: 'Draft saved', tone: 'success' })
      onDraftSaved()
      onClose()
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : 'Could not save draft', tone: 'error' })
    } finally {
      setSavingDraft(false)
    }
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!to.trim()) {
      toast({ title: 'Enter a recipient email address', tone: 'warning' })
      return
    }
    if (!bodyText.trim()) {
      toast({ title: 'Write a message before sending', tone: 'warning' })
      return
    }
    setSending(true)
    try {
      const res = await fetch('/api/studio/mail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draftId: draft.draftId,
          to,
          cc,
          bcc,
          subject: subject.trim() || '(No subject)',
          bodyText,
          replyToMessageId: draft.replyToMessageId,
          threadId: draft.threadId,
          enquiryRef: draft.enquiryRef,
          attachments,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error || 'Could not send email')
      toast({ title: 'Email sent via Resend', description: `To ${to.trim()}`, tone: 'success' })
      onSent(json.counts)
      onClose()
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : 'Failed to send email', tone: 'error' })
    } finally {
      setSending(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-label={draft.replyToMessageId ? 'Reply email' : 'New email'}
      className="fixed right-4 bottom-0 z-[80] w-[min(560px,calc(100vw-24px))] overflow-hidden rounded-t-[8px] border border-b-0 border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] shadow-[0_20px_54px_-8px_rgba(29,28,25,0.28)] sm:right-6"
    >
      {/* Header */}
      <div className="flex h-11 items-center justify-between bg-[#1D1C19] px-4 text-[#FCFBF8]">
        <button
          type="button"
          onClick={() => setMinimized((m) => !m)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left text-[13px] font-medium"
        >
          <span className="truncate">
            {subject.trim() || (draft.replyToMessageId ? 'Reply' : 'New Message')}
          </span>
          {draft.enquiryRef && (
            <span className="shrink-0 rounded-[3px] bg-[#B87352]/25 px-1.5 py-0.5 font-mono text-[10.5px] text-[#F1D5C6]">
              {draft.enquiryRef}
            </span>
          )}
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMinimized((m) => !m)}
            aria-label={minimized ? 'Expand composer' : 'Minimize composer'}
            className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] text-[#CFC7BB] hover:bg-white/10 hover:text-white"
          >
            <Minus size={14} />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close composer"
            className="tactile flex h-7 w-7 items-center justify-center rounded-[3px] text-[#CFC7BB] hover:bg-white/10 hover:text-white"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {!minimized && (
        <form onSubmit={handleSend} className="flex max-h-[72vh] flex-col">
          {config && !config.resendSendReady && (
            <div className="flex items-start gap-2 border-b border-[#B87352]/25 bg-[#B87352]/10 px-4 py-2 text-[12px] text-[#7D4329]">
              <WarningCircle size={15} className="mt-0.5 shrink-0" />
              <span>
                Add <code className="rounded bg-white/70 px-1 font-mono text-[11px]">RESEND_API_KEY</code> to send live emails. You can still save drafts now.
              </span>
            </div>
          )}

          <div className="divide-y divide-[rgba(43,41,38,0.1)] text-[13px]">
            <div className="flex items-center gap-2 px-4 py-1.5">
              <span className="w-12 shrink-0 text-[12px] text-[#635B52]">To</span>
              <input
                type="text"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="guest@example.com"
                className="min-w-0 flex-1 bg-transparent py-1 text-[13px] text-[#1F1D1A] placeholder-[#867E74] outline-none"
              />
              {!showCcBcc && (
                <button
                  type="button"
                  onClick={() => setShowCcBcc(true)}
                  className="text-[11.5px] font-medium text-[#635B52] hover:text-[#1F1D1A]"
                >
                  Cc / Bcc
                </button>
              )}
            </div>

            {showCcBcc && (
              <>
                <div className="flex items-center gap-2 px-4 py-1.5">
                  <span className="w-12 shrink-0 text-[12px] text-[#635B52]">Cc</span>
                  <input
                    type="text"
                    value={cc}
                    onChange={(e) => setCc(e.target.value)}
                    placeholder="colleague@nashivaisafaris.com"
                    className="min-w-0 flex-1 bg-transparent py-1 text-[13px] text-[#1F1D1A] placeholder-[#867E74] outline-none"
                  />
                </div>
                <div className="flex items-center gap-2 px-4 py-1.5">
                  <span className="w-12 shrink-0 text-[12px] text-[#635B52]">Bcc</span>
                  <input
                    type="text"
                    value={bcc}
                    onChange={(e) => setBcc(e.target.value)}
                    placeholder="bcc@example.com"
                    className="min-w-0 flex-1 bg-transparent py-1 text-[13px] text-[#1F1D1A] placeholder-[#867E74] outline-none"
                  />
                </div>
              </>
            )}

            <div className="flex items-center gap-2 px-4 py-1.5">
              <span className="w-12 shrink-0 text-[12px] text-[#635B52]">Subject</span>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Your Nashivai Safaris itinerary"
                className="min-w-0 flex-1 bg-transparent py-1 text-[13px] font-medium text-[#1F1D1A] placeholder-[#867E74] placeholder:font-normal outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3">
            <textarea
              rows={9}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              placeholder="Write your reply..."
              className="w-full resize-none bg-transparent text-[13.5px] leading-relaxed text-[#1F1D1A] placeholder-[#867E74] outline-none"
            />

            {attachments.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[rgba(43,41,38,0.1)] pt-2.5">
                {attachments.map((att, idx) => (
                  <span
                    key={`${att.filename}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] px-2.5 py-1 text-[11.5px] text-[#262421]"
                  >
                    <Paperclip size={12} className="text-[#8C4E31]" />
                    <span className="max-w-[180px] truncate">{att.filename}</span>
                    <span className="tabular-nums text-[#635B52]">
                      ({Math.max(1, Math.round(att.sizeBytes / 1024))} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove ${att.filename}`}
                      className="text-[#635B52] hover:text-[#B84A39]"
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Footer Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/85 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={sending || savingDraft}
                className="tactile inline-flex h-9 items-center gap-1.5 rounded-[4px] bg-[#B87352] px-4 text-[12.5px] font-medium text-white hover:bg-[#9F5F41] disabled:opacity-55"
              >
                <PaperPlaneRight size={14} weight="fill" />
                <span>{sending ? 'Sending...' : 'Send'}</span>
              </button>

              <button
                type="button"
                disabled={sending || savingDraft}
                onClick={handleSaveDraft}
                className="tactile inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3 text-[12.5px] font-medium text-[#262421] hover:border-[#B87352] disabled:opacity-55"
              >
                <FloppyDisk size={14} />
                <span>{savingDraft ? 'Saving...' : 'Save draft'}</span>
              </button>

              <input
                ref={fileRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                title="Attach file (max 8 MB)"
                aria-label="Attach file"
                className="tactile flex h-9 w-9 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] text-[#46403A] hover:border-[#B87352] hover:text-[#B87352]"
              >
                <Paperclip size={15} />
              </button>
            </div>

            <div className="w-[215px]">
              <CustomSelect
                size="sm"
                ariaLabel="Insert reply template"
                placeholder="Choose template..."
                value={templateId}
                options={SAFARI_MAIL_TEMPLATE_OPTIONS}
                onChange={handleApplyTemplate}
              />
            </div>
          </div>
        </form>
      )}
    </div>
  )
}
