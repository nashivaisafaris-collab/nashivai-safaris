'use client'

import { PackagesView } from '@/components/admin/PackagesView'
import { useStudio } from '@/components/admin/StudioShell'

export default function PackagesPage() {
  const { data, inspectTrip, changeStatus, savingCode, reload } = useStudio()
  if (!data) return null
  return (
    <PackagesView
      trips={Object.values(data.trips)}
      photos={data.photos}
      onInspectTrip={inspectTrip}
      onStatusChange={changeStatus}
      onCreated={async (code) => {
        await reload()
        inspectTrip(code)
      }}
      savingCode={savingCode}
    />
  )
}
