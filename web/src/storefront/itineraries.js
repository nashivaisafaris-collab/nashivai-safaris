// Answers come from database/faq.json, or from Studio edits (site_settings 'faq').
const answers = archive.faqAnswers || []
const questions = (ids = faq.map((_, i) => i)) => map(ids, (i) => toggle(esc(faq[i]), '<p>' + esc(answers[i] || '') + '</p>'))
const headingPage = (k, t, desc) => block('<h1>' + esc(t) + '</h1>' + (desc ? '<p>' + desc + '</p>' : ''), 'pagehead')

function logIcon(labelText = '') {
  const s = labelText.toLowerCase()
  if (s.includes('air') || s.includes('flight') || s.includes('arrival') || s.includes('departure')) return I('Plane')
  if (s.includes('pickup') || s.includes('hotel') || s.includes('transfer') || s.includes('between')) return I('CarFront')
  if (s.includes('gear') || s.includes('bring')) return I('Backpack')
  if (s.includes('visa') || s.includes('require')) return I('NotebookText')
  return I('Compass')
}

function packagePage(t) {
  const countryId = t.country || 'tanzania'
  const countryName = countries[countryId] ? countries[countryId][0] : 'Tanzania'
  const stay = Object.keys(stays).find((k) =>
    stays[k][5].split(' ').some((code) => code === t.id || (countryId === 'tanzania' && 'T' + code === t.id)),
  )
  const related = routePlaces(t)
  const main = t.id === 'T02'
  const start = t.route[0][0].replace(/^Day 1\s*[\u2014:-]?\s*/i, '')
  const stops = Array.isArray(t.stops) && t.stops.length ? t.stops : []
  const highlights = Array.isArray(t.highlights) && t.highlights.length ? t.highlights : []
  const dayMeta = Array.isArray(t.dayMeta) ? t.dayMeta : []
  const hasRates = t.rates && t.rates.rows && t.rates.rows.length
  const hasStays = (t.stayTable && t.stayTable.rows && t.stayTable.rows.length) || (t.lodging && t.lodging.length)
  const hasLogistics = Array.isArray(t.logistics) && t.logistics.length
  const faqIds =
    t.type === 'Trekking' && countryId === 'tanzania'
      ? [11, 12, 13, 15, 2]
      : t.type === 'Beach & Zanzibar' || t.type === 'Safari & beach'
        ? [3, 16, 17, 19, 2]
        : [3, 5, 7, 9, 2]

  const schedule = t.days === 1 ? t.route : t.route.slice(0, t.days)
  const dayToc =
    schedule.length > 1
      ? '<div class="dayToc" aria-label="Jump to day">' +
        map(schedule, ([h], i) => {
          const cleanH = h.replace(/^(Day\s*\d+|Stop\s*\d+)\s*[\u2014:\u2013-]?\s*/i, '')
          const shortH = cleanH.length > 32 ? cleanH.slice(0, 30).trim() + '…' : cleanH
          return button(
            'jump:day-' + (i + 1),
            '<b>' + (t.days === 1 && schedule.length > 1 ? 'Stop ' : 'Day ') + (i + 1) + '</b> ' + esc(shortH),
            'dayChip',
          )
        }) +
        '</div>'
      : ''

  const days = map(schedule, ([h, body], i) => {
    const dm = dayMeta[i] || {}
    const metaChips =
      dm.meals || dm.trek
        ? '<div class="dayMeta">' +
          (dm.meals ? '<span>' + I('Coffee') + '<strong>Meals:</strong> ' + esc(dm.meals) + '</span>' : '') +
          (dm.trek ? '<span>' + I('Mountain') + '<strong>Trek:</strong> ' + esc(dm.trek) + '</span>' : '') +
          '</div>'
        : ''
    const cleanHead = h.replace(/^Day\s*\d+\s*[\u2014:\u2013-]?\s*/i, '')
    return toggle(
      '<span><b>' +
        (t.days === 1 && schedule.length > 1 ? 'Stop ' : 'Day ') +
        (i + 1) +
        '</b>' +
        esc(cleanHead) +
        '</span>',
      (main && [130, 163, 125, 123][i] ? photo([130, 163, 125, 123][i]) : '') +
        (body.length
          ? map(body, (s) => '<p>' + esc(s) + '</p>')
          : '<p>Full day along the ' + esc(cleanHead) + ' stage of this itinerary. Request the detailed timing sheet from our team.</p>') +
        metaChips + stayPreview(t, i),
      i === 0,
      'day-' + (i + 1),
    )
  })

  const ratesSection = hasRates
    ? '<section id="sec-rates" class="pkgSection">' +
      '<h2>Rates &amp; availability</h2>' +
      (t.rateIntro ? '<p>' + esc(t.rateIntro) + '</p>' : '') +
      '<div class="noticeStrip">' +
      I('Info') +
      '<span><strong>Indicative starting rates:</strong> Figures below are based on Nashivai reference schedules to help you gauge seasonal ranges. Request a dated written plan for current park fees, lodge availability and your exact group size.</span>' +
      '</div>' +
      '<div class="tableWrap"><table class="dataTable"><thead><tr>' +
      map(t.rates.headers, (h) => '<th>' + esc(h) + '</th>') +
      '</tr></thead><tbody>' +
      map(
        t.rates.rows,
        (r) =>
          '<tr>' +
          map(r, (cell, ci) => {
            const isPrice = /\$/.test(cell) || /price|rate|cost/i.test(t.rates.headers[ci] || '')
            return '<td' + (isPrice ? ' class="priceCell"' : '') + '>' + esc(cell) + '</td>'
          }) +
          '</tr>',
      ) +
      '</tbody></table></div>' +
      '</section>'
    : ''

  const logisticsSection = hasLogistics
    ? '<section id="sec-logistics" class="pkgSection">' +
      '<h2>Getting there &amp; logistics</h2>' +
      '<div class="logisticsGrid">' +
      map(
        t.logistics,
        (item) =>
          '<div class="logCard"><h4>' +
          logIcon(item.title) +
          esc(item.title) +
          '</h4><p>' +
          esc(item.body) +
          '</p></div>',
      ) +
      '</div></section>'
    : ''

  const navLinks = [
    ['sec-overview', 'Overview'],
    ['sec-itinerary', 'Day-by-Day'],
    ...(hasRates ? [['sec-rates', 'Rates & Seasons']] : []),
    ...(hasStays ? [['sec-stays', t.type === 'Trekking' && countryId === 'tanzania' ? 'Campsites' : 'Accommodations']] : []),
    ['sec-included', 'Included'],
    ...(hasLogistics ? [['sec-logistics', 'Logistics']] : []),
    ['sec-faq', 'FAQ'],
  ]

  const subnav =
    '<div class="subnavWrap"><nav class="subnav" aria-label="Itinerary sections">' +
    map(
      navLinks,
      ([id, lbl], idx) =>
        '<a href="#' + id + '" data-jump="' + id + '"' + (idx === 0 ? ' class="active"' : '') + '>' + lbl + '</a>',
    ) +
    button('custom:' + t.id, 'Customise this trip ' + I('ArrowRight'), 'subnavCta') +
    '</nav></div>'

  const sameCountry = Object.values(trips).filter((o) => o.id !== t.id && (o.country || 'tanzania') === countryId)
  const sameType = Object.values(trips).filter((o) => o.id !== t.id && o.type === t.type)
  const similarPool = countryId !== 'tanzania' ? [...sameCountry, ...sameType] : sameType
  const similarIds = [...new Set(similarPool.map((o) => o.id))].slice(0, 3)

  return (
    block(
      '<div class="crumbs">' +
        go('home', 'Home') +
        I('ChevronRight') +
        go('safaris', 'Africa safaris') +
        I('ChevronRight') +
        go(countryId, esc(countryName)) +
        I('ChevronRight') +
        '<span>' +
        esc(t.id) +
        ' · ' +
        esc(title(t)) +
        '</span></div>' +
        '<div class="split"><h1>' +
        esc(title(t)) +
        '</h1>' +
        heart(t.id) +
        '</div>' +
        '<div class="row facts">' +
        '<span class="badge">' +
        esc(stayLabel(t)) +
        '</span>' +
        I('CalendarDays') +
        label(t) +
        (t.days > 1 ? ' · ' + (t.days - 1) + ' nights' : '') +
        I('Compass') +
        esc(t.type) +
        (stops.length ? I('MapPin') + stops.length + ' key stops' : '') +
        (Number.isFinite(t.fromPrice)
          ? '<span class="priceFact">From ' + usd(t.fromPrice) + ' <small>per person</small></span>'
          : '') +
        '</div>' +
        '<div class="mosaic">' +
        photo(t.pic, '', true) +
        photo(main ? 125 : related.length ? places[related[0]][1] : 119) +
        photo(main ? 114 : related.length > 1 ? places[related[1]][1] : stay ? stays[stay][1] : 128) +
        '</div>',
      'package',
    ) +
    subnav +
    block(
      '<div>' +
        '<section id="sec-overview" class="pkgSection">' +
        '<h2>About this journey</h2>' +
        '<p>' +
        esc(
          main
            ? 'Spend two days among Tarangire’s elephants and baobabs, camp in the Ngorongoro Highlands and descend to the crater floor before returning to Arusha.'
            : t.intro || 'Your route begins with ' + start + '. See each stage of the journey below.',
        ) +
        '</p>' +
        (routeExplorer(t) || (stops.length
          ? '<div class="stopsTrack" aria-label="Route stops">' +
            map(
              stops,
              (st, idx) =>
                (idx > 0 ? I('MoveRight') : '') +
                '<span class="stopPill"><span class="stopNum">' +
                (idx + 1) +
                '</span>' +
                esc(st) +
                '</span>',
            ) +
            '</div>'
          : '')) +
        (highlights.length
          ? '<div class="highlightsBox"><h3>' +
            I('Star') +
            'Journey highlights</h3><ul class="highlightsList">' +
            map(highlights, (h) => '<li>' + I('Check') + '<span>' + esc(h) + '</span></li>') +
            '</ul></div>'
          : '') +
        (t.bestTime
          ? '<div class="seasonNote">' +
            I('Sun') +
            '<div><b>Best time for this route</b><p>' +
            esc(t.bestTime) +
            '</p></div></div>'
          : '') +
        '</section>' +
        '<section id="sec-itinerary" class="pkgSection">' +
        '<div class="itineraryBar"><h2>Day-by-day itinerary</h2>' +
        (t.route.length > 1
          ? button('toggleDays:all', I('SlidersHorizontal') + 'Expand all days', 'pill')
          : '') +
        '</div>' +
        dayToc +
        days +
        '</section>' +
        ratesSection +
        lodging(t) +
        inclusions(t) +
        logisticsSection +
        '<section id="sec-faq" class="pkgSection">' +
        '<h2>Frequently asked questions</h2>' +
        questions(faqIds) +
        '</section>' +
        '</div>' +
        '<div class="stickyRail">' +
        panel(
          'Make this trip yours',
          (Number.isFinite(t.fromPrice)
            ? '<div class="railPrice"><span>Starting from</span><strong>' +
              usd(t.fromPrice) +
              ' <small>pp</small></strong></div>'
            : '') +
            '<div class="railFacts">' +
            '<div><small>Destination</small><b>' +
            esc(countryName) +
            '</b></div>' +
            '<div><small>Duration</small><b>' +
            label(t) +
            '</b></div>' +
            '<div><small>Style</small><b>' +
            esc(stayLabel(t)) +
            '</b></div>' +
            '<div><small>Flexibility</small><b>100% private</b></div>' +
            '</div>' +
            '<p>Every Nashivai itinerary is a starting point. Adjust parks, pace, lodge tier or beach days directly with our specialists.</p>' +
            '<div class="railActions">' +
            button('custom:' + t.id, 'Start planning this trip ' + I('ArrowRight'), 'btn gold') +
            button('compareWith:' + t.id, I('Grid2X2') + ' Compare with another trip', 'btn outline') +
            '</div>' +
            rowLink('contact', 'Ask a safari specialist') +
            rowLink('entry', 'Entry & visa checklist') +
            rowLink('seasons', 'Seasonal travel calendar') +
            '<p><small>Route reference (' +
            esc(t.id) +
            '). Dates, camps and current tariffs are confirmed in your written proposal.</small></p>',
        ) +
        panel(
          'Explore this route',
          map(related, (k) => rowLink(k, places[k][0])) +
            (stay ? rowLink(stay, stays[stay][0]) : '') +
            rowLink(t.type === 'Trekking' && countryId === 'tanzania' ? 'gear' : 'packing', 'What to pack') +
            rowLink('flights', 'Airports & transfers'),
        ) +
        '</div>',
      'cols',
    ) +
    (similarIds.length
      ? block(
          heading('Similar ' + countryName + ' journeys', 'safaris', 'Browse all safaris') +
            grid(map(similarIds, card)),
        )
      : '') +
    invite()
  )
}

