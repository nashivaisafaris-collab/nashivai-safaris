'use client'

import { MediaView } from '@/components/admin/MediaView'
import { useStudio } from '@/components/admin/StudioShell'

export default function MediaPage() {
  const { data, reload } = useStudio()
  if (!data) return null
  return (
    <MediaView
      photos={data.photos}
      uploadedPhotoIds={data.uploadedPhotoIds}
      onSaved={reload}
    />
  )
}
