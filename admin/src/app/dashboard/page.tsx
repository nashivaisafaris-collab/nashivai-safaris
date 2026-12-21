'use client'

import { OverviewView } from '@/components/admin/OverviewView'
import { useStudio } from '@/components/admin/StudioShell'

export default function DashboardPage() {
  const { data, navigateSection, openInbox, inspectTrip } = useStudio()
  if (!data) return null
  return (
    <OverviewView
      data={data}
      onNavigate={navigateSection}
      onOpenInbox={openInbox}
      onInspectTrip={inspectTrip}
    />
  )
}
