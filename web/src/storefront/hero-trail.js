// Keep the wheels separate from the sprung chassis.
const carLength = 172, frontAxle = 131, rearAxle = 49, tyreRadius = 11.5
const trailCar = `
<svg class="trailCar" viewBox="0 0 172 78" aria-hidden="true">
  <defs>
    <linearGradient id="safariPaint" x2="0" y2="1">
      <stop stop-color="#fff1cd"/><stop offset=".22" stop-color="#ddc59c"/>
      <stop offset=".6" stop-color="#efdcb6"/><stop offset=".63" stop-color="#fff2d3"/>
      <stop offset="1" stop-color="#b0966d"/>
    </linearGradient>
    <linearGradient id="safariGlass" x2=".22" y2="1">
      <stop stop-color="#15272b"/><stop offset=".55" stop-color="#405556"/>
      <stop offset="1" stop-color="#74817a"/>
    </linearGradient>
  </defs>
  <ellipse class="carShadow" cx="87" cy="76" rx="66" ry="2"/>
  <g class="carBody" stroke="#292b26" stroke-linejoin="round">
    <!-- Open viewing roof and two passengers -->
    <path d="M21 20v-6h14l2 6m17 0L46 5m12 15L50 5m48 15L90 5m12 15L94 5m5 14 19 7"
      fill="none" stroke-width="2"/>
    <path d="M39 5l2-3h62l2 3v1H39z" fill="#edd8ae" stroke-width="1.6"/>
    <path d="M36 20q0-5 6-6h4q5 1 6 6m14 0q0-5 6-6h5q4 1 6 6" fill="#545a43"/>
    <path d="M41 10h6v3l-2 3h-3zm30 0h6v4l-3 2-3-2z" fill="#9d6747" stroke="none"/>
    <path d="M38 11h12m18-1h12" stroke="#ddbd85" stroke-width="1.8"/>
    <path d="M40 10l1-3h5l2 3m23 0 1-3h4l2 3" fill="#e9d0a3" stroke="none"/>
    <path d="M76 12h7v2h-7m-3 5 5-6" stroke-width="1.5"/>
    <!-- Chassis, spare tyre, steps and wheel wells -->
    <path d="M8 54h157v8l-16 3H19L8 61z" fill="#242522"/>
    <rect x="2" y="35" width="10" height="23" rx="4" fill="#393831" stroke-width="2"/>
    <path d="M5 37v18" stroke="#857965" stroke-width="2"/>
    <path d="M63 64h51" stroke="#958c75" stroke-width="1.8"/>
    <path d="M12 60V20h85l16 6 13 15 29 1q6 0 7 5v10l-15 2-4-8h-23l-5 10H64l-4-10H38l-5 10z"
      fill="url(#safariPaint)" stroke-width="1.8"/>
    <path d="M14 22h82l15 5M127 43h28" fill="none" stroke="#fff5d8" stroke-width="2"/>
    <!-- Sliding windows and windscreen -->
    <g fill="url(#safariGlass)" stroke-width="2">
      <rect x="21" y="26" width="45" height="15" rx="2"/>
      <rect x="73" y="26" width="19" height="15" rx="2"/>
      <path d="M101 41V29h11l10 12z"/>
    </g>
    <path d="M43 26v15m40-15v15" stroke-width="2.4"/>
    <path d="M24 39l8-12h6l-8 12zm26 0 8-12h4l-8 12zm25 0 6-10v6l-2 4z" fill="#a9c4c2" opacity=".35" stroke="none"/>
    <path d="M103 40v-4l2-1-1-4h5l1 3-1 2 6 4z" fill="#292b26"/>
    <path d="M14 46h109l-5 4H14z" fill="#305641" stroke="none"/>
    <path d="M14 45h108" stroke="#c49026" stroke-width="1.4"/>
    <path d="M69 24v36m27-36v36m27-18v6M72 44h5m23 0h5" fill="none" stroke="#6d624e" stroke-width="1.4"/>
    <rect x="117" y="38" width="5" height="6" rx="1.5" fill="#262a24"/>
    <path d="M33 62l4-10q1-2 4-2h16q3 0 4 2l4 10m49 0 5-11q1-2 4-2h17q3 0 4 2l4 10"
      stroke-width="3" fill="none"/>
    <path d="M13 40v8" stroke="#b3492c" stroke-width="3"/>
    <path d="M155 44h6v5h-5z" fill="#ffd779"/>
    <path d="M148 57h21l-3-12h-5v12m-12-5h18" stroke-width="3" fill="none"/>
  </g>
  ${[rearAxle, frontAxle].map(cx => `
    <g transform="translate(${cx} 66)">
      <g class="carWheel">
        <circle r="${tyreRadius}" fill="#1f2120"/>
        <circle r="10" fill="none" stroke="#454642" stroke-width="2" stroke-dasharray="2 2"/>
        <circle r="6.5" fill="#cfc4af"/>
        <circle r="4.4" stroke="#514f47" stroke-width="3" stroke-dasharray="2.3 2.3" fill="none"/>
        <circle r="2" fill="#393a35"/>
      </g>
    </g>`).join('')}
</svg>`