function activeCountries() {
  if (Array.isArray(filters.countries) && filters.countries.length) {
    return filters.countries.filter((id) => countries[id])
  }
  return filters.country && countries[filters.country] ? [filters.country] : []
}

function parkOptions(activeCountry = []) {
  const selected = Array.isArray(activeCountry) ? activeCountry : activeCountry ? [activeCountry] : []
  const pool = selected.length
    ? Object.values(trips).filter((t) => selected.includes(t.country || 'tanzania'))
    : Object.values(trips)
  const counts = {}
  const regionalStops = new Set()
  for (const t of pool) {
    const isRegional = (t.country || 'tanzania') !== 'tanzania'
    for (const st of t.stops || []) {
      counts[st] = (counts[st] || 0) + 1
      if (isRegional) regionalStops.add(st)
    }
  }
  return Object.entries(counts)
    .filter(([name, n]) => (selected.length ? n >= 1 : n >= 2 || regionalStops.has(name)))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name]) => [name, name])
}

function stylePillsMarkup(activeCountry = []) {
  const selected = Array.isArray(activeCountry) ? activeCountry : activeCountry ? [activeCountry] : []
  const pool = selected.length
    ? Object.values(trips).filter((t) => selected.includes(t.country || 'tanzania'))
    : Object.values(trips)
  const catCounts = Object.fromEntries(categories.map((c) => [c, pool.filter((t) => t.type === c).length]))
  const visibleCats = selected.length ? categories.filter((c) => (catCounts[c] || 0) > 0) : categories
  return (
    button('cat:', 'All styles <span>' + pool.length + '</span>', 'pill' + (!filters.type ? ' on' : '')) +
    map(visibleCats, (c) =>
      button(
        'cat:' + c,
        esc(c) + ' <span>' + (catCounts[c] || 0) + '</span>',
        'pill' + (filters.type === c ? ' on' : ''),
      ),
    )
  )
}

