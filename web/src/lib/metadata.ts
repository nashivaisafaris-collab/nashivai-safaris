import type { Metadata } from 'next'
import type { CataloguePayload } from './catalogue'

const SITE_NAME = 'Nashivai Safaris'
const DEFAULT_DESC =
  'Private tailor-made safaris, Kilimanjaro treks, and Zanzibar beach stays across Tanzania, Kenya, Rwanda, Uganda, Botswana, and South Africa, planned by our team in Arusha.'

export const GUIDE_TITLES: Record<string, [string, string]> = {
  seasons: ['When to Go on Safari', 'Compare wildlife seasons, Great Migration movements, and weather across East and Southern Africa.'],
  flights: ['Getting Here & Transfers', 'Arrival airports (JRO, ARK, ZNZ, DAR) and safari transfer planning across East Africa.'],
  entry: ['Entry & Visas', 'Passport rules, Tanzania eVisa guidance, and Zanzibar inbound travel requirements.'],
  packing: ['Safari Packing List', 'Interactive packing checklist for game drives, bush flights, and camp evenings.'],
  equipment: ['Equipment & Rentals', 'Decide what to pack from home and what mountain or safari gear to hire in Arusha.'],
  gear: ['Mountain Trekking Gear', 'Essential boots, cold-weather layers, and sleeping systems for Kilimanjaro and Mount Meru.'],
  preparation: ['Before Your Climb', 'Acclimatisation stages, route comparisons, and climb preparation with our mountain team.'],
  essentials: ['Travel Essentials', 'Offline itineraries, power, connectivity, tipping, and travel insurance advice.'],
}

export const STATIC_SLUGS: Record<string, [string, string]> = {
  africa: ['Explore Africa', 'Compare Tanzania, Kenya, Rwanda, Uganda, Botswana, and South Africa for your private safari.'],
  plan: ['Plan Your Safari', 'Build your tailored East or Southern Africa safari outline with our Arusha specialists.'],
  dates: ['Travel Dates & Style', 'Choose your travel window, party size, and safari pace.'],
  budget: ['Safari Budget', 'Select an indicative per-person budget guide for your custom safari.'],
  details: ['Your Details', 'Share how our Arusha specialists can reach you with your safari plan.'],
  summary: ['Review Your Safari Plan', 'Review and submit your custom safari request to our team in Arusha.'],
  contact: ['Contact Our Team', 'Speak with Nashivai Safaris in Arusha by WhatsApp, phone, email, or enquiry form.'],
  reviews: ['Guest Reviews', 'Read stories from travellers who explored East and Southern Africa with Nashivai Safaris.'],
  saved: ['Saved Trips', 'Compare and plan from your shortlisted African safari itineraries.'],
  compare: ['Compare Itineraries', 'Compare two African safari routes side by side.'],
  faq: ['Frequently Asked Questions', 'Answers on booking safaris, Kilimanjaro treks, Zanzibar beaches, and travel logistics.'],
  about: ['Our Story', 'Founded in Arusha in 2019 — private tailor-made safaris across six African countries.'],
  team: ['Meet the Team', 'Meet the founder, safari specialists and guides behind Nashivai Safaris. See how the team plans your route and leads your days in the bush.'],
  responsible: [
    'Travelling with Care',
    'Local host-led visits, unhurried wildlife viewing, fair mountain crew care, and practical guidelines for travelling responsibly across East and Southern Africa.',
  ],
  groups: ['Group Departures', 'Join a small shared-group safari or trek departing from Arusha.'],
  booking: ['Booking & Cancellation Policy', 'Clear booking, deposit, and cancellation terms for Nashivai Safaris trips.'],
  terms: ['Terms & Conditions', 'Trip proposal and itinerary terms for Nashivai Safaris.'],
  privacy: ['Privacy Notice', 'How Nashivai Safaris handles enquiry details and guest privacy.'],
  all: ['All Pages', 'Directory of all Nashivai Safaris destinations, itineraries, experiences, and travel guides.'],
}

export function buildMeta(title: string, description = DEFAULT_DESC, imagePic?: number | string): Metadata {
  const imageUrl = imagePic ? `/assets/${imagePic}.webp` : '/media/journey.webp'
  return {
    title,
    description,
    openGraph: {
      title: `${title} · ${SITE_NAME}`,
      description,
      siteName: SITE_NAME,
      type: 'website',
      images: [{ url: imageUrl }],
    },
  }
}

export function slugExists(slug: string, cat: CataloguePayload): boolean {
  if (Object.hasOwn(STATIC_SLUGS, slug)) return true
  return cat.destinations.some((d) => d.id === slug && d.country === slug)
}
