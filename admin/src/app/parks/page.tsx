'use client'

import { GuidesView } from '@/components/admin/GuidesView'
import { useStudio } from '@/components/admin/StudioShell'

export default function ParksPage() {
  const { data, reload, inspectTrip } = useStudio()
  if (!data) return null
  return <GuidesView data={data} onSaved={reload} onInspectTrip={inspectTrip} />
}
