// English remains the source for catalogue IDs, form data and search. Only
// display strings change, so a language change never needs to rebuild a form.
const languageKey = 'preferred-language'
const languageCode = index => languages[index][2].toLowerCase()
const languageRoots = '#screen, dialog, #toastStack, #backToTop, head title'
const translatedAttributes = ['title', 'alt', 'placeholder', 'aria-label']
const originals = new WeakMap()
let dictionary = null
let languageRequest = 0

function localText(source) {
  if (!dictionary || !source) return source
  const text = source.trim().replace(/\s+/g, ' ')
  const lookup = key => Object.hasOwn(dictionary, key) ? dictionary[key] : key
  // Match templates before catalogue copy so counts and references stay accurate.
  const ref = text.match(/^Route reference \(([A-Z]\d+)\)\./)
  if (ref) return lookup(text.replace(ref[1], '{id}')).replace('{id}', ref[1])
  const toast = text.match(/^(Saved|Removed|Loaded) “(.+)” /)
  if (toast) return lookup(toast[1]) + ' · ' + lookup(toast[2])
  const search = text.match(/^Showing (\d+) (.+) trips?(.*)$/)
  if (search) {
    const count = localText(search[1] + (search[1] === '1' ? ' trip' : ' trips'))
    return [lookup('Showing'), localText(search[2]), count, ...search[3].split(' · ').filter(Boolean).map(localText)].join(' · ')
  }
  if (/^Loaded \d+ saved /.test(text)) return lookup('Loaded')
  if (/^Cleared \d+ saved /.test(text)) return lookup('Saved trips cleared')
  const more = text.match(/^(.+) \+(\d+)$/)
  if (more) return localText(more[1]) + ' +' + more[2]
  const number = text.match(/^(\d+(?:[–-]\d+|\+)?) (trips?|days?|places?|safaris?|adults?|children|child|travellers?|guests|months|countries|country|selected|nights?|itineraries|itinerary)$/)
  if (number) {
    const [, count, noun] = number
    if (noun === 'selected') return lookup('selected') + ' · ' + count
    if (languageCode(locale) === 'ru') {
      const forms = { trips: ['тур', 'тура'], places: ['место', 'места'], days: ['день', 'дня'], countries: ['страна', 'страны'] }
      const form = new Intl.PluralRules('ru').select(Number(count))
      if (forms[noun] && form !== 'many') return count + ' ' + forms[noun][form === 'one' ? 0 : 1]
    }
    return count + (/^(zh|ja|ko)$/.test(languageCode(locale)) ? '' : ' ') + lookup(noun)
  }
  const step = text.match(/^(Step )?(\d+) of (\d+)(\.?)$/)
  if (step) return (step[1] ? lookup('Step') + ' ' : '') + step[2] + ' ' + lookup('of') + ' ' + step[3] + step[4]
  const day = text.match(/^Day (\d+)$/)
  if (day) return ({ zh: '第' + day[1] + '天', ja: day[1] + '日目', ko: day[1] + '일차' })[languageCode(locale)] || lookup('Day') + ' ' + day[1]
  const nights = text.match(/^(\d+ nights?)\)$/)
  if (nights) return localText(nights[1]) + ')'
  if (text.startsWith('From $')) return lookup('From') + text.slice(4)
  if (text.startsWith('Reference ')) return lookup('Reference') + text.slice(9)
  if (text.startsWith('Language • ')) return lookup('Language') + text.slice(8)
  const date = text.match(/^([A-Z][a-z]+) (?:(\d{1,2}), )?(\d{4})$/)
  if (date && FP_MONTH_NAMES.includes(date[1])) {
    return new Date(+date[3], FP_MONTH_NAMES.indexOf(date[1]), Number(date[2]) || 1)
      .toLocaleDateString(languageCode(locale), { month: 'long', year: 'numeric', day: date[2] ? 'numeric' : undefined })
  }
  if (text.includes(' · ') && (/^(Step |Flexible |[\d+–-]+ )/.test(text) || !Object.hasOwn(dictionary, text))) {
    return text.split(' · ').map(localText).join(' · ')
  }
  const monthDay = text.match(/^(?:Start: )?([A-Z][a-z]{2}) \d+/)
  if (monthDay && FP_MONTH_SHORT.includes(monthDay[1])) {
    return text.replace(/Start: |\(pick return date\)|\b[A-Z][a-z]{2} \d+\b| to | \- /g, match => {
      if (match === 'Start: ') return lookup('Start date') + ' · '
      if (match === '(pick return date)') return '(' + lookup('Pick return date') + ')'
      if (match.startsWith(' ')) return ' – '
      const [month, day] = match.split(' ')
      return new Date(2024, FP_MONTH_SHORT.indexOf(month), +day)
        .toLocaleDateString(languageCode(locale), { month: 'short', day: 'numeric' })
    }).replace(/\d+ days?/, localText)
  }
  if (Object.hasOwn(dictionary, text)) return lookup(text)
  const count = text.match(/^(.+) \((\d+)\)$/)
  if (count) return lookup(count[1]) + ' (' + count[2] + ')'
  if (text.includes(', ')) return text.split(', ').map(lookup).join(', ')
  if (text.includes(' & ')) return text.split(' & ').map(lookup).join(' & ')
  return source
}

