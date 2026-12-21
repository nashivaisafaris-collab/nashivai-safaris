const map = (a, f) => a.map(f).join(''),
  entries = (o, f) => map(Object.entries(o), ([k, v]) => f(k, v))
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const usd = (n) => (Number.isFinite(n) ? '$' + Number(n).toLocaleString('en-US') : '')
function pathFor(id) {
  if (id === 'home') return '/'
  if (/^[A-Z]\d{2}$/.test(id) && !id.startsWith('A')) return '/safaris/' + id.toLowerCase()
  if (/^A\d{2}$/.test(id)) return '/journal/' + id.toLowerCase()
  if (id.startsWith('admin-')) return '/admin/' + id.slice(6)
  if (Object.hasOwn(places, id)) return '/destinations/' + id
  if (Object.hasOwn(experiences, id)) return '/experiences/' + id
  if (Object.hasOwn(stays, id)) return '/stays/' + id
  if (Object.hasOwn(guides, id)) return '/guide/' + id
  return '/' + id
}
const I = (n) => icons[n] || '',
  go = (id, s, c = '') => '<a class="' + c + '" data-page="' + id + '" href="' + pathFor(id) + '">' + s + '</a>'
const action = (id, s, c = 'btn') => go(id, s + I('ArrowRight'), c)
const ext = (url, s) => '<a target="_blank" rel="noopener" href="' + url + '">' + s + I('ArrowUpRight') + '</a>'
const button = (id, s, c = '', name = '') =>
  '<button data-do="' +
  id +
  '" class="' +
  c +
  '" ' +
  (name ? 'aria-label="' + name + '"' : '') +
  '>' +
  s +
  '</button>'
function photo(n, c = '', eager = false) {
  const [small, large, smallWidth, largeWidth] = photoFiles(n)
  const src = '/assets/' + small + '.webp' + ([267, 274, 278, 284].includes(Number(small)) ? '?v=2' : '')
  const sizes = eager ? '100vw' : 'auto, (max-width: 620px) 95vw, (max-width: 980px) 48vw, 36vw'
  const responsive = large
    ? ` srcset="${src} ${smallWidth}w, /assets/${large}.webp ${largeWidth}w" sizes="${sizes}"`
    : ''
  const priority = eager ? 'fetchpriority="high" decoding="sync"' : 'loading="lazy" decoding="async"'
  return `<img class="photo ${c}" data-photo="${n}" src="${src}"${responsive} alt="${esc(photoCaption(n))}" ${priority}>`
}
const logo = go('home', '<img src="/assets/nashivai.webp" alt="Nashivai Safaris" decoding="async">', 'logo')
const flag = (f) => '<img class="flag" alt="" src="/assets/' + f + '.svg">'
const tag = (s) => '<div class="tag">' + s + '</div>',
  heading = (s, link = '', cta = 'See all') =>
    '<div class="heading"><h2>' + s + '</h2>' + (link ? action(link, cta, 'link') : '') + '</div>'
