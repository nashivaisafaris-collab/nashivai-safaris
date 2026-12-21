const names = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v[0]]))
const groups = {
  'Start here': {
    ...mobileNav,
    T02: 'Featured safari \u00b7 Tarangire',
    compare: 'Compare trips',
    groups: 'Group departures',
    team: 'Our team',
    responsible: 'Responsible travel',
    all: 'All pages',
  },
  'Trip planning': {
    dates: 'Style & dates',
    budget: 'Budget',
    details: 'Your details',
    summary: 'Trip outline',
  },
  Countries: { africa: 'Explore Africa', ...countryNames },
  Destinations: names(places),
  Experiences: names(experiences),
  Accommodations: names(stays),
  'Travel advice': names(guides),
  'Safari itineraries': Object.fromEntries(
    Object.values(trips)
      .filter((t) => t.id !== 'T02')
      .map((t) => [t.id, t.id + ' \u00b7 ' + t.title]),
  ),
  Journal: Object.fromEntries(articles.map((a) => [a[0], a[1]])),
  Policies: names(policies),
}
locale = Number(sessionStorage.getItem('preferred-language')) || 0
if (!languages[locale]) locale = 0
const pages = Object.assign({}, ...Object.values(groups))
let screenRoot = document.querySelector('#screen'),
  dialog = document.querySelector('dialog')
