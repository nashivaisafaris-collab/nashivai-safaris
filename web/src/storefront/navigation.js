let destination = 'tanzania'
function quickPicker() {
  const whenVal = fpWhenText(true)
  const whoVal = fpTravellersText(false)
  const whereVal = fpCountriesText(true)
  const cells = [
    ['Where', whereVal],
    ['When', whenVal],
    ['Who', whoVal],
  ]
  return button(
    'quick',
    map(cells, ([label, value]) => '<span><small>' + label + '</small>' + esc(value) + '</span>') +
      '<i>' +
      I('ArrowRight') +
      '</i>',
    'quick',
    'Change destination, dates or travellers',
  )
}
function contactStrip() {
  return '<div class="contactStrip">' +
    '<span>Tailor-made safaris from our team</span>' +
    '<a href="mailto:' + esc(site.email) + '">' + I('Mail') + '<span>' + esc(site.email) + '</span></a>' +
    '<a href="' + telHref(site.phone) + '">' + I('Phone') + esc(site.phone) + '</a></div>'
}
function header() {
  const links = entries(
    menus,
    (k, v) =>
      '<details><summary>' +
      k +
      I('ChevronDown') +
      '</summary><div>' +
      entries(v, (id, label) => countries[id]
        ? go(id, flag(countries[id][1]) + esc(label) + '<small>' + countryPlaces[id].length + ' places</small>', 'countryOption')
        : go(id, label)) +
      '</div></details>',
  )
  return (
    '<header class="' +
    (scrollY > 40 ? 'snapped' : '') +
    '">' + contactStrip() + '<div class="navLeft">' +
    button('menu', I('Menu') + '<span>Menu</span>', 'navMenu', 'Open menu') +
    button('lookup', I('Search'), 'navSearch', 'Search safaris and destinations') +
    '<nav>' +
    links +
    '</nav></div>' +
    logo +
    '<div class="row">' +
    go('map', '<span>Safari map</span>' + icons.AfricaMap, 'mapLink' + (current === 'map' ? ' on' : '')) +
    langBtn() +
    go(
      'saved',
      I('Heart') + '<span class="sr">Saved trips</span>' + (saved.size ? '<sup>' + saved.size + '</sup>' : ''),
      'saved',
    ) +
    quickPicker() +
    button('book', '<span>Start here</span><strong>Start</strong>' + I('ArrowUpRight'), 'btn book') +
    '</div></header>'
  )
}

let navSnapped = null
function updateSnap(force = false) {
  const bar = document.querySelector('header')
  if (!bar) return
  const next = scrollY > 40 ? true : scrollY <= 2 ? false : navSnapped
  if (next === null) {
    navSnapped = bar.classList.contains('snapped')
    return
  }
  if (!force && next === navSnapped) return
  navSnapped = next
  bar.classList.toggle('snapped', next)
}
addEventListener('scroll', () => updateSnap(false), { passive: true })
function openPanel(heading, body, panelClass) {
  dialog.classList.remove('langDialog', 'startDialog', 'finderDialog')
  if (panelClass) dialog.classList.add(panelClass)
  dialog.innerHTML =
    '<div class="split"><h3 id="panelTitle">' + heading + '</h3>' + button('close', I('X'), 'close', 'Close') + '</div>' + body
  dialog.setAttribute('aria-labelledby', 'panelTitle')
  dialog.addEventListener('close', () => dialog.removeAttribute('aria-labelledby'), { once: true })
  dialog.showModal()
  if (typeof setupDropdowns === 'function') setupDropdowns(dialog)
}
function startWildlife() {
  return `<div class="startWildlife" aria-hidden="true">
    <svg viewBox="0 0 200 92" class="startPlains">
      <circle cx="132" cy="50" r="40" fill="#f9dda3"/>
      <path d="M0 83Q36 58 81 67T150 65Q185 55 200 58V92H0" fill="#e2e5c9"/>
      <path d="M0 83Q57 67 116 81T200 72V92H0" fill="#b4bf8a"/>
      <path d="M32 81Q37 53 27 47L13 42 26 44 21 38 36 50 45 39 42 47 60 40 41 51Q35 57 39 81" fill="#735133"/>
      <path d="M1 41Q4 35 12 35Q13 31 23 31Q28 25 40 29Q49 26 56 32Q65 31 69 37L75 40Q62 45 47 42L37 45 26 42Q10 45 1 41" fill="#727c49"/>
      <path d="M75 24q5-1 9 4 2-6 9-7m-37-6q5 0 7 4 2-5 7-6" fill="none" stroke="#936134" stroke-linecap="round" stroke-width="1.7"/>
    </svg>
    ${map(['elephant','lion','giraffe'], animal =>
      `<svg class="startAnimal ${animal}" viewBox="0 0 48 40"><use href="/assets/trail-wildlife.svg#${animal}"/></svg>`)}
  </div>`
}

