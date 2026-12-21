const motionPref = matchMedia('(prefers-reduced-motion: reduce)')
const portrait = matchMedia('(max-width:620px)')
let stopped = motionPref.matches || Boolean(navigator.connection?.saveData)
const films = {
  journey: ['journey', 'journey-mobile'],
  serengeti: ['cats', 'cats-mobile'],
  tarangire: ['elephants-wide', 'elephants'],
  migration: ['herds', 'herds-mobile'],
  zanzibar: ['ocean', 'ocean-mobile'],
  about: ['plains', 'plains-mobile'],
  safaris: ['plains', 'plains-mobile'],
}
let observer
let stripObserver
let revealObserver
let subnavObserver
const activeStripHosts = new Set()

const STRIP_SPEED = 0.04
const STRIP_SMOOTHING = 4.2
let stripTile = 30
let stripTarget = 0
let stripCurrent = 0
let stripRaf = 0
let stripLastTime = 0

function hasVisibleStrip(el, pseudo) {
  const s = getComputedStyle(el, pseudo)
  return s.content !== 'none' && s.display !== 'none' && s.backgroundImage.includes('border.svg')
}

function assignStripDirections() {
  stripObserver?.disconnect()
  activeStripHosts.clear()
  stripTile = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--strip-tile')) || 30
  const hosts = document.querySelectorAll(
    'main > .block, main > .tint > .block, .benefits, .invite, footer',
  )
  const tracked = []
  let idx = 0
  hosts.forEach((el) => {
    if (hasVisibleStrip(el, '::before') || hasVisibleStrip(el, '::after')) {
      el.style.setProperty('--strip-dir', idx % 2 === 0 ? '-1' : '1')
      tracked.push(el)
      idx++
    } else {
      el.style.removeProperty('--strip-dir')
      el.style.removeProperty('--strip-shift')
    }
  })
  if (!tracked.length) return
  stripObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          activeStripHosts.add(entry.target)
          applyStripToElement(entry.target, stripCurrent)
        } else {
          activeStripHosts.delete(entry.target)
        }
      }
    },
    { rootMargin: '120px 0px' },
  )
  tracked.forEach((el) => stripObserver.observe(el))
}

function applyStripToElement(el, val) {
  const wrapped = (((val % stripTile) + stripTile) % stripTile) - stripTile / 2
  el.style.setProperty('--strip-shift', wrapped.toFixed(3) + 'px')
}

function applyStripShift(val) {
  if (!activeStripHosts.size) return
  const wrapped = ((((val % stripTile) + stripTile) % stripTile) - stripTile / 2).toFixed(3) + 'px'
  activeStripHosts.forEach((el) => {
    el.style.setProperty('--strip-shift', wrapped)
  })
}

function syncStripImmediate() {
  if (stripRaf) {
    cancelAnimationFrame(stripRaf)
    stripRaf = 0
  }
  if (motionPref.matches) {
    stripTarget = 0
    stripCurrent = 0
    activeStripHosts.forEach((el) => el.style.setProperty('--strip-shift', '0px'))
    return
  }
  stripTarget = window.scrollY * STRIP_SPEED
  stripCurrent = stripTarget
  applyStripShift(stripCurrent)
}

function tickStrips(now) {
  stripRaf = 0
  if (motionPref.matches) {
    activeStripHosts.forEach((el) => el.style.setProperty('--strip-shift', '0px'))
    return
  }
  const dt = stripLastTime ? Math.min((now - stripLastTime) / 1000, 0.05) : 1 / 60
  stripLastTime = now
  const alpha = 1 - Math.exp(-STRIP_SMOOTHING * dt)
  stripCurrent += (stripTarget - stripCurrent) * alpha
  if (Math.abs(stripTarget - stripCurrent) < 0.005) {
    stripCurrent = stripTarget
    applyStripShift(stripCurrent)
    stripLastTime = 0
    return
  }
  applyStripShift(stripCurrent)
  stripRaf = requestAnimationFrame(tickStrips)
}

function onStripScroll() {
  if (motionPref.matches || !activeStripHosts.size) return
  stripTarget = window.scrollY * STRIP_SPEED
  if (document.hidden) {
    stripCurrent = stripTarget
    applyStripShift(stripCurrent)
    return
  }
  if (!stripRaf && Math.abs(stripTarget - stripCurrent) >= 0.005) {
    stripLastTime = 0
    stripRaf = requestAnimationFrame(tickStrips)
  }
}

