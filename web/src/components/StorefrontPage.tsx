import { getCatalogue } from '@/lib/catalogue'
import { StorefrontClient } from './StorefrontClient'

export async function StorefrontPage() {
  const catalogue = await getCatalogue()
  return <StorefrontClient initialCatalogue={catalogue} />
}