function bookingOptions() {
  const quickLinks = [
    ['safaris', 'Browse safaris', 'Compass'],
    ['contact', 'Write to us', 'Mail'],
    ['entry', 'Entry & visas', 'Plane'],
    ['booking', 'Booking policy', 'BookOpen'],
  ]
  openPanel('Start here', `
    <div class="startIntro">
      <p>Plan your trip or talk to our team.</p>
      ${startWildlife()}
    </div>
    ${go('plan', `<span><b>Plan your safari</b><small>Custom itinerary. No payment now.</small></span>
      <span class="startArrow">${I('ArrowRight')}</span>`, 'startHero')}
    <div class="startContact">
      <a class="startTile" href="${telHref(site.phone)}">
        ${I('Phone')}<span><b>Call our team</b><small>${esc(site.phone)}</small></span>
      </a>
      <a class="startTile" target="_blank" rel="noopener" href="https://wa.me/${encodeURIComponent(site.whatsapp)}">
        <img src="/assets/icons/social-whatsapp.svg?v=1" alt="" width="22" height="22">
        <span><b>WhatsApp</b><small>Chat directly</small></span>${I('ArrowUpRight')}
      </a>
    </div>
    <div class="startLinks">${map(quickLinks, ([key, label, icon]) =>
      go(key, I(icon) + '<span>' + esc(label) + '</span>' + I('ChevronRight'), 'startLink'))}</div>
  `, 'startDialog')
}
function searchPanel() {
  openPanel(
    'Find a trip or guide',
    '<input id="lookup" type="search" aria-label="Search trips, countries and guides" placeholder="Try Kenya, migration, gorillas or Okavango"><div id="matches"></div>',
  )
  const lookup = document.getElementById('lookup')
  const catalog = {
    ...countryNames,
    ...names(places),
    ...names(experiences),
    ...names(guides),
    ...Object.fromEntries(Object.values(trips).map((t) => [t.id, t.title])),
    contact: 'Contact the team',
    plan: 'Plan your safari',
    booking: 'Booking & cancellation',
  }
  lookup.oninput = () => {
    const q = lookup.value.trim().toLowerCase()
    const items = Object.entries(catalog).filter(([id, s]) => (id + ' ' + s).toLowerCase().includes(q))
    document.getElementById('matches').innerHTML =
      map(items, ([k, v]) => rowLink(k, esc(v))) || '<p>No results. Try a park or travel style.</p>'
  }
  lookup.oninput()
  lookup.focus()
}
function quickPanel() {
  resetFinder()
  dialog.classList.remove('langDialog', 'startDialog')
  dialog.classList.add('finderDialog')
  dialog.innerHTML = finderModalContent()
  const trigger = document.querySelector('header .quick')
  dialog.addEventListener('close', () => {
    if (!trigger?.isConnected) return
    resetFinder()
    fpRefreshUI()
  }, { once: true })
  dialog.showModal()
}
function handleFinder() {
  fpSyncPlanLabels()
  const selected = fpSelectedCountries()
  const allCount = Object.keys(countries).length
  filters = {
    country: selected.length === 1 ? selected[0] : '',
    countries: selected.length >= allCount ? [] : [...selected],
    type: '',
    park: '',
    duration: '',
    sort: 'featured',
    q: '',
  }
  const count = fpSelectedTripsCount(selected)
  const labelText = fpCountriesListLabel(selected)
  const whenPart = finderSelection.dateMode !== 'flexible' ? ' · ' + fpWhenText(false) : ''
  const whoPart = ' · ' + fpTravellersText(false)
  saveSessionState()
  move('safaris')
  if (typeof showToast === 'function') {
    showToast(
      'Showing ' +
        count +
        ' ' +
        labelText +
        (count === 1 ? ' trip' : ' trips') +
        whenPart +
        whoPart,
      'ok',
    )
  }
}
function credits() {
  const films = [
    ['SwissHumanity Stories', 'jeep-on-dirt-road-during-safari-trip-11236995'],
    ['lifeofhicham Globetrotter Culture', 'elephants-on-field-11434040'],
    ['In Old News LLC', 'wildlife-photography-at-nairobi-national-park-15896377'],
    ['Magda Ehlers', 'elephant-crossing-road-in-african-safari-37412829'],
    ['Grisha Grishkoff', 'people-going-on-a-tour-4938473'],
    ['Taryn Elliott', 'giraffe-in-the-wild-5214219'],
    ['Micha\u0142 Witek (Zanzibar coastline)', 'aerial-view-of-zanzibar-s-pristine-coastline-30045513'],
    ['Rudi De Ceuster (Zanzibar beach)', 'a-woman-walking-along-the-beach-13132357'],
    ['Taryn Elliott (Resort jetty)', 'video-of-a-jetty-on-beach-resort-6073578'],
    ['Taryn Elliott (Turquoise shore)', 'low-angle-shot-of-a-woman-walking-in-the-shore-6051510'],
    ['Ros NL (Zanzibar sandbar)', 'aerial-view-of-boat-on-white-sand-at-low-tide-in-zanzibar-34514411'],
    ['Qarim Zam (Zanzibar dhow sunset)', 'serene-zanzibar-sunset-with-traditional-dhow-29822750'],
  ]
  openPanel(
    'Photography, films and maps',
    '<p>Opening and Zanzibar films with footage from ' +
      ext('https://www.pexels.com/', 'Pexels') +
      ' and icons from ' +
      ext('https://icons8.com/', 'Icons8') +
      '.</p><div class="credits">' +
      map(films, ([name, slug]) => ext('https://www.pexels.com/video/' + slug + '/', name)) +
      '</div><h3>Illustrative photographs</h3><p>Stay photographs show a style or setting. Confirm the specific room or camp with the team.</p><div class="credits">' +
      ext('https://www.pexels.com/photo/camping-adventure-at-mount-kilimanjaro-base-camp-31168813/', 'Kilimanjaro camp') +
      ext('https://www.pexels.com/photo/luxury-beach-resort-in-jambiani-tanzania-30165023/', 'Zanzibar resort') +
      ext('https://www.pexels.com/photo/wet-african-bush-elephant-on-the-savannah-25942405/', 'Elephant on safari') +
      '</div><h3>Safari and itinerary photography</h3><div class="credits">' +
      map(Object.values(safariPhotos), ([slug, caption]) => ext('https://www.pexels.com/photo/' + slug + '/', esc(caption))) +
      '</div><h3>Experiences and stays</h3><p>Photographs from the Nashivai library and these Pexels collections.</p><div class="credits">' +
      map(Object.values(experiencePhotos), ([slug, caption]) => ext('https://www.pexels.com/photo/' + slug + '/', esc(caption))) +
      '</div><h3>Travel guide photography</h3><div class="credits">' +
      map(Object.values(guidePhotos), ([slug, caption]) => ext('https://www.pexels.com/photo/' + slug + '/', esc(caption))) +
      '</div><h3>Destination photography</h3><p>Illustrative photographs resized and converted to WebP. Each Commons image retains its linked licence.</p><div class="credits">' +
      map(Object.values(archive.credits), ({caption,url,credit,license,licenseURL}) =>
        '<div>' + ext(url, esc(caption) + ' &middot; ' + esc(credit)) + (license ? ext(licenseURL, license) : '') + '</div>') +
      '</div><h3>Map data</h3><div class="credits">' +
      ext('https://www.naturalearthdata.com/', 'Natural Earth') +
      ext('https://github.com/tilezen/joerd/blob/master/docs/attribution.md', 'Terrain Tiles and source credits') +
      '</div>',
  )
}