function results() {
  const q = (filters.q || '').trim().toLowerCase()
  const selectedCountries = activeCountries()
  const singleCountry = selectedCountries.length === 1 ? selectedCountries[0] : ''

  const list = Object.values(trips).filter((t) => {
    const tCountry = t.country || 'tanzania'
    const cName = countries[tCountry] ? countries[tCountry][0] : ''
    return (
      (!selectedCountries.length || selectedCountries.includes(tCountry)) &&
      (!filters.type || t.type === filters.type) &&
      (!filters.park || (t.stops || []).includes(filters.park)) &&
      (!filters.duration ||
        (filters.duration === '8+'
          ? t.days >= 8
          : filters.duration === '1–4'
            ? t.days <= 4
            : t.days >= 5 && t.days <= 7)) &&
      (!q ||
        [
          t.title,
          t.type,
          t.style || '',
          t.id,
          cName,
          ...(t.stops || []),
          ...(t.highlights || []),
          ...t.route.map((d) => d[0]),
        ]
          .join(' ')
          .toLowerCase()
          .includes(q))
    )
  })

  const sortMode = filters.sort || 'featured'
  if (sortMode === 'days-asc') list.sort((a, b) => a.days - b.days)
  else if (sortMode === 'days-desc') list.sort((a, b) => b.days - a.days)
  else if (sortMode === 'price-asc') list.sort((a, b) => (a.fromPrice ?? 99999) - (b.fromPrice ?? 99999))
  else if (sortMode === 'price-desc') list.sort((a, b) => (b.fromPrice ?? 0) - (a.fromPrice ?? 0))

  const totalCount = list.length

  if (!totalCount) {
    return (
      '<aside><h3>No journeys match those filters</h3><p>Try widening the duration, picking another country, or clearing filters to explore all routes across Africa.</p>' +
      button('clear', I('RotateCcw') + ' Show all journeys', 'btn') +
      '</aside>'
    )
  }

  return seasonalResults(singleCountry || selectedCountries[0] || '', list) + grid(map(list, (t) => card(t.id)))
}

