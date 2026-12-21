// Durations are approximate one-way transfers, not total driving time on a game drive.
const driveTimes = {
  'arusha tarangire': '2–3 hr', 'arusha manyara': '2 hr', 'arusha crater': '3 hr',
  'manyara tarangire': '1½–2½ hr', 'manyara crater': '1½–2½ hr', 'tarangire crater': '3–4 hr',
  'crater serengeti': '3–4½ hr', 'nairobi amboseli': '4–5 hr', 'mara nairobi': '5–6 hr',
  'kigali volcanoes': '3 hr', 'ishasha bwindi': '2–3 hr', 'moshi materuni': '30 min', 'arusha maasai': '45 min',
}

function transferNote(t, index, from, to) {
  if (t.journey?.[index + 1]?.transfer) return t.journey[index + 1].transfer
  const trek = t.dayMeta?.[index]?.trek
  if (trek) return 'Trek · ' + trek
  if (!from || from === to) return ''
  if (t.id === 'T03' && index === 4) return 'Via Lake Manyara'
  if (t.id === 'T03' && index === 0) return 'Drive · about 6–7 hr'
  if (t.id === 'T08' && index === 0) return 'Pickup in Moshi or Arusha'
  if (t.id === 'T17' && !index) return 'Flight · about 1 hr'
  const [heading, body] = t.route[index]
  if (/\b(fly|flight|airstrip)\b/i.test(heading + ' ' + body.join(' '))) return ''
  const drive = driveTimes[from + ' ' + to] || driveTimes[to + ' ' + from]
  return drive ? 'Drive · about ' + drive : ''
}

