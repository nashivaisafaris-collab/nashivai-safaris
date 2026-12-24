import { Suspense } from 'react'
import { AfricaAtlasClient } from '@/components/AfricaAtlasClient'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export default function MapPage() {
  const { parks, trips } = getCatalogue()
  return (
    <Suspense
      fallback={
        <div className="flex h-[calc(100dvh-76px)] items-center justify-center bg-[#EAE4DA] text-[14px] font-light text-[#867E74]">
          Loading Safari Map…
        </div>
      }
    >
      <AfricaAtlasClient parks={parks} trips={trips} />
    </Suspense>
  )
}
