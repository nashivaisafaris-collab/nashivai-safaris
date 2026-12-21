import type { Metadata } from 'next'
import { StorefrontPage } from '@/components/StorefrontPage'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Nashivai Safaris · Private African Safaris & Tailor-Made Journeys',
  description:
    'Private tailor-made safaris, Kilimanjaro treks, and Zanzibar beach stays across Tanzania, Kenya, Rwanda, Uganda, Botswana, and South Africa.',
}

export default function HomePage() {
  return <StorefrontPage />
}
