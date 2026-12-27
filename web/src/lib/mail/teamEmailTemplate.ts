import type { Enquiry } from '@/lib/types'
import { formatBodyParagraphs, wrapStationeryShell } from './emailTemplate'
import { escapeHtml } from './utils'

function ctaButtonHtml(label: string, url: string): string {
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

export function renderTeamWelcomeHtml(opts: {
  name: string
  notifyEnquiries: boolean
  notifyMail: boolean
  adminUrl: string
}): string {
  const firstName = (opts.name || '').trim().split(/\s+/)[0] || 'there'
  const items: string[] = []
  if (opts.notifyEnquiries) items.push('New safari briefs and contact enquiries')
  if (opts.notifyMail) items.push('New emails arriving at info@nashivaisafaris.com')

  const alertsHtml =
    items.length > 0
      ? `<ul style="margin:0 0 14px;padding-left:20px;">
           ${items
             .map(
               (line) =>
                 `<li style="margin:0 0 6px;color:#262421;font-size:14px;line-height:1.6;">${escapeHtml(line)}</li>`,
             )
             .join('')}
         </ul>`
      : '<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#635B52;">Notifications are currently paused.</p>'

  const contentHtml = `
    <h1 style="margin:0 0 10px;font-family:Georgia,'Times New Roman',serif;font-size:26px;font-weight:normal;line-height:1.25;color:#1F1D1A;">Karibu, ${escapeHtml(firstName)}.</h1>
    <p style="margin:0 0 16px;font-size:14.5px;line-height:1.68;color:#35322E;">
      You have been added to Nashivai Safaris Admin notifications. You will receive email alerts for:
    </p>
    <div style="padding:14px 16px;background-color:#F4F1EC;border-radius:4px;">
      ${alertsHtml}
    </div>
    ${ctaButtonHtml('Open Admin', opts.adminUrl)}
  `

  return wrapStationeryShell({
    eyebrow: 'Nashivai Admin',
    preheader: `Karibu, ${firstName}. You have been added to Nashivai Admin notifications.`,
    contentHtml,
    footerNote: 'Sign in with the Admin password shared by your team.',
  })
}

export function renderTeamEnquiryAlertHtml(enquiry: Enquiry, adminUrl: string): string {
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
    ${ctaButtonHtml('Open in Admin', adminUrl)}
  `

  return wrapStationeryShell({
    eyebrow: `New ${kindLabel}`,
    preheader: `New ${kindLabel} (${enquiry.refCode}) from ${enquiry.name}`,
    enquiryRef: enquiry.refCode,
    contentHtml,
    footerNote: 'Sign in with the Admin password shared by your team to review and reply.',
  })
}

export function renderTeamMailAlertHtml(opts: {
  fromName: string
  fromEmail: string
  subject: string
  unreadCount: number
  adminUrl: string
}): string {
  const fromDisplay = opts.fromName
    ? `${opts.fromName} <${opts.fromEmail}>`
    : opts.fromEmail || 'Unknown sender'
  const rows = [
    { label: 'From', value: fromDisplay },
    { label: 'Subject', value: opts.subject || '(No subject)' },
    { label: 'Unread in inbox', value: String(opts.unreadCount) },
  ]
  const rowsHtml = rows
    .map(
      (r) => `<tr>
        <td style="padding:6px 12px 6px 0;font-size:12.5px;color:#635B52;font-weight:600;white-space:nowrap;vertical-align:top;">${escapeHtml(r.label)}</td>
        <td style="padding:6px 0;font-size:13.5px;color:#1F1D1A;vertical-align:top;">${escapeHtml(r.value)}</td>
      </tr>`,
    )
    .join('')

  const contentHtml = `
    <h1 style="margin:0 0 8px;font-family:Georgia,'Times New Roman',serif;font-size:25px;font-weight:normal;line-height:1.25;color:#1F1D1A;">New email in Admin</h1>
    <p style="margin:0 0 18px;font-size:13.5px;color:#5E5850;">A new message arrived in Nashivai Admin Mail.</p>
    <div style="padding:14px 16px;background-color:#F4F1EC;border-radius:4px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rowsHtml}</table>
    </div>
    ${ctaButtonHtml('Open in Admin Mail', opts.adminUrl)}
  `

  return wrapStationeryShell({
    eyebrow: 'Nashivai Admin Mail',
    preheader: `New email from ${opts.fromName || opts.fromEmail}: ${opts.subject || '(No subject)'}`,
    contentHtml,
    footerNote: 'Alerts are grouped: you get at most one every 15 minutes.',
  })
}
