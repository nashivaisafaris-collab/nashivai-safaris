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
  if (typeof resetMenuDialogState === 'function') resetMenuDialogState(dialog)
  dialog.classList.remove('langDialog', 'startDialog', 'finderDialog', 'menuDialog', 'searchDialog')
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
  if (typeof openSearchModal === 'function') {
    openSearchModal(false)
    return
  }
  openPanel(
    'Find a trip or guide',
    '<input id="lookup" type="search" aria-label="Search trips, countries and guides" placeholder="Try Kenya, migration, gorillas or Okavango"><div id="matches"></div>',
  )
}
function quickPanel() {
  resetFinder()
  if (typeof resetMenuDialogState === 'function') resetMenuDialogState(dialog)
  dialog.classList.remove('langDialog', 'startDialog', 'menuDialog', 'searchDialog')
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