function syncRoots() {
  screenRoot = document.querySelector('#screen')
  dialog = document.querySelector('dialog')
}
let current = 'home'
function render(scroll = true) {
  syncRoots()
  if (!screenRoot) return
  if (location.pathname === '/admin' || location.pathname === '/admin/') {
    window.location.assign('/admin/dashboard')
    return
  }
  const normPath = (location.pathname.replace(/\/+$/, '') || '/').toLowerCase()
  let key = Object.keys(pages).find((id) => pathFor(id).toLowerCase() === normPath)
  window.__nashivaiRenderedPath = location.pathname
  if (!key) {
    screenRoot.innerHTML =
      header() +
      '<main class="wrap block"><h1>Page not found</h1><p>Try the trip directory or return home.</p>' +
      action('home', 'Back to home') +
      '</main>'
    document.title = 'Page not found \u00b7 Nashivai'
    return
  }
  if (scroll) resetFinder()
  current = key
  if (Object.hasOwn(countryNames, key)) destination = key
  else if (places[key]) destination = destPlaceCountry(key)
  else if (trips[key]) destination = trips[key].country || 'tanzania'
  else if (key === 'safaris') {
    destination = (Array.isArray(filters.countries) && filters.countries[0]) || filters.country || 'tanzania'
  }
  else if (key === 'plan' || key === 'dates' || key === 'budget' || key === 'details' || key === 'summary') {
    destination = destination || 'tanzania'
    if (typeof ensurePlanExtras === 'function') ensurePlanExtras()
  }
  document.title = pages[current] + ' \u00b7 Nashivai Safaris'
  screenRoot.innerHTML = header() + '<main>' + view(current) + '</main>' + footer()
  if (scroll) window.scrollTo(0, 0)
  const step = screenRoot.querySelector('.qProgress [aria-current="step"]')
  if (step) {
    const nav = step.parentElement
    nav.scrollLeft = step.getBoundingClientRect().left - nav.getBoundingClientRect().left -
      (nav.clientWidth - step.offsetWidth) / 2
  }
  updateSnap(true)
  setupPlanner()
  if (typeof updateBackToTop === 'function') updateBackToTop()
  setupFilm()
  setupDropdowns()
  setupFooterLeaves()
  setupReveals()
  setupTravelGuide()
  setupFoldMotion()
  setupSubnavSpy()
  if (current === 'safaris') setupCountrySlider()
  if (current === 'map' && typeof setupSafariMap === 'function') setupSafariMap()
  if (current === 'team') setupTeamGallery()
  if (dialog?.open) dialog.close()
}
function showMenu(lang) {
  syncRoots()
  if (!dialog) return
  dialog.classList.remove('startDialog', 'finderDialog')
  dialog.classList.toggle('langDialog', Boolean(lang))
  dialog.innerHTML =
    '<div class="split"><h3>' +
    (lang ? 'Choose a language' : 'Explore Nashivai') +
    '</h3>' +
    button('close', I('X'), 'close', 'Close') +
    '</div>' +
    (lang
      ? '<div class="langGrid">' +
        map(languages, ([f, s], i) =>
          button(
            'lang:' + i,
            flag(f) + '<bdi>' + s + '</bdi>' + (locale === i ? I('Check') : ''),
            'choice ' + (locale === i ? 'on' : ''),
          ),
        ) +
        '</div>' +
        '<small class="langNote">Your flag and language preference are shown here. Pages are currently available in English.</small>'
      : entries({ ...mobileNav, all: 'All pages' }, (k, v) =>
          rowLink(k, k === 'saved' && saved.size ? v + ' (' + saved.size + ')' : v)))
  dialog.showModal()
}
// Close any modal dialog when clicking outside its bounding box (safe against drag-out selection)
document.addEventListener('pointerdown', (e) => {
  if (!dialog || e.target !== dialog) {
    if (dialog) delete dialog.dataset.backdropDown
    return
  }
  const rect = dialog.getBoundingClientRect()
  const inside =
    e.clientX >= rect.left &&
    e.clientX <= rect.right &&
    e.clientY >= rect.top &&
    e.clientY <= rect.bottom
  if (!inside) dialog.dataset.backdropDown = '1'
  else delete dialog.dataset.backdropDown
})
document.addEventListener('click', (e) => {
  if (dialog && e.target === dialog && dialog.dataset.backdropDown === '1') {
    delete dialog.dataset.backdropDown
    dialog.close()
    return
  }
  if (dialog) delete dialog.dataset.backdropDown
})
function move(key) {
  if (key.startsWith('admin-')) {
    window.location.assign(pathFor(key))
    return
  }
  if (key !== current || (key === 'map' && location.search) || (key === 'contact' && history.state?.contactSubmitted)) {
    history.pushState(null, '', pathFor(key))
  }
  render()
}
window.onpopstate = () => render()
document.addEventListener('click', (e) => {
  const jumpLink = e.target.closest('a[data-jump]')
  if (jumpLink) {
    e.preventDefault()
    const target = document.getElementById(jumpLink.dataset.jump)
    if (target) {
      target.scrollIntoView({ behavior: motionPref.matches ? 'auto' : 'smooth', block: 'start' })
      document.querySelectorAll('.subnav a[data-jump], .qJumpNav a[data-jump]').forEach((a) =>
        a.classList.toggle('active', a === jumpLink),
      )
    }
    return
  }

  const item = e.target.closest('button[data-do]'),
    a = e.target.closest('a')
  document.querySelectorAll('nav details[open]').forEach((n) => {
    if (!n.contains(e.target) || a) n.open = false
  })
  if (a?.dataset.page && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && e.button === 0) {
    e.preventDefault()
    move(a.dataset.page)
    return
  }
  if (!item) return
  e.preventDefault()
  const rawDo = item.dataset.do
  const sep = rawDo.indexOf(':')
  const act = sep >= 0 ? rawDo.slice(0, sep) : rawDo
  const arg = sep >= 0 ? rawDo.slice(sep + 1) : ''

  if (act === 'menu' || act === 'languages') showMenu(act === 'languages')
  if (act === 'book') bookingOptions()
  if (act === 'lookup') searchPanel()
  if (act === 'quick') quickPanel()
  if (act === 'credits') credits()
  if (act === 'save') submitLocal(arg, item)
  if (act === 'close') dialog.close()
  if (act === 'lang') {
    locale = Number(arg)
    sessionStorage.setItem('preferred-language', String(locale))
    dialog.close()
    document.querySelectorAll('.lang').forEach((n) => (n.outerHTML = langBtn()))
  }
  if (act === 'heart') {
    const adding = !saved.has(arg)
    adding ? saved.add(arg) : saved.delete(arg)
    saveSessionState()
    const tName = trips[arg] ? title(trips[arg]) : arg
    if (current === 'saved') {
      const cardEl = !adding ? item.closest('article.trip') : null
      if (cardEl && !motionPref.matches) {
        cardEl.classList.add('isLeaving')
        setTimeout(() => render(false), 180)
      } else {
        render(false)
      }
    } else {
      const parent = item.parentElement
      item.outerHTML = heart(arg)
      const fresh = parent?.querySelector('[data-do="heart:' + arg + '"]')
      if (fresh) {
        fresh.classList.add('pop')
        setTimeout(() => fresh.classList.remove('pop'), 300)
      }
      document.querySelector('header').outerHTML = header()
      updateSnap(true)
    }
    showToast(
      adding ? 'Saved \u201c' + tName + '\u201d to your shortlist' : 'Removed \u201c' + tName + '\u201d from shortlist',
      adding ? 'ok' : 'info',
      '',
      !adding
        ? {
            actionLabel: 'Undo',
            onAction: () => {
              saved.add(arg)
              saveSessionState()
              if (current === 'saved') render(false)
              else {
                const h = document.querySelector('header')
                if (h) h.outerHTML = header()
                updateSnap(true)
                document.querySelectorAll('[data-do="heart:' + CSS.escape(arg) + '"]').forEach((el) => {
                  el.outerHTML = heart(arg)
                })
              }
            },
          }
        : null,
    )
  }
  if (act === 'compareSaved') {
    const ids = [...saved].filter((id) => trips[id])
    if (ids.length >= 2 && Array.isArray(pair)) {
      pair[0] = ids[0]
      pair[1] = ids[1]
      saveSessionState()
      move('compare')
    }
  }
  if (act === 'planSaved') {
    const ids = [...saved].filter((id) => trips[id])
    if (ids.length) {
      const cList = [...new Set(ids.map((id) => trips[id].country || 'tanzania'))]
      const pList = [...new Set(ids.flatMap((id) => routePlaces(trips[id]).map((k) => places[k]?.[0]).filter(Boolean)))]
      plan.trip = ids[0]
      plan.countries = cList.length ? cList : ['tanzania']
      destination = plan.countries[0]
      plan.style = trips[ids[0]].type || plan.style
      plan.places = pList
      saveSessionState()
      showToast('Loaded ' + ids.length + ' saved ' + (ids.length === 1 ? 'trip' : 'trips') + ' into your planner', 'ok')
      move('plan')
    }
  }
  if (act === 'clearSaved') {
    const prev = [...saved]
    if (!prev.length) return
    saved.clear()
    saveSessionState()
    render(false)
    showToast('Cleared ' + prev.length + ' saved ' + (prev.length === 1 ? 'trip' : 'trips'), 'info', '', {
      actionLabel: 'Undo',
      onAction: () => {
        prev.forEach((id) => saved.add(id))
        saveSessionState()
        render(false)
      },
    })
  }
  if (act === 'custom') {
    plan.trip = arg
    const tCountry = trips[arg]?.country || 'tanzania'
    plan.countries = [tCountry]
    destination = tCountry
    plan.style = trips[arg].type
    plan.places = routePlaces(trips[arg]).map((k) => places[k][0])
    saveSessionState()
    showToast('Loaded \u201c' + title(trips[arg]) + '\u201d into your trip planner', 'ok')
    move('plan')
  }
  if (act === 'compareWith') {
    if (Array.isArray(pair)) {
      pair[0] = arg
      if (pair[1] === arg) {
        const alt = Object.keys(trips).find((k) => k !== arg && trips[k].type === trips[arg]?.type) || 'T22'
        pair[1] = alt
      }
    }
    saveSessionState()
    move('compare')
  }
  if (act === 'countrySafaris') {
    filters = { country: arg, countries: arg ? [arg] : [], type: '', park: '', duration: '', sort: 'featured', q: '' }
    destination = arg || 'tanzania'
    saveSessionState()
    move('safaris')
  }
  if (act === 'country') {
    const cur =
      Array.isArray(filters.countries) && filters.countries.length
        ? [...filters.countries]
        : filters.country
          ? [filters.country]
          : []
    const next = !arg
      ? []
      : cur.includes(arg)
        ? cur.filter((c) => c !== arg)
        : [...cur, arg]
    filters.countries = next
    filters.country = next.length === 1 ? next[0] : ''
    destination = next[0] || 'tanzania'
    saveSessionState()
    const quick = document.querySelector('.quick')
    if (quick) quick.outerHTML = quickPicker()
    const pool = next.length
      ? Object.values(trips).filter((t) => next.includes(t.country || 'tanzania'))
      : Object.values(trips)
    if (filters.type && !pool.some((t) => t.type === filters.type)) filters.type = ''
    if (filters.park && !pool.some((t) => (t.stops || []).includes(filters.park))) filters.park = ''
    const resEl = document.querySelector('#results')
    if (resEl) {
      document.querySelectorAll('.countryPills .pill').forEach((p) => {
        const key = (p.dataset.do || '').slice('country:'.length)
        p.classList.toggle('on', key === '' ? next.length === 0 : next.includes(key))
      })
      const lfEl = document.getElementById('lfWrap')
      if (lfEl && typeof linearFilterBarMarkup === 'function') lfEl.outerHTML = linearFilterBarMarkup()
      resEl.innerHTML = results()
      setupReveals()
    } else {
      render(false)
    }
  }
  if (act === 'cat') {
    filters.type = arg
    saveSessionState()
    const resEl = document.querySelector('#results')
    if (resEl) {
      document.querySelectorAll('.stylePills .pill').forEach((p) => {
        p.classList.toggle('on', p.dataset.do === 'cat:' + arg)
      })
      resEl.innerHTML = results()
      setupReveals()
    } else {
      render(false)
    }
  }
  if (act === 'visit') {
    addTripStop(arg)
  }
  if (act === 'stage') changeStage(item, Number(arg))
  if (act === 'previewMonth') previewMonth(item, Number(arg))
  if (act === 'jump') {
    const target = document.getElementById(arg)
    if (target) {
      if (target.tagName === 'DETAILS') target.open = true
      target.scrollIntoView({ behavior: motionPref.matches ? 'auto' : 'smooth', block: 'start' })
    }
  }
  if (act === 'toggleDays') {
    const folds = [...document.querySelectorAll('#sec-itinerary details.fold')]
    const allOpen = folds.length && folds.every((d) => d.open)
    folds.forEach((d) => {
      d.open = !allOpen
    })
    item.innerHTML = I('SlidersHorizontal') + (allOpen ? 'Expand all days' : 'Collapse all days')
  }
  if (act === 'remove') {
    plan.trip = ''
    saveSessionState()
    render(false)
  }
  if (act === 'clear') {
    filters = { country: '', countries: [], type: '', park: '', duration: '', sort: 'featured', q: '' }
    if (typeof lfOpen !== 'undefined') lfOpen = ''
    saveSessionState()
    render(false)
    showToast('Filters reset: showing all ' + Object.keys(trips).length + ' journeys across Africa')
  }
  if (['prev', 'next'].includes(act)) {
    advanceSlide(act === 'prev' ? -1 : 1, '[data-do=' + act + ']')
  }
  // The trail bar persists across scenes, so focus stays on the chosen stop.
  if (act === 'scene') advanceSlide(0, null, Number(arg))
  if (act === 'pillsNav') {
    const rail = document.querySelector('.countryPills')
    if (rail) {
      const step = Math.max(160, Math.round(rail.clientWidth * 0.65))
      rail.scrollBy({ left: Number(arg) * step, behavior: motionPref.matches ? 'auto' : 'smooth' })
    }
  }
})
let cpResizeObs = null
function setupCountrySlider() {
  cpResizeObs?.disconnect()
  const wrap = document.querySelector('.countryPillsWrap')
  const rail = wrap?.querySelector('.countryPills')
  if (!wrap || !rail) return
  const syncNav = () => {
    wrap.classList.toggle('canPrev', rail.scrollLeft > 2)
    wrap.classList.toggle('canNext', rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 2)
  }
  rail.addEventListener('scroll', syncNav, { passive: true })
  cpResizeObs = new ResizeObserver(syncNav)
  cpResizeObs.observe(rail)
  syncNav()
}
function advanceSlide(delta = 1, focusSelector = null, to = null) {
  if (current !== 'home') return
  const hero = document.querySelector('.hero')
  if (!hero) return
  slide = Number.isInteger(to) && to >= 0 && to < 4 ? to : (slide + (delta < 0 ? 3 : 1)) % 4
  let el = document.createElement('template')
  el.innerHTML = landing()
  hero.replaceWith(el.content.firstElementChild)
  setupFilm()
  if (focusSelector) document.querySelector(focusSelector)?.focus({ preventScroll: true })
}
function sync(form) {
  const obj = new FormData(form)
  if (form.id === 'filters') {
    filters = { ...filters, ...Object.fromEntries(obj) }
    saveSessionState()
    document.querySelector('#results').innerHTML = results()
    setupReveals()
  }
  if (['planner', 'contact', 'quoteForm'].includes(form.id)) {
    let { places: _p, ...rest } = Object.fromEntries(obj)
    Object.assign(plan, rest)
    if (form.id === 'quoteForm' || form.id === 'planner') {
      if (current === 'plan' && form.querySelector('input[name="places"]')) {
        plan.places = obj.getAll('places')
      }
      saveSessionState()
      const sumEl = document.getElementById('qSummaryBody')
      if (sumEl) sumEl.innerHTML = summary()
      return
    }
    saveSessionState()
    const aside = document.querySelector('.planning aside')
    if (aside) aside.innerHTML = '<h3>Your safari</h3>' + summary()
  }
}
document.addEventListener('input', (e) => {
  if (e.target.form) sync(e.target.form)
})
document.addEventListener('change', (e) => {
  if (e.target.form && e.target.form.id === 'filters') sync(e.target.form)
  if (e.target.name?.startsWith('pair')) {
    pair[+e.target.name.slice(-1)] = e.target.value
    saveSessionState()
    render(false)
  }
})
document.addEventListener('submit', (e) => {
  e.preventDefault()
  let form = e.target
  sync(form)
  if (form.id === 'newsletter') submitLocal('newsletter', form)
  if (['finder', 'quickSearch'].includes(form.id)) handleFinder()
  if (form.id === 'quoteForm') move('summary')
  if (form.id === 'planner') advancePlanner(form)
  if (form.id === 'contact') submitLocal('contact', form)
})
if (typeof loadSessionState === 'function') loadSessionState()
render()

