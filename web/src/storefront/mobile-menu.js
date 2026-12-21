// Sectioned mobile navigation drawer mirroring desktop `menus` with Emil Kowalski craft:
// interruptible transitions, single-open accordion, momentum swipe-to-dismiss, and instant keyboard close.

const MNAV_SECTION_ICONS = {
  Safaris: 'Compass',
  Destinations: 'Globe',
  Experiences: 'Binoculars',
  'Travel guide': 'BookOpen',
  'About us': 'Leaf',
}

const MNAV_HOME_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path>' +
  '<path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>' +
  '</svg>'

let mnavCloseTimer = 0
let mnavGlobalsBound = false
let mnavDragBoundEl = null

function mnavSectionActive(sectionKey, items, hasDirectOwner) {
  if (Object.hasOwn(items, current)) return true
  if (hasDirectOwner) return false
  if (sectionKey === 'Safaris' && trips[current]) return true
  if (sectionKey === 'Destinations' && (places[current] || countries[current])) return true
  if (sectionKey === 'Experiences' && (experiences[current] || stays[current])) return true
  if (sectionKey === 'Travel guide' && (guides[current] || /^A\d{2}$/.test(current))) return true
  return false
}

function mnavLinkMarkup(id, label, idx) {
  const isCurrent = current === id
  return (
    '<a class="mnavLink' +
    (isCurrent ? ' on' : '') +
    '" style="--mnav-i:' +
    idx +
    '" data-page="' +
    id +
    '" href="' +
    pathFor(id) +
    '"' +
    (isCurrent ? ' aria-current="page"' : '') +
    '><span>' +
    esc(label) +
    '</span>' +
    I('ChevronRight') +
    '</a>'
  )
}

function mnavCountryMarkup(id, label, idx) {
  const isCurrent = current === id
  return (
    '<a class="mnavCountry' +
    (isCurrent ? ' on' : '') +
    '" style="--mnav-i:' +
    idx +
    '" data-page="' +
    id +
    '" href="' +
    pathFor(id) +
    '"' +
    (isCurrent ? ' aria-current="page"' : '') +
    '>' +
    flag(countries[id][1]) +
    '<span class="mnavCountryText"><b>' +
    esc(label) +
    '</b><small>' +
    countryPlaces[id].length +
    ' places</small></span></a>'
  )
}

function mnavSectionBody(items) {
  const all = Object.entries(items)
  const regular = all.filter(([id]) => !countries[id])
  const countryRows = all.filter(([id]) => Boolean(countries[id]))
  const regularHtml = regular.length
    ? '<div class="mnavLinks">' +
      map(regular, ([id, label], i) => mnavLinkMarkup(id, label, i)) +
      '</div>'
    : ''
  const countryHtml = countryRows.length
    ? '<div class="mnavCountries">' +
      map(countryRows, ([id, label], i) => mnavCountryMarkup(id, label, regular.length + i)) +
      '</div>'
    : ''
  return regularHtml + countryHtml
}

