import type { PicRef } from './types'
import { assetPath } from './format'

export const GUIDE_SLUGS = [
  'seasons',
  'flights',
  'entry',
  'essentials',
  'packing',
  'equipment',
  'gear',
  'preparation',
  'booking',
  'faq',
] as const

export type GuideSlug = (typeof GUIDE_SLUGS)[number]

export type StandardGuideSlug =
  | 'seasons'
  | 'flights'
  | 'entry'
  | 'essentials'
  | 'packing'
  | 'equipment'
  | 'gear'
  | 'preparation'

export interface GuideSourceLink {
  href: string
  label: string
}

export interface GuideTopic {
  title: string
  text: string
  items?: string[]
  source?: GuideSourceLink
}

export interface GuideIntroData {
  title: string
  intro: string
  heroPhoto: string
  smallPhoto: string
  photoAlt: string
}

export interface GuidePageData {
  slug: StandardGuideSlug
  title: string
  intro: string
  heroPhoto: string
  smallPhoto: string
  photoAlt: string
  nextSlug: StandardGuideSlug
  topics: GuideTopic[]
}

export interface GuideGroupTile {
  key: string
  title: string
  summary: string
  href: string
  photo: string
  photoAlt: string
}

export interface GuideGroup {
  id: string
  title: string
  items: GuideGroupTile[]
}

export function isGuideSlug(value: string): value is GuideSlug {
  return (GUIDE_SLUGS as readonly string[]).includes(value)
}

export function isStandardGuideSlug(value: GuideSlug): value is StandardGuideSlug {
  return value !== 'booking' && value !== 'faq'
}

export const GUIDE_INTROS: Record<'guide' | 'journal' | 'faq' | 'booking', GuideIntroData> = {
  guide: {
    title: 'Plan your visit',
    intro:
      'Choose a season, work out where to fly and pack for the days ahead. Start with the part of your trip you’re planning today.',
    heroPhoto: '/assets/travel/guide.webp',
    smallPhoto: '/assets/travel/guide.webp',
    photoAlt: 'Warm evening light on an acacia-lined track',
  },
  journal: {
    title: 'Travel journal',
    intro:
      'Read field notes from the Serengeti, accounts of climbing Kilimanjaro and stories from the coast of Zanzibar.',
    heroPhoto: '/assets/travel/journal.webp',
    smallPhoto: '/assets/travel/journal-small.webp',
    photoAlt: 'A safari vehicle on a winding track in open grassland',
  },
  faq: {
    title: 'Frequently asked questions',
    intro:
      'Find answers about booking a safari, life in camp, mountain routes and travelling on to the islands.',
    heroPhoto: '/assets/travel/faq.webp',
    smallPhoto: '/assets/travel/faq-small.webp',
    photoAlt: 'Three giraffes silhouetted against a sunset sky',
  },
  booking: {
    title: 'Booking & cancellation',
    intro:
      'Each safari has its own payment dates and cancellation terms. Ask for the written schedule for your camps and permits before you confirm.',
    heroPhoto: '/assets/115.webp',
    smallPhoto: '/assets/115.webp',
    photoAlt: 'Warm safari camp interior prepared for arriving guests',
  },
}

