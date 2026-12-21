// Interactive behaviour for the safari map page. Called by render() when /map is shown.
function setupSafariMap() {
  const stage = document.getElementById('smStage')
  if (!stage) return
  const shell = stage.closest('.smShell')
  const card = stage.querySelector('.smCard')
  const status = stage.querySelector('.smStatus'), listEl = document.getElementById('smList')
  const toggle = shell.querySelector('.smSwitch'), search = shell.querySelector('#smSearch')
  const chipsWrap = shell.querySelector('.smChipsWrap'), chipsRail = shell.querySelector('.smChips')
  let mobile = false, controlsBox, pending = smPending
  smPending = ''
  function syncChipsNav() {
    if (!chipsWrap || !chipsRail) return
    const left = chipsRail.scrollLeft > 2
    const right = chipsRail.scrollLeft + chipsRail.clientWidth < chipsRail.scrollWidth - 2
    chipsWrap.classList.toggle('canPrev', left)
    chipsWrap.classList.toggle('canNext', right)
  }
  function showList(open) {
    shell.classList.toggle('showList', open)
    toggle.setAttribute('aria-expanded', String(open))
    const lbl = open ? 'Show map' : 'Show list'
    toggle.setAttribute('aria-label', lbl)
    toggle.setAttribute('title', lbl)
    if (open) smHighlightList(listEl, st.selected)
  }
  const reduced = () => typeof motionPref !== 'undefined' && motionPref.matches
  const st = { W: 1, H: 1, cx: 0, cy: 0, k: 1, k0: 1, kMin: 1, kMax: 1, selected: '', groups: [], frame: 0, anim: 0 }
  const items = smPlaces()
  let data = null, renderMap = null

  const clampK = (k) => Math.min(st.kMax, Math.max(st.kMin, k))
  const toScreen = ([x, y]) => [(x - st.cx) * st.k + st.W / 2, (y - st.cy) * st.k + st.H / 2]
  const schedule = () => { if (!st.frame) st.frame = requestAnimationFrame(() => { st.frame = 0; draw() }) }
  function size() {
    const r = stage.getBoundingClientRect()
    st.W = Math.max(1, r.width)
    st.H = Math.max(1, r.height)
    mobile = toggle.offsetWidth > 0
    const controls = stage.querySelector('.smControls')
    controlsBox = [controls.offsetLeft - 5, controls.offsetTop - 5, controls.offsetWidth + 10, controls.offsetHeight + 10]
    if (data) {
      st.k0 = fitK(data.view, 40)
      st.kMin = st.k0 * 0.75
      st.kMax = st.k0 * 60
      st.k = clampK(st.k)
    }
  }
  function fitK([, , w, h], pad = 36) {
    pad = Math.min(pad, st.W / 4, st.H / 4)
    return Math.min((st.W - pad * 2) / Math.max(w, 1), (st.H - pad * 2) / Math.max(h, 1))
  }
  function constrain() {
    const R = data.projection.R, d = Math.hypot(st.cx, st.cy)
    if (d > R * 0.9) { st.cx *= (R * 0.9) / d; st.cy *= (R * 0.9) / d }
  }
  // Where the focused point should sit, leaving room for the open card.
  function focusOffset() {
    if (card.hidden) return [0, 0]
    const s = stage.getBoundingClientRect(), c = card.getBoundingClientRect()
    if (!mobile || c.left - s.left > st.W * 0.4) return [-(s.right - c.left - (mobile ? 54 : 0)) / 2, 0]
    return [0, -(s.bottom - c.top) / 2]
  }
  function stop() { cancelAnimationFrame(st.anim); st.anim = 0 }
  function flyTo(x, y, k, instant = false) {
    stop()
    k = clampK(k)
    const [ox, oy] = focusOffset()
    const tx = x - ox / k, ty = y - oy / k
    if (instant || reduced()) { Object.assign(st, { cx: tx, cy: ty, k }); return draw() }
    const path = smZoomPath([st.cx, st.cy, st.W / st.k], [tx, ty, st.W / k])
    const start = performance.now()
    const step = (now) => {
      const t = Math.min(1, (now - start) / (mobile ? Math.min(500, path.duration) : path.duration))
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
      const [cx, cy, w] = path(e)
      Object.assign(st, { cx, cy, k: st.W / w })
      draw()
      st.anim = t < 1 ? requestAnimationFrame(step) : 0
    }
    st.anim = requestAnimationFrame(step)
  }
  function fitBox(box, minK = 0, pad = 70) {
    flyTo(box[0] + box[2] / 2, box[1] + box[3] / 2, Math.max(minK, fitK(box, pad)))
  }
  const boxOf = (list) => {
    const xs = list.map((p) => p.xy[0]), ys = list.map((p) => p.xy[1])
    const x = Math.min(...xs), y = Math.min(...ys)
    const w = Math.max(...xs) - x, h = Math.max(...ys) - y, m = 260
    return [x - m, y - m, w + m * 2, h + m * 2]
  }
  function home() {
    smFilter = { country: '', q: '' }
    updateResults(true)
  }
  function fitResults(instant = false) {
    if (!data) return
    const list = items.filter(smMatches)
    const filtered = list.length && (mobile || smFilter.country || smFilter.q)
    const box = filtered ? boxOf(list) : data.view
    flyTo(box[0] + box[2] / 2, box[1] + box[3] / 2, fitK(box, filtered ? 60 : 40), instant)
  }
  function zoomAt(mx, my, factor) {
    const k1 = clampK(st.k * factor)
    const wx = st.cx + (mx - st.W / 2) / st.k, wy = st.cy + (my - st.H / 2) / st.k
    st.cx = wx - (mx - st.W / 2) / k1
    st.cy = wy - (my - st.H / 2) / k1
    st.k = k1
    constrain()
    schedule()
  }

  function build(d) {
    data = d
    renderMap = smCreateRenderer(stage, items, d)
    size()
    status.hidden = true
    fitResults(true)
    const wanted = pending || new URLSearchParams(location.search).get('place')
    if (wanted && items.some((p) => p.id === wanted)) select(wanted)
  }

  function draw() {
    if (stage.isConnected && renderMap) renderMap(st, mobile, controlsBox)
  }

  function select(id) {
    const p = items.find((i) => i.id === id)
    if (!p) return
    if (!data) {
      if (status.dataset.failed) move(id)
      else pending = id
      return
    }
    showList(false)
    search.blur()
    if (!smMatches(p)) { smFilter = { country: '', q: '' }; smRefreshPanel(shell, items, mobile) }
    st.selected = id
    card.innerHTML = smCardMarkup(p)
    card.hidden = false
    smHighlightList(listEl, st.selected)
    history.replaceState(null, '', '/map?place=' + encodeURIComponent(id))
    const r = stage.getBoundingClientRect()
    if (mobile) {
      if (scrollY) window.scrollTo({ top: 0, behavior: 'instant' })
      card.querySelector('.smClose').focus({ preventScroll: true })
    }
    else if (r.top < 0 || r.top > innerHeight - 160) window.scrollTo({ top: scrollY + r.top - 90, behavior: reduced() ? 'auto' : 'smooth' })
    focusPlace(p)
  }
  function focusPlace(p) {
    let nearest = Infinity
    for (const o of items) if (o !== p && smMatches(o)) nearest = Math.min(nearest, Math.hypot(o.xy[0] - p.xy[0], o.xy[1] - p.xy[1]))
    flyTo(p.xy[0], p.xy[1], Math.max(st.k0 * 7, Math.min(st.kMax, (mobile ? 46 : 34) / nearest)))
  }
  function closeCard() {
    if (card.contains(document.activeElement)) stage.focus({ preventScroll: true })
    st.selected = ''
    card.hidden = true
    smHighlightList(listEl, st.selected)
    history.replaceState(null, '', '/map')
    schedule()
  }
  function updateResults(showAfrica = false) {
    if (st.selected) closeCard()
    pending = ''
    smRefreshPanel(shell, items, mobile)
    listEl.scrollTop = 0
    if (mobile && !items.some(smMatches)) showList(true)
    if (showAfrica && data) fitBox(data.view, 0, 40)
    else fitResults(shell.classList.contains('showList'))
  }
  function act(raw) {
    const [cmd, arg = ''] = raw.split(/:(.*)/s)
    if (cmd === 'pick') select(arg)
    if (cmd === 'close') closeCard()
    if (cmd === 'switch') {
      search.blur()
      showList(!shell.classList.contains('showList'))
    }
    if (cmd === 'home' && data) home()
    if (cmd === 'clearSearch') {
      smFilter.q = ''
      updateResults()
      if (!mobile || shell.classList.contains('showList')) search.focus()
    }
    if (cmd === 'resetFilter') {
      smFilter = { country: '', q: '' }
      updateResults()
    }
    if (cmd === 'zoom' && data) {
      stop()
      const [ox, oy] = focusOffset()
      zoomAt(st.W / 2 + ox, st.H / 2 + oy, arg === '1' ? 1.8 : 1 / 1.8)
    }
    if (cmd === 'cluster') {
      const group = st.groups.filter((g) => g.length > 1)[Number(arg)]
      if (st.selected) closeCard()
      if (group) fitBox(boxOf(group.map((g) => g.p)), st.k * 2.2, 90)
    }
    if (cmd === 'country') {
      if (mobile) search.blur()
      if (!arg) smFilter.q = ''
      smFilter.country = arg
      updateResults()
      syncChipsNav()
    }
    if (cmd === 'chips' && chipsRail) {
      const step = Math.max(150, Math.round(chipsRail.clientWidth * 0.62))
      chipsRail.scrollBy({ left: Number(arg) * step, behavior: reduced() ? 'auto' : 'smooth' })
    }
  }

  // Events
  let suppressClick = false
  shell.addEventListener('click', (e) => {
    const el = e.target.closest('[data-sm]')
    if (suppressClick) { suppressClick = false; if (el?.closest('.smCanvas')) return }
    if (el) { e.preventDefault(); act(el.dataset.sm) }
  })
  search.addEventListener('input', () => {
    smFilter.q = search.value
    if (mobile) showList(true)
    updateResults()
  })
  search.addEventListener('keydown', (e) => {
    if (mobile && (e.key === 'Enter' || e.key === 'Escape') && items.some(smMatches)) {
      e.preventDefault()
      search.blur()
      showList(false)
    }
  })
  stage.addEventListener('wheel', (e) => {
    if (!data || e.target.closest('.smCard, .smCredit')) return
    e.preventDefault()
    stop()
    const r = stage.getBoundingClientRect()
    zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * (e.deltaMode ? 0.06 : 0.0022)))
  }, { passive: false })
  stage.addEventListener('dblclick', (e) => {
    if (!data || e.target.closest('.smCard, .smControls, .smPin, .smCluster')) return
    const r = stage.getBoundingClientRect()
    zoomAt(e.clientX - r.left, e.clientY - r.top, 2)
  })
  const pointers = new Map()
  let moved = 0, pinch = 0
  stage.addEventListener('pointerdown', (e) => {
    if (!data || !e.target.closest('.smCanvas') || (e.pointerType === 'mouse' && e.button !== 0)) return
    stop()
    suppressClick = false
    pointers.set(e.pointerId, [e.clientX, e.clientY])
    moved = 0
    pinch = 0
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()]
      pinch = Math.hypot(a[0] - b[0], a[1] - b[1])
    }
  })
  stage.addEventListener('pointermove', (e) => {
    const last = pointers.get(e.pointerId)
    if (!last) return
    const now = [e.clientX, e.clientY]
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()]
      const other = a === last ? b : a
      const dist = Math.hypot(now[0] - other[0], now[1] - other[1])
      const r = stage.getBoundingClientRect()
      if (pinch && dist > 0) zoomAt((now[0] + other[0]) / 2 - r.left, (now[1] + other[1]) / 2 - r.top, dist / pinch)
      pinch = dist
      moved += 10
    } else {
      const dx = now[0] - last[0], dy = now[1] - last[1]
      moved += Math.abs(dx) + Math.abs(dy)
      if (moved > 5) {
        if (!stage.hasPointerCapture(e.pointerId)) stage.setPointerCapture(e.pointerId)
        stage.classList.add('dragging')
        st.cx -= dx / st.k
        st.cy -= dy / st.k
        constrain()
        schedule()
      }
    }
    pointers.set(e.pointerId, now)
  })
  const release = (e) => {
    if (!pointers.delete(e.pointerId)) return
    if (moved > 5) suppressClick = true
    if (pointers.size < 2) pinch = 0
    if (!pointers.size) stage.classList.remove('dragging')
  }
  stage.addEventListener('pointerup', release)
  stage.addEventListener('pointercancel', release)
  stage.addEventListener('click', (e) => {
    if (!e.target.closest('[data-sm], .smCard, a') && !suppressClick && st.selected) closeCard()
  })
  stage.addEventListener('keydown', (e) => {
    if (!data || e.target.closest('.smCard') && e.key !== 'Escape') return
    const pan = { ArrowLeft: [-90, 0], ArrowRight: [90, 0], ArrowUp: [0, -90], ArrowDown: [0, 90] }[e.key]
    if (pan) { st.cx += pan[0] / st.k; st.cy += pan[1] / st.k; constrain(); schedule() }
    else if (e.key === '+' || e.key === '=') zoomAt(st.W / 2, st.H / 2, 1.5)
    else if (e.key === '-' || e.key === '_') zoomAt(st.W / 2, st.H / 2, 1 / 1.5)
    else if (e.key === '0') home()
    else if (e.key === 'Escape' && st.selected) closeCard()
    else return
    e.preventDefault()
  })
  const resize = new ResizeObserver(() => {
    if (!stage.isConnected) return resize.disconnect()
    const oldWidth = st.W
    size()
    syncChipsNav()
    if (!data) return
    if (st.selected) focusPlace(items.find((p) => p.id === st.selected))
    else if (oldWidth !== st.W) fitResults(true)
    else schedule()
  })
  resize.observe(stage)
  chipsRail?.addEventListener('scroll', syncChipsNav, { passive: true })
  size()
  syncChipsNav()
  if (mobile && !items.some(smMatches)) showList(true)
  smLoad().then((d) => stage.isConnected && build(d)).catch(() => {
    status.dataset.failed = 'true'
    if (mobile) showList(true)
    status.textContent = 'The map could not load. Use the list to open a destination.'
    if (stage.isConnected && pending) select(pending)
  })
}
