export const FIELD_GALLERY = [
  {
    pic: 231,
    caption: 'At the Ngorongoro Conservation Area gate',
    location: 'Ngorongoro Highlands · Tanzania',
    position: 'object-[50%_28%]',
  },
  {
    pic: 232,
    caption: 'Ready for a morning game drive',
    location: 'Northern Circuit · Custom 4×4 Fleet',
    position: 'object-[50%_35%]',
  },
  {
    pic: 87,
    caption: 'Private pop-top Land Cruisers on the plains',
    location: 'Serengeti & Tarangire',
    position: 'object-center',
  },
  {
    pic: 216,
    caption: 'Spotting wildlife together from the roof hatch',
    location: 'Private Guiding · Unhurried Pace',
    position: 'object-[50%_22%]',
  },
] as const

export const TIMELINE_CHAPTERS = [
  {
    id: '2019',
    label: '2019 · Arusha',
    heading: 'One vehicle in northern Tanzania',
    body: 'Nashivai began in Arusha with a single safari Land Cruiser and small private departures through Tarangire, Lake Manyara, Ngorongoro Crater, and the Serengeti. From day one, every itinerary started with a conversation instead of a fixed departure calendar.',
  },
  {
    id: 'ground',
    label: 'Ground Operations',
    heading: 'Built by people who grew up beside the parks',
    body: 'We work directly with Tanzanian and regional driver-guides, mountain crews, cooks, and camp hosts rather than layering international middlemen over your trip. Decisions stay close to the field, from river-crossing timing to quiet stretch stops.',
  },
  {
    id: 'today',
    label: 'Today · Regional Reach',
    heading: 'Nine African countries, same personal desk',
    body: 'Today our Arusha specialists and Puyallup, Washington desk tailor private safaris, Kilimanjaro climbs, primate treks, and Zanzibar coastal extensions across East and Southern Africa, still designed around how you want to spend your days.',
  },
] as const

export const TEAM_ROLES = [
  {
    title: 'Safari specialists',
    pic: 37,
    position: 'object-[50%_20%]',
    text: 'Would you rather spend another night in the Serengeti or add a second park? Your specialist walks you through real drive times, camps, and costs for each option.',
    href: '/plan',
    label: 'Plan my trip',
  },
  {
    title: 'Driver-guides',
    pic: 11,
    position: 'object-[50%_18%]',
    text: 'Over breakfast, tell your guide what caught your eye yesterday. You might return to a river crossing, follow fresh tracks, or spend the morning looking for birds.',
    href: '/safaris',
    label: 'Explore safaris',
  },
  {
    title: 'Local guides',
    pic: 228,
    position: 'object-[50%_16%]',
    text: 'How can you tell a buffalo from a wildebeest by its horns? On a walk, your local guide shows you what to look for, from tracks in the sand to stories of the land.',
    href: '/experiences',
    label: 'Browse experiences',
  },
] as const

export const CARE_PILLARS = [
  {
    id: 'people',
    tab: 'People first',
    eyebrow: 'People first',
    title: 'Local hosts & fair pay',
    text: 'Visits are arranged directly with local families, cooperatives, and guides, never unannounced roadside stops. You know who hosts the day, and earnings stay with the craftsperson and community.',
    detailTitle: 'In villages & workshops',
    detailBody:
      'Ask your host before photographing a person, home, or workshop. A conversation always comes before a camera. Take time to roast coffee beans, learn a recipe, or try beadwork directly alongside local makers.',
    pic: '/assets/40.webp',
    position: 'object-[50%_20%]',
    href: '/experiences',
    label: 'Explore community visits',
  },
  {
    id: 'wildlife',
    tab: 'Wildlife space',
    eyebrow: 'Wildlife space',
    title: 'Unhurried game viewing',
    text: 'Wildlife decides the pace of a sighting. Your driver-guide keeps to designated tracks, cuts the engine once parked, and avoids boxing animals in or crossing between a mother and her young.',
    detailTitle: 'On game drives',
    detailBody:
      'One quiet hour with a herd beats chasing radio calls. We respect park gate hours so nocturnal species stay undisturbed after dusk, never feed wildlife, and keep drones out of national parks.',
    pic: '/assets/130.webp',
    position: 'object-center',
    href: '/safaris',
    label: 'Explore private safaris',
  },
  {
    id: 'mountains',
    tab: 'Mountains & camps',
    eyebrow: 'Mountains & camps',
    title: 'Leave every camp clean',
    text: 'Everything packed in comes back out. On Kilimanjaro and Mount Meru, our licensed mountain teams uphold fair wages, strict pack-weight limits, warm shelter, and hot meals for every guide, cook, and porter.',
    detailTitle: 'Before you pack',
    detailBody:
      'Every safari vehicle carries filtered drinking water so you can refill a reusable bottle throughout the day. Pack biodegradable toiletries and reef-safe sunscreen when continuing to Zanzibar.',
    pic: '/assets/travel/preparation.webp',
    position: 'object-center',
    href: '/guide/preparation',
    label: 'Before your climb',
  },
] as const

export const CARE_QUESTIONS = [
  {
    q: 'Where do park and conservation fees go?',
    a: 'Park entry, crater descent, and concession fees are paid directly to national wildlife authorities such as TANAPA, NCAA, and regional conservation boards. They fund ranger patrols, road upkeep, habitat protection, and community outreach around the reserves.',
  },
  {
    q: 'How can I support communities without creating dependency?',
    a: 'Book host-led visits, buy directly from local makers, and ask your specialist before bringing gifts or school supplies. Avoid handing sweets or cash to children along the road; planned contributions through a local host or school leader go far further.',
  },
  {
    q: 'How are Kilimanjaro porters and guides looked after?',
    a: 'Fair mountain travel starts with the people carrying camp up the slope. We work with licensed mountain crews who uphold fair wages, strict pack-weight limits, warm sleeping shelter, and hot meals for every guide, cook, and porter.',
  },
  {
    q: 'Can I include community or conservation visits in a private safari?',
    a: 'Yes. Tell your specialist during trip planning whether you would like time with a coffee grower, a craft workshop, a local kitchen, or a conservation project, and we will build it into your route at a natural pace.',
  },
]
