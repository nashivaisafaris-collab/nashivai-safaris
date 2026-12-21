// Safari map page (/map): every place with a map point, grouped by country.
const smCountryCodes = { tanzania: 'TZA', kenya: 'KEN', rwanda: 'RWA', uganda: 'UGA', botswana: 'BWA', 'south-africa': 'ZAF' }
const smX = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>'
icons.AfricaMap = '<img class="i8 smNavIcon" src="/assets/icons/africa-map.webp?v=3" alt="" width="20" height="20" aria-hidden="true">'
icons.MapLine = icons.AfricaMap
{
  // Insert the map after Destinations in the mobile menu and page directory.
  const nav = Object.entries(mobileNav).filter(([k]) => k !== 'map')
  nav.splice(nav.findIndex(([k]) => k === 'destinations') + 1, 0, ['map', 'Safari map'])
  for (const k of Object.keys(mobileNav)) delete mobileNav[k]
  Object.assign(mobileNav, Object.fromEntries(nav))
  const { africa, destinations, ...rest } = menus.Destinations
  menus.Destinations = { africa, destinations, map: 'Safari map', ...rest }
}
let smData = null, smLoading = null, smPending = '', smFilter = { country: '', q: '' }
const smBtn = (act, html, label) =>
  '<button type="button" class="smCtl" data-sm="' + act + '" aria-label="' + label + '" title="' + label + '">' + html + '</button>'

