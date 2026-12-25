import { randomBytes, randomUUID } from 'node:crypto'
import { ensureDatabaseReady, getPgPool } from './db'
import { rowToEnquiry, rowToNewsletter, rowToReview } from './dbMappers'
import { pgGetAllData } from './postgresCatalogue'
import { CONTACT_DEFAULTS, HOME_CONTENT_DEFAULTS } from './storeDefaults'
import { removeUploadedMediaFile, saveUploadedMediaFile } from './storePersistence'
import type {
  ContactInfo,
  Enquiry,
  EnquiryPreferences,
  EnquiryStatus,
  FaqItem,
  HeroSlide,
  HomeContent,
  MediaAssetItem,
  NewsletterSignup,
  Review,
  StudioPayload,
} from './types'

/* ---------- Enquiries & Newsletter ---------- */

export async function pgCreateEnquiry(
  input: {
    kind: 'planner' | 'contact'
    name: string
    reply: string
    message?: string
    packageCode?: string | null
    preferences?: EnquiryPreferences
  },
  seedBuilder: () => StudioPayload,
): Promise<Enquiry> {
  await ensureDatabaseReady(seedBuilder)
  const now = new Date().toISOString()
  const entry: Enquiry = {
    id: randomUUID(),
    refCode: 'NSH-' + randomBytes(3).toString('hex').toUpperCase(),
    submittedAt: now,
    kind: input.kind,
    packageCode: input.packageCode || null,
    name: input.name.trim(),
    reply: input.reply.trim(),
    message: (input.message || '').trim(),
    preferences: input.preferences || {},
    status: 'new',
    isRead: false,
    adminNotes: '',
    updatedAt: now,
  }

  await getPgPool().query(
    `INSERT INTO enquiries (
      id, ref_code, submitted_at, kind, package_code, name, reply,
      message, preferences, status, is_read, admin_notes, updated_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12,$13)`,
    [
      entry.id,
      entry.refCode,
      entry.submittedAt,
      entry.kind,
      entry.packageCode,
      entry.name,
      entry.reply,
      entry.message,
      JSON.stringify(entry.preferences),
      entry.status,
      entry.isRead,
      entry.adminNotes,
      entry.updatedAt,
    ],
  )
  return entry
}

export async function pgUpdateEnquiry(
  id: string,
  patch: { status?: EnquiryStatus; isRead?: boolean; adminNotes?: string },
  seedBuilder: () => StudioPayload,
): Promise<Enquiry | null> {
  await ensureDatabaseReady(seedBuilder)
  const pool = getPgPool()
  const res = await pool.query('SELECT * FROM enquiries WHERE id = $1 LIMIT 1', [id])
  if (!res.rows[0]) return null
  const current = rowToEnquiry(res.rows[0])
  const updated: Enquiry = {
    ...current,
    ...(patch.status !== undefined ? { status: patch.status } : {}),
    ...(patch.isRead !== undefined ? { isRead: patch.isRead } : {}),
    ...(patch.adminNotes !== undefined ? { adminNotes: patch.adminNotes } : {}),
    updatedAt: new Date().toISOString(),
  }

  await pool.query(
    `UPDATE enquiries SET status=$2, is_read=$3, admin_notes=$4, updated_at=$5 WHERE id=$1`,
    [updated.id, updated.status, updated.isRead, updated.adminNotes, updated.updatedAt],
  )
  return updated
}

export async function pgDeleteEnquiry(
  id: string,
  seedBuilder: () => StudioPayload,
): Promise<boolean> {
  await ensureDatabaseReady(seedBuilder)
  const res = await getPgPool().query('DELETE FROM enquiries WHERE id = $1', [id])
  return (res.rowCount ?? 0) > 0
}

export async function pgAddNewsletter(
  email: string,
  name: string,
  seedBuilder: () => StudioPayload,
): Promise<NewsletterSignup> {
  await ensureDatabaseReady(seedBuilder)
  const entry: NewsletterSignup = {
    email: email.trim().toLowerCase(),
    name: name.trim(),
    requestedAt: new Date().toISOString(),
    isRead: false,
  }
  await getPgPool().query(
    `INSERT INTO newsletter_signups (email, name, requested_at, is_read)
     VALUES ($1,$2,$3,$4)
     ON CONFLICT (email) DO UPDATE SET
       name = EXCLUDED.name,
       requested_at = EXCLUDED.requested_at,
       is_read = FALSE`,
    [entry.email, entry.name, entry.requestedAt, entry.isRead],
  )
  return entry
}

export async function pgMarkNewsletterRead(
  email: string | undefined,
  seedBuilder: () => StudioPayload,
): Promise<NewsletterSignup[]> {
  await ensureDatabaseReady(seedBuilder)
  const pool = getPgPool()
  const target = email?.trim().toLowerCase()
  if (target) {
    await pool.query('UPDATE newsletter_signups SET is_read = TRUE WHERE email = $1', [target])
  } else {
    await pool.query('UPDATE newsletter_signups SET is_read = TRUE')
  }
  const res = await pool.query('SELECT * FROM newsletter_signups ORDER BY requested_at DESC')
  return res.rows.map(rowToNewsletter)
}