const block = (content, c = '') => '<section class="wrap block ' + c + '">' + content + '</section>'
const grid = (s, c = '') => '<div class="grid ' + c + '">' + s + '</div>'
const links = (o) => entries(o, (k, v) => go(k, v))
const mobileNav = {
  home: 'Home',
  africa: 'Explore Africa',
  entry: 'Entry & visas',
  booking: 'Booking & cancellation',
  safaris: 'Safari packages',
  destinations: 'Destinations',
  experiences: 'Experiences',
  stays: 'Where to stay',
  guide: 'Travel guide',
  journal: 'Travel journal',
  about: 'Our story',
  reviews: 'Guest reviews',
  faq: 'FAQs',
  contact: 'Contact us',
  saved: 'Saved trips',
  plan: 'Plan my trip',
}
const menus = {
  Safaris: {
    safaris: 'All safari packages',
    migration: 'Great Migration',
    family: 'Family adventures',
    trekking: 'Mountain treks',
    beach: 'Safari & beach',
    daytrips: 'Day trips',
    compare: 'Compare trips',
    groups: 'Group departures',
  },
  Destinations: {
    destinations: 'Explore Africa',
    serengeti: 'Serengeti',
    tarangire: 'Tarangire',
    ngorongoro: 'Ngorongoro',
    kilimanjaro: 'Kilimanjaro',
    zanzibar: 'Zanzibar',
  },
  Experiences: {
    experiences: 'All experiences',
    stays: 'Where to stay',
    photography: 'Photography',
    culture: 'Community visits',
    honeymoon: 'Honeymoons',
    crafts: 'Crafts & cooking',
  },
  'Travel guide': {
    guide: 'Plan your visit',
    seasons: 'When to go',
    flights: 'Getting here',
    entry: 'Entry & visas',
    packing: 'Packing list',
    equipment: 'Equipment & rentals',
    journal: 'Travel journal',
    faq: 'FAQs',
  },
  'About us': {
    about: 'Our story',
    team: 'Our team',
    responsible: 'Responsible travel',
    reviews: 'Guest reviews',
    contact: 'Contact us',
  },
}
let locale = 0,
  slide = 0,
  saved = new Set(),
  filters = { country: '', countries: [], type: '', park: '', duration: '', sort: 'featured', q: '' }

const SESSION_STATE_KEY = 'nashivai-session-v1'

function saveSessionState() {
  try {
    const payload = {
      saved: [...saved].filter((id) => typeof trips !== 'undefined' && trips[id]),
      destination: typeof destination === 'string' ? destination : 'tanzania',
      filters: {
        country: filters.country || '',
        countries: Array.isArray(filters.countries) ? filters.countries : [],
        type: filters.type || '',
        park: filters.park || '',
        duration: filters.duration || '',
        sort: filters.sort || 'featured',
        q: filters.q || '',
      },
      plan: typeof plan === 'object' && plan ? { ...plan } : null,
      pair: typeof pair !== 'undefined' && Array.isArray(pair) ? pair.slice(0, 2) : null,
    }
    sessionStorage.setItem(SESSION_STATE_KEY, JSON.stringify(payload))
  } catch {
    // Ignore storage quota or restricted-mode failures
  }
}

