import { getNotificationRecipients, markUsersNotified } from '@/lib/adminUsers'
import type { AdminUser, Enquiry } from '@/lib/types'
import { buildAdminLink, getAdminBaseUrl } from './adminLinks'
import { sendMailViaResend } from './resend'
import { getMailFolderCounts } from './store'
import {
  renderTeamEnquiryAlertHtml,
  renderTeamMailAlertHtml,
  renderTeamWelcomeHtml,
} from './teamEmailTemplate'
import {
  getOwnMailboxAddresses,
  isOwnMailboxAddress,
  parseAddressList,
} from './utils'

export { buildAdminLink, getAdminBaseUrl }

function ownAddresses(): Set<string> {
  const set = getOwnMailboxAddresses()
  for (const item of parseAddressList(process.env.MAIL_NOTIFY_EMAIL || '')) {
    if (item) set.add(item.toLowerCase())
  }
  return set
}

function isOwnAddress(email: string, ownSet = ownAddresses()): boolean {
  return isOwnMailboxAddress(email, ownSet)
}

function truncateSubject(value: string, maxLen = 140): string {
  const cleaned = String(value || '').replace(/\s+/g, ' ').trim()
  if (cleaned.length <= maxLen) return cleaned
  return `${cleaned.slice(0, maxLen - 3)}...`
}

export async function sendTeamWelcomeEmail(user: AdminUser): Promise<boolean> {
  if (!(process.env.RESEND_API_KEY || '').trim()) return false
  if (isOwnAddress(user.email)) return false

  const adminUrl = buildAdminLink()
  const firstName = (user.name || '').trim().split(/\s+/)[0] || 'there'
  const lines = [
    `Karibu, ${firstName}.`,
    '',
    'You have been added to Nashivai Safaris Admin notifications.',
    user.notifyEnquiries ? '- New safari briefs and contact enquiries' : '',
    user.notifyMail ? '- New emails arriving at info@nashivaisafaris.com' : '',
    !user.notifyEnquiries && !user.notifyMail ? 'Notifications are currently paused.' : '',
    '',
    `Open Admin: ${adminUrl}`,
    '',
    'Sign in with the Admin password shared by your team.',
  ].filter((line) => line !== '')

  try {
    await sendMailViaResend({
      to: [user.email],
      subject: '[Nashivai Admin] You have been added to Admin notifications',
      bodyText: lines.join('\n'),
      bodyHtml: renderTeamWelcomeHtml({
        name: user.name,
        notifyEnquiries: user.notifyEnquiries,
        notifyMail: user.notifyMail,
        adminUrl,
      }),
    })
    await markUsersNotified([user.id], 'welcome')
    return true
  } catch {
    return false
  }
}

export async function notifyTeamOfEnquiry(enquiry: Enquiry): Promise<void> {
  if (!(process.env.RESEND_API_KEY || '').trim()) return
  try {
    const ownSet = ownAddresses()
    const ownerList = new Set(
      parseAddressList(process.env.MAIL_NOTIFY_EMAIL || '').map((e) => e.toLowerCase()),
    )
    const recipients = (await getNotificationRecipients('enquiry')).filter((user) => {
      const addr = user.email.toLowerCase()
      return !isOwnAddress(addr, ownSet) && !ownerList.has(addr)
    })
    if (recipients.length === 0) return

    const kindLabel = enquiry.kind === 'planner' ? 'Safari Brief' : 'Contact Enquiry'
    const adminUrl = buildAdminLink({ section: 'inbox', enquiry: enquiry.id })
    const subject = truncateSubject(
      `[Nashivai Admin] New ${kindLabel} (${enquiry.refCode}) from ${enquiry.name}`,
    )
    const guestEmail = parseAddressList(enquiry.reply)[0] || undefined
    const bodyHtml = renderTeamEnquiryAlertHtml(enquiry, adminUrl)
    const bodyText = [
      `New ${kindLabel} (${enquiry.refCode}) from ${enquiry.name}`,
      `Contact: ${enquiry.reply}`,
      enquiry.packageCode ? `Package: ${enquiry.packageCode}` : '',
      enquiry.message ? `\n${enquiry.message}` : '',
      '',
      `Open in Admin: ${adminUrl}`,
    ]
      .filter(Boolean)
      .join('\n')

    const sentIds: string[] = []
    for (const user of recipients) {
      try {
        await sendMailViaResend({
          to: [user.email],
          subject,
          bodyText,
          bodyHtml,
          replyTo: guestEmail,
        })
        sentIds.push(user.id)
      } catch {
        // Continue alerting remaining teammates
      }
    }
    if (sentIds.length > 0) {
      await markUsersNotified(sentIds, 'enquiry')
    }
  } catch {
    // Non-blocking team notification
  }
}

export async function notifyTeamOfMail(info: {
  threadId: string
  fromName: string
  fromEmail: string
  subject: string
}): Promise<void> {
  if (!(process.env.RESEND_API_KEY || '').trim()) return
  try {
    const ownSet = ownAddresses()
    if (isOwnAddress(info.fromEmail, ownSet)) return

    const recipients = (await getNotificationRecipients('mail')).filter(
      (user) => !isOwnAddress(user.email, ownSet),
    )
    if (recipients.length === 0) return

    const unreadCount = (await getMailFolderCounts()).inboxUnread
    const adminUrl = buildAdminLink({ section: 'mail', thread: info.threadId })
    const senderLabel = info.fromName || info.fromEmail
    const mailSubject = info.subject || '(No subject)'
    const subject = truncateSubject(
      `[Nashivai Admin] New email from ${senderLabel}: ${mailSubject}`,
    )
    const bodyHtml = renderTeamMailAlertHtml({
      fromName: info.fromName,
      fromEmail: info.fromEmail,
      subject: mailSubject,
      unreadCount,
      adminUrl,
    })
    const bodyText = [
      `New email in Nashivai Admin Mail`,
      `From: ${info.fromName ? `${info.fromName} <${info.fromEmail}>` : info.fromEmail}`,
      `Subject: ${mailSubject}`,
      `Unread in inbox: ${unreadCount}`,
      '',
      `Open in Admin Mail: ${adminUrl}`,
    ].join('\n')

    const sentIds: string[] = []
    for (const user of recipients) {
      try {
        await sendMailViaResend({
          to: [user.email],
          subject,
          bodyText,
          bodyHtml,
        })
        sentIds.push(user.id)
      } catch {
        // Continue alerting remaining teammates
      }
    }
    if (sentIds.length > 0) {
      await markUsersNotified(sentIds, 'mail')
    }
  } catch {
    // Non-blocking team notification
  }
}