function mobileMenuMarkup() {
  const quickItems = [
    ['home', 'Home', MNAV_HOME_SVG, 0],
    ['map', 'Safari map', icons.AfricaMap, 0],
    ['saved', 'Saved trips', I('Heart'), saved.size],
  ]
  const quickHtml =
    '<div class="mnavQuick">' +
    map(quickItems, ([id, label, iconHtml, badge]) => {
      const isCurrent = current === id
      return (
        '<a class="mnavChip' +
        (isCurrent ? ' on' : '') +
        '" data-page="' +
        id +
        '" href="' +
        pathFor(id) +
        '"' +
        (isCurrent ? ' aria-current="page"' : '') +
        '>' +
        iconHtml +
        '<span>' +
        esc(label) +
        '</span>' +
        (badge ? '<b class="mnavBadge">' + badge + '</b>' : '') +
        '</a>'
      )
    }) +
    '</div>'

  const menuList = Object.entries(menus)
  const hasDirectOwner = menuList.some(([, items]) => Object.hasOwn(items, current))
  const sectionsHtml = map(menuList, ([sectionKey, items], idx) => {
    const active = mnavSectionActive(sectionKey, items, hasDirectOwner)
    const count = Object.keys(items).length
    const iconName = MNAV_SECTION_ICONS[sectionKey] || 'Compass'
    const btnId = 'mnavBtn-' + idx
    const panelId = 'mnavPanel-' + idx
    return (
      '<div class="mnavSection" data-open="false"' +
      (active ? ' data-active="true"' : '') +
      '>' +
      '<button type="button" class="mnavTrigger" id="' +
      btnId +
      '" aria-expanded="false" aria-controls="' +
      panelId +
      '" data-mnav-toggle="' +
      idx +
      '">' +
      '<span class="mnavIcon" aria-hidden="true">' +
      I(iconName) +
      '</span>' +
      '<span class="mnavTitle">' +
      esc(sectionKey) +
      '</span>' +
      (active ? '<span class="mnavActiveDot" aria-hidden="true"></span>' : '') +
      '<span class="mnavMeta">' +
      '<span class="mnavCount" aria-hidden="true">' +
      count +
      '</span>' +
      '<span class="mnavChev" aria-hidden="true">' +
      I('ChevronDown') +
      '</span>' +
      '</span>' +
      '</button>' +
      '<div class="mnavPanel" id="' +
      panelId +
      '" role="region" aria-labelledby="' +
      btnId +
      '" inert>' +
      '<div class="mnavPanelInner">' +
      mnavSectionBody(items) +
      '</div></div></div>'
    )
  })

  const bookingActive = current === 'booking'
  const allActive = current === 'all'

  return (
    '<div class="mnavGrab" aria-hidden="true"><span></span></div>' +
    '<div class="mnavHead">' +
    '<h3 id="panelTitle">Explore Nashivai</h3>' +
    button('close', I('X'), 'close', 'Close') +
    '</div>' +
    '<div class="mnavNav" role="navigation" aria-label="Explore Nashivai">' +
    quickHtml +
    '<div class="mnavSections">' +
    sectionsHtml +
    '</div></div>' +
    '<div class="mnavFoot">' +
    '<a class="mnavCta" data-page="plan" href="' +
    pathFor('plan') +
    '"><span>Plan my trip</span><span class="mnavCtaArrow" aria-hidden="true">' +
    I('ArrowRight') +
    '</span></a>' +
    '<div class="mnavMetaLinks">' +
    '<a class="mnavFootLink' +
    (bookingActive ? ' on' : '') +
    '" data-page="booking" href="' +
    pathFor('booking') +
    '"' +
    (bookingActive ? ' aria-current="page"' : '') +
    '>Booking &amp; cancellation</a>' +
    '<span class="mnavSep" aria-hidden="true">&middot;</span>' +
    '<a class="mnavFootLink' +
    (allActive ? ' on' : '') +
    '" data-page="all" href="' +
    pathFor('all') +
    '"' +
    (allActive ? ' aria-current="page"' : '') +
    '>All pages</a>' +
    '</div></div>'
  )
}

function resetMenuDialogState(el) {
  if (!el) return
  clearTimeout(mnavCloseTimer)
  mnavCloseTimer = 0
  delete el.dataset.state
  delete el.dataset.swipeClose
  delete el.dataset.instant
  el.style.transform = ''
  el.style.transition = ''
  el.removeAttribute('aria-labelledby')
}

function closeMenuDialog(instant = false, fromSwipe = false) {
  syncRoots()
  if (!dialog || !dialog.open) return
  const isMenu = dialog.classList.contains('menuDialog')
  const isSearch = dialog.classList.contains('searchDialog')
  if (instant || motionPref.matches || (!isMenu && !isSearch) || dialog.dataset.instant === 'true') {
    resetMenuDialogState(dialog)
    dialog.close()
    return
  }
  if (dialog.dataset.state === 'closing') return
  if (fromSwipe) dialog.dataset.swipeClose = '1'
  dialog.dataset.state = 'closing'
  // If exiting from a swipe drag, restore transition first so CSS interpolates smoothly from the dragged offset.
  if (dialog.style.transform) {
    dialog.style.transition = ''
    void dialog.offsetWidth
    dialog.style.transform = ''
  }
  clearTimeout(mnavCloseTimer)
  const delay = isSearch ? 150 : fromSwipe ? 205 : 175
  mnavCloseTimer = setTimeout(() => {
    mnavCloseTimer = 0
    if (dialog && dialog.open && dialog.dataset.state === 'closing') {
      dialog.close()
    }
  }, delay)
}

