import { StudioAuthGate } from '@/components/StudioAuthGate'
import { getStudioData } from '@/lib/store'
import {
  isCurrentStudioRequestAuthenticated,
  isStudioAuthRequired,
  isStudioPasswordConfigured,
} from '@/lib/studioAuth'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const authRequired = isStudioAuthRequired()
  const passwordConfigured = isStudioPasswordConfigured()
  const authenticated = await isCurrentStudioRequestAuthenticated()
  const initialData = authenticated ? await getStudioData() : null
  const storefrontHref =
    process.env.VERCEL === '1' || process.env.ENABLE_ADMIN_SUBDOMAIN === '1'
      ? (process.env.NEXT_PUBLIC_SITE_URL || 'https://nashivaisafaris.com').replace(/\/$/, '')
      : '/'

  return (
    <StudioAuthGate
      authRequired={authRequired}
      passwordConfigured={passwordConfigured}
      initialAuthenticated={authenticated}
      initialData={initialData}
      storefrontHref={storefrontHref}
    />
  )
}
