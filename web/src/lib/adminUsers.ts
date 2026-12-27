import { randomBytes } from 'node:crypto'
import { getPgPool, isPostgresConfigured } from '@/lib/db'
import type { AdminUser } from '@/lib/types'

declare global {
  var __nashivaiAdminUsersReady: boolean | undefined
}

const ADMIN_USERS_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL UNIQUE,
  notify_enquiries BOOLEAN NOT NULL DEFAULT TRUE,
  notify_mail BOOLEAN NOT NULL DEFAULT TRUE,
  last_notified_at TIMESTAMPTZ NULL,
  last_mail_notified_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$ BEGIN
  ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;
`

export function normalizeEmail(value: string): string {
  return String(value || '').trim().toLowerCase()
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(value))
}

function asIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'string' && value) return new Date(value).toISOString()
  return new Date().toISOString()
}

function asNullableIso(value: unknown): string | null {
  if (!value) return null
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'string') return new Date(value).toISOString()
  return null
}

function mapUserRow(row: Record<string, unknown>): AdminUser {
  return {
    id: String(row.id),
    name: String(row.name || ''),
    email: String(row.email || ''),
    notifyEnquiries: Boolean(row.notify_enquiries),
    notifyMail: Boolean(row.notify_mail),
    lastNotifiedAt: asNullableIso(row.last_notified_at),
    createdAt: asIso(row.created_at),
    updatedAt: asIso(row.updated_at),
  }
}

function duplicateError(): Error & { code: string } {
  const err = new Error('This email is already on the team.') as Error & { code: string }
  err.code = 'duplicate'
  return err
}

export async function ensureAdminUsersTable(): Promise<boolean> {
  if (!isPostgresConfigured()) return false
  if (globalThis.__nashivaiAdminUsersReady) return true
  const pool = getPgPool()
  await pool.query(ADMIN_USERS_SCHEMA_SQL)
  globalThis.__nashivaiAdminUsersReady = true
  return true
}

export async function listAdminUsers(): Promise<AdminUser[]> {
  if (!(await ensureAdminUsersTable())) return []
  const { rows } = await getPgPool().query(
    'SELECT * FROM admin_users ORDER BY created_at ASC',
  )
  return rows.map((row) => mapUserRow(row as Record<string, unknown>))
}

export async function getAdminUser(id: string): Promise<AdminUser | null> {
  if (!(await ensureAdminUsersTable())) return null
  const { rows } = await getPgPool().query('SELECT * FROM admin_users WHERE id = $1', [id])
  return rows[0] ? mapUserRow(rows[0] as Record<string, unknown>) : null
}

export async function createAdminUser(input: {
  name: string
  email: string
  notifyEnquiries?: boolean
  notifyMail?: boolean
}): Promise<AdminUser> {
  if (!(await ensureAdminUsersTable())) {
    throw new Error('Users need a PostgreSQL database (DATABASE_URL).')
  }
  const id = `usr_${randomBytes(6).toString('hex')}`
  const email = normalizeEmail(input.email)
  const name = input.name.trim() || email.split('@')[0] || 'Team Member'
  const notifyEnquiries = input.notifyEnquiries ?? true
  const notifyMail = input.notifyMail ?? true

  try {
    const { rows } = await getPgPool().query(
      `INSERT INTO admin_users (id, name, email, notify_enquiries, notify_mail)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [id, name, email, notifyEnquiries, notifyMail],
    )
    return mapUserRow(rows[0] as Record<string, unknown>)
  } catch (err) {
    if ((err as { code?: string })?.code === '23505') {
      throw duplicateError()
    }
    throw err
  }
}

export async function updateAdminUser(
  id: string,
  patch: Partial<{
    name: string
    email: string
    notifyEnquiries: boolean
    notifyMail: boolean
  }>,
): Promise<AdminUser | null> {
  if (!(await ensureAdminUsersTable())) return null

  const sets: string[] = []
  const values: unknown[] = []
  if (typeof patch.name === 'string') {
    values.push(patch.name.trim())
    sets.push(`name = $${values.length}`)
  }
  if (typeof patch.email === 'string') {
    values.push(normalizeEmail(patch.email))
    sets.push(`email = $${values.length}`)
  }
  if (typeof patch.notifyEnquiries === 'boolean') {
    values.push(patch.notifyEnquiries)
    sets.push(`notify_enquiries = $${values.length}`)
  }
  if (typeof patch.notifyMail === 'boolean') {
    values.push(patch.notifyMail)
    sets.push(`notify_mail = $${values.length}`)
  }

  if (sets.length === 0) return getAdminUser(id)

  values.push(id)
  try {
    const { rows } = await getPgPool().query(
      `UPDATE admin_users
       SET ${sets.join(', ')}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING *`,
      values,
    )
    return rows[0] ? mapUserRow(rows[0] as Record<string, unknown>) : null
  } catch (err) {
    if ((err as { code?: string })?.code === '23505') {
      throw duplicateError()
    }
    throw err
  }
}

export async function deleteAdminUser(id: string): Promise<boolean> {
  if (!(await ensureAdminUsersTable())) return false
  const { rowCount } = await getPgPool().query('DELETE FROM admin_users WHERE id = $1', [id])
  return Boolean(rowCount && rowCount > 0)
}

export async function getNotificationRecipients(
  kind: 'enquiry' | 'mail',
): Promise<AdminUser[]> {
  if (!(await ensureAdminUsersTable())) return []
  const sql =
    kind === 'enquiry'
      ? 'SELECT * FROM admin_users WHERE notify_enquiries = TRUE ORDER BY created_at ASC'
      : `SELECT * FROM admin_users
         WHERE notify_mail = TRUE
           AND (last_mail_notified_at IS NULL OR last_mail_notified_at < NOW() - INTERVAL '15 minutes')
         ORDER BY created_at ASC`
  const { rows } = await getPgPool().query(sql)
  return rows.map((row) => mapUserRow(row as Record<string, unknown>))
}

export async function markUsersNotified(
  ids: string[],
  kind: 'enquiry' | 'mail' | 'welcome',
): Promise<void> {
  if (ids.length === 0 || !(await ensureAdminUsersTable())) return
  const mailSet = kind === 'mail' ? ', last_mail_notified_at = NOW()' : ''
  await getPgPool().query(
    `UPDATE admin_users
     SET last_notified_at = NOW()${mailSet}, updated_at = NOW()
     WHERE id = ANY($1)`,
    [ids],
  )
}