let lfOpen = '' // '' | 'search' | 'park' | 'style' | 'duration' | 'sort'

function linearFilterBarMarkup() {
  const selectedCountries = activeCountries()
  const pool = selectedCountries.length
    ? Object.values(trips).filter((t) => selectedCountries.includes(t.country || 'tanzania'))
    : Object.values(trips)
  const parksList = parkOptions(selectedCountries)
  const catCounts = Object.fromEntries(categories.map((c) => [c, pool.filter((t) => t.type === c).length]))
  const visibleCats = selectedCountries.length ? categories.filter((c) => (catCounts[c] || 0) > 0) : categories
  const hasAny = Boolean(filters.q || filters.park || filters.type || filters.duration || (filters.sort && filters.sort !== 'featured'))
  const durLabels = { '': 'Any length', '1–4': '1-4 days', '5–7': '5-7 days', '8+': '8+ days' }
  const sortLabels = {
    featured: 'Recommended',
    'days-asc': 'Shortest',
    'days-desc': 'Longest',
    'price-asc': 'Lowest price',
    'price-desc': 'Highest price',
  }
  const sortOpts = [
    ['featured', 'Recommended'],
    ['days-asc', 'Shortest first'],
    ['days-desc', 'Longest first'],
    ['price-asc', 'Starting rate: low to high'],
    ['price-desc', 'Starting rate: high to low'],
  ]

  const searchExpanded = lfOpen === 'search' || Boolean(filters.q)
  const iconBtn = (key, iconName, labelText, activeVal) => {
    const isOpen = lfOpen === key
    const hasVal = Boolean(activeVal)
    return (
      '<button type="button" class="lfBtn' +
      (isOpen ? ' isOpen' : '') +
      (hasVal ? ' hasVal' : '') +
      '" data-lf="toggle:' +
      key +
      '" aria-expanded="' +
      isOpen +
      '" aria-label="' +
      labelText +
      (hasVal ? ': ' + esc(activeVal) : '') +
      '" title="' +
      labelText +
      '">' +
      I(iconName) +
      '<span class="lfLabel">' +
      esc(hasVal ? activeVal : labelText) +
      '</span>' +
      '</button>'
    )
  }

  let drawer = ''
  if (lfOpen === 'park') {
    drawer =
      '<div class="lfDrawer" role="region" aria-label="Filter by park">' +
      '<div class="lfChipRow">' +
      '<button type="button" class="lfChip' +
      (!filters.park ? ' on' : '') +
      '" data-lf="park:">All parks</button>' +
      map(parksList, ([val, lbl]) =>
        '<button type="button" class="lfChip' +
        (filters.park === val ? ' on' : '') +
        '" data-lf="park:' +
        esc(val) +
        '">' +
        esc(lbl) +
        '</button>',
      ) +
      '</div></div>'
  } else if (lfOpen === 'style') {
    drawer =
      '<div class="lfDrawer" role="region" aria-label="Filter by style">' +
      '<div class="lfChipRow">' +
      '<button type="button" class="lfChip' +
      (!filters.type ? ' on' : '') +
      '" data-lf="style:">All styles <span>' +
      pool.length +
      '</span></button>' +
      map(visibleCats, (c) =>
        '<button type="button" class="lfChip' +
        (filters.type === c ? ' on' : '') +
        '" data-lf="style:' +
        esc(c) +
        '">' +
        esc(c) +
        ' <span>' +
        (catCounts[c] || 0) +
        '</span></button>',
      ) +
      '</div></div>'
  } else if (lfOpen === 'duration') {
    drawer =
      '<div class="lfDrawer" role="region" aria-label="Filter by length">' +
      '<div class="lfChipRow">' +
      map(Object.entries(durLabels), ([val, lbl]) =>
        '<button type="button" class="lfChip' +
        (filters.duration === val ? ' on' : '') +
        '" data-lf="duration:' +
        esc(val) +
        '">' +
        esc(lbl) +
        '</button>',
      ) +
      '</div></div>'
  } else if (lfOpen === 'sort') {
    const curSort = filters.sort || 'featured'
    drawer =
      '<div class="lfDrawer" role="region" aria-label="Sort journeys">' +
      '<div class="lfChipRow">' +
      map(sortOpts, ([val, lbl]) =>
        '<button type="button" class="lfChip' +
        (curSort === val ? ' on' : '') +
        '" data-lf="sort:' +
        esc(val) +
        '">' +
        esc(lbl) +
        '</button>',
      ) +
      '</div></div>'
  }

  return (
    '<div class="lfWrap" id="lfWrap">' +
    '<div class="lfBar" role="toolbar" aria-label="Filter journeys">' +
    '<div class="lfSearchBox' +
    (searchExpanded ? ' isOpen' : '') +
    (filters.q ? ' hasQ' : '') +
    '">' +
    '<button type="button" class="lfIconOnly" data-lf="toggle:search" aria-label="Search journeys" aria-expanded="' +
    searchExpanded +
    '">' +
    I('Search') +
    '</button>' +
    '<input id="lfSearchInput" type="search" value="' +
    esc(filters.q) +
    '" placeholder="Search parks, trips..." aria-label="Search journeys">' +
    '<button type="button" class="lfClearX" data-lf="clearQ" aria-label="Clear search">' +
    I('X') +
    '</button>' +
    '</div>' +
    iconBtn('park', 'MapPin', 'Park', filters.park) +
    iconBtn('style', 'Compass', 'Style', filters.type) +
    iconBtn('duration', 'Clock3', 'Length', filters.duration ? durLabels[filters.duration] || filters.duration : '') +
    iconBtn('sort', 'ListFilter', 'Sort', filters.sort && filters.sort !== 'featured' ? sortLabels[filters.sort] : '') +
    (hasAny
      ? '<button type="button" class="lfReset" data-do="clear" title="Reset filters" aria-label="Reset filters">' +
        I('RotateCcw') +
        '<span>Reset</span></button>'
      : '') +
    '</div>' +
    drawer +
    '</div>'
  )
}