let trailState = null

function heroTrail(banner, video, progressFn = null) {
  const reuse = trailState?.el.isConnected && banner.previousElementSibling === trailState.el
  if (!reuse) trailState = trailBuild(banner)
  trailState.video = video
  trailState.progressFn = progressFn
  trailState.el.querySelectorAll('.trailStop[data-do]').forEach((stop, i) => {
    stop.classList.toggle('passed', i <= slide)
    stop.classList.toggle('now', i === slide)
    if (i === slide) stop.setAttribute('aria-current', 'step')
    else stop.removeAttribute('aria-current')
  })
}

function trailWildlife() {
  // Randomise once per visit, keeping the clearings for the animals and scene markers.
  const clearings = [[3, 9], [22, 23], [28, 36], [39, 46], [52, 57], [71, 72], [78, 83], [96, 98]]
  const paws = clearings.map(([min, max]) => {
    const left = min + Math.random() * (max - min)
    const top = 26 + Math.random() * 34
    const angle = Math.round(Math.random() * 360)
    const scale = 0.37 + Math.random() * 0.11
    return `<svg class="trailPaw" style="left:${left}%;top:${top}%" viewBox="-14 -14 28 28" fill="#966730" aria-hidden="true">
      <use href="/assets/animal-prints.svg#lion" transform="rotate(${angle}) scale(${scale}) translate(0 4)"/>
    </svg>`
  })
  const animals = [['elephant', 62], ['lion', 88], ['giraffe', 13]].map(([name, left]) =>
    `<span class="trailAnimal" style="left:${left}%" aria-hidden="true">
      <svg viewBox="0 0 48 40"><use href="/assets/trail-wildlife.svg#${name}"/></svg>
    </span>`)
  return paws.join('') + animals.join('')
}

