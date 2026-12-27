import type { Enquiry } from '@/lib/types'
import { escapeHtml } from './utils'

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://nashivaisafaris.com').replace(
  /\/+$/,
  '',
)
const LOGO_URL = `${SITE_URL}/assets/lion-favicon.png`
const DEFAULT_FROM_EMAIL = (process.env.RESEND_FROM_EMAIL || 'info@nashivaisafaris.com').trim()

function linkifyAndEscape(text: string): string {
  const urlRegex = /(https?:\/\/[^\s<>"')]+)/gi
  const parts = text.split(urlRegex)
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) {
        const safeHref = escapeHtml(part)
        return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer" style="color:#9A5536;text-decoration:underline;word-break:break-word;">${safeHref}</a>`
      }
      return escapeHtml(part)
    })
    .join('')
}

export function formatBodyParagraphs(bodyText: string): string {
  const normalized = String(bodyText || '').replace(/\r\n/g, '\n').trim()
  if (!normalized) {
    return '<p style="margin:0;color:#635B52;font-size:14px;line-height:1.65;">(No message body)</p>'
  }

  const blocks = normalized.split(/\n{2,}/)
  return blocks
    .map((block) => {
      const lines = block.split('\n').map((l) => l.trimEnd())
      const isBulletBlock = lines.every((l) => /^\s*[-*•]\s+/.test(l))
      if (isBulletBlock) {
        const items = lines
          .map((l) => l.replace(/^\s*[-*•]\s+/, '').trim())
          .map(
            (item) =>
              `<li style="margin:0 0 6px;color:#262421;font-size:14.5px;line-height:1.65;">${linkifyAndEscape(item)}</li>`,
          )
          .join('')
        return `<ul style="margin:0 0 16px;padding-left:20px;">${items}</ul>`
      }
      const htmlLines = lines.map((l) => linkifyAndEscape(l)).join('<br />')
      return `<p style="margin:0 0 15px;color:#262421;font-size:14.5px;line-height:1.68;">${htmlLines}</p>`
    })
    .join('')
}