function smPlaces() {
  return placeEntries
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng) && countries[p.country])
    .map((p) => ({ ...p, routes: p.linkedTrips.filter((code) => trips[code]).length }))
}
function smMatches(p) {
  const q = smFilter.q.trim().toLowerCase()
  return (!smFilter.country || p.country === smFilter.country) &&
    (!q || (p.name + ' ' + p.region + ' ' + countryNames[p.country]).toLowerCase().includes(q))
}
function smLoad() {
  if (smData) return Promise.resolve(smData)
  smLoading ||= fetch('/assets/africa-map.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(Error('HTTP ' + r.status))))
    .then((data) => (smData = data))
    .catch((error) => { smLoading = null; throw error })
  return smLoading
}
function smChips(list) {
  const chip = (id, label, count) =>
    '<button type="button" class="smChip' + (smFilter.country === id ? ' on' : '') + '" data-sm="country:' + id +
    '" aria-pressed="' + (smFilter.country === id) + '">' + label + '<small>' + count + '</small></button>'
  return chip('', 'All', list.length) + entries(countries, (id, [name, cc]) =>
    chip(id, flag(cc) + esc(name), list.filter((p) => p.country === id).length))
}
function smListMarkup(list, selected = '') {
  const shown = list.filter(smMatches)
  if (!shown.length) return '<div class="smEmpty"><p>No places match that filter.</p><button type="button" class="smReset" data-sm="resetFilter">Show all places</button></div>'
  return entries(countries, (id, [name, cc]) => {
    const rows = shown.filter((p) => p.country === id)
    if (!rows.length) return ''
    return '<div class="smSection"><h3 class="smGroup">' + flag(cc) + '<span>' + esc(name) + '</span><small>' + rows.length + '</small></h3>' +
      map(rows, (p) => '<button type="button" class="smItem' + (p.id === selected ? ' on' : '') +
        '" data-sm="pick:' + p.id + '"><img class="smThumb" src="/assets/' + photoFiles(p.pic)[0] + '.webp" alt="" width="40" height="40" loading="lazy">' +
        '<span class="smItemText"><b>' + esc(p.name) + '</b><small>' + esc(p.region) + '</small></span>' +
        '<span class="smBadge">' + (p.routes ? p.routes + (p.routes === 1 ? ' trip' : ' trips') : 'Custom') + '</span></button>') + '</div>'
  })
}
function smCardMarkup(p) {
  const n = p.routes
  return '<button type="button" class="smClose" data-sm="close" aria-label="Close">' + smX + '</button>' +
    '<figure>' + photo(p.pic) + '</figure><div class="smCardBody"><small class="smWhere">' +
    flag(countries[p.country][1]) + esc(countryNames[p.country]) + ' · ' + esc(p.region) + '</small>' +
    '<h2>' + esc(p.name) + '</h2><p>' + esc(p.summary) + '</p>' +
    '<small class="smMeta">' + (n ? n + (n === 1 ? ' itinerary visits' : ' itineraries visit') + ' here' : 'Ask about adding this as a custom stop') + '</small>' +
    '<div class="smActions">' + go(p.id, '<span>Explore<span> destination</span></span>' + I('ArrowRight'), 'btn') +
    button('visit:' + p.id, 'Add to my trip', 'smAdd') + '</div></div>'
}
function safariMapPage() {
  smFilter = { country: '', q: '' }
  const list = smPlaces()
  return '<section class="smShell" aria-label="Safari map"><aside class="smPanel"><div class="smHead"><div class="smIntro">' +
    '<h1><span>Explore Africa</span><span class="smMobileTitle">Safari map</span></h1></div>' +
    '<div class="smSearch' + (smFilter.q ? ' hasQ' : '') + '">' + I('Search') + '<input id="smSearch" type="search" value="' + esc(smFilter.q) +
    '" placeholder="Search places" aria-label="Search places on the map" autocomplete="off" enterkeyhint="search">' +
    '<button type="button" class="smSearchClear" data-sm="clearSearch" aria-label="Clear search">' + smX + '</button></div>' +
    '<button type="button" class="smSwitch" data-sm="switch" aria-controls="smList" aria-expanded="false" aria-label="Show list" title="Show list">' +
    '<span>' + I('Menu') + '</span><span>' + I('Map') + '</span></button>' +
    '<div class="smChipsWrap"><button type="button" class="smChipsNav smChipsPrev" data-sm="chips:-1" aria-label="Scroll countries left">' +
    I('ChevronLeft') + '</button><div class="smChips" role="toolbar" aria-label="Filter by country">' + smChips(list) +
    '</div><button type="button" class="smChipsNav smChipsNext" data-sm="chips:1" aria-label="Scroll countries right">' +
    I('ChevronRight') + '</button></div></div>' +
    '<div class="smList" id="smList">' + smListMarkup(list) + '</div></aside>' +
    '<div class="smStage" id="smStage" tabindex="0" aria-label="Map of Africa. Use the plus and minus keys to zoom and the arrow keys to move.">' +
    '<div class="smCanvas"><svg class="smSvg" aria-hidden="true"></svg><div class="smLabels" aria-hidden="true"></div><div class="smMarkers"></div></div>' +
    '<div class="smControls">' + smBtn('zoom:1', I('Plus'), 'Zoom in') + smBtn('zoom:-1', I('Minus'), 'Zoom out') +
    smBtn('home', I('RotateCcw'), 'Show all of Africa') + '</div>' +
    '<article class="smCard" id="smCard" hidden></article><p class="smStatus" role="status">Loading map…</p>' +
    '<small class="smCredit">Map: Natural Earth · Points are approximate</small></div></section>'
}
// Links elsewhere on the site can open the map on a place: <a href="/map?place=id" data-map-place="id">.
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-map-place]')
  if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return
  e.preventDefault()
  e.stopImmediatePropagation()
  smPending = link.dataset.mapPlace
  move('map')
}, true)
const mapPlaceLink = (id) =>
  '<a class="mapPlaceLink" href="/map?place=' + encodeURIComponent(id) + '" data-map-place="' + esc(id) + '">' +
  icons.MapLine + 'View on the map</a>'
const mapTeaser = () => {
  const n = smPlaces().length
  return '<div class="wrap mapTeaser">' + go('map', '<span class="mapTeaserIcon">' + icons.MapLine + '</span><span><b>Explore all ' + n +
    ' places on the safari map</b><small>Zoom from the Serengeti to the Cape, then open any guide.</small></span>' + I('ArrowRight'), 'mapTeaserLink') + '</div>'
}