function toggleMenuSection(trigger) {
  const section = trigger.closest('.mnavSection')
  const container = trigger.closest('.mnavSections')
  if (!section || !container) return
  const willOpen = section.dataset.open !== 'true'

  container.querySelectorAll('.mnavSection').forEach((sec) => {
    const open = sec === section && willOpen
    sec.dataset.open = open ? 'true' : 'false'
    const btn = sec.querySelector('.mnavTrigger')
    const panel = sec.querySelector('.mnavPanel')
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false')
    if (panel) panel.inert = !open
  })

  if (willOpen) {
    const scroller = section.closest('.mnavNav')
    if (scroller) {
      setTimeout(() => {
        if (!section.isConnected || section.dataset.open !== 'true') return
        const sRect = scroller.getBoundingClientRect()
        const cRect = section.getBoundingClientRect()
        if (cRect.bottom > sRect.bottom - 8) {
          const maxDelta = cRect.top - sRect.top - 8
          const needed = cRect.bottom - sRect.bottom + 12
          const delta = Math.max(0, Math.min(needed, maxDelta))
          if (delta > 2) {
            scroller.scrollBy({ top: delta, behavior: motionPref.matches ? 'auto' : 'smooth' })
          }
        }
      }, motionPref.matches ? 0 : 120)
    }
  }
}

function bindMobileMenuGestures(el) {
  if (!el || mnavDragBoundEl === el) return
  mnavDragBoundEl = el

  el.addEventListener('close', () => {
    resetMenuDialogState(el)
  })

  // Keyboard Escape closes immediately with zero animation delay (Emil rule).
  el.addEventListener('cancel', () => {
    resetMenuDialogState(el)
  })

  const drag = { active: false, pointerId: -1, startY: 0, startTime: 0, lastDy: 0 }

  el.addEventListener('pointerdown', (e) => {
    if (!el.open || !el.classList.contains('menuDialog')) return
    if (motionPref.matches || window.innerWidth > 620) return
    if (drag.active) return // Multi-touch protection
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (e.target.closest('button, a')) return
    const inHandle = Boolean(e.target.closest('.mnavGrab, .mnavHead'))
    if (!inHandle) return

    drag.active = true
    drag.pointerId = e.pointerId
    drag.startY = e.clientY
    drag.startTime = performance.now()
    drag.lastDy = 0
    el.style.transition = 'none'
    try {
      el.setPointerCapture(e.pointerId)
    } catch {}
  })

  el.addEventListener('pointermove', (e) => {
    if (!drag.active || e.pointerId !== drag.pointerId) return
    const rawDy = e.clientY - drag.startY
    drag.lastDy = rawDy
    // Damped upward friction instead of a hard stop; direct transform avoids child style recalc.
    const offset = rawDy < 0 ? rawDy / (1 + Math.abs(rawDy) / 42) : rawDy
    el.style.transform = 'translate3d(0, ' + offset.toFixed(1) + 'px, 0)'
  })

  function finishDrag(e, cancelled = false) {
    if (!drag.active || e.pointerId !== drag.pointerId) return
    drag.active = false
    const rawDy = cancelled ? 0 : drag.lastDy
    const elapsed = Math.max(1, performance.now() - drag.startTime)
    const velocity = rawDy > 0 ? rawDy / elapsed : 0
    const threshold = Math.min(110, el.offsetHeight * 0.26)
    try {
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
    } catch {}

    if (!cancelled && (rawDy >= threshold || (rawDy > 18 && velocity > 0.11))) {
      closeMenuDialog(false, true)
      return
    }
    el.style.transition = 'transform 260ms var(--ease-drawer)'
    el.style.transform = ''
    const cleanup = () => {
      if (el.dataset.state !== 'closing') el.style.transition = ''
    }
    el.addEventListener('transitionend', cleanup, { once: true })
    setTimeout(cleanup, 290)
  }

  el.addEventListener('pointerup', (e) => finishDrag(e, false))
  el.addEventListener('pointercancel', (e) => finishDrag(e, true))
}

function bindMobileMenuEvents() {
  if (mnavGlobalsBound) return
  mnavGlobalsBound = true
  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('button[data-mnav-toggle]')
    if (!toggle) return
    e.preventDefault()
    toggleMenuSection(toggle)
  })
}

function openMobileMenuDialog() {
  syncRoots()
  if (!dialog) return
  bindMobileMenuEvents()
  bindMobileMenuGestures(dialog)
  resetMenuDialogState(dialog)
  dialog.classList.remove('startDialog', 'finderDialog', 'langDialog', 'searchDialog')
  dialog.classList.add('menuDialog')
  dialog.innerHTML = mobileMenuMarkup()
  dialog.setAttribute('aria-labelledby', 'panelTitle')
  dialog.showModal()

  if (motionPref.matches) {
    dialog.dataset.state = 'open'
  } else {
    void dialog.offsetWidth
    requestAnimationFrame(() => {
      if (dialog && dialog.open && dialog.classList.contains('menuDialog') && dialog.dataset.state !== 'closing') {
        dialog.dataset.state = 'open'
      }
    })
  }
}