window.addEventListener('scroll', onStripScroll, { passive: true })
window.addEventListener(
  'resize',
  () => {
    assignStripDirections()
    syncStripImmediate()
  },
  { passive: true },
)

/* ---------- Back-to-Top Floating Action Button ---------- */
function updateBackToTop() {
  const btn = document.getElementById('backToTop')
  if (!btn) return
  btn.classList.toggle('show', window.scrollY > 340)
}
window.addEventListener('scroll', updateBackToTop, { passive: true })
document.addEventListener('click', (e) => {
  if (!e.target.closest('#backToTop')) return
  window.scrollTo({ top: 0, behavior: motionPref.matches ? 'auto' : 'smooth' })
})

/* ---------- Tactile Tap & Click Ripple on Buttons & Nav Controls ---------- */
const RIPPLE_SELECTOR =
  '.btn, .pill, .dayChip, .quoteLink, .quick, .slide button, .filmToggle, .heart, .close, .choice, .navSearch, .navMenu, .lang, header .saved, nav summary, nav details > div a, .benefits > a, .benefits > button, .csBtn, .csOpt, .subnavCta, .backToTop'

document.addEventListener('pointerdown', (e) => {
  if (motionPref.matches || e.button > 0) return
  const logoEl = e.target.closest('header .logo')
  if (logoEl) {
    logoEl.classList.remove('tapped')
    void logoEl.offsetWidth
    logoEl.classList.add('tapped')
    setTimeout(() => logoEl.classList.remove('tapped'), 180)
    return
  }
  const target = e.target.closest(RIPPLE_SELECTOR)
  if (!target || target.disabled) return
  target.classList.remove('tapped')
  void target.offsetWidth
  target.classList.add('tapped')
  setTimeout(() => target.classList.remove('tapped'), 170)

  const rect = target.getBoundingClientRect()
  const size = Math.max(rect.width, rect.height) * 1.5
  const x = e.clientX - rect.left - size / 2
  const y = e.clientY - rect.top - size / 2
  const ripple = document.createElement('span')
  ripple.className = 'tapRipple'
  ripple.style.width = size + 'px'
  ripple.style.height = size + 'px'
  ripple.style.left = x + 'px'
  ripple.style.top = y + 'px'
  target.appendChild(ripple)
  ripple.addEventListener('animationend', () => ripple.remove(), { once: true })
  setTimeout(() => ripple.remove(), 480)
})

/* ---------- Custom Branded Dropdowns (enhances native <select>) ---------- */
let dropdownGlobalsBound = false
function closeAllDropdowns(exceptWrap = null) {
  document.querySelectorAll('.csWrap.open').forEach((w) => {
    if (w === exceptWrap) return
    w.classList.remove('open', 'csUp', 'csRight')
    const btn = w.querySelector('.csBtn')
    if (btn) btn.setAttribute('aria-expanded', 'false')
  })
}

function bindDropdownGlobals() {
  if (dropdownGlobalsBound) return
  dropdownGlobalsBound = true
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.csWrap')) closeAllDropdowns()
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const openWrap = document.querySelector('.csWrap.open')
      if (openWrap) {
        closeAllDropdowns()
        openWrap.querySelector('.csBtn')?.focus()
      }
    }
  })
}