// Build the geographic layers once. Reposition the existing elements on zoom and pan.
function smCreateRenderer(stage, items, d) {
  const svg = stage.querySelector('.smSvg'), labelLayer = stage.querySelector('.smLabels')
  const markerLayer = stage.querySelector('.smMarkers'), card = document.getElementById('smCard')
  const clusters = []
  const proj = smProjection(d.projection)
  for (const p of items) p.xy = proj(p.lat, p.lng)
  const op = new Set(Object.values(smCountryCodes))
  svg.innerHTML = '<defs><radialGradient id="smGlobe" cx="40%" cy="36%" r="78%"><stop offset="0" stop-color="#f3f6f2"/>' +
    '<stop offset="1" stop-color="#d7e1da"/></radialGradient></defs><circle class="smOcean" r="' + d.projection.R + '" fill="url(#smGlobe)"/>' +
    '<g class="smLand">' + map(d.countries, (c) => '<path d="' + c.d + '" class="' +
      (op.has(c.code) ? 'smOperating' : c.africa ? 'smAfrica' : 'smOther') + '" data-code="' + c.code + '"/>') +
    '</g><g class="smLakes">' + map(d.lakes, (l) => '<path d="' + l + '"/>') + '</g>'
  const countryLabels = d.countries.filter((c) => c.africa).map((c) => ({
    ...c, op: op.has(c.code), el: Object.assign(document.createElement('span'), {
      className: 'smCountry' + (op.has(c.code) ? ' op' : ''), textContent: c.name }),
  })).sort((a, b) => b.op - a.op || a.rank - b.rank)
  const oceanLabels = d.oceans.map(([name, xy]) => ({ xy, el: Object.assign(document.createElement('span'), { className: 'smSea', textContent: name }) }))
  labelLayer.replaceChildren(...oceanLabels.map((l) => l.el), ...countryLabels.map((l) => l.el))
  markerLayer.innerHTML = map(items, (p) => '<button type="button" class="smPin" data-sm="pick:' + p.id + '" aria-label="' +
    esc(p.name + ', ' + countryNames[p.country]) + '"><i></i><span>' + esc(p.name) + '</span></button>')
  const pins = new Map([...markerLayer.querySelectorAll('.smPin')].map((el, i) => [items[i].id, el]))

  return function renderMap(st, mobile, controlsBox) {
    const toScreen = ([x, y]) => [(x - st.cx) * st.k + st.W / 2, (y - st.cy) * st.k + st.H / 2]
    const { W, H, cx, cy, k } = st
    svg.setAttribute('viewBox', [cx - W / 2 / k, cy - H / 2 / k, W / k, H / k].join(' '))
    const placed = [controlsBox]
    if (mobile && card.hidden) placed.push([0, H - 28, W, 28])
    if (!card.hidden) placed.push([card.offsetLeft, card.offsetTop, card.offsetWidth, card.offsetHeight])
    const shown = items.filter(smMatches).map((p) => {
      const [x, y] = toScreen(p.xy)
      return { p, x, y, weight: p.id === st.selected ? 1e6 : p.routes }
    })
    const selected = shown.find((g) => g.p.id === st.selected)
    st.groups = smCluster(shown.filter((g) => g !== selected), mobile ? 42 : 30, mobile ? 43 : 0)
    if (selected) st.groups.unshift([selected])
    const visible = new Set()
    let used = 0
    const zoomed = k >= st.k0 * 2.2
    for (const group of st.groups) {
      if (group.length === 1) {
        const { p, x, y } = group[0], el = pins.get(p.id)
        visible.add(p.id)
        el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'
        placed.push([x - 8, y - 8, 16, 16])
        continue
      }
      const [x, y] = smCentre(group)
      let el = clusters[used]
      if (!el) {
        el = Object.assign(document.createElement('button'), { type: 'button', className: 'smCluster' })
        markerLayer.append(el)
        clusters.push(el)
      }
      el.dataset.sm = 'cluster:' + used
      el.hidden = false
      el.textContent = group.length
      el.style.setProperty('--s', Math.min(42, (mobile ? 32 : 26) + group.length * 1.2) + 'px')
      el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'
      el.setAttribute('aria-label', group.length + ' places: ' + group.map((g) => g.p.name).join(', ') + '. Zoom in')
      placed.push([x - 21, y - 21, 42, 42])
      used++
    }
    clusters.slice(used).forEach((el) => (el.hidden = true))
    for (const [id, el] of pins) {
      el.classList.toggle('off', !visible.has(id))
      el.classList.toggle('on', id === st.selected)
    }
    // Place-name labels where there is room, the selected place first.
    const singles = st.groups.filter((g) => g.length === 1).map((g) => g[0]).sort((a, b) => b.weight - a.weight)
    for (const { p, x, y } of singles) {
      const el = pins.get(p.id), w = p.name.length * 7.3 + 23
      let side = ''
      if ((zoomed || p.id === st.selected) && x >= 0 && x <= W && y >= 13 && y <= H - 13) {
        const gap = mobile ? 15 : 10
        if (x + gap + w < W && smPlaceBox(placed, [x + gap, y - 11, w, 22])) side = 'right'
        else if (x - gap - w > 0 && smPlaceBox(placed, [x - gap - w, y - 11, w, 22])) side = 'left'
      }
      el.classList.toggle('lbl', Boolean(side))
      el.classList.toggle('left', side === 'left')
    }
    const level = 3.2 + Math.log2(k / st.k0) * 1.6
    const labelBoxes = []
    for (const o of oceanLabels) {
      const [x, y] = toScreen(o.xy), w = o.el.textContent.length * 10
      o.el.hidden = x - w / 2 < 8 || x + w / 2 > W - 8 || y < 20 || y > H - 20 || k > st.k0 * 4
      if (!o.el.hidden) labelBoxes.push([x - w / 2, y - 9, w, 18])
      o.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%)'
    }
    for (const c of countryLabels) {
      const [x0, y0] = toScreen(c.label), w = c.name.length * (c.op ? 9.2 : 6.6) + 8
      const x = x0
      let ok = false, y = y0
      if ((c.op || c.rank <= level) && x0 > 0 && x0 < W && y0 > 0 && y0 < H) {
        // Operating countries may shift slightly to clear nearby points; otherwise hide until zoomed in.
        for (const dy of c.op ? [0, 20, -20] : [0]) {
          const box = [x0 - w / 2, y0 + dy - 9, w, 18]
          if (box[0] < 0 || box[0] + w > W || box[1] < 2 || box[1] + 20 > H) continue
          if (!smOverlaps(placed, box) && smPlaceBox(labelBoxes, box)) { ok = true; y = y0 + dy; break }
        }
      }
      c.el.hidden = !ok
      if (ok) c.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%)'
    }
    const sel = items.find((p) => p.id === st.selected)
    svg.querySelectorAll('.smOperating').forEach((path) =>
      path.classList.toggle('on', Boolean((sel && smCountryCodes[sel.country] === path.dataset.code) ||
        (smFilter.country && smCountryCodes[smFilter.country] === path.dataset.code))))
  }
}