export const GUIDE_PAGES: Record<StandardGuideSlug, GuidePageData> = {
  seasons: {
    slug: 'seasons',
    title: 'When to go',
    intro:
      'The best month depends on what you hope to see. Compare the seasons in Tanzania and follow the herds through the year.',
    heroPhoto: '/assets/travel/seasons.webp',
    smallPhoto: '/assets/travel/seasons-small.webp',
    photoAlt: 'Wildebeest crossing golden grasslands from above',
    nextSlug: 'flights',
    topics: [
      {
        title: 'Explore by month',
        text: 'Choose a month to see where you might spend your time and which routes to consider.',
      },
      {
        title: 'January to March',
        text: 'For a chance to see newborn wildebeest, look at the short-grass plains around Ndutu and the southern Serengeti. Ask how far your camp is from the areas the herds are using. A nearby camp leaves more time for early drives.',
      },
      {
        title: 'April to June',
        text: 'As the rains change the grazing, the herds spread through central and western Serengeti. Before choosing a camp, check its opening dates and ask which roads your guide expects to use if it rains.',
      },
      {
        title: 'July to September',
        text: 'Look at northern Serengeti if the Mara River is your priority. Spend several nights within reach of the river so your guide can follow fresh reports. Even with time to wait, a crossing is never guaranteed.',
      },
      {
        title: 'October to December',
        text: 'The herds begin to move south again as fresh grass appears. If your dates are fixed, ask for a route that also gives you time with resident wildlife around the central valleys.',
      },
    ],
  },
  flights: {
    slug: 'flights',
    title: 'Getting here',
    intro:
      'Match your arrival airport to your first night. Check the airport codes on every ticket before arranging a transfer.',
    heroPhoto: '/assets/travel/flights.webp',
    smallPhoto: '/assets/travel/flights-small.webp',
    photoAlt: 'Small aircraft on a bush airstrip in the savannah',
    nextSlug: 'entry',
    topics: [
      {
        title: 'Kilimanjaro International · JRO',
        text: 'A practical arrival for Arusha, Moshi and the northern parks. Send your flight number, local arrival date and first hotel to the Nashivai team. If you land late, agree on the pickup point and check-in arrangements before departure.',
        source: {
          href: 'https://www.kilimanjaroairport.go.tz/',
          label: 'Kilimanjaro International Airport',
        },
      },
      {
        title: 'Arusha Airport · ARK',
        text: 'Arusha Airport and Kilimanjaro International are separate airports. If you land at JRO and fly out of ARK, plan for a road transfer, collecting your bags and checking in again. Ask whether an overnight stay makes more sense.',
        source: {
          href: 'https://www.taa.go.tz/services/arusha-airport',
          label: 'Arusha Airport',
        },
      },
      {
        title: 'Dar es Salaam · DAR',
        text: 'Consider Dar es Salaam for the mainland coast or a connection to southern Tanzania. Check the terminal on each ticket and confirm whether you will need to collect and recheck luggage.',
      },
      {
        title: 'Zanzibar · ZNZ',
        text: 'For a beach stay after safari, work backwards from your hotel. Confirm the name of the departure airstrip with your camp and share the island arrival time with your driver.',
      },
      {
        title: 'Your pickup and luggage',
        text: 'Keep the driver’s meeting instructions and a contact number available offline. For a light aircraft, check the bag shape, dimensions and weight limit directly with the airline. Ask whether camera equipment counts towards that limit.',
      },
    ],
  },
  entry: {
    slug: 'entry',
    title: 'Entry & visas',
    intro:
      'Use the passport you will travel with to check entry rules. Review every country on the route, including transit stops and any return crossing.',
    heroPhoto: '/assets/travel/entry.webp',
    smallPhoto: '/assets/travel/entry-small.webp',
    photoAlt: 'Passport and boarding pass by an aircraft window',
    nextSlug: 'essentials',
    topics: [
      {
        title: 'Check your passport',
        text: 'Start with Tanzania Immigration Services. Select the guidance that applies to your nationality and reason for travel. Check passport validity, blank pages and whether you need approval before you leave.',
        source: {
          href: 'https://visa.immigration.go.tz/guidelines',
          label: 'Tanzania visa guidelines',
        },
      },
      {
        title: 'Prepare your application',
        text: 'If you need an eVisa, use the official portal. Have the dates, first accommodation and arrival point from your itinerary to hand. Match your details to your passport and save the application reference.',
        source: {
          href: 'https://visa.immigration.go.tz/',
          label: 'Official eVisa portal',
        },
      },
      {
        title: 'If you visit Zanzibar',
        text: 'Check the official Zanzibar inbound insurance portal before travelling to the islands. Review the current rules for your dates and keep any required proof with your travel documents.',
        source: {
          href: 'https://inbound.visitzanzibar.go.tz/',
          label: 'Zanzibar inbound insurance',
        },
      },
      {
        title: 'Before you leave',
        text: 'Recheck the rules if you change flights or add a border crossing. Keep a secure offline copy of your itinerary and approvals. Please keep passport scans and document numbers out of the general enquiry form.',
      },
    ],
  },
  essentials: {
    slug: 'essentials',
    title: 'Travel essentials',
    intro:
      'A few details are easier to settle while you still have a reliable connection. Work through these before you leave town for camp.',
    heroPhoto: '/assets/travel/essentials.webp',
    smallPhoto: '/assets/travel/essentials-small.webp',
    photoAlt: 'Binoculars, cameras and a folded travel map',
    nextSlug: 'packing',
    topics: [
      {
        title: 'Your offline itinerary',
        text: 'Save flight references, lodge names and the pickup instructions for each transfer. Share a copy of the route with someone at home and keep a second way to reach the Nashivai team.',
      },
      {
        title: 'Power and connectivity',
        text: 'Ask whether charging is available in your room, in a common area or in the vehicle. Download maps and reading material before a long drive. Check when you can expect a mobile signal.',
      },
      {
        title: 'Payments in camp',
        text: 'Read through the quote night by night. Check meals, drinks, park fees, laundry, transfers and optional activities. Ask which payment methods each camp accepts and which costs are settled locally.',
      },
      {
        title: 'Travel cover',
        text: 'Share your route and planned activities with your insurer. For a trek, give the highest elevation you expect to reach. Keep the policy reference and assistance number accessible without a connection.',
      },
    ],
  },
  packing: {
    slug: 'packing',
    title: 'Safari packing list',
    intro:
      'Pack for cool mornings, dusty drives and warm afternoons. Tick off each item as it goes into your bag. Your progress stays in this browser tab.',
    heroPhoto: '/assets/travel/packing.webp',
    smallPhoto: '/assets/travel/packing-small.webp',
    photoAlt: 'Binoculars, a sun hat and light layers for a game drive',
    nextSlug: 'equipment',
    topics: [
      {
        title: 'Clothing for game drives',
        text: 'Choose layers you can take off as the day warms up. Ask about laundry at camp before deciding how many changes to bring.',
        items: [
          'Light shirts and trousers in neutral colours',
          'Warm layer for early starts',
          'Light rain shell',
          'Comfortable closed shoes',
          'Sun hat and sunglasses',
        ],
      },
      {
        title: 'In your day bag',
        text: 'Keep the things you use at a sighting within reach, even when the rest of your luggage is packed away.',
        items: [
          'Binoculars and lens cloth',
          'Refillable water bottle',
          'Sunscreen and lip balm',
          'Small pouch for dust-sensitive items',
        ],
      },
      {
        title: 'Photography and charging',
        text: 'Ask what charging points are available in the vehicle and at camp. Check your airline’s rules for carrying spare batteries.',
        items: [
          'Camera and preferred lens',
          'Spare memory cards',
          'Batteries, chargers and cables',
          'Plug adaptor if needed',
        ],
      },
      {
        title: 'At camp',
        text: 'Check what your accommodation provides before packing a towel, bedding or sleeping bag.',
        items: [
          'Headlamp or small torch',
          'Toiletries and personal essentials',
          'Evening clothes and a pair of sandals',
        ],
      },
      {
        title: 'Before closing your bag',
        text: 'Weigh your bags against the smallest allowance on your route. Check whether each airline includes hand luggage in the total.',
        items: [
          'Passport and required travel documents',
          'Travel cover and emergency contacts',
          'Offline itinerary and pickup details',
        ],
      },
    ],
  },
  equipment: {
    slug: 'equipment',
    title: 'Equipment & rentals',
    intro:
      'Decide what to bring from home and what to request in Arusha. The Nashivai team can check rental sizes, availability and costs for your dates.',
    heroPhoto: '/assets/travel/equipment.webp',
    smallPhoto: '/assets/travel/equipment-small.webp',
    photoAlt: 'Hiking boots, binoculars and outdoor equipment laid out on a table',
    nextSlug: 'gear',
    topics: [
      {
        title: 'What to bring yourself',
        text: 'Prioritise items where fit matters, especially walking boots, socks and a day pack. Try them together on a long walk before you go. If you wear glasses, check that the binoculars work comfortably with them.',
      },
      {
        title: 'Mountain rentals',
        text: 'Ask about sleeping bags, insulated jackets, gaiters and trekking poles. Send your route, trek dates, height and usual sizes. Request an itemised quote covering the hire period, deposit and return arrangements.',
      },
      {
        title: 'Safari and camping kit',
        text: 'Ask how many pairs of binoculars are in the vehicle and whether they are shared. For a camping route, confirm the tent, mattress and sleeping bag separately so you know exactly what to pack.',
      },
      {
        title: 'Collection and return',
        text: 'Allow time in Arusha to try on layers together. Check zips, buckles and pole locks with the supplier. Agree where to return each item if your trip ends at a different hotel or continues to Zanzibar.',
      },
      {
        title: 'Continuing to the coast',
        text: 'Arrange to return bulky mountain kit before an island flight. Keep a small bag of light clothing, sun protection and a waterproof pouch ready for the coast.',
      },
    ],
  },
  gear: {
    slug: 'gear',
    title: 'Mountain gear',
    intro:
      'Build your kit around the route, the nights at altitude and what your mountain team supplies. Ask for their final checklist before buying anything.',
    heroPhoto: '/assets/travel/gear.webp',
    smallPhoto: '/assets/travel/gear-small.webp',
    photoAlt: 'A hiking pack and trekking pole overlooking the mountains',
    nextSlug: 'preparation',
    topics: [
      {
        title: 'Boots and layers',
        text: 'Wear your boots with the socks you plan to use on the mountain. Combine a base layer, warm mid-layer and an outer shell. Try the full set together so you can still move freely with your pack on.',
      },
      {
        title: 'Rain and wind',
        text: 'Ask which waterproof jacket, trousers and pack protection suit your route. Pack spare clothing in dry bags so that changing layers at camp is straightforward after a wet day.',
      },
      {
        title: 'Day pack and duffel',
        text: 'Ask which bag travels with you and which one goes ahead to camp. Keep water, an extra layer, rainwear, a headlamp and the things you need during the walk in your day pack.',
      },
      {
        title: 'Sleeping arrangements',
        text: 'Confirm whether you will sleep in tents or huts. Ask the guide about the sleeping bag rating, mat and liner for the coldest night. Try rented equipment before you leave town.',
      },
    ],
  },
  preparation: {
    slug: 'preparation',
    title: 'Before your climb',
    intro:
      'Compare walking days, overnight stops and how quickly each route gains height. Use those details to plan your preparation with the mountain team.',
    heroPhoto: '/assets/travel/preparation.webp',
    smallPhoto: '/assets/travel/preparation-small.webp',
    photoAlt: 'Trekkers following a rocky trail on Kilimanjaro',
    nextSlug: 'seasons',
    topics: [
      {
        title: 'Compare the daily stages',
        text: 'Put two routes side by side. Look at the walking time and sleeping elevation for each day, where you will rest and how long the descent takes. Ask how the itinerary allows time to acclimatise.',
      },
      {
        title: 'Meet your mountain team',
        text: 'Ask who leads each stage, how the group stays in contact and what happens if a walker needs to turn back. Ask about porter equipment, shelter, pay and load limits too.',
      },
      {
        title: 'Discuss altitude',
        text: 'Take the proposed itinerary to a travel health clinician before committing to a climb. Discuss your health history, sleeping elevations and plans for getting help. Ask your guide to explain the descent procedure.',
        source: {
          href: 'https://wwwnc.cdc.gov/travel/page/travel-to-high-altitudes',
          label: 'CDC guidance on high altitudes',
        },
      },
      {
        title: 'Arrange a kit check',
        text: 'Leave time before your departure from town to meet the team, repack and exchange any rented items that do not fit. Confirm the pickup time and where to leave luggage you will not need.',
      },
    ],
  },
}

