// Upgraded Search / Command Modal (Emil Kowalski Design-Eng Craft):
// - Curated discovery zero-state (no wall of 138 undifferentiated links)
// - Rich multi-field search index across countries, parks, safaris, experiences, stays, guides, journal & pages
// - Instant keyboard navigation (Cmd/Ctrl+K instant open, ArrowUp/ArrowDown, Enter, instant Escape)
// - Top-anchored layout so input never jumps while typing or collides with mobile keyboards

const SRCH_CATS = [
  { key: 'countries', label: 'Countries', icon: 'Globe', limit: 6 },
  { key: 'destinations', label: 'Destinations', icon: 'MapPin', limit: 5 },
  { key: 'safaris', label: 'Safaris', icon: 'Compass', limit: 5 },
  { key: 'experiences', label: 'Experiences', icon: 'Binoculars', limit: 4 },
  { key: 'stays', label: 'Accommodations', icon: 'BedDouble', limit: 4 },
  { key: 'guides', label: 'Travel advice', icon: 'BookOpen', limit: 4 },
  { key: 'journal', label: 'Travel journal', icon: 'NotebookText', limit: 4 },
  { key: 'pages', label: 'Start here', icon: 'Route', limit: 4 },
]

const SRCH_SUGGESTIONS = [
  { query: 'Kenya', label: 'Kenya' },
  { query: 'migration', label: 'Great Migration' },
  { query: 'gorillas', label: 'Gorillas' },
  { query: 'Okavango', label: 'Okavango' },
  { query: 'Zanzibar', label: 'Zanzibar' },
  { query: 'Kilimanjaro', label: 'Kilimanjaro' },
]

const SRCH_QUICK_LINKS = [
  ['safaris', 'All safaris', 'Compass'],
  ['map', 'Safari map', 'AfricaMap'],
  ['plan', 'Plan your safari', 'Route'],
  ['entry', 'Entry & visas', 'Plane'],
  ['booking', 'Booking policy', 'BookOpen'],
  ['contact', 'Contact us', 'Mail'],
]

let srchIndex = null
let srchGlobalsBound = false
let srchActiveCat = 'all'
let srchSelectedIdx = -1
let srchLastResults = []

