'use client'

import { WebsiteView } from '@/components/admin/WebsiteView'
import { useStudio } from '@/components/admin/StudioShell'

export default function WebsitePage() {
  const { data, reload } = useStudio()
  if (!data) return null
  return <WebsiteView data={data} onSaved={reload} />
}