function setupDropdowns(root = document) {
  bindDropdownGlobals()
  root.querySelectorAll('select').forEach((select) => {
    if (select.dataset.csEnhanced) return
    select.dataset.csEnhanced = '1'

    const wrap = document.createElement('div')
    wrap.className = 'csWrap' + (select.closest('.finder') ? ' csFinder' : '')
    select.parentNode.insertBefore(wrap, select)
    wrap.appendChild(select)
    select.classList.add('srSelect')
    select.tabIndex = -1
    select.setAttribute('aria-hidden', 'true')

    const trigger = document.createElement('button')
    trigger.type = 'button'
    trigger.className = 'csBtn'
    trigger.setAttribute('aria-haspopup', 'listbox')
    trigger.setAttribute('aria-expanded', 'false')

    const labelSpan = document.createElement('span')
    labelSpan.className = 'csLabel'
    const chevSpan = document.createElement('span')
    chevSpan.className = 'csChev'
    chevSpan.innerHTML = I('ChevronDown')
    trigger.append(labelSpan, chevSpan)

    const menu = document.createElement('div')
    menu.className = 'csMenu'
    menu.setAttribute('role', 'listbox')

    function syncUI() {
      const selectedOpt = select.options[select.selectedIndex] || select.options[0]
      labelSpan.textContent = selectedOpt ? selectedOpt.textContent : ''
      menu.innerHTML = ''
      ;[...select.options].forEach((opt, idx) => {
        const item = document.createElement('button')
        item.type = 'button'
        item.className = 'csOpt' + (idx === select.selectedIndex ? ' selected' : '')
        item.setAttribute('role', 'option')
        item.setAttribute('aria-selected', idx === select.selectedIndex ? 'true' : 'false')
        item.dataset.value = opt.value
        item.innerHTML = '<span>' + esc(opt.textContent) + '</span>' + (idx === select.selectedIndex ? I('Check') : '')
        item.addEventListener('click', (ev) => {
          ev.preventDefault()
          ev.stopPropagation()
          if (select.value !== opt.value) {
            select.value = opt.value
            select.dispatchEvent(new Event('input', { bubbles: true }))
            select.dispatchEvent(new Event('change', { bubbles: true }))
          }
          syncUI()
          closeAllDropdowns()
          trigger.focus()
        })
        menu.appendChild(item)
      })
    }

    function openMenu() {
      closeAllDropdowns(wrap)
      document.querySelectorAll('nav details[open]').forEach((d) => (d.open = false))
      wrap.classList.remove('csUp', 'csRight')
      wrap.classList.add('open')
      trigger.setAttribute('aria-expanded', 'true')

      const rect = trigger.getBoundingClientRect()
      const menuRect = menu.getBoundingClientRect()
      if (rect.bottom + menuRect.height + 16 > window.innerHeight && rect.top > menuRect.height + 16) {
        wrap.classList.add('csUp')
      }
      if (rect.left + menuRect.width + 12 > window.innerWidth) {
        wrap.classList.add('csRight')
      }
      const activeOpt = menu.querySelector('.csOpt.selected')
      if (activeOpt) activeOpt.scrollIntoView({ block: 'nearest' })
    }

    trigger.addEventListener('click', (ev) => {
      ev.preventDefault()
      ev.stopPropagation()
      if (wrap.classList.contains('open')) closeAllDropdowns()
      else openMenu()
    })

    trigger.addEventListener('keydown', (ev) => {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(ev.key)) {
        ev.preventDefault()
        if (!wrap.classList.contains('open')) {
          openMenu()
        } else {
          const opts = [...menu.querySelectorAll('.csOpt')]
          const curIdx = Math.max(0, select.selectedIndex)
          const nextIdx =
            ev.key === 'ArrowDown'
              ? Math.min(opts.length - 1, curIdx + 1)
              : ev.key === 'ArrowUp'
                ? Math.max(0, curIdx - 1)
                : curIdx
          if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
            select.selectedIndex = nextIdx
            select.dispatchEvent(new Event('input', { bubbles: true }))
            select.dispatchEvent(new Event('change', { bubbles: true }))
            syncUI()
            menu.querySelector('.csOpt.selected')?.scrollIntoView({ block: 'nearest' })
          } else {
            closeAllDropdowns()
          }
        }
      }
    })

    const parentLabel = wrap.closest('label')
    if (parentLabel && !parentLabel.dataset.csLabelBound) {
      parentLabel.dataset.csLabelBound = '1'
      parentLabel.addEventListener('click', (ev) => {
        if (ev.target.closest('.csWrap')) return
        ev.preventDefault()
        trigger.click()
      })
    }

    wrap.append(trigger, menu)
    syncUI()
  })
}