function overnight(t, index) {
  const night = index + 1
  if (night >= t.days) return null
  const custom = t.journey?.[night]
  if (custom?.stay) return { name: custom.stay, style: custom.style, image: custom.pic || t.pic }
  const row = t.lodging?.find((item) => {
    if (!Array.isArray(item)) return false
    const range = item[0].match(/(\d+)(?:\s*[-–]\s*(\d+))?/)
    return range && night >= +range[1] && night <= +(range[2] || range[1])
  })
  const listed = (row?.[1] || '').replace(/^\+\d+ Photos /, '')
  const daily = t.dayMeta?.[index]?.stay || ''
  const name = (daily || listed).split(':')[0]
  const mountain = /T(2[89]|3[0-6])/.test(t.id) && /camp|hut|tent/i.test(name)
  const core = (text) => text.toLowerCase().split(/[,:(]/)[0].trim()
  const mismatch = listed && daily && !mountain && !core(daily).startsWith(core(listed))
  // Withhold conflicting stays until confirmed in Studio.
  if (!name || mismatch || (t.id === 'T27' && night >= 2) || t.id === 'T18') {
    return { name: 'Confirm this night with the team', pending: true }
  }
  const description = name + ' ' + (row?.[2] || '')
  const hut = /hut/i.test(name)
  const beach = /zanzibar|pemba|beach|kendwa|nungwi|matemwe|zuri/i.test(description)
  const tent = /camp|canvas|tent/i.test(description)
  const style = mountain ? (hut ? 'Mountain hut' : 'Mountain camp')
    : t.type === 'Budget' ? 'Budget camping'
    : beach ? (/villa/i.test(name) ? 'Private villa' : 'Island stay')
    : tent ? 'Safari camp'
    : /hotel|guesthouse/i.test(description) ? 'Hotel or guesthouse' : 'Lodge'
  const image = mountain ? (hut ? 136 : 'kilimanjaro-camp')
    : t.type === 'Budget' ? 267 : beach ? 'island-hotel'
    : tent ? 278 : /hotel|guesthouse|stone town/i.test(description) ? t.pic : 274
  return { name, style: custom?.style || style, image: custom?.pic || image }
}

function stayPreview(t, index) {
  const stay = overnight(t, index)
  if (!stay) return ''
  const link = button('jump:sec-stays', 'Compare stays ' + I('ArrowRight'), 'link')
  return `<div class="nightStay">
    ${stay.image ? photo(stay.image) : ''}
    <div><small>Night ${index + 1}${stay.style ? ' · ' + stay.style : ''}</small>
    <strong>${esc(stay.name)}</strong>
    <small>${stay.pending ? 'The itinerary and accommodation details need checking.' : 'Illustrative photo · subject to availability'}</small>
    ${t.lodging?.length || t.stayTable?.rows?.length ? link : ''}</div></div>`
}

function mapPoint(area, key) {
  const [lat, lon, label] = routePoints[key]
  const [west, east, center] = reliefBounds[area]
  const project = (v) => Math.asinh(Math.tan(v * Math.PI / 180)) * 180 / Math.PI
  const x = (lon - west) / (east - west) * 900
  const y = 300 + (project(center) - project(lat)) / (east - west) * 900
  return { x, y, name: label || key[0].toUpperCase() + key.slice(1) }
}

function routeExplorer(t, current = 0) {
  const config = journeyRoutes[t.id]
  if (!config) return ''
  const [area, sequence, start] = config
  const keys = sequence.split(' ')
  if (keys.length !== (t.days === 1 ? t.route.length : t.days) || keys.length > t.route.length) return ''
  const points = keys.map((key, i) => {
    const point = mapPoint(area, key)
    if (t.journey?.[i + 1]?.area) point.name = esc(t.journey[i + 1].area)
    return point
  })
  const origin = start && mapPoint(area, start)
  const line = [origin, ...points].filter(Boolean).map(({x, y}) => x.toFixed(1) + ',' + y.toFixed(1)).join(' ')
  const stage = t.days === 1 && keys.length > 1 ? 'Stop' : 'Day'
  const active = points[current]
  const from = points[current - 1] || origin
  const duration = transferNote(t, current, keys[current - 1] || start, keys[current])
  const stay = overnight(t, current)
  const heading = t.route[current][0].replace(/^Day\s*\d+\s*[—:–-]?\s*/i, '')
  const control = (i, content, cls, position = '') =>
    `<button type="button" class="${cls}" data-do="stage:${i}" aria-label="${stage} ${i + 1}, ${points[i].name}"
      aria-pressed="${current === i}" ${position}>${content}</button>`
  const position = ({x, y}) => `style="left:${x / 9}%;top:${y / 6}%"`
  // Nearby stops share a marker at overview scale. Every day remains reachable in the timeline.
  const shown = [active]
  const markers = map(points, (point, i) => {
    if (current !== i && shown.some(p => Math.hypot(p.x - point.x, p.y - point.y) < 81)) return ''
    shown.push(point)
    return control(i, i + 1, 'routePin', position(point))
  })
  return `<div class="routeExplorer" data-trip="${t.id}">
    <div class="routeCanvas" role="group" aria-label="Journey map">
      <img loading="lazy" src="/assets/maps/${area}.webp" width="900" height="600" alt="">
      <svg viewBox="0 0 900 600" aria-hidden="true"><polyline points="${line}" /></svg>
      ${origin ? '<i class="routeOrigin" ' + position(origin) + '></i>' : ''}
      ${markers}
      <span class="routeLabel ${active.y < 145 ? 'low' : ''}" style="--x:${active.x / 9}%;--y:${active.y / 6}%">${active.name}</span>
    </div>
    <div class="routeInfo">
      <div class="routeSteps" role="group" aria-label="Explore the route by ${stage.toLowerCase()}">
        ${map(points, (_, i) => control(i, i + 1, 'routeDay'))}
      </div>
      <div aria-live="polite">
        <small>${stage} ${current + 1} of ${keys.length} · ${from && from.name !== active.name ? from.name + ' → ' : ''}${active.name}</small>
        <h3>${esc(heading)}</h3>
        ${duration ? '<div>' + esc(duration) + '</div>' : ''}
        ${stay ? '<div>Overnight · ' + esc(stay.name) + '</div>' : ''}
      </div>
      ${button('jump:day-' + (current + 1), 'Read ' + stage.toLowerCase() + ' ' + (current + 1) + ' ' + I('ArrowRight'), 'link')}
    </div>
    <small class="routeCaption">Approximate areas and connections. Allow extra time for stops and road conditions. For planning only.</small>
  </div>`
}

function changeStage(item, index) {
  const box = item.closest('.routeExplorer')
  const t = trips[box?.dataset.trip]
  if (!t?.route[index]) return
  const wrapper = document.createElement('div')
  wrapper.innerHTML = routeExplorer(t, index)
  const fresh = wrapper.firstElementChild
  if (!fresh) return
  box.replaceWith(fresh)
  const focus = fresh.querySelector('.' + (item.classList.contains('routePin') ? 'routePin' : 'routeDay') + '[aria-pressed=true]')
  focus.focus({ preventScroll: true })
}