function catalogue() {
  const allTrips = Object.values(trips)
  const selectedCountries = activeCountries()
  const countryEntries = Object.entries(countries)

  return (
    banner(
      250,
      '',
      'Find your Africa journey',
      'Explore ' +
        allTrips.length +
        ' private safaris, mountain treks, gorilla journeys and beach stays across Tanzania, Kenya, Rwanda, Uganda, Botswana and South Africa.',
      '',
      'safarisHero',
    ) +
    block(
      '<div class="safarisToolbar">' +
        '<div class="countryPillsWrap">' +
        '<button type="button" class="cpNav cpPrev" data-do="pillsNav:-1" aria-label="Scroll countries left">' +
        I('ChevronLeft') +
        '</button>' +
        '<div class="countryPills" role="group" aria-label="Filter by country">' +
        button(
          'country:',
          'All Africa <span>' + allTrips.length + '</span>',
          'pill' + (!selectedCountries.length ? ' on' : ''),
        ) +
        map(countryEntries, ([id, [name, cc]]) => {
          const count = tripsForCountry(id).length
          return button(
            'country:' + id,
            flag(cc) + esc(name) + ' <span>' + count + '</span>',
            'pill' + (selectedCountries.includes(id) ? ' on' : ''),
          )
        }) +
        '</div>' +
        '<button type="button" class="cpNav cpNext" data-do="pillsNav:1" aria-label="Scroll countries right">' +
        I('ChevronRight') +
        '</button>' +
        '</div>' +
        linearFilterBarMarkup() +
        '</div>' +
        '<div id="results">' +
        results() +
        '</div>',
    ) +
    invite()
  )
}

function articlePage(i) {
  let [id, s, body, n] = articles[i]
  let next = [
    'migration',
    'serengeti',
    'trekking',
    'packing',
    'zanzibar',
    'seasons',
    'ngorongoro',
    'entry',
    'preparation',
    'photography',
    'migration',
    'kilimanjaro',
    'ngorongoro',
    'beach',
    'seasons',
  ][i]
  return travelLayout(`<article class="travelHero travelStory">
    <div>
      ${go('journal', I('ArrowLeft') + 'Travel journal', 'link travelBack')}
      ${tag(i === 14 ? 'Field note' : 'Travel journal')}
      <h1>${esc(s)}</h1>
      ${map(String(body || '').split(/\n\n+/).filter(Boolean), (p) => '<p>' + esc(p) + '</p>')}
      ${next && (guides[next] || info[next]) ? action(next, esc((guides[next] || info[next])[0]), 'link travelNext') : action('safaris', 'Explore safaris', 'link travelNext')}
    </div>
    ${photo(journalPhoto(id, n), '', true)}
  </article>`)
}