/* ---------- Crisp Editorial Toast Notification System ---------- */
function showToast(message, tone = 'info', title = '', opts = null) {
  const stack = document.querySelector('#toastStack')
  if (!stack) return
  const kind = tone === 'ok' || tone === 'success' ? 'ok' : tone === 'warn' || tone === 'warning' ? 'warn' : tone === 'error' ? 'error' : 'info'
  const glyph = {
    ok: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/></svg>',
    warn: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m12 4 9 16H3Z"/><path d="M12 10v4"/><path d="M12 17h.01"/></svg>',
    error: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
  }[kind]

  while (stack.children.length >= 3) stack.firstElementChild.remove()
  const hasAction = Boolean(opts && opts.actionLabel && typeof opts.onAction === 'function')
  const duration = hasAction ? 4800 : 3600
  const el = document.createElement('div')
  el.className = 'toast ' + kind
  el.setAttribute('role', kind === 'error' ? 'alert' : 'status')
  el.style.setProperty('--toast-ms', duration + 'ms')
  el.innerHTML =
    '<span class="toastBadge" aria-hidden="true">' + glyph + '</span>' +
    '<div class="toastBody">' +
      (title ? '<b class="toastTitle">' + esc(title) + '</b>' : '') +
      '<span class="toastMsg">' + esc(message) + '</span>' +
    '</div>' +
    (hasAction ? '<button type="button" class="toastAction">' + esc(opts.actionLabel) + '</button>' : '') +
    '<button type="button" class="toastClose" aria-label="Dismiss notification">' +
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>' +
    '</button>' +
    '<span class="toastProgress" aria-hidden="true"></span>'
  stack.appendChild(el)

  let remaining = duration
  let started = performance.now()
  let timer = setTimeout(dismiss, remaining)

  function dismiss() {
    clearTimeout(timer)
    if (el.dataset.closing) return
    el.dataset.closing = '1'
    el.classList.add('out')
    setTimeout(() => el.remove(), motionPref.matches ? 0 : 190)
  }

  if (hasAction) {
    el.querySelector('.toastAction').addEventListener('click', (ev) => {
      ev.stopPropagation()
      opts.onAction()
      dismiss()
    })
  }
  el.querySelector('.toastClose').addEventListener('click', (ev) => {
    ev.stopPropagation()
    dismiss()
  })
  el.addEventListener('mouseenter', () => {
    clearTimeout(timer)
    el.classList.add('paused')
    remaining = Math.max(700, remaining - (performance.now() - started))
  })
  el.addEventListener('mouseleave', () => {
    el.classList.remove('paused')
    started = performance.now()
    timer = setTimeout(dismiss, remaining)
  })
}

// Resilient image loader: retry any failed photo once without broken srcset
let imgRecoveryBound = false
function retryBrokenImage(img) {
  if (!img || img.tagName !== 'IMG' || img.dataset.imgRetried) return
  const baseSrc = img.getAttribute('src')
  if (!baseSrc || baseSrc.startsWith('data:')) return
  img.dataset.imgRetried = '1'
  img.removeAttribute('srcset')
  img.removeAttribute('sizes')
  const sep = baseSrc.includes('?') ? '&' : '?'
  setTimeout(() => {
    if (!img.isConnected || (img.complete && img.naturalWidth > 0)) return
    img.src = baseSrc + sep + 'r=' + Date.now()
  }, 300)
}
function bindImageRecovery() {
  if (imgRecoveryBound) return
  imgRecoveryBound = true
  document.addEventListener(
    'error',
    (e) => {
      if (e.target && e.target.tagName === 'IMG') retryBrokenImage(e.target)
    },
    true,
  )
}

// Keep off-screen galleries lazy while eagerly decoding visible & near-viewport images.
function prioritizeVisiblePhotos() {
  bindImageRecovery()
  let hasLead = document.querySelector('main img[fetchpriority="high"]')
  const cutoff = (window.innerHeight || 800) * 1.5
  for (const img of document.querySelectorAll('main img.photo')) {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) {
      retryBrokenImage(img)
    }
    const rect = img.getBoundingClientRect()
    if (rect.top >= cutoff || rect.bottom <= -100 || rect.left >= innerWidth || rect.right <= 0) continue
    if (!hasLead) {
      img.fetchPriority = 'high'
      hasLead = img
    }
    if (img.loading === 'lazy') img.loading = 'eager'
  }
}

/* ---------- GPU-Only Staggered Scroll Reveals ---------- */
function setupReveals() {
  revealObserver?.disconnect()
  prioritizeVisiblePhotos()
  const items = document.querySelectorAll(
    '.trip, .feature, .step, .parkCard, .conceptCard, .logCard, .tierCard, .statCard',
  )
  if (!items.length) return
  if (motionPref.matches || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('in'))
    return
  }
  const vh = window.innerHeight || 800
  let batchIdx = 0
  revealObserver = new IntersectionObserver(
    (entries) => {
      let step = 0
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const el = entry.target
        el.style.setProperty('--reveal-delay', Math.min(step, 5) * 35 + 'ms')
        el.classList.add('in')
        el.querySelectorAll('img.photo').forEach((img) => {
          if (img.loading === 'lazy') img.loading = 'eager'
          if (img.complete && img.naturalWidth === 0) retryBrokenImage(img)
        })
        revealObserver.unobserve(el)
        step++
      }
    },
    { rootMargin: '80px 0px 180px 0px', threshold: 0 },
  )
  items.forEach((el) => {
    const rect = el.getBoundingClientRect()
    if (rect.top < vh + 80) {
      el.classList.add('in')
    } else {
      el.classList.add('reveal')
      el.style.setProperty('--reveal-delay', Math.min(batchIdx % 6, 5) * 35 + 'ms')
      revealObserver.observe(el)
      batchIdx++
    }
  })
}