function buildSearchIndex() {
  if (srchIndex) return srchIndex
  const list = []

  for (const [id, [name, cc, , region, summary, notes]] of Object.entries(countries)) {
    const placeCount = countryPlaces[id]?.length || 0
    const tripCount = typeof tripsForCountry === 'function' ? tripsForCountry(id).length : 0
    list.push({
      id,
      cat: 'countries',
      title: name,
      flagCode: cc,
      metaParts: [placeCount + ' places', tripCount + (tripCount === 1 ? ' safari' : ' safaris')],
      terms: [id, name, region || '', summary || '', notes || ''],
    })
  }

  for (const p of placeEntries) {
    const cInfo = countries[p.country]
    const cName = cInfo ? cInfo[0] : ''
    list.push({
      id: p.id,
      cat: 'destinations',
      title: p.name,
      flagCode: cInfo ? cInfo[1] : '',
      metaParts: [cName, p.region].filter(Boolean),
      terms: [p.id, p.name, cName, p.country || '', p.region || '', p.summary || '', p.notes || ''],
    })
  }

  for (const t of Object.values(trips)) {
    const cid = t.country || 'tanzania'
    const cInfo = countries[cid]
    const cName = cInfo ? cInfo[0] : ''
    const parts = []
    if (t.days) parts.push(t.days + (t.days === 1 ? ' day' : ' days'))
    if (t.type) parts.push(t.type)
    if (t.fromPrice) parts.push('From ' + usd(t.fromPrice))
    list.push({
      id: t.id,
      cat: 'safaris',
      title: t.title,
      flagCode: cInfo ? cInfo[1] : '',
      metaParts: parts,
      terms: [
        t.id,
        t.title,
        t.type || '',
        t.style || '',
        cName,
        cid,
        Array.isArray(t.stops) ? t.stops.join(' ') : '',
        t.intro || '',
      ],
    })
  }

  for (const [id, [name, , region, summary]] of Object.entries(experiences)) {
    list.push({
      id,
      cat: 'experiences',
      title: name,
      icon: 'Binoculars',
      metaParts: region ? [region] : [],
      terms: [id, name, region || '', summary || ''],
    })
  }

  for (const [id, [name, , region, summary]] of Object.entries(stays)) {
    list.push({
      id,
      cat: 'stays',
      title: name,
      icon: 'BedDouble',
      metaParts: region ? [region] : [],
      terms: [id, name, region || '', summary || ''],
    })
  }

  for (const [id, [name, summary]] of Object.entries(guides)) {
    list.push({
      id,
      cat: 'guides',
      title: name,
      icon: 'BookOpen',
      metaParts: [],
      terms: [id, name, summary || ''],
    })
  }

  for (const a of articles) {
    list.push({
      id: a[0],
      cat: 'journal',
      title: a[1],
      icon: 'NotebookText',
      metaParts: [],
      terms: [a[0], a[1], a[2] || ''],
    })
  }

  const pageRows = [
    ['safaris', 'All safaris', 'Compass', 'packages itineraries tours'],
    ['destinations', 'Destinations', 'Globe', 'parks reserves africa'],
    ['map', 'Safari map', 'AfricaMap', 'interactive map locations'],
    ['experiences', 'Experiences', 'Binoculars', 'activities wildlife'],
    ['stays', 'Where to stay', 'BedDouble', 'lodges camps hotels accommodations'],
    ['guide', 'Travel guide', 'BookOpen', 'planning advice tips'],
    ['journal', 'Travel journal', 'NotebookText', 'blog stories articles'],
    ['plan', 'Plan your safari', 'Route', 'custom quote enquiry itinerary'],
    ['saved', 'Saved trips', 'Heart', 'shortlist favourites favorites'],
    ['compare', 'Compare trips', 'SlidersHorizontal', 'side by side'],
    ['groups', 'Group departures', 'UsersRound', 'join shared dates'],
    ['booking', 'Booking & cancellation', 'ShieldCheck', 'deposit payment policy refund'],
    ['faq', 'FAQs', 'CircleHelp', 'questions answers help'],
    ['about', 'Our story', 'Leaf', 'nashivai company arusha'],
    ['team', 'Our team', 'UsersRound', 'guides planners founder'],
    ['reviews', 'Guest reviews', 'Star', 'testimonials feedback'],
    ['contact', 'Contact the team', 'Mail', 'phone email whatsapp talk'],
  ]
  for (const [id, label, icon, extra] of pageRows) {
    list.push({
      id,
      cat: 'pages',
      title: label,
      icon,
      metaParts: [],
      terms: [id, label, extra],
    })
  }

  srchIndex = list
  return list
}

function srchTokenMatches(tok, item) {
  if (matchesSearch(tok, ...item.terms)) return true
  if (tok.length > 4 && tok.endsWith('s')) {
    return matchesSearch(tok.slice(0, -1), ...item.terms)
  }
  return false
}

function srchScoreItem(tokens, fullQuery, item) {
  for (const tok of tokens) {
    if (!srchTokenMatches(tok, item)) return 0
  }
  const titleLow = item.title.toLowerCase()
  const idLow = item.id.toLowerCase()
  const localTitle = typeof localText === 'function' ? localText(item.title).toLowerCase() : titleLow
  if (idLow === fullQuery || titleLow === fullQuery || localTitle === fullQuery) return 100
  if (titleLow.startsWith(fullQuery) || localTitle.startsWith(fullQuery)) return 80
  if (titleLow.includes(fullQuery) || localTitle.includes(fullQuery)) return 60
  if (tokens.every((t) => titleLow.includes(t) || localTitle.includes(t))) return 50
  return 20
}

function srchQueryItems(rawQuery) {
  const q = rawQuery.trim().toLowerCase()
  if (!q) return []
  const tokens = q.split(/\s+/).filter(Boolean)
  const index = buildSearchIndex()
  const scored = []
  for (const item of index) {
    const score = srchScoreItem(tokens, q, item)
    if (score > 0) scored.push({ item, score })
  }
  scored.sort((a, b) => b.score - a.score)
  return scored.map((s) => s.item)
}