function loadSessionState() {
  try {
    const raw = sessionStorage.getItem(SESSION_STATE_KEY)
    if (!raw) return
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object') return

    if (Array.isArray(data.saved) && typeof trips !== 'undefined') {
      saved = new Set(data.saved.filter((id) => typeof id === 'string' && trips[id]))
    }
    if (typeof data.destination === 'string' && typeof countries !== 'undefined' && countries[data.destination]) {
      destination = data.destination
    }
    if (data.filters && typeof data.filters === 'object') {
      const validCountries = Array.isArray(data.filters.countries) && typeof countries !== 'undefined'
        ? data.filters.countries.filter((c) => countries[c])
        : []
      const singleCountry =
        typeof data.filters.country === 'string' && typeof countries !== 'undefined' && countries[data.filters.country]
          ? data.filters.country
          : ''
      filters = {
        country: singleCountry,
        countries: validCountries,
        type: typeof data.filters.type === 'string' ? data.filters.type : '',
        park: typeof data.filters.park === 'string' ? data.filters.park : '',
        duration: typeof data.filters.duration === 'string' ? data.filters.duration : '',
        sort: typeof data.filters.sort === 'string' ? data.filters.sort : 'featured',
        q: typeof data.filters.q === 'string' ? data.filters.q : '',
      }
    }
    if (data.plan && typeof data.plan === 'object' && typeof plan === 'object' && plan) {
      const p = data.plan
      if (Array.isArray(p.countries) && typeof countries !== 'undefined') {
        const list = [...new Set(p.countries.filter((c) => countries[c]))]
        if (list.length) plan.countries = list
      }
      if (Array.isArray(p.places)) plan.places = p.places.filter((v) => typeof v === 'string')
      if (Number.isFinite(p.adults)) plan.adults = Math.max(1, Math.min(12, Math.round(p.adults)))
      if (Number.isFinite(p.children)) plan.children = Math.max(0, Math.min(8, Math.round(p.children)))
      if (typeof p.group === 'string') plan.group = p.group
      if (typeof p.month === 'string') plan.month = p.month
      if (Array.isArray(p.months)) {
        plan.months = [...new Set(p.months.filter((m) => Number.isInteger(m) && m >= 0 && m < 12))].sort((a, b) => a - b)
      }
      if (['flexible', 'month', 'exact'].includes(p.dateMode)) plan.dateMode = p.dateMode
      if (typeof p.startDate === 'string') plan.startDate = p.startDate
      if (typeof p.endDate === 'string') plan.endDate = p.endDate
      if (typeof p.style === 'string') plan.style = p.style
      if (typeof p.duration === 'string') plan.duration = p.duration
      if (typeof p.budget === 'string') plan.budget = p.budget
      if (typeof p.trip === 'string' && (!p.trip || (typeof trips !== 'undefined' && trips[p.trip]))) plan.trip = p.trip
      if (typeof p.name === 'string') plan.name = p.name
      if (typeof p.reply === 'string') plan.reply = p.reply
      if (typeof p.note === 'string') plan.note = p.note
    }
    if (Array.isArray(data.pair) && data.pair.length === 2 && typeof pair !== 'undefined' && typeof trips !== 'undefined') {
      if (trips[data.pair[0]] && trips[data.pair[1]]) {
        pair[0] = data.pair[0]
        pair[1] = data.pair[1]
      }
    }
  } catch {
    // Ignore corrupted session payloads
  }
}
const langBtn = () =>
  button(
    'languages',
    flag(languages[locale][0]) + languages[locale][2] + I('ChevronDown'),
    'lang',
    'Language • ' + languages[locale][1],
  )
function footer() {
  return (
    '<footer><div class="wrap"><div class="footgrid"><div>' +
    logo +
    '<p>Private safaris, mountain treks and island stays across East &amp; Southern Africa, planned by our team.</p>' +
    go('contact', I('Phone') + ' ' + esc(site.phone)) +
    go('contact', I('Mail') + ' ' + esc(site.email)) +
    langBtn() +
    '</div>' +
    entries(
      {
        'Explore Africa': countryNames,
        'Find a trip': {
          safaris: 'All safaris',
          migration: 'Great Migration',
          experiences: 'Experiences',
          stays: 'Accommodations',
          groups: 'Group departures',
          compare: 'Compare trips',
        },
        'Travel advice': {
          guide: 'Travel guide',
          seasons: 'When to go',
          packing: 'Packing list',
          flights: 'Flights & transfers',
          entry: 'Entry & visas',
          faq: 'FAQs',
        },
        Nashivai: {
          about: 'About us',
          team: 'Our team',
          responsible: 'Responsible travel',
          reviews: 'Guest reviews',
          journal: 'Travel journal',
          contact: 'Contact us',
        },
      },
      (k, v) => '<div><h4>' + k + '</h4>' + links(v) + '</div>',
    ) +
    '</div>' +
    trustFooter() +
    '<div class="directory"><h4>Tourism, conservation & travel resources</h4><div>' +
    map(resources, ([n, l, u, orgLogo]) =>
      ext(
        'https://' + u,
        '<img class="org-logo" src="/assets/orgs/' +
          orgLogo +
          '.webp" alt="" width="42" height="42" loading="lazy" decoding="async"><span><b>' +
          n +
          '</b>' +
          l +
          '</span>',
      ),
    ) +
    '</div><small>Independent resources for planning your visit. These links do not imply endorsement or membership.</small></div><div class="legal">© Nashivai Safaris · Arusha, Tanzania ' +
    button('credits', 'Photo & map credits') +
    links({ terms: 'Terms', privacy: 'Privacy', booking: 'Booking & cancellation', all: 'All pages' }) +
    '</div></div></footer>'
  )
}
