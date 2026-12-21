'use client'

import { HubsView } from '@/components/admin/HubsView'
import { useStudio } from '@/components/admin/StudioShell'

export default function HubsPage() {
  const { data, reload, inspectTrip } = useStudio()
  if (!data) return null
  return <HubsView data={data} onSaved={reload} onInspectTrip={inspectTrip} />
}