function srchItemMarkup(item, flatIdx) {
  const lead = item.flagCode
    ? flag(item.flagCode)
    : '<span class="srchLeadIcon" aria-hidden="true">' + (item.icon === 'AfricaMap' ? icons.AfricaMap : I(item.icon || 'Compass')) + '</span>'
  const metaHtml = item.metaParts.length
    ? '<span class="srchItemMeta">' +
      map(item.metaParts, (part, idx) => (idx ? '<span class="srchMetaDot" aria-hidden="true">&middot;</span>' : '') + '<span>' + esc(part) + '</span>') +
      '</span>'
    : ''
  return (
    '<a class="srchItem" data-page="' +
    item.id +
    '" data-srch-idx="' +
    flatIdx +
    '" href="' +
    pathFor(item.id) +
    '" role="option" aria-selected="false">' +
    lead +
    '<span class="srchItemText"><b class="srchItemTitle">' +
    esc(item.title) +
    '</b>' +
    metaHtml +
    '</span>' +
    '<span class="srchItemChev" aria-hidden="true">' +
    I('ChevronRight') +
    '</span></a>'
  )
}

function srchDiscoveryMarkup() {
  const chipsHtml =
    '<div class="srchSuggest">' +
    map(
      SRCH_SUGGESTIONS,
      (s) =>
        '<button type="button" class="srchSuggestChip" data-srch-fill="' +
        esc(s.query) +
        '">' +
        esc(s.label) +
        '</button>',
    ) +
    '</div>'

  const countriesHtml =
    '<div class="srchGroup">' +
    '<div class="srchGroupHead"><span>Countries</span></div>' +
    '<div class="srchCountries">' +
    entries(countries, (id, [name, cc]) =>
      '<a class="srchCountry" data-page="' +
      id +
      '" href="' +
      pathFor(id) +
      '">' +
      flag(cc) +
      '<span class="srchCountryText"><b>' +
      esc(name) +
      '</b><small>' +
      (countryPlaces[id]?.length || 0) +
      ' places</small></span></a>',
    ) +
    '</div></div>'

  const quickHtml =
    '<div class="srchGroup">' +
    '<div class="srchGroupHead"><span>Start here</span></div>' +
    '<div class="srchQuickGrid">' +
    map(SRCH_QUICK_LINKS, ([id, label, icon]) => {
      const glyph = icon === 'AfricaMap' ? icons.AfricaMap : I(icon)
      return (
        '<a class="srchQuickLink" data-page="' +
        id +
        '" href="' +
        pathFor(id) +
        '">' +
        '<span class="srchQuickIcon" aria-hidden="true">' +
        glyph +
        '</span><span>' +
        esc(label) +
        '</span>' +
        I('ChevronRight') +
        '</a>'
      )
    }) +
    '</div></div>'

  return chipsHtml + countriesHtml + quickHtml
}

