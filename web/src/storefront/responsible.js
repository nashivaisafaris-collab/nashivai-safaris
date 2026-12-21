// Travelling with care (/responsible) — editorial guide matching /team, /experiences and /booking.
const responsiblePhotos = {
  wildlife: [
    'majestic-elephants-roaming-in-tanzania-serengeti-33650618',
    'Two elephants walking peacefully across grass and golden Serengeti plains',
  ],
  elephants: [
    'elephants-walking-on-savannah-15994110',
    'An elephant family with a young calf moving across open savannah grass',
  ],
  hosts: [
    '37306883',
    'East African coffee growers sorting ripe coffee cherries in morning light',
  ],
  coffee: [
    'close-up-of-a-hand-picking-coffee-beans-from-a-tray-20557062',
    'Hands sorting green coffee beans by hand on a wooden tray',
  ],
}

for (const [key, [, caption]] of Object.entries(responsiblePhotos)) {
  const id = 'responsible/' + key
  photos[id] = caption
  photos[id + '-small'] = caption
}
photoVariants['responsible/wildlife'] = ['responsible/wildlife-small', 'responsible/wildlife', 800, 1360]
photoVariants['responsible/elephants'] = ['responsible/elephants-small', 'responsible/elephants', 760, 1280]
photoVariants['responsible/hosts'] = ['responsible/hosts-small', 'responsible/hosts', 760, 1280]
photoVariants['responsible/coffee'] = ['responsible/coffee-small', 'responsible/coffee', 600, 960]

const carePillars = [
  {
    pic: 'responsible/hosts',
    eyebrow: 'People first',
    title: 'Local hosts & fair pay',
    text: 'Visits are arranged directly with local families, cooperatives and guides — never unannounced stops. You know who hosts the day and how fees are shared.',
    link: 'culture',
    label: 'Community visits',
  },
  {
    pic: 'responsible/elephants',
    eyebrow: 'Wildlife space',
    title: 'Unhurried game viewing',
    text: 'We keep to marked tracks, switch off the engine at sightings and give mothers with young extra room. One quiet hour with a herd beats chasing radio calls.',
    link: 'photography',
    label: 'Photography',
  },
  {
    pic: 'travel/preparation',
    eyebrow: 'Mountains & camps',
    title: 'Leave every camp clean',
    text: 'Everything packed in comes back out. On Kilimanjaro and Mount Meru, our mountain teams follow fair pack-weight limits, proper shelter and warm meals for the whole crew.',
    link: 'preparation',
    label: 'Before your climb',
  },
]

const carePackChecks = [
  ['Backpack', 'Pack a refillable water bottle. Every safari vehicle carries filtered drinking water so you can refill through the day instead of buying single-use bottles.'],
  ['ShieldCheck', 'Ask your specialist how park conservation fees, solar-powered camps and local host visits fit into your itinerary before you confirm.'],
  ['Leaf', 'Choose biodegradable toiletries and reef-safe sunscreen if your route continues from the bush to Zanzibar or the coast.'],
  ['Camera', 'Leave drones at home. They are not permitted in East African national parks and disturb nesting birds and grazing herds.'],
]

const careQuestions = [
  [
    'Where do park and conservation fees go?',
    'Park entry, crater descent and concession fees are paid directly to national wildlife authorities such as TANAPA, NCAA and regional conservation boards. They fund ranger patrols, road upkeep, habitat protection and community outreach around the reserves.',
  ],
  [
    'How can I support communities without creating dependency?',
    'Book host-led visits, buy directly from local makers and ask your specialist before bringing gifts or school supplies. Avoid handing sweets or cash to children along the road — planned contributions through a local host or school leader go far further.',
  ],
  [
    'How are Kilimanjaro porters and guides looked after?',
    'Fair mountain travel starts with the people carrying camp up the slope. We work with licensed mountain crews who uphold fair wages, strict pack-weight limits, warm sleeping shelter and hot meals for every guide, cook and porter.',
  ],
  [
    'Can I include community or conservation visits in a private safari?',
    'Yes. Tell your specialist during trip planning whether you would like time with a coffee grower, a craft workshop, a local kitchen or a conservation project, and we will build it into your route at a natural pace.',
  ],
]