function matchesSearch(query, ...terms) {
  const matches = values => values.join(' ').toLowerCase().includes(query)
  return matches(terms) || (dictionary && matches(terms.map(term => localText(String(term || '')))))
}

function translateValue(node, attribute = '') {
  const value = attribute ? node.getAttribute(attribute) : node.data
  if (!value) return
  const record = originals.get(node) || {}
  const old = record[attribute]
  // Controls may update existing labels in place between language changes.
  const source = old?.output === value ? old.source : value
  const raw = source.trim()
  if (!raw) return
  const output = source.replace(raw, () => localText(raw))
  if (value === output) return
  record[attribute] = { source, output }
  originals.set(node, record)
  if (attribute) node.setAttribute(attribute, output)
  else node.data = output
}

function translateTree(root) {
  if (root.nodeType === Node.TEXT_NODE) {
    if (!root.parentElement?.closest('textarea, [translate="no"], script, style')) translateValue(root)
    return
  }
  if (root.nodeType !== Node.ELEMENT_NODE || root.closest('[translate="no"], script, style')) return
  for (const attr of translatedAttributes) if (root.hasAttribute(attr)) translateValue(root, attr)
  if (root.matches('svg, textarea, input, img, video, canvas')) return
  for (const child of root.childNodes) translateTree(child)
}

// Process just newly rendered fragments (filters, dialogs, slides, map cards).
const languageObserver = new MutationObserver(changes => {
  for (const change of changes) {
    if (change.type === 'attributes') translateValue(change.target, change.attributeName)
    else if (change.type === 'characterData') translateTree(change.target)
    else for (const node of change.addedNodes) if (node.isConnected) translateTree(node)
  }
  // Discard the text/attribute writes from this pass.
  languageObserver.takeRecords()
})

function localizePage() {
  languageObserver.disconnect()
  document.documentElement.lang = languageCode(locale)
  document.documentElement.dir = languageCode(locale) === 'ar' ? 'rtl' : 'ltr'
  document.querySelectorAll(languageRoots).forEach(root => {
    translateTree(root)
    if (dictionary) languageObserver.observe(root, {
      childList: true, subtree: true, characterData: true, attributeFilter: translatedAttributes,
    })
  })
}

async function chooseLanguage(index, initial = false) {
  if (!languages[index]) return
  const request = ++languageRequest
  const code = languageCode(index)
  const picker = initial ? null : document.querySelector('dialog.langDialog[open]')
  picker?.setAttribute('aria-busy', 'true')
  let messages = null
  try {
    if (index) {
      const response = await fetch('/assets/languages/' + code + '.json')
      if (!response.ok) throw new Error('Language unavailable')
      messages = await response.json()
      if (!messages['Choose a language']) throw new Error('Incomplete dictionary')
    }
  } catch {
    if (request === languageRequest) {
      const error = 'Could not load this language. Please try again.'
      const status = picker?.querySelector('output')
      if (status) status.textContent = error
      else showToast(error, 'error')
    }
    return
  } finally {
    if (request === languageRequest) picker?.removeAttribute('aria-busy')
  }
  if (request !== languageRequest) return
  dictionary = messages
  locale = index
  if (!initial) {
    try { localStorage.setItem(languageKey, code) } catch { /* session only */ }
    if (picker?.classList.contains('langDialog')) picker.close()
  }
  document.querySelectorAll('.lang').forEach(el => {
    const focused = document.activeElement === el
    const parent = el.parentElement
    el.outerHTML = langBtn()
    if (focused) parent.querySelector('.lang').focus({ preventScroll: true })
  })
  localizePage()
  if (!initial && !motionPref.matches) {
    document.querySelector('main')?.animate([{ opacity: .84 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' })
  }
}

function restoreLanguage() {
  let index = 0
  try {
    const code = localStorage.getItem(languageKey)
    index = code ? languages.findIndex((_, i) => languageCode(i) === code) : Number(sessionStorage.getItem(languageKey))
  } catch { /* use English when browser storage is disabled */ }
  if (index > 0) chooseLanguage(index, true)
}