function srchRenderResults(rawQuery) {
  const tabsEl = document.getElementById('srchTabs')
  const matchesEl = document.getElementById('matches')
  const countEl = document.getElementById('srchCount')
  const fieldEl = document.querySelector('.srchField')
  if (!matchesEl) return

  const q = rawQuery.trim()
  if (fieldEl) fieldEl.classList.toggle('hasQ', Boolean(q))
  srchSelectedIdx = -1

  if (!q) {
    srchActiveCat = 'all'
    srchLastResults = []
    if (tabsEl) {
      tabsEl.innerHTML = ''
      tabsEl.hidden = true
    }
    if (countEl) countEl.textContent = ''
    matchesEl.innerHTML = srchDiscoveryMarkup()
    matchesEl.scrollTop = 0
    return
  }

  const results = srchQueryItems(q)
  srchLastResults = results

  // Bucket results by category preserving SRCH_CATS order
  const buckets = new Map()
  for (const cat of SRCH_CATS) buckets.set(cat.key, [])
  for (const item of results) {
    buckets.get(item.cat)?.push(item)
  }

  const activeBuckets = SRCH_CATS.filter((cat) => (buckets.get(cat.key)?.length || 0) > 0)
  if (srchActiveCat !== 'all' && !(buckets.get(srchActiveCat)?.length > 0)) {
    srchActiveCat = 'all'
  }

  if (tabsEl) {
    if (activeBuckets.length > 1) {
      tabsEl.hidden = false
      tabsEl.innerHTML =
        '<button type="button" class="srchTab' +
        (srchActiveCat === 'all' ? ' on' : '') +
        '" data-srch-cat="all" aria-pressed="' +
        (srchActiveCat === 'all') +
        '"><span>All</span><small>' +
        results.length +
        '</small></button>' +
        map(activeBuckets, (cat) => {
          const n = buckets.get(cat.key).length
          const on = srchActiveCat === cat.key
          return (
            '<button type="button" class="srchTab' +
            (on ? ' on' : '') +
            '" data-srch-cat="' +
            cat.key +
            '" aria-pressed="' +
            on +
            '"><span>' +
            esc(cat.label) +
            '</span><small>' +
            n +
            '</small></button>'
          )
        })
    } else {
      tabsEl.innerHTML = ''
      tabsEl.hidden = true
    }
  }

  if (countEl) countEl.textContent = results.length ? String(results.length) : ''

  if (!results.length) {
    matchesEl.innerHTML =
      '<div class="srchEmpty">' +
      '<span class="srchEmptyIcon" aria-hidden="true">' +
      I('Search') +
      '</span>' +
      '<p>No results. Try a park or travel style.</p>' +
      '<div class="srchSuggest">' +
      map(
        SRCH_SUGGESTIONS,
        (s) =>
          '<button type="button" class="srchSuggestChip" data-srch-fill="' +
          esc(s.query) +
          '">' +
          esc(s.label) +
          '</button>',
      ) +
      '</div>' +
      '<button type="button" class="srchResetBtn" data-srch-clear="1">Clear</button>' +
      '</div>'
    matchesEl.scrollTop = 0
    return
  }

  let flatIdx = 0
  const groupsToShow = srchActiveCat === 'all' ? activeBuckets : activeBuckets.filter((c) => c.key === srchActiveCat)
  const html = map(groupsToShow, (cat) => {
    const allInCat = buckets.get(cat.key)
    const cap = srchActiveCat === 'all' && activeBuckets.length > 1 ? cat.limit : allInCat.length
    const visible = allInCat.slice(0, cap)
    const hasMore = allInCat.length > visible.length
    const rowsHtml = map(visible, (item) => srchItemMarkup(item, flatIdx++))
    const moreBtn = hasMore
      ? '<button type="button" class="srchMoreBtn" data-srch-cat="' +
        cat.key +
        '"><span>' +
        esc(cat.label) +
        '</span><small>' +
        allInCat.length +
        '</small>' +
        I('ChevronRight') +
        '</button>'
      : ''
    return (
      '<div class="srchGroup">' +
      '<div class="srchGroupHead"><span>' +
      esc(cat.label) +
      '</span><small>' +
      allInCat.length +
      '</small></div>' +
      '<div class="srchList" role="listbox">' +
      rowsHtml +
      moreBtn +
      '</div></div>'
    )
  })

  matchesEl.innerHTML = html
  matchesEl.scrollTop = 0
  srchHighlight(0, false)
}

function srchSelectableLinks() {
  const matchesEl = document.getElementById('matches')
  if (!matchesEl) return []
  return [...matchesEl.querySelectorAll('a.srchItem, a.srchCountry, a.srchQuickLink')]
}

function srchHighlight(nextIdx, scroll = true) {
  const links = srchSelectableLinks()
  if (!links.length) {
    srchSelectedIdx = -1
    return
  }
  const wrapped = ((nextIdx % links.length) + links.length) % links.length
  srchSelectedIdx = wrapped
  links.forEach((el, i) => {
    const on = i === wrapped
    el.dataset.selected = on ? 'true' : 'false'
    if (el.hasAttribute('aria-selected')) el.setAttribute('aria-selected', on ? 'true' : 'false')
  })
  if (scroll) links[wrapped].scrollIntoView({ block: 'nearest' })
}

