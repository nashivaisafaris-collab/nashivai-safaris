'use client'

import { InboxView } from '@/components/admin/InboxView'
import { useStudio } from '@/components/admin/StudioShell'

export default function InboxPage() {
  const { data, pendingEnquiryId, clearPendingEnquiry, reload } = useStudio()
  if (!data) return null
  return (
    <InboxView
      enquiries={data.enquiries}
      newsletter={data.newsletter}
      initialEnquiryId={pendingEnquiryId}
      onClearInitial={clearPendingEnquiry}
      onChanged={reload}
    />
  )
}