export const BOOKING_POLICY = {
  paymentTitle: 'Before paying',
  paymentText:
    'Ask for a dated plan showing the deposit, balance due date, cancellation windows and refund conditions.',
  paymentChecks: [
    {
      icon: 'calendar' as const,
      text: 'Match the dates and number of nights to the itinerary you agreed on.',
    },
    {
      icon: 'tent' as const,
      text: 'Check which camps, room types and permits the price includes.',
    },
    {
      icon: 'files' as const,
      text: 'Keep the payment schedule and cancellation terms with your quote.',
    },
  ],
  changesTitle: 'If plans change',
  changesText:
    'Contact our Nashivai team with your travel dates and we will share the full written cancellation and rescheduling schedule for your chosen camps and permits.',
  changesNote:
    'Include your booking reference if you have one. If you want to move your trip, send your preferred new dates so we can check availability and any change in price.',
}

export const FAQ_CATEGORY_GROUPS = [
  { id: 'booking', title: 'Booking', start: 0, end: 5 },
  { id: 'on-safari', title: 'On safari', start: 5, end: 11 },
  { id: 'trekking', title: 'Trekking', start: 11, end: 16 },
  { id: 'islands', title: 'Islands', start: 16, end: 19 },
  { id: 'travel-essentials', title: 'Travel essentials', start: 19, end: undefined },
] as const