export async function pgDeleteNewsletter(
  email: string,
  seedBuilder: () => StudioPayload,
): Promise<boolean> {
  await ensureDatabaseReady(seedBuilder)
  const res = await getPgPool().query('DELETE FROM newsletter_signups WHERE email = $1', [
    email.trim().toLowerCase(),
  ])
  return (res.rowCount ?? 0) > 0
}

/* ---------- Homepage & Hero Videos ---------- */

export async function pgUpdateHomeAndHero(
  patch: { homeContent?: Partial<HomeContent>; heroSlides?: HeroSlide[] },
  seedBuilder: () => StudioPayload,
): Promise<{ homeContent: HomeContent; heroSlides: HeroSlide[]; allHeroSlides: HeroSlide[] }> {
  await ensureDatabaseReady(seedBuilder)
  const pool = getPgPool()
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    if (patch.homeContent) {
      const existingRes = await client.query(
        "SELECT value FROM site_settings WHERE key = 'home_content' LIMIT 1",
      )
      const current = (existingRes.rows[0]?.value || {}) as Partial<HomeContent>
      const merged: HomeContent = {
        ...HOME_CONTENT_DEFAULTS,
        ...current,
        ...patch.homeContent,
      }
      await client.query(
        `INSERT INTO site_settings (key, value, updated_at)
         VALUES ('home_content', $1::jsonb, NOW())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
        [JSON.stringify(merged)],
      )
    }

    if (Array.isArray(patch.heroSlides) && patch.heroSlides.length > 0) {
      await client.query('DELETE FROM hero_slides')
      for (let i = 0; i < patch.heroSlides.length; i++) {
        const s = patch.heroSlides[i]
        const id = s.id?.trim() || `slide-${i + 1}`
        const label = s.label?.trim() || s.location?.trim() || `Scene ${i + 1}`
        await client.query(
          `INSERT INTO hero_slides (
            id, label, pic, kicker, headline, description, video, video_mobile,
            poster, coords, location, enabled, sort_order, updated_at
          ) VALUES ($1,$2,$3::jsonb,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,NOW())`,
          [
            id,
            label,
            JSON.stringify(s.pic || 72),
            s.kicker?.trim() || 'Private African safaris',
            s.headline?.trim() || '',
            s.description?.trim() || '',
            s.video.trim(),
            (s.videoMobile || '').trim(),
            (s.poster || '').trim() || null,
            (s.coords || '').trim(),
            (s.location || s.label || '').trim(),
            s.enabled !== false,
            i,
          ],
        )
      }
    }

    await client.query('COMMIT')
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }

  const fresh = await pgGetAllData(seedBuilder)
  return {
    homeContent: fresh.homeContent,
    heroSlides: fresh.heroSlides,
    allHeroSlides: fresh.allHeroSlides,
  }
}

/* ---------- Media Library ---------- */

export async function pgAddUploadedMedia(
  input: {
    kind: 'video' | 'image'
    label: string
    ext: string
    buffer: Buffer
    posterBuffer?: Buffer
  },
  seedBuilder: () => StudioPayload,
): Promise<MediaAssetItem> {
  await ensureDatabaseReady(seedBuilder)
  const { filename, url } = saveUploadedMediaFile(input.kind, input.ext, input.buffer)
  const poster = input.posterBuffer
    ? saveUploadedMediaFile('image', 'webp', input.posterBuffer).url
    : undefined
  const item: MediaAssetItem = {
    id: `media-${randomUUID().slice(0, 8)}`,
    kind: input.kind,
    label: input.label.trim() || filename,
    url,
    ...(poster ? { poster } : {}),
    filename,
    sizeBytes: input.buffer.length,
    source: 'upload',
    createdAt: new Date().toISOString(),
  }

  await getPgPool().query(
    `INSERT INTO media_assets (id, kind, label, url, poster, filename, size_bytes, source, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      item.id,
      item.kind,
      item.label,
      item.url,
      item.poster ?? null,
      item.filename,
      item.sizeBytes,
      item.source,
      item.createdAt,
    ],
  )
  return item
}

export async function pgAddExternalMedia(
  input: { kind: 'video' | 'image'; label: string; url: string; mobileUrl?: string; poster?: string },
  seedBuilder: () => StudioPayload,
): Promise<MediaAssetItem> {
  await ensureDatabaseReady(seedBuilder)
  const item: MediaAssetItem = {
    id: `media-${randomUUID().slice(0, 8)}`,
    kind: input.kind,
    label: input.label.trim() || input.url,
    url: input.url.trim(),
    mobileUrl: input.mobileUrl?.trim() || undefined,
    poster: input.poster?.trim() || undefined,
    source: 'external',
    createdAt: new Date().toISOString(),
  }

  await getPgPool().query(
    `INSERT INTO media_assets (id, kind, label, url, mobile_url, poster, source, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [
      item.id,
      item.kind,
      item.label,
      item.url,
      item.mobileUrl ?? null,
      item.poster ?? null,
      item.source,
      item.createdAt,
    ],
  )
  return item
}

export async function pgDeleteMediaAsset(
  id: string,
  seedBuilder: () => StudioPayload,
): Promise<boolean> {
  await ensureDatabaseReady(seedBuilder)
  const pool = getPgPool()
  const existing = await pool.query(
    'SELECT source, filename, poster FROM media_assets WHERE id = $1 LIMIT 1',
    [id],
  )
  if (!existing.rows[0]) return false
  if (existing.rows[0].source === 'upload' && existing.rows[0].filename) {
    removeUploadedMediaFile(String(existing.rows[0].filename))
  }
  const posterUrl = typeof existing.rows[0].poster === 'string' ? existing.rows[0].poster : ''
  if (posterUrl.startsWith('/api/media/')) {
    removeUploadedMediaFile(posterUrl.slice('/api/media/'.length))
  }
  const res = await pool.query('DELETE FROM media_assets WHERE id = $1', [id])
  return (res.rowCount ?? 0) > 0
}

/* ---------- FAQs, Reviews, Contact ---------- */

export async function pgReplaceFaqs(
  faqs: FaqItem[],
  seedBuilder: () => StudioPayload,
): Promise<FaqItem[]> {
  await ensureDatabaseReady(seedBuilder)
  const cleaned = faqs
    .map((item) => ({ q: item.q.trim(), a: item.a.trim() }))
    .filter((item) => item.q.length > 0 && item.a.length > 0)

  const client = await getPgPool().connect()
  try {
    await client.query('BEGIN')
    await client.query('DELETE FROM faqs')
    for (let i = 0; i < cleaned.length; i++) {
      await client.query('INSERT INTO faqs (q, a, sort_order, updated_at) VALUES ($1,$2,$3,NOW())', [
        cleaned[i].q,
        cleaned[i].a,
        i,
      ])
    }
    await client.query('COMMIT')
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
  return cleaned
}

export async function pgCreateReview(
  input: Omit<Review, 'id' | 'createdAt'>,
  seedBuilder: () => StudioPayload,
): Promise<Review> {
  await ensureDatabaseReady(seedBuilder)
  const entry: Review = {
    ...input,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  }
  await getPgPool().query(
    `INSERT INTO reviews (
      id, guest_name, country, rating, trip_title, travel_date, quote, source, published, created_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      entry.id,
      entry.guestName,
      entry.country,
      entry.rating,
      entry.tripTitle,
      entry.travelDate,
      entry.quote,
      entry.source,
      entry.published,
      entry.createdAt,
    ],
  )
  return entry
}

export async function pgUpdateReview(
  id: string,
  patch: Partial<Omit<Review, 'id' | 'createdAt'>>,
  seedBuilder: () => StudioPayload,
): Promise<Review | null> {
  await ensureDatabaseReady(seedBuilder)
  const pool = getPgPool()
  const existing = await pool.query('SELECT * FROM reviews WHERE id = $1 LIMIT 1', [id])
  if (!existing.rows[0]) return null
  const next: Review = { ...rowToReview(existing.rows[0]), ...patch, id }

  await pool.query(
    `UPDATE reviews SET
      guest_name=$2, country=$3, rating=$4, trip_title=$5, travel_date=$6,
      quote=$7, source=$8, published=$9, updated_at=NOW()
     WHERE id=$1`,
    [
      next.id,
      next.guestName,
      next.country,
      next.rating,
      next.tripTitle,
      next.travelDate,
      next.quote,
      next.source,
      next.published,
    ],
  )
  return next
}

export async function pgDeleteReview(
  id: string,
  seedBuilder: () => StudioPayload,
): Promise<boolean> {
  await ensureDatabaseReady(seedBuilder)
  const res = await getPgPool().query('DELETE FROM reviews WHERE id = $1', [id])
  return (res.rowCount ?? 0) > 0
}

export async function pgUpdateContact(
  patch: Partial<ContactInfo>,
  seedBuilder: () => StudioPayload,
): Promise<ContactInfo> {
  await ensureDatabaseReady(seedBuilder)
  const pool = getPgPool()
  const existing = await pool.query(
    "SELECT value FROM site_settings WHERE key = 'contact_info' LIMIT 1",
  )
  const current = (existing.rows[0]?.value || {}) as Partial<ContactInfo>
  const merged: ContactInfo = { ...CONTACT_DEFAULTS, ...current, ...patch }

  await pool.query(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES ('contact_info', $1::jsonb, NOW())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    [JSON.stringify(merged)],
  )
  return merged
}