export function wrapStationeryShell(opts: {
  eyebrow: string
  preheader?: string
  enquiryRef?: string | null
  contentHtml: string
  footerNote?: string
}): string {
  const preheaderText = escapeHtml(opts.preheader || 'Nashivai Safaris, Arusha, Tanzania')
  const eyebrowText = escapeHtml(opts.eyebrow)
  const refBadge = opts.enquiryRef
    ? `<td align="right" valign="middle" style="padding-left:12px;">
         <span style="display:inline-block;padding:4px 10px;border:1px solid #D9B7A3;background-color:#F6EBE4;border-radius:3px;font-family:Courier New,monospace;font-size:11px;font-weight:bold;color:#8C4E31;letter-spacing:0.04em;white-space:nowrap;">Ref: ${escapeHtml(opts.enquiryRef)}</span>
       </td>`
    : ''

  const footerNoteHtml = opts.footerNote
    ? `<p style="margin:0 0 12px;font-size:12px;line-height:1.6;color:#635B52;">${escapeHtml(opts.footerNote)}</p>`
    : ''

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Nashivai Safaris</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F1EC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#262421;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${preheaderText}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F4F1EC;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#FCFBF8;border:1px solid #E5DFD6;border-radius:6px;overflow:hidden;">
          <tr>
            <td style="height:4px;background-color:#B87352;font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td style="padding:22px 28px 18px;border-bottom:1px solid #ECE6DC;background-color:#FCFBF8;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="48" valign="middle" style="padding-right:12px;">
                    <img src="${LOGO_URL}" alt="Nashivai Safaris" width="38" height="38" style="display:block;width:38px;height:38px;border:0;outline:none;text-decoration:none;" />
                  </td>
                  <td valign="middle">
                    <div style="font-family:Georgia,'Times New Roman',serif;font-size:21px;font-weight:normal;line-height:1.15;color:#1F1D1A;letter-spacing:0.01em;">Nashivai Safaris</div>
                    <div style="margin-top:3px;font-size:10px;font-weight:600;letter-spacing:0.13em;text-transform:uppercase;color:#8C4E31;">${eyebrowText}</div>
                  </td>
                  ${refBadge}
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px 20px;background-color:#FCFBF8;">
              ${opts.contentHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px 22px;background-color:#F8F5F0;border-top:1px solid #ECE6DC;">
              ${footerNoteHtml}
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="font-size:12px;line-height:1.6;color:#635B52;">
                    <strong style="color:#262421;font-weight:600;">Nashivai Safaris</strong> &middot; Arusha, Tanzania<br />
                    <a href="${SITE_URL}" target="_blank" rel="noopener noreferrer" style="color:#9A5536;text-decoration:none;">nashivaisafaris.com</a>
                    &nbsp;&middot;&nbsp;
                    <a href="mailto:${escapeHtml(DEFAULT_FROM_EMAIL)}" style="color:#9A5536;text-decoration:none;">${escapeHtml(DEFAULT_FROM_EMAIL)}</a>
                    &nbsp;&middot;&nbsp;
                    <a href="${SITE_URL}/plan" target="_blank" rel="noopener noreferrer" style="color:#9A5536;text-decoration:none;">Plan a Safari</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

export function renderBrandedEmailHtml(opts: {
  bodyText: string
  subject?: string
  enquiryRef?: string | null
  eyebrow?: string
  preheader?: string
}): string {
  const snippet = (opts.preheader || opts.bodyText || '').replace(/\s+/g, ' ').trim().slice(0, 120)
  return wrapStationeryShell({
    eyebrow: opts.eyebrow || 'Private African Safaris · Arusha, Tanzania',
    preheader: snippet || opts.subject || 'Message from Nashivai Safaris',
    enquiryRef: opts.enquiryRef,
    contentHtml: formatBodyParagraphs(opts.bodyText),
    footerNote: 'Reply directly to this email if you have any questions or itinerary updates.',
  })
}

export function ctaButtonHtml(label: string, url: string): string {
  const safeLabel = escapeHtml(label)
  const safeUrl = escapeHtml(url)
  return `
    <div style="margin:22px 0 0;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td style="border-radius:4px;background-color:#B87352;">
            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:11px 22px;font-size:14px;font-weight:600;color:#FFFFFF;text-decoration:none;">${safeLabel}</a>
          </td>
        </tr>
      </table>
      <p style="margin:10px 0 0;font-size:12px;line-height:1.5;color:#635B52;">
        Or open: <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:#9A5536;text-decoration:underline;word-break:break-all;">${safeUrl}</a>
      </p>
    </div>
  `
}

export function renderEnquiryAlertHtml(enquiry: Enquiry, adminUrl?: string): string {
  const kindLabel = enquiry.kind === 'planner' ? 'Safari Brief' : 'Contact Enquiry'
  const prefs = enquiry.preferences || {}
  const rows: { label: string; value: string }[] = [
    { label: 'Reference', value: enquiry.refCode },
    { label: 'Type', value: kindLabel },
    { label: 'Guest', value: enquiry.name },
    { label: 'Contact', value: enquiry.reply },
  ]
  if (enquiry.packageCode) rows.push({ label: 'Package', value: enquiry.packageCode })
  if (prefs.countries?.length) rows.push({ label: 'Countries', value: prefs.countries.join(', ') })
  if (prefs.month) rows.push({ label: 'Preferred Month', value: prefs.month })
  if (prefs.duration) rows.push({ label: 'Duration', value: prefs.duration })
  if (prefs.style) rows.push({ label: 'Style', value: prefs.style })
  if (prefs.budget) rows.push({ label: 'Budget', value: prefs.budget })

  const rowsHtml = rows
    .map(
      (r) => `<tr>
        <td style="padding:6px 12px 6px 0;font-size:12.5px;color:#635B52;font-weight:600;white-space:nowrap;vertical-align:top;">${escapeHtml(r.label)}</td>
        <td style="padding:6px 0;font-size:13.5px;color:#1F1D1A;vertical-align:top;">${escapeHtml(r.value)}</td>
      </tr>`,
    )
    .join('')

  const messageHtml = enquiry.message
    ? `<div style="margin-top:16px;padding:14px 16px;background-color:#FFFFFF;border:1px solid #ECE6DC;border-left:3px solid #B87352;border-radius:4px;">
         <div style="margin-bottom:6px;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#8C4E31;">Guest Message</div>
         ${formatBodyParagraphs(enquiry.message)}
       </div>`
    : ''

  const contentHtml = `
    <h1 style="margin:0 0 6px;font-family:Georgia,'Times New Roman',serif;font-size:25px;font-weight:normal;line-height:1.25;color:#1F1D1A;">New ${escapeHtml(kindLabel)}</h1>
    <p style="margin:0 0 18px;font-size:13.5px;color:#5E5850;">Submitted by <strong style="color:#1F1D1A;">${escapeHtml(enquiry.name)}</strong> on the Nashivai Safaris website.</p>
    <div style="padding:14px 16px;background-color:#F4F1EC;border-radius:4px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rowsHtml}</table>
    </div>
    ${messageHtml}
    ${adminUrl ? ctaButtonHtml('Open in Admin', adminUrl) : ''}
  `

  return wrapStationeryShell({
    eyebrow: `New ${kindLabel}`,
    preheader: `New ${kindLabel} (${enquiry.refCode}) from ${enquiry.name}`,
    enquiryRef: enquiry.refCode,
    contentHtml,
    footerNote: 'Reply directly to this email to reach the guest, or open Admin Mail to respond inside your thread.',
  })
}

export function renderGuestConfirmationHtml(enquiry: Enquiry): string {
  const firstName = enquiry.name.split(/\s+/)[0] || enquiry.name
  const kindLabel = enquiry.kind === 'planner' ? 'safari brief' : 'enquiry'

  const summaryItems: string[] = []
  if (enquiry.packageCode) summaryItems.push(`Requested package: ${enquiry.packageCode}`)
  if (enquiry.preferences?.countries?.length) {
    summaryItems.push(`Countries: ${enquiry.preferences.countries.join(', ')}`)
  }
  if (enquiry.preferences?.month) summaryItems.push(`Preferred month: ${enquiry.preferences.month}`)
  if (enquiry.preferences?.duration) summaryItems.push(`Duration: ${enquiry.preferences.duration}`)

  const summaryHtml =
    summaryItems.length > 0
      ? `<div style="margin:18px 0;padding:14px 16px;background-color:#F4F1EC;border-radius:4px;">
           <div style="margin-bottom:8px;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#8C4E31;">Summary Received</div>
           ${summaryItems
             .map(
               (line) =>
                 `<div style="margin-bottom:4px;font-size:13.5px;line-height:1.55;color:#262421;">${escapeHtml(line)}</div>`,
             )
             .join('')}
         </div>`
      : ''

  const noteHtml = enquiry.message
    ? `<div style="margin:16px 0;padding:12px 16px;border-left:3px solid #B87352;background-color:#FFFFFF;font-size:13.5px;line-height:1.65;color:#46403A;">
         ${escapeHtml(enquiry.message).replace(/\r?\n/g, '<br />')}
       </div>`
    : ''

  const contentHtml = `
    <h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-size:26px;font-weight:normal;line-height:1.25;color:#1F1D1A;">Asante, ${escapeHtml(firstName)}.</h1>
    <p style="margin:0 0 14px;font-size:14.5px;line-height:1.68;color:#35322E;">
      We have received your ${escapeHtml(kindLabel)} under reference <strong style="color:#8C4E31;">${escapeHtml(enquiry.refCode)}</strong>. One of our safari specialists in Arusha is reviewing your details and will reply personally within 24 hours.
    </p>
    ${summaryHtml}
    ${noteHtml}
    <p style="margin:18px 0 0;font-size:14px;line-height:1.65;color:#35322E;">
      Warm regards,<br />
      <strong style="color:#1F1D1A;">Nashivai Safaris Team</strong><br />
      <span style="color:#635B52;">Arusha, Tanzania</span>
    </p>
  `

  return wrapStationeryShell({
    eyebrow: 'Private African Safaris · Arusha, Tanzania',
    preheader: `Asante, ${firstName}. We have received your ${kindLabel} (${enquiry.refCode}).`,
    enquiryRef: enquiry.refCode,
    contentHtml,
    footerNote: 'Reply directly to this email anytime to add dates, travellers, or special requests.',
  })
}