function responsiblePage() {
  const hero = `<div class="travelHero careHero">
    <div>
      ${tag('Our approach')}
      <h1>Travelling <span>with care</span></h1>
      <p>Start with the people who live here and the wild places they protect. Good safaris move at the pace of the land — keeping wildlife unhurried, paying local teams fairly and leaving every camp as quiet as you found it.</p>
      <div class="experienceActions">
        ${action('plan', 'Plan my trip')}
        <a class="link" href="#care-pillars" data-jump="care-pillars">How we travel ${I('ChevronDown')}</a>
      </div>
    </div>
    ${photo('responsible/wildlife', '', true)}
  </div>`

  const pillars = `<section class="travelGroup carePillars" id="care-pillars" aria-labelledby="carePillarsTitle">
    <div class="careSectionHead">
      <h2 id="carePillarsTitle">How we travel</h2>
      <p>Three practical habits our specialists, driver-guides and mountain teams hold to on every journey.</p>
    </div>
    <div class="carePillarGrid">
      ${map(carePillars, (item) => `<article class="careCard">
        <div class="travelFrame">${photo(item.pic)}</div>
        <small>${esc(item.eyebrow)}</small>
        <h3>${esc(item.title)}</h3>
        <p>${esc(item.text)}</p>
        ${action(item.link, item.label, 'link')}
      </article>`)}
    </div>
  </section>`

  const sections = [
    [
      'Before you pack',
      `<p>Small choices before you zip your duffel make a visible difference in camp, on the trail and along the coast.</p>
      <ul class="bookingChecks">
        ${map(carePackChecks, ([icon, text]) => `<li>${I(icon)}<span>${esc(text)}</span></li>`)}
      </ul>
      <div class="careInlineLinks">${action('packing', 'Packing list', 'link')}${action('equipment', 'Equipment & rentals', 'link')}</div>`,
    ],
    [
      'On game drives',
      `<p>Wildlife decides the pace of a sighting. Your driver-guide keeps to designated tracks, cuts the engine once you are parked and avoids boxing animals in or crossing between a mother and her young.</p>
      <p>Keep voices low, stay inside the vehicle unless your guide signals a safe stretch stop, and never offer food to monkeys, birds or camp wildlife. Respecting park gate hours keeps nocturnal species undisturbed after dusk.</p>
      <div class="careInlineLinks">${action('seasons', 'When to go', 'link')}${action('map', 'Safari map', 'link')}</div>`,
    ],
    [
      'In villages & workshops',
      `<div class="careInset">
        <div class="careInsetCopy">
          <p>Ask your host before photographing a person, a home or a workshop — and check again before posting portraits online, especially of children. A conversation comes before a camera.</p>
          <p>Take time to learn a recipe, roast coffee beans or try beadwork alongside local makers. Buying directly from the workshop keeps earnings with the craftsperson and turns a brief stop into a real exchange.</p>
        </div>
        <div class="careInsetMedia">${photo('responsible/coffee')}</div>
      </div>`,
    ],
    [
      'Common questions',
      map(careQuestions, ([q, a], i) => toggle(esc(q), '<p>' + esc(a) + '</p>', i === 0)),
    ],
  ]

  const origin = `<section class="careOrigin" aria-labelledby="careOriginTitle">
    <div class="careOriginPhoto">${photo(40)}</div>
    <div class="careOriginCopy">
      ${tag('Arusha · Since 2019')}
      <h2 id="careOriginTitle">Rooted in northern Tanzania</h2>
      <p>Nashivai is based in Arusha and run by people who grew up beside these parks. Working directly with Tanzanian and regional driver-guides, cooks, camp teams and local hosts keeps the value of your journey inside the communities that welcome you.</p>
      <div class="experienceActions">
        ${action('team', 'Meet the team', 'link')}
        ${action('about', 'Our story', 'link')}
      </div>
    </div>
  </section>`

  const hostIds = ['culture', 'crafts', 'photography'].filter((id) => experiences[id])
  const hostsSection = hostIds.length
    ? `<section class="travelGroup careHosts" aria-labelledby="careHostsTitle">
      <div class="heading">
        <h2 id="careHostsTitle">Learn from local hosts</h2>
        ${action('experiences', 'All experiences', 'link')}
      </div>
      <div class="experienceList">
        ${map(hostIds, (id) => {
          const [name, , region, summary] = experiences[id]
          return go(
            id,
            `<div class="travelFrame">${photo(experienceCover(id, true))}</div>
            <small>${esc(region)}</small>
            <h3>${esc(name)} ${I('ArrowUpRight')}</h3>
            <p>${esc(summary)}</p>`,
            'experienceCard experience-' + id,
          )
        })}
      </div>
    </section>`
    : ''

  const footerLinks = `<div class="travelLinks">
    ${action('about', 'Our story', 'link')}
    ${action('team', 'Meet the team', 'link')}
    ${action('guide', 'Travel guide', 'link')}
    ${action('booking', 'Booking & cancellation', 'link')}
  </div>`

  return (
    '<div class="wrap travelGuide carePage">' +
    hero +
    pillars +
    travelSections(sections) +
    origin +
    hostsSection +
    footerLinks +
    '</div>' +
    invite()
  )
}