function firstSentence(text: string): string {
  const idx = text.indexOf('.')
  return idx >= 0 ? text.slice(0, idx + 1) : text
}

function tileFromStandard(slug: StandardGuideSlug): GuideGroupTile {
  const page = GUIDE_PAGES[slug]
  return {
    key: slug,
    title: page.title,
    summary: firstSentence(page.intro),
    href: `/guide/${slug}`,
    photo: page.smallPhoto,
    photoAlt: page.photoAlt,
  }
}

export const GUIDE_GROUPS: GuideGroup[] = [
  {
    id: 'planning',
    title: 'Planning your safari',
    items: [
      tileFromStandard('seasons'),
      tileFromStandard('flights'),
      tileFromStandard('entry'),
      tileFromStandard('essentials'),
    ],
  },
  {
    id: 'packing',
    title: 'Packing and equipment',
    items: [
      tileFromStandard('packing'),
      tileFromStandard('equipment'),
      tileFromStandard('gear'),
      tileFromStandard('preparation'),
    ],
  },
  {
    id: 'stories',
    title: 'Stories and advice',
    items: [
      {
        key: 'journal',
        title: GUIDE_INTROS.journal.title,
        summary: firstSentence(GUIDE_INTROS.journal.intro),
        href: '/journal',
        photo: GUIDE_INTROS.journal.smallPhoto,
        photoAlt: GUIDE_INTROS.journal.photoAlt,
      },
      {
        key: 'faq',
        title: GUIDE_INTROS.faq.title,
        summary: firstSentence(GUIDE_INTROS.faq.intro),
        href: '/guide/faq',
        photo: GUIDE_INTROS.faq.smallPhoto,
        photoAlt: GUIDE_INTROS.faq.photoAlt,
      },
      {
        key: 'booking',
        title: GUIDE_INTROS.booking.title,
        summary: firstSentence(GUIDE_INTROS.booking.intro),
        href: '/guide/booking',
        photo: GUIDE_INTROS.booking.smallPhoto,
        photoAlt: GUIDE_INTROS.booking.photoAlt,
      },
    ],
  },
]

const JOURNAL_COVER_OVERRIDES: Record<string, string> = {
  A04: '/assets/travel/packing.webp',
  A08: '/assets/travel/entry.webp',
  A10: '/assets/travel/photographer.webp',
}

export function getJournalCoverSrc(articleId: string, pic: PicRef): string {
  if (typeof pic === 'string' && pic.trim()) {
    return assetPath(pic)
  }
  const override = JOURNAL_COVER_OVERRIDES[articleId.toUpperCase()]
  return override || assetPath(pic)
}