/* ---------- Interruptible WAAPI Smooth Accordions (.fold) ---------- */
function setupFoldMotion() {
  document.querySelectorAll('details.fold').forEach((details) => {
    if (details.dataset.foldBound) return
    details.dataset.foldBound = '1'
    const summary = details.querySelector('summary')
    const body = details.querySelector('.foldBody')
    if (!summary || !body) return
    let anim = null

    summary.addEventListener('click', (e) => {
      if (motionPref.matches || typeof body.animate !== 'function') return
      e.preventDefault()
      if (anim) anim.cancel()

      if (details.open) {
        const startH = body.offsetHeight
        anim = body.animate(
          [
            { height: startH + 'px', opacity: 1 },
            { height: '0px', opacity: 0 },
          ],
          { duration: 200, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
        )
        anim.onfinish = () => {
          details.open = false
          anim = null
        }
        anim.oncancel = () => {
          anim = null
        }
      } else {
        details.open = true
        const targetH = body.offsetHeight
        anim = body.animate(
          [
            { height: '0px', opacity: 0 },
            { height: targetH + 'px', opacity: 1 },
          ],
          { duration: 230, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
        )
        anim.onfinish = () => {
          anim = null
        }
        anim.oncancel = () => {
          anim = null
        }
      }
    })
  })
}

/* ---------- Sticky Itinerary Section Scroll-Spy ---------- */
function setupSubnavSpy() {
  subnavObserver?.disconnect()
  const nav = document.querySelector('.subnav')
  if (!nav) return
  const links = [...nav.querySelectorAll('a[data-jump]')]
  const sections = links.map((a) => document.getElementById(a.dataset.jump)).filter(Boolean)
  if (!sections.length) return

  function mark(id) {
    links.forEach((a) => a.classList.toggle('active', a.dataset.jump === id))
  }
  mark(sections[0].id)

  subnavObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
      if (visible.length) mark(visible[0].target.id)
    },
    { rootMargin: '-150px 0px -62% 0px', threshold: 0 },
  )
  sections.forEach((sec) => subnavObserver.observe(sec))
}

let filmCleanup = null