function bindSearchGlobals() {
  if (srchGlobalsBound) return
  srchGlobalsBound = true

  document.addEventListener('keydown', (e) => {
    const isCmdK = (e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k'
    if (isCmdK) {
      e.preventDefault()
      syncRoots()
      if (dialog?.open && dialog.classList.contains('searchDialog')) {
        closeMenuDialog(true)
      } else {
        openSearchModal(true)
      }
      return
    }
    if (!dialog?.open || !dialog.classList.contains('searchDialog')) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const links = srchSelectableLinks()
      if (!links.length) return
      e.preventDefault()
      const delta = e.key === 'ArrowDown' ? 1 : -1
      const next = srchSelectedIdx < 0 ? (delta > 0 ? 0 : links.length - 1) : srchSelectedIdx + delta
      srchHighlight(next, true)
    } else if (e.key === 'Enter' && document.activeElement?.id === 'lookup') {
      const links = srchSelectableLinks()
      if (!links.length) return
      e.preventDefault()
      const target = links[srchSelectedIdx >= 0 ? srchSelectedIdx : 0]
      if (target?.dataset.page) move(target.dataset.page)
    }
  })

  document.addEventListener('click', (e) => {
    if (!dialog?.open || !dialog.classList.contains('searchDialog')) return
    const fillBtn = e.target.closest('button[data-srch-fill]')
    if (fillBtn) {
      e.preventDefault()
      const lookup = document.getElementById('lookup')
      if (lookup) {
        lookup.value = fillBtn.dataset.srchFill || ''
        srchActiveCat = 'all'
        srchRenderResults(lookup.value)
        lookup.focus()
      }
      return
    }
    const catBtn = e.target.closest('button[data-srch-cat]')
    if (catBtn) {
      e.preventDefault()
      srchActiveCat = catBtn.dataset.srchCat || 'all'
      const lookup = document.getElementById('lookup')
      srchRenderResults(lookup ? lookup.value : '')
      lookup?.focus()
      return
    }
    const clearBtn = e.target.closest('button[data-srch-clear]')
    if (clearBtn) {
      e.preventDefault()
      const lookup = document.getElementById('lookup')
      if (lookup) {
        lookup.value = ''
        srchActiveCat = 'all'
        srchRenderResults('')
        lookup.focus()
      }
    }
  })
}

function openSearchModal(instant = false) {
  syncRoots()
  if (!dialog) return
  bindSearchGlobals()
  if (typeof bindMobileMenuGestures === 'function') bindMobileMenuGestures(dialog)
  if (typeof resetMenuDialogState === 'function') resetMenuDialogState(dialog)
  dialog.classList.remove('langDialog', 'startDialog', 'finderDialog', 'menuDialog')
  dialog.classList.add('searchDialog')
  if (instant) dialog.dataset.instant = 'true'
  else delete dialog.dataset.instant

  srchActiveCat = 'all'
  srchSelectedIdx = -1

  dialog.innerHTML =
    '<div class="srchTop">' +
    '<div class="srchHead">' +
    '<h3 id="panelTitle">Find a trip or guide</h3>' +
    button('close', I('X'), 'close', 'Close') +
    '</div>' +
    '<div class="srchField">' +
    '<span class="srchFieldIcon" aria-hidden="true">' +
    I('Search') +
    '</span>' +
    '<input id="lookup" type="search" autocomplete="off" spellcheck="false" enterkeyhint="search" aria-label="Search trips, countries and guides" placeholder="Try Kenya, migration, gorillas or Okavango">' +
    '<button type="button" class="srchClear" data-srch-clear="1" aria-label="Clear">' +
    I('X') +
    '</button>' +
    '</div>' +
    '<div id="srchTabs" class="srchTabs" hidden></div>' +
    '</div>' +
    '<div id="matches" class="srchBody"></div>' +
    '<div class="srchFoot" aria-hidden="true">' +
    '<span class="srchKeys"><kbd>&uarr;</kbd><kbd>&darr;</kbd><kbd>&crarr;</kbd><kbd>Esc</kbd></span>' +
    '<span id="srchCount" class="srchCount"></span>' +
    '</div>'

  dialog.setAttribute('aria-labelledby', 'panelTitle')
  dialog.showModal()

  const lookup = document.getElementById('lookup')
  if (lookup) {
    lookup.oninput = () => {
      srchRenderResults(lookup.value)
    }
    srchRenderResults('')
    lookup.focus({ preventScroll: true })
  }

  if (instant || motionPref.matches) {
    dialog.dataset.state = 'open'
  } else {
    void dialog.offsetWidth
    requestAnimationFrame(() => {
      if (dialog && dialog.open && dialog.classList.contains('searchDialog') && dialog.dataset.state !== 'closing') {
        dialog.dataset.state = 'open'
      }
    })
  }
}