function trailBuild(banner) {
  document.querySelectorAll('.trailBar').forEach((old) => old.remove())
  const scenes = 4
  const slides = archive.settings?.heroSlides || []
  const el = document.createElement('div')
  el.className = 'trailBar'
  el.setAttribute('role', 'group')
  el.setAttribute('aria-label', 'Opening scenes')
  el.innerHTML =
    '<div class="trailTrack"><div class="trailRoad"><span class="trailDone"></span></div>' +
    trailWildlife() +
    map([...Array(scenes).keys()], (i) => {
      const name = String(slides[i]?.headline || 'Scene ' + (i + 1)).replace(/\s+/g, ' ').trim()
      return '<button type="button" class="trailStop" style="left:' + (i * 100) / scenes + '%" data-do="scene:' + i +
        '" data-label="' + esc(name) + '" aria-label="Scene ' + (i + 1) + ' of ' + scenes + ': ' + esc(name) + '"></button>'
    }) +
    '<span class="trailStop trailEnd" style="left:100%" aria-hidden="true"></span>' +
    '<div class="trailDust" aria-hidden="true"></div><div class="trailRig">' + trailCar + '</div></div>'
  banner.before(el)

  const state = { el, video: null, progressFn: null, x: null, v: 0, dist: 0, pitch: 0, emit: 0, width: 0, carWidth: 78, last: 0, fading: false }
  const track = el.querySelector('.trailTrack'), done = el.querySelector('.trailDone')
  const rig = el.querySelector('.trailRig'), body = el.querySelector('.carBody')
  const wheels = [...el.querySelectorAll('.carWheel')], dust = el.querySelector('.trailDust')
  const scenery = [...el.querySelectorAll('.trailPaw, .trailAnimal')].map(el => ({
    el, animal: el.classList.contains('trailAnimal'),
  }))
  const animals = scenery.filter(item => item.animal)
  const calm = () => typeof motionPref !== 'undefined' && motionPref.matches
  const measure = () => {
    const before = state.width
    const road = track.getBoundingClientRect()
    state.width = road.width
    state.carWidth = rig.getBoundingClientRect().width || state.carWidth
    for (const item of scenery) {
      const bounds = item.el.getBoundingClientRect()
      item.left = bounds.left - road.left
      item.right = bounds.right - road.left
    }
    // Keep the car at the same point of the journey when the layout changes.
    if (state.x !== null && before) state.x *= state.width / before
  }
  const resize = new ResizeObserver(measure)
  resize.observe(track)
  measure()

  function target() {
    let t = 0
    if (typeof state.progressFn === 'function') {
      const p = state.progressFn()
      if (Number.isFinite(p)) t = Math.max(0, Math.min(1, p))
    } else {
      const v = state.video
      const d = v?.isConnected ? v.duration : NaN
      t = Number.isFinite(d) && d > 0 ? Math.min(1, v.currentTime / d) : 0
    }
    // Cruise faster, then ease into the next stop as its film ends.
    const progress = t + 0.36 * t * (1 - t * t)
    return ((slide + progress) / scenes) * state.width
  }
  // Dust: soft clouds plus a few grains, thrown back and up from the rear tyre.
  function puff(x, speed) {
    if (dust.childElementCount > 42) return
    const grain = Math.random() < 0.22
    const p = document.createElement('i')
    if (grain) p.className = 'grain'
    const s = Math.min(1, speed / 90), k = state.carWidth / 78
    const size = grain ? 1 + Math.random() * 1.8 : (12 + Math.random() * 12) * k
    const back = (24 + Math.random() * 36 + s * 24) * k
    const up = (7 + Math.random() * 12 + s * 4) * k
    const peak = grain ? 0.7 : 0.32 + s * 0.12
    // Let dust settle sooner when a scene selection sends the car across the whole track.
    const lifetime = (grain ? 360 : 940) + Math.random() * 400
    const duration = Math.min(lifetime, 2000 * state.carWidth / speed)
    p.style.height = size + 'px'
    p.style.width = size * (grain ? 1 : 1.5) + 'px'
    dust.append(p)
    const at = (distance, lift, scale) =>
      `translate(${x - back * distance}px, ${-up * lift}px) scale(${grain ? 1 : scale})`
    p.animate(
      [
        { transform: at(0, 0, 0.25), opacity: 0 },
        { transform: at(0.22, 0.32, 0.85), opacity: peak, offset: 0.14 },
        { transform: at(0.61, grain ? 1 : 0.62, 1.35), opacity: peak * 0.58, offset: 0.5 },
        { transform: at(1, grain ? 0 : 1, 2), opacity: 0 },
      ],
      { duration },
    ).onfinish = () => p.remove()
  }
  function relocate(to) {
    state.fading = true
    rig.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' }).onfinish = () => {
      state.x = to
      state.v = 0
      draw()
      rig.animate([{ opacity: 0, transform: rig.style.transform + ' translateY(-4px)' }, { opacity: 1, transform: rig.style.transform }],
        { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'none' }).onfinish = () => { state.fading = false }
      rig.getAnimations().forEach((a) => a.playState === 'finished' && a.cancel())
    }
  }
  function draw() {
    const f = state.width ? state.x / state.width : 0
    done.style.transform = 'scaleX(' + Math.max(0, Math.min(1, f)).toFixed(4) + ')'
    const unit = state.carWidth / carLength
    // Keep the whole vehicle inside the viewport from start edge to end edge on mobile.
    const compact = state.el.clientWidth <= 620
    const startAnchor = compact ? 6 : 70
    const endAnchor = compact ? carLength : frontAxle
    const anchor = compact
      ? startAnchor + f * (endAnchor - startAnchor)
      : startAnchor + Math.min(1, f * scenes) * (endAnchor - startAnchor)
    const left = state.x - anchor * unit
    rig.style.transform = `translateX(calc(${f * 100}cqw - ${anchor * 100 / carLength}%))`
    const seconds = state.video?.isConnected && Number.isFinite(state.video.currentTime) && state.video.currentTime > 0
      ? state.video.currentTime
      : performance.now() / 1000
    const visitor = animals[(slide + Math.floor(seconds / 7)) % animals.length]
    for (const item of scenery) {
      // Reserve a car length behind the spare for the dust plume.
      const gap = Math.max(item.left - left - state.carWidth, left - state.carWidth - item.right)
      if (item.animal) {
        const peek = item === visitor && gap > 16 && seconds % 7 < 5.4 && Math.abs(state.v) < 85
        item.el.classList.toggle('peek', peek)
      }
      item.el.style.opacity = Math.max(0, Math.min(1, gap / 16)) * (item.animal ? 1 : 0.21)
    }
    const radius = unit * tyreRadius
    const angle = (((state.dist - anchor * unit) / (2 * Math.PI * radius)) * 360) % 360
    wheels.forEach((w) => (w.style.transform = 'rotate(' + angle.toFixed(1) + 'deg)'))
    // Suspension: two road frequencies by distance, scaled by speed, plus pitch on acceleration.
    const moving = Math.min(1, Math.abs(state.v) / 40)
    const bump = (Math.sin(state.dist * 0.21) * 0.55 + Math.sin(state.dist * 0.67 + 1.3) * 0.3) * moving
    body.style.transform = 'translateY(' + bump.toFixed(2) + 'px) rotate(' + state.pitch.toFixed(2) + 'deg)'
    return left + rearAxle * unit
  }
  let trailVisible = true
  let rafId = 0
  const visObs = new IntersectionObserver((entries) => {
    trailVisible = Boolean(entries[0]?.isIntersecting)
    if (trailVisible && !document.hidden) wake()
  }, { rootMargin: '80px 0px' })
  visObs.observe(el)

  function wake() {
    if (!rafId && el.isConnected && trailVisible && !document.hidden) {
      state.last = 0
      rafId = requestAnimationFrame(frame)
    }
  }
  const onTrailVis = () => {
    if (!el.isConnected) {
      document.removeEventListener('visibilitychange', onTrailVis)
      return
    }
    if (!document.hidden && trailVisible) wake()
  }
  document.addEventListener('visibilitychange', onTrailVis)

  function frame(now) {
    rafId = 0
    if (!el.isConnected) {
      resize.disconnect()
      visObs.disconnect()
      document.removeEventListener('visibilitychange', onTrailVis)
      return
    }
    if (!trailVisible || document.hidden) return
    const dt = Math.min(0.05, state.last ? (now - state.last) / 1000 : 0.016)
    state.last = now
    const goal = target()
    if (state.x === null) state.x = goal
    if (!calm() && !state.fading && goal < state.x - 24) relocate(goal)
    if (!state.fading) {
      if (calm()) {
        state.v = 0
        state.x = goal
      } else {
        const w = 10, accel = w * w * (goal - state.x) - 2 * w * state.v
        state.v = Math.max(-1400, Math.min(1400, state.v + accel * dt))
        const step = state.v * dt
        state.x += step
        state.dist += step
        const lean = Math.max(-2.2, Math.min(2.2, -accel / 900))
        state.pitch += (lean - state.pitch) * Math.min(1, dt * 8)
      }
      const rear = draw()
      if (state.v > 1) {
        state.emit += dt * Math.min(38, 13 + state.v * 0.22)
        while (state.emit >= 1) {
          state.emit -= 1
          puff(rear, state.v)
        }
      }
    }
    rafId = requestAnimationFrame(frame)
  }
  wake()
  return state
}