function setupFilm() {
  filmCleanup?.()
  filmCleanup = null
  assignStripDirections()
  syncStripImmediate()
  observer?.disconnect()
  const banner = document.querySelector('.banner, .experienceFilm')
  const isHome = current === 'home'
  const scene = isHome ? ['journey', 'tarangire', 'migration', 'zanzibar'][slide] : current
  const pair = films[banner?.dataset.film || scene]
  if (!banner || !pair) return
  banner.querySelectorAll('video,.filmToggle').forEach((el) => {
    if (el.tagName === 'VIDEO') {
      el.onended = null
      el.onerror = null
    }
    el.remove()
  })

  const FALLBACK_SLIDE_MS = 8500
  const video = document.createElement('video')
  video.loop = !isHome
  video.muted = true
  video.defaultMuted = true
  video.autoplay = true
  video.playsInline = true
  video.setAttribute('playsinline', '')
  video.setAttribute('webkit-playsinline', '')
  video.preload = 'auto'
  video.setAttribute('aria-hidden', 'true')
  banner.prepend(video)

  let visible = true
  let retriedVideo = false
  let fallbackMode = false
  let fallbackElapsed = 0
  let fallbackLast = performance.now()
  let lastVideoTime = -1
  let stallTicks = 0
  let advancing = false

  function slideProgress() {
    if (fallbackMode || !video.isConnected) {
      if (!stopped && visible && !document.hidden) {
        const now = performance.now()
        fallbackElapsed += Math.min(250, Math.max(0, now - fallbackLast))
        fallbackLast = now
      } else {
        fallbackLast = performance.now()
      }
      return Math.min(1, fallbackElapsed / FALLBACK_SLIDE_MS)
    }
    const d = video.duration
    if (Number.isFinite(d) && d > 0) return Math.min(1, video.currentTime / d)
    return 0
  }

  if (isHome && typeof heroTrail === 'function') heroTrail(banner, video, slideProgress)

  const control = document.createElement('button')
  control.type = 'button'
  control.className = 'filmToggle'
  const target = banner.querySelector('.slide')
  if (target) target.insertBefore(control, target.querySelector('button'))
  else banner.append(control)

  function triggerAdvance() {
    if (!isHome || advancing || stopped || !visible || document.hidden) return
    if (typeof advanceSlide !== 'function') return
    advancing = true
    advanceSlide(1)
  }

  function enterFallback() {
    if (fallbackMode) return
    fallbackMode = true
    fallbackLast = performance.now()
    video.classList.remove('playing')
    try {
      video.pause()
    } catch {}
    display()
  }

  function display() {
    const paused = stopped || (!fallbackMode && video.paused && video.isConnected)
    control.setAttribute('aria-label', paused ? 'Play background video' : 'Pause background video')
    control.innerHTML =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' +
      (paused ? 'M7 4L20 12 7 20Z' : 'M6 4h4v16H6zM14 4h4v16h-4z') +
      '"/></svg>'
  }

  function loadVideoSrc(bust = false) {
    const mobileFilm = portrait.matches && !banner.hasAttribute('data-landscape')
    const base = '/media/' + pair[mobileFilm ? 1 : 0] + '.mp4'
    video.preload = 'auto'
    video.src = bust ? base + '?r=' + Date.now() : base
    video.load()
  }

  function update() {
    if (!visible || stopped || document.hidden) {
      if (!fallbackMode) {
        try {
          video.pause()
        } catch {}
      }
      fallbackLast = performance.now()
      display()
      return
    }
    if (fallbackMode) {
      fallbackLast = performance.now()
      display()
      return
    }
    if (isHome && video.ended) {
      triggerAdvance()
      return
    }
    if (!video.src) loadVideoSrc(false)
    video.play().catch(() => {
      if (isHome) enterFallback()
      else display()
    })
  }

  video.onplaying = () => {
    fallbackMode = false
    stallTicks = 0
    video.classList.add('playing')
    display()
  }
  video.onpause = display
  video.onended = () => {
    display()
    if (isHome && !stopped && visible && !document.hidden) triggerAdvance()
  }
  video.onerror = () => {
    if (!retriedVideo) {
      retriedVideo = true
      loadVideoSrc(true)
      video.play().catch(() => {
        if (isHome) enterFallback()
      })
      return
    }
    video.remove()
    if (isHome) enterFallback()
    else control.remove()
  }

  control.onclick = () => {
    if (fallbackMode) {
      stopped = !stopped
      fallbackLast = performance.now()
      display()
      return
    }
    stopped = !video.paused
    update()
  }

  const watchdog = isHome
    ? setInterval(() => {
        if (!banner.isConnected || current !== 'home') {
          clearInterval(watchdog)
          return
        }
        if (stopped || !visible || document.hidden) {
          fallbackLast = performance.now()
          return
        }
        if (fallbackMode) {
          const now = performance.now()
          fallbackElapsed += Math.min(1200, Math.max(0, now - fallbackLast))
          fallbackLast = now
          if (fallbackElapsed >= FALLBACK_SLIDE_MS) triggerAdvance()
          return
        }
        if (video.ended) {
          triggerAdvance()
          return
        }
        const t = video.currentTime
        if (video.paused || video.readyState < 2 || Math.abs(t - lastVideoTime) < 0.02) {
          stallTicks++
          if (stallTicks === 2) {
            video.play().catch(() => enterFallback())
          } else if (stallTicks >= 4) {
            enterFallback()
          }
        } else {
          stallTicks = 0
          lastVideoTime = t
        }
      }, 1000)
    : 0

  const onVis = () => {
    if (!banner.isConnected) return
    if (document.hidden) {
      if (!fallbackMode) {
        try {
          video.pause()
        } catch {}
      }
      fallbackLast = performance.now()
    } else if (!stopped && visible) {
      update()
    }
  }
  document.addEventListener('visibilitychange', onVis)

  observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible && isHome && video.ended && !stopped) {
      triggerAdvance()
      return
    }
    update()
  })
  observer.observe(banner)

  filmCleanup = () => {
    if (watchdog) clearInterval(watchdog)
    document.removeEventListener('visibilitychange', onVis)
    observer?.disconnect()
  }

  const rect = banner.getBoundingClientRect()
  if (rect.bottom > 0 && rect.top < window.innerHeight) update()
  display()
}

motionPref.onchange = () => {
  stopped = motionPref.matches
  setupFilm()
  setupReveals()
}
portrait.onchange = () => setupFilm()