function smHighlightList(listEl, selected) {
  listEl.querySelectorAll('.smItem').forEach((b) => {
    const on = b.dataset.sm === 'pick:' + selected
    b.classList.toggle('on', on)
    if (on && listEl.scrollHeight > listEl.clientHeight) {
      const top = b.getBoundingClientRect().top - listEl.getBoundingClientRect().top + listEl.scrollTop
      if (top < listEl.scrollTop + 36 || top + b.offsetHeight > listEl.scrollTop + listEl.clientHeight - 20) listEl.scrollTop = top - 80
    }
  })
}

function smRefreshPanel(shell, items, mobile) {
  const search = shell.querySelector('#smSearch'), listEl = shell.querySelector('#smList')
  listEl.innerHTML = smListMarkup(items)
  const rail = shell.querySelector('.smChips')
  for (const chip of rail.children) {
    const active = chip.dataset.sm === 'country:' + smFilter.country
    chip.classList.toggle('on', active)
    chip.setAttribute('aria-pressed', String(active))
    if (active && !smFilter.country) rail.scrollLeft = 0
    else if (active && mobile) rail.scrollLeft = chip.offsetLeft - (rail.clientWidth - chip.offsetWidth) / 2
  }
  const countEl = document.getElementById('smCount')
  const n = items.filter(smMatches).length
  if (countEl) countEl.textContent = n + (n === 1 ? ' place' : ' places')
  if (search.value !== smFilter.q) search.value = smFilter.q
  shell.querySelector('.smSearch').classList.toggle('hasQ', Boolean(smFilter.q))
}