// Linear icon expandable filter bar handlers (/safaris & /destinations)
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-lf]')
  if (!btn) return
  e.preventDefault()
  const raw = btn.dataset.lf
  const sep = raw.indexOf(':')
  const act = sep >= 0 ? raw.slice(0, sep) : raw
  const arg = sep >= 0 ? raw.slice(sep + 1) : ''

  if (act === 'toggle') {
    if (arg === 'search' && lfOpen === 'search' && !filters.q) lfOpen = ''
    else if (arg === 'search') lfOpen = 'search'
    else lfOpen = lfOpen === arg ? '' : arg
    const lfEl = document.getElementById('lfWrap')
    if (lfEl) lfEl.outerHTML = linearFilterBarMarkup()
    if (lfOpen === 'search') document.getElementById('lfSearchInput')?.focus()
    return
  }
  if (act === 'clearQ') {
    filters.q = ''
    saveSessionState()
    const lfEl = document.getElementById('lfWrap')
    if (lfEl) lfEl.outerHTML = linearFilterBarMarkup()
    const resEl = document.getElementById('results')
    if (resEl) {
      resEl.innerHTML = results()
      setupReveals()
    }
    document.getElementById('lfSearchInput')?.focus()
    return
  }
  if (act === 'park' || act === 'style' || act === 'duration' || act === 'sort') {
    if (act === 'park') filters.park = arg
    if (act === 'style') filters.type = arg
    if (act === 'duration') filters.duration = arg
    if (act === 'sort') filters.sort = arg
    lfOpen = ''
    saveSessionState()
    const lfEl = document.getElementById('lfWrap')
    if (lfEl) lfEl.outerHTML = linearFilterBarMarkup()
    const resEl = document.getElementById('results')
    if (resEl) {
      resEl.innerHTML = results()
      setupReveals()
    }
    return
  }
  if (act === 'destSearch') {
    destFilter.searchOpen = !destFilter.searchOpen
    const wrap = document.getElementById('destFilterWrap')
    if (wrap) wrap.outerHTML = destFilterBarMarkup()
    if (destFilter.searchOpen) document.getElementById('destSearchInput')?.focus()
    return
  }
  if (act === 'destClearQ') {
    destFilter.q = ''
    const wrap = document.getElementById('destFilterWrap')
    if (wrap) wrap.outerHTML = destFilterBarMarkup()
    const res = document.getElementById('destResults')
    if (res) {
      res.innerHTML = destFilteredGrid()
      setupReveals()
    }
    document.getElementById('destSearchInput')?.focus()
    return
  }
  if (act === 'destCountry') {
    destFilter.country = arg
    const wrap = document.getElementById('destFilterWrap')
    if (wrap) wrap.outerHTML = destFilterBarMarkup()
    const res = document.getElementById('destResults')
    if (res) {
      res.innerHTML = destFilteredGrid()
      setupReveals()
    }
    return
  }
  if (act === 'destReset') {
    destFilter = { country: '', q: '', searchOpen: false }
    const wrap = document.getElementById('destFilterWrap')
    if (wrap) wrap.outerHTML = destFilterBarMarkup()
    const res = document.getElementById('destResults')
    if (res) {
      res.innerHTML = destFilteredGrid()
      setupReveals()
    }
    return
  }
})

document.addEventListener('input', (e) => {
  if (e.target.id === 'lfSearchInput') {
    filters.q = e.target.value
    saveSessionState()
    e.target.closest('.lfSearchBox')?.classList.toggle('hasQ', Boolean(e.target.value))
    const resEl = document.getElementById('results')
    if (resEl) {
      resEl.innerHTML = results()
      setupReveals()
    }
  }
  if (e.target.id === 'destSearchInput') {
    destFilter.q = e.target.value
    e.target.closest('.lfSearchBox')?.classList.toggle('hasQ', Boolean(e.target.value))
    const res = document.getElementById('destResults')
    if (res) {
      res.innerHTML = destFilteredGrid()
      setupReveals()
    }
  }
})
