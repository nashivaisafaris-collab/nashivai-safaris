import type { Enquiry } from './types'

export type SubmissionSlot = 'planner' | 'contact'

const STORAGE_KEYS: Record<SubmissionSlot, string> = {
  planner: 'nashivai_submitted_brief_v1',
  contact: 'nashivai_submitted_contact_v1',
}

// Retain submitted receipt in browser storage for 90 days (~3 months)
export const SUBMISSION_TTL_DAYS = 90
const SUBMISSION_TTL_MS = SUBMISSION_TTL_DAYS * 24 * 60 * 60 * 1000

export interface StoredSubmission {
  enquiry: Enquiry
  savedAt: number
  expiresAt: number
}

export function saveSubmittedEnquiry(slot: SubmissionSlot, enquiry: Enquiry): StoredSubmission {
  const now = Date.now()
  const record: StoredSubmission = {
    enquiry,
    savedAt: now,
    expiresAt: now + SUBMISSION_TTL_MS,
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEYS[slot], JSON.stringify(record))
    } catch {
      // Ignore private-mode or storage quota failures
    }
  }
  return record
}

export function loadSubmittedEnquiry(slot: SubmissionSlot): StoredSubmission | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS[slot])
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredSubmission>
    if (
      !parsed ||
      !parsed.enquiry ||
      typeof parsed.enquiry.refCode !== 'string' ||
      typeof parsed.expiresAt !== 'number'
    ) {
      window.localStorage.removeItem(STORAGE_KEYS[slot])
      return null
    }
    if (Date.now() > parsed.expiresAt) {
      window.localStorage.removeItem(STORAGE_KEYS[slot])
      return null
    }
    return {
      enquiry: parsed.enquiry,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
      expiresAt: parsed.expiresAt,
    }
  } catch {
    return null
  }
}

export function clearSubmittedEnquiry(slot: SubmissionSlot): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(STORAGE_KEYS[slot])
  } catch {
    // Ignore storage errors
  }
}
