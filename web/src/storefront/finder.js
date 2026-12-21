/* ==========================================================================
   Nashivai Safaris: Interactive Trip Finder Bar, Modal & Quote Controls
   Country SVG flags, unified seasonal month + exact-date range calendar,
   and tactile Adults/Children travellers stepper.
   ========================================================================== */

const FP_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
const FP_MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const FP_WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

const COUNTRY_META = Object.fromEntries(profiles.map(({id, flag, highlight, months}) =>
  [id, {flag, highlight, seasons: months}],
))
const PLAN_COUNTRY_PLACES = countryPlaces

const SEASON_LABELS = { peak: 'Peak season', great: 'Great time to visit', good: 'Shoulder season', green: 'Green season' }

// UI state for interactive finder bar, modal & inline planner
// Searches are temporary. Only edits made in the planner should update its saved draft.
let finderSelection
const plannerCalendar = { calYear: new Date().getFullYear(), calMonth: new Date().getMonth() }
let fpState
resetFinder()

function resetFinder() {
  finderSelection = tripPreferences()
  fpState = {
    openBar: '', mobileTab: '', modalWhenOpen: false,
    justOpened: false, mobileJustOpened: false, modalWhenJustOpened: false,
    calYear: new Date().getFullYear(), calMonth: new Date().getMonth(),
  }
}

function ensurePlanExtras() {
  if (typeof plan !== 'object' || !plan) return
  if (!Number.isFinite(plan.adults)) plan.adults = 2
  if (!Number.isFinite(plan.children)) plan.children = 0
  if (!plan.dateMode) plan.dateMode = 'flexible'
  if (typeof plan.startDate !== 'string') plan.startDate = ''
  if (typeof plan.endDate !== 'string') plan.endDate = ''
  if (!COUNTRY_META[destination]) destination = 'tanzania'
  if (!Array.isArray(plan.countries)) {
    plan.countries = [destination]
  } else {
    plan.countries = [...new Set(plan.countries.filter((c) => COUNTRY_META[c]))]
    if (!plan.countries.length) plan.countries = [destination]
  }
  destination = plan.countries[0]
  if (!Array.isArray(plan.months)) {
    plan.months = []
  } else {
    plan.months = [...new Set(plan.months.filter((m) => Number.isInteger(m) && m >= 0 && m < 12))].sort((a, b) => a - b)
  }
  if (plan.dateMode === 'month' && !plan.months.length && typeof plan.month === 'string') {
    const parsed = plan.month
      .split(',')
      .map((s) => FP_MONTH_NAMES.indexOf(s.trim()))
      .filter((idx) => idx >= 0)
    if (parsed.length) plan.months = [...new Set(parsed)].sort((a, b) => a - b)
  }
}

function fpSelectedCountries() {
  return finderSelection.countries
}

function fpSelectedTripsCount(ids = fpSelectedCountries()) {
  return ids.reduce((sum, id) => sum + fpCountryCount(id), 0)
}

function fpCountriesText(compact = false) {
  const ids = fpSelectedCountries()
  const totalCountries = Object.keys(COUNTRY_META).length
  if (ids.length >= totalCountries) return 'All Africa'
  if (ids.length === 1) return countryNames[ids[0]] || ids[0]
  if (ids.length === 2) {
    return compact
      ? (countryNames[ids[0]] || ids[0]) + ' +1'
      : (countryNames[ids[0]] || ids[0]) + ', ' + (countryNames[ids[1]] || ids[1])
  }
  return (countryNames[ids[0]] || ids[0]) + ' +' + (ids.length - 1)
}

function fpCountriesListLabel(ids = fpSelectedCountries()) {
  const totalCountries = Object.keys(COUNTRY_META).length
  if (ids.length >= totalCountries) return 'All Africa'
  const namesList = ids.map((id) => countryNames[id] || id)
  if (namesList.length === 1) return namesList[0]
  if (namesList.length === 2) return namesList[0] + ' & ' + namesList[1]
  return namesList.slice(0, 2).join(', ') + ' +' + (namesList.length - 2)
}

function fpFlagsTriggerMarkup(ids = fpSelectedCountries()) {
  if (ids.length === 1) {
    const meta = COUNTRY_META[ids[0]] || COUNTRY_META.tanzania
    return '<span class="fpFlagWrap">' + flag(meta.flag) + '</span>'
  }
  const shown = ids.slice(0, 3)
  return (
    '<span class="fpFlagStack" aria-hidden="true">' +
    map(shown, (id) => {
      const meta = COUNTRY_META[id] || COUNTRY_META.tanzania
      return '<span class="fpFlagChip">' + flag(meta.flag) + '</span>'
    }) +
    '</span>'
  )
}

function fpIso(year, month, day) {
  return (
    String(year) +
    '-' +
    String(month + 1).padStart(2, '0') +
    '-' +
    String(day).padStart(2, '0')
  )
}

function fpParseIso(str) {
  if (!str) return null
  const [y, m, d] = str.split('-').map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

function fpTodayIso() {
  const now = new Date()
  return fpIso(now.getFullYear(), now.getMonth(), now.getDate())
}

function fpFormatShortDate(str) {
  const dt = fpParseIso(str)
  if (!dt) return ''
  return FP_MONTH_SHORT[dt.getMonth()] + ' ' + dt.getDate()
}

function fpTripDays(selection) {
  const s = fpParseIso(selection.startDate)
  const e = fpParseIso(selection.endDate)
  if (!s || !e) return 0
  const diff = Math.round((e - s) / 86400000)
  return diff >= 0 ? diff + 1 : 0
}

function fpSyncPlanLabels(selection = finderSelection) {
  const total = selection.adults + selection.children
  if (selection.children === 0 && selection.adults === 1) selection.group = 'Solo'
  else if (total >= 6) selection.group = '6+ travellers'
  else selection.group = total + ' travellers'

  if (selection.dateMode === 'exact' && selection.startDate) {
    const dt = fpParseIso(selection.startDate)
    selection.months = []
    selection.month = dt ? FP_MONTH_NAMES[dt.getMonth()] : months[0]
  } else if (selection.dateMode === 'month' && selection.months.length) {
    selection.month = selection.months.map((i) => FP_MONTH_NAMES[i]).join(', ')
  } else {
    selection.dateMode = 'flexible'
    selection.months = []
    selection.month = months[0]
  }
}

function fpTravellersText(long = false, selection = finderSelection) {
  const aLabel = selection.adults === 1 ? '1 adult' : selection.adults + ' adults'
  if (long || selection.children > 0) {
    const cLabel = selection.children === 1 ? '1 child' : selection.children + ' children'
    return aLabel + ' \u00b7 ' + cLabel
  }
  return aLabel
}

function fpTravellersCompact() {
  const selection = finderSelection
  if (selection.children > 0) {
    const total = selection.adults + selection.children
    return total + ' guests'
  }
  return selection.adults === 1 ? '1 adult' : selection.adults + ' adults'
}

function fpActiveSeason(countryId, selection = finderSelection) {
  const meta = COUNTRY_META[countryId] || COUNTRY_META.tanzania
  if (selection.dateMode === 'month' && selection.months.length) {
    const idx = selection.months[0]
    if (idx >= 0) return { idx, ...meta.seasons[idx] }
  }
  if (selection.dateMode === 'exact' && selection.startDate) {
    const dt = fpParseIso(selection.startDate)
    if (dt) return { idx: dt.getMonth(), ...meta.seasons[dt.getMonth()] }
  }
  return null
}

function fpWhenText(compact = false, selection = finderSelection) {
  if (selection.dateMode === 'exact' && selection.startDate) {
    const s = fpFormatShortDate(selection.startDate)
    if (selection.endDate) {
      const e = fpFormatShortDate(selection.endDate)
      return compact ? s + ' - ' + e : s + ' to ' + e
    }
    return s
  }
  if (selection.dateMode === 'month' && selection.months.length) {
    if (selection.months.length === 1) {
      const idx = selection.months[0]
      const season = fpActiveSeason(selection.countries[0], selection)
      if (compact) return FP_MONTH_SHORT[idx]
      return season ? FP_MONTH_NAMES[idx] + ' \u00b7 ' + season.tag : FP_MONTH_NAMES[idx]
    }
    if (selection.months.length === 2) {
      return FP_MONTH_SHORT[selection.months[0]] + ', ' + FP_MONTH_SHORT[selection.months[1]]
    }
    if (selection.months.length === 3) {
      return compact
        ? FP_MONTH_SHORT[selection.months[0]] + ', ' + FP_MONTH_SHORT[selection.months[1]] + ' +1'
        : selection.months.map((i) => FP_MONTH_SHORT[i]).join(', ')
    }
    return compact
      ? selection.months.length + ' months'
      : FP_MONTH_SHORT[selection.months[0]] + ', ' + FP_MONTH_SHORT[selection.months[1]] + ' +' + (selection.months.length - 2)
  }
  return compact ? 'Flexible' : 'Flexible dates'
}

function fpCountryCount(id) {
  return typeof tripsForCountry === 'function' ? tripsForCountry(id).length : 0
}

/* ---------- Reusable Panel Markup ---------- */

function fpCountryCards(variant = 'pop') {
  const selection = variant === 'plan' ? plan : finderSelection
  return (
    '<div class="fpCountryGrid ' +
    (variant === 'modal' ? 'isModal' : variant === 'plan' ? 'isPlan' : '') +
    '">' +
    entries(COUNTRY_META, (id, meta) => {
      const name = countryNames[id] || id
      const count = fpCountryCount(id)
      const active = selection.countries.includes(id)
      const actionKey = variant === 'plan' ? 'planCountry:' + id : 'country:' + id
      return (
        '<button type="button" class="fpCountryOpt' +
        (active ? ' on' : '') +
        '" data-fp="' +
        actionKey +
        '" aria-pressed="' +
        active +
        '">' +
        flag(meta.flag) +
        '<span class="fpCountryText"><b>' +
        esc(name) +
        '</b><small>' +
        (variant === 'modal' ? count + (count === 1 ? ' trip' : ' trips') : esc(meta.highlight)) +
        '</small></span>' +
        (variant === 'pop'
          ? '<span class="fpCountryCount">' + (active ? I('Check') : '') + count + '</span>'
          : active
            ? '<span class="fpCountryCheck">' + I('Check') + '</span>'
            : variant === 'plan'
              ? '<span class="fpCountryCount">' + count + '</span>'
              : '') +
        '</button>'
      )
    }) +
    '</div>'
  )
}

function fpSeasonTipMarkup(countryId = destination, idx = fpState.calMonth) {
  const meta = COUNTRY_META[countryId] || COUNTRY_META.tanzania
  const countryLabel = countryNames[countryId] || 'Tanzania'
  const season = meta.seasons[idx]
  return (
    '<div class="fpSeasonTip"><b>' +
    esc(countryLabel) + ' in ' + FP_MONTH_NAMES[idx] +
    '</b><span>' + SEASON_LABELS[season.tone] + '</span><br>' +
    esc(season.tip) +
    '</div>'
  )
}

function fpCalendarMarkup(selection) {
  const calendar = selection === plan ? plannerCalendar : fpState
  const y = calendar.calYear
  const m = calendar.calMonth
  const today = fpTodayIso()
  const now = new Date()
  const canPrev = y > now.getFullYear() || (y === now.getFullYear() && m > now.getMonth())

  const firstDay = new Date(y, m, 1)
  const leading = (firstDay.getDay() + 6) % 7
  const daysInMonth = new Date(y, m + 1, 0).getDate()

  let cells = ''
  for (let i = 0; i < leading; i++) cells += '<span class="fpCalPad" aria-hidden="true"></span>'
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = fpIso(y, m, d)
    const isPast = iso < today
    const isStart = selection.dateMode === 'exact' && selection.startDate === iso
    const isEnd = selection.dateMode === 'exact' && selection.endDate === iso
    const inRange =
      selection.dateMode === 'exact' &&
      selection.startDate &&
      selection.endDate &&
      iso > selection.startDate &&
      iso < selection.endDate
    const cls =
      'fpCalDay' +
      (iso === today ? ' isToday' : '') +
      (isStart ? ' isStart' : '') +
      (isEnd ? ' isEnd' : '') +
      (inRange ? ' inRange' : '')
    cells +=
      '<button type="button" class="' +
      cls +
      '" data-fp="date:' +
      iso +
      '"' +
      (isPast ? ' disabled' : '') +
      ' aria-pressed="' + Boolean(isStart || isEnd || inRange) + '"' +
      (iso === today ? ' aria-current="date"' : '') +
      ' aria-label="' +
      FP_MONTH_NAMES[m] +
      ' ' +
      d +
      ', ' +
      y +
      '">' +
      d +
      '</button>'
  }

  const days = fpTripDays(selection)
  const rangeText =
    selection.dateMode === 'exact' && selection.startDate
      ? selection.endDate
        ? fpFormatShortDate(selection.startDate) +
          ' to ' +
          fpFormatShortDate(selection.endDate) +
          ' (' +
          days +
          (days === 1 ? ' day' : ' days') +
          (days > 1 ? ' \u00b7 ' + (days - 1) + (days - 1 === 1 ? ' night' : ' nights') : '') +
          ')'
        : 'Start: ' + fpFormatShortDate(selection.startDate) + ' (pick return date)'
      : 'Choose your arrival and return dates'

  return (
    '<div class="fpCal">' +
    '<div class="fpCalNav">' +
    '<button type="button" class="fpIconBtn" data-fp="cal:-1" aria-label="Previous month"' +
    (canPrev ? '' : ' disabled') +
    '>' +
    I('ChevronLeft') +
    '</button>' +
    '<div class="fpCalTitle"><b>' +
    FP_MONTH_NAMES[m] +
    ' ' +
    y +
    '</b></div>' +
    '<button type="button" class="fpIconBtn" data-fp="cal:1" aria-label="Next month">' +
    I('ChevronRight') +
    '</button>' +
    '</div>' +
    '<div class="fpCalWeek">' +
    map(FP_WEEKDAYS, (w) => '<span>' + w + '</span>') +
    '</div>' +
    '<div class="fpCalGrid">' +
    cells +
    '</div>' +
    '<div class="fpCalFoot"><span>' +
    esc(rangeText) +
    '</span>' +
    (selection.dateMode === 'exact' && selection.startDate
      ? '<button type="button" class="fpTextBtn" data-fp="flex">Clear</button>'
      : '') +
    '</div></div>'
  )
}

function fpWhenBodyMarkup(variant = 'pop') {
  const selection = variant === 'plan' ? plan : finderSelection
  const calendar = selection === plan ? plannerCalendar : fpState
  const countryId = selection.countries[0]
  const meta = COUNTRY_META[countryId] || COUNTRY_META.tanzania
  const isFlex = selection.dateMode === 'flexible'
  const exactStartMonth = selection.dateMode === 'exact' && selection.startDate ? fpParseIso(selection.startDate)?.getMonth() : -1
  const exactEndMonth = selection.dateMode === 'exact' && selection.endDate ? fpParseIso(selection.endDate)?.getMonth() : -1

  return (
    '<div class="fpUnifiedGrid' +
    (variant === 'modal' ? ' isModal' : variant === 'plan' ? ' isPlan' : '') +
    '">' +
    '<div class="fpUnifiedMonths">' +
    '<div class="fpMonthNav"><span class="fpMonthNavLeft"><b>Travel month</b>' +
    (selection.dateMode === 'month' && selection.months.length > 0
      ? '<span class="fpSelCount">' + selection.months.length + ' selected</span>'
      : '') +
    '</span>' +
    '<button type="button" class="fpFlexBtn" data-fp="flex" aria-pressed="' +
    isFlex +
    '"><span aria-hidden="true">' + (isFlex ? I('Check') : '') + '</span>Flexible dates</button></div>' +
    '<div class="fpMonthGrid">' +
    map(FP_MONTH_NAMES, (mName, i) => {
      const s = meta.seasons[i]
      const activeMonth = selection.dateMode === 'month' && selection.months.includes(i)
      const hasExact = i === exactStartMonth || i === exactEndMonth
      return (
        '<button type="button" class="fpMonthCell' +
        (activeMonth || hasExact ? ' on' : '') +
        '" data-fp="month:' +
        i +
        '" data-month-idx="' +
        i +
        '" aria-pressed="' +
        (activeMonth || hasExact) +
        '">' +
        '<b>' +
        FP_MONTH_SHORT[i] +
        '</b>' +
        '<small>' +
        esc(s.tag) +
        '</small>' +
        (activeMonth ? '<span class="fpMonthCheck" aria-hidden="true">' + I('Check') + '</span>' : '') +
        '</button>'
      )
    }) +
    '</div></div>' +
    '<div class="fpUnifiedCal">' +
    fpCalendarMarkup(selection) +
    '</div></div>' +
    '<div class="fpWhenFoot"><div class="fpTipSlot">' +
    fpSeasonTipMarkup(countryId, calendar.calMonth) +
    '</div>' +
    (variant === 'plan' || variant === 'sheet' ? '' : '<button type="button" class="fpDone" data-fp="done">Done</button>') +
    '</div>'
  )
}

function fpStepperMarkup(compact = false, selection = finderSelection) {
  const presets = [
    ['Solo', 1, 0],
    ['Couple', 2, 0],
    ['Family', 2, 2],
    ['Group', 4, 0],
  ]
  const row = (key, titleText, sub, val, min, max) =>
    '<div class="fpStepRow">' +
    '<div><b>' +
    titleText +
    '</b><small>' +
    sub +
    '</small></div>' +
    '<div class="fpStepper">' +
    '<button type="button" class="fpStepBtn" data-fp="step:' +
    key +
    ':-1" aria-label="Decrease ' +
    titleText.toLowerCase() +
    '"' +
    (val <= min ? ' disabled' : '') +
    '>' +
    I('Minus') +
    '</button>' +
    '<span class="fpStepVal">' +
    val +
    '</span>' +
    '<button type="button" class="fpStepBtn" data-fp="step:' +
    key +
    ':1" aria-label="Increase ' +
    titleText.toLowerCase() +
    '"' +
    (val >= max ? ' disabled' : '') +
    '>' +
    I('Plus') +
    '</button>' +
    '</div></div>'

  return (
    (!compact
      ? '<div class="fpPresets">' +
        map(presets, ([lbl, a, c]) => {
          const on = selection.adults === a && selection.children === c
          return (
            '<button type="button" class="fpPreset' +
            (on ? ' on' : '') +
            '" data-fp="preset:' +
            a +
            ':' +
            c +
            '">' +
            lbl +
            '</button>'
          )
        }) +
        '</div>'
      : '') +
    row('adults', 'Adults', 'Ages 18+', selection.adults, 1, 12) +
    row('children', 'Children', 'Ages 2 to 17', selection.children, 0, 8) +
    (!compact
      ? '<p class="fpPrivateNote">Private 4x4 safari vehicle for your group only.</p>'
      : '')
  )
}

/* ---------- Landing Floating #finder Bar ---------- */

function fpTriggerMarkup(key) {
  const open = fpState.openBar === key
  const enterCls = open && fpState.justOpened ? ' isEntering' : ''

  if (key === 'where') {
    const selected = fpSelectedCountries()
    const count = fpSelectedTripsCount(selected)
    return (
      '<div class="fpField' +
      (open ? ' fpOpen' : '') +
      '" data-fp-field="where">' +
      '<button type="button" class="fpTrigger" data-fp="toggle:where" aria-expanded="' +
      open +
      '" aria-controls="fpPopWhere">' +
      fpFlagsTriggerMarkup(selected) +
      '<span class="fpMeta"><span class="fpLabel">Where?</span>' +
      '<span class="fpValue"><strong>' +
      esc(fpCountriesText(false)) +
      '</strong><small class="fpSub">' +
      count +
      (count === 1 ? ' trip' : ' trips') +
      '</small></span></span>' +
      '<span class="fpChev">' +
      I('ChevronDown') +
      '</span></button>' +
      '<div class="fpPop fpPopWhere' +
      enterCls +
      '" id="fpPopWhere" role="dialog" aria-label="Choose destinations">' +
      '<div class="fpPopHead"><b>Choose destinations</b><span>' +
      (selected.length > 1 ? selected.length + ' selected' : 'Select one or more') +
      '</span></div>' +
      fpCountryCards('pop') +
      '<div class="fpWhereFoot"><span class="fpWhereSum fpTabNums">' +
      count +
      (count === 1 ? ' trip' : ' trips') +
      ' \u00b7 ' +
      selected.length +
      (selected.length === 1 ? ' country' : ' countries') +
      '</span><button type="button" class="fpDone" data-fp="doneWhere">Done</button></div>' +
      '</div></div>'
    )
  }

  if (key === 'when') {
    return (
      '<div class="fpField fpFieldWide' +
      (open ? ' fpOpen' : '') +
      '" data-fp-field="when">' +
      '<button type="button" class="fpTrigger" data-fp="toggle:when" aria-expanded="' +
      open +
      '" aria-controls="fpPopWhen">' +
      '<span class="fpIconWrap">' +
      I('CalendarDays') +
      '</span>' +
      '<span class="fpMeta"><span class="fpLabel">When?</span>' +
      '<span class="fpValue">' +
      '<strong>' +
      esc(fpWhenText(false)) +
      '</strong></span></span>' +
      '<span class="fpChev">' +
      I('ChevronDown') +
      '</span></button>' +
      '<div class="fpPop fpPopWhen' +
      enterCls +
      '" id="fpPopWhen" role="dialog" aria-label="Choose travel season, month or exact dates">' +
      fpWhenBodyMarkup('pop') +
      '</div></div>'
    )
  }

  return (
    '<div class="fpField' +
    (open ? ' fpOpen' : '') +
    '" data-fp-field="guests">' +
    '<button type="button" class="fpTrigger" data-fp="toggle:guests" aria-expanded="' +
    open +
    '" aria-controls="fpPopGuests">' +
    '<span class="fpIconWrap">' +
    I('UsersRound') +
    '</span>' +
    '<span class="fpMeta"><span class="fpLabel">Who\u2019s going?</span>' +
    '<span class="fpValue fpTabNums"><strong>' +
    esc(fpTravellersText(false)) +
    '</strong></span></span>' +
    '<span class="fpChev">' +
    I('ChevronDown') +
    '</span></button>' +
    '<div class="fpPop fpPopGuests' +
    enterCls +
    '" id="fpPopGuests" role="dialog" aria-label="Select number of travellers">' +
    '<div class="fpPopHead"><b>Who is travelling?</b><span class="fpTabNums">' +
    esc(fpTravellersText(true)) +
    '</span></div>' +
    fpStepperMarkup(false) +
    '</div></div>'
  )
}

function fpMobileSheetMarkup() {
  if (!fpState.mobileTab) return ''
  const tab = fpState.mobileTab
  const selected = fpSelectedCountries()
  const count = fpSelectedTripsCount(selected)
  const enterCls = fpState.mobileJustOpened ? ' isEntering' : ''
  const tabs = [
    ['where', 'Where', fpCountriesText(true)],
    ['when', 'When', fpWhenText(true)],
    ['guests', 'Who', fpTravellersCompact()],
  ]
  const body =
    tab === 'where'
      ? '<div class="fpSheetSecHead"><b>Choose destinations</b><span>' +
        (selected.length > 1 ? selected.length + ' selected' : 'Select one or more') +
        '</span></div>' +
        fpCountryCards('pop')
      : tab === 'when'
        ? fpWhenBodyMarkup('sheet')
        : '<div class="fpSheetSecHead"><b>Who is travelling?</b><span class="fpTabNums">' +
          esc(fpTravellersText(true)) +
          '</span></div>' +
          fpStepperMarkup(false)

  return (
    '<div class="fpSheetBackdrop' +
    enterCls +
    '" data-fp="mobileClose" aria-hidden="true"></div>' +
    '<div class="fpMobileSheet' +
    enterCls +
    '" id="fpMobileSheet" role="dialog" aria-modal="true" aria-label="Adjust trip search">' +
    '<div class="fpSheetHandle" aria-hidden="true"></div>' +
    '<div class="fpSheetTop">' +
    '<div class="fpSheetTabs" role="tablist" aria-label="Search options">' +
    map(tabs, ([key, lbl, val]) => {
      const on = tab === key
      return (
        '<button type="button" role="tab" class="fpSheetTab' +
        (on ? ' on' : '') +
        '" data-fp="mobileTab:' +
        key +
        '" aria-selected="' +
        on +
        '">' +
        '<small>' +
        lbl +
        '</small><b class="fpTabNums">' +
        esc(val) +
        '</b></button>'
      )
    }) +
    '</div>' +
    '<button type="button" class="fpSheetClose" data-fp="mobileClose" aria-label="Close">' +
    I('X') +
    '</button></div>' +
    '<div class="fpSheetBody" id="fpSheetBody">' +
    body +
    '</div>' +
    '<div class="fpSheetFoot">' +
    '<span class="fpSheetSum fpTabNums">' +
    count +
    (count === 1 ? ' trip' : ' trips') +
    ' \u00b7 ' +
    selected.length +
    (selected.length === 1 ? ' country' : ' countries') +
    '</span>' +
    '<button type="submit" class="btn gold fpSheetCta">' +
    I('Search') +
    '<span>Find trips</span></button>' +
    '</div></div>'
  )
}

function fpMobileDockMarkup() {
  const selected = fpSelectedCountries()
  const isOpen = Boolean(fpState.mobileTab)
  return (
    '<div class="fpMobileDock">' +
    '<button type="button" class="fpMobileSummary" data-fp="mobileOpen:where" aria-expanded="' +
    isOpen +
    '" aria-controls="fpMobileSheet">' +
    fpFlagsTriggerMarkup(selected) +
    '<span class="fpMobileText">' +
    '<strong>' +
    esc(fpCountriesText(false)) +
    '</strong>' +
    '<small class="fpTabNums">' +
    esc(fpWhenText(true) + ' \u00b7 ' + fpTravellersCompact()) +
    '</small></span>' +
    '<span class="fpMobileTune" aria-hidden="true">' +
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.2" fill="currentColor"/><circle cx="15" cy="17" r="2.2" fill="currentColor"/></svg>' +
    '</span></button>' +
    '<button type="submit" class="btn gold fpMobileGo" aria-label="Find trips">' +
    I('Search') +
    '<span>Find</span></button>' +
    '</div>' +
    fpMobileSheetMarkup()
  )
}

function finderBar() {
  fpSyncPlanLabels()
  return (
    '<form class="finder fpBar' +
    (fpState.openBar || fpState.mobileTab ? ' hasOpen' : '') +
    (fpState.mobileTab ? ' hasMobileSheet' : '') +
    '" id="finder" novalidate>' +
    fpMobileDockMarkup() +
    fpTriggerMarkup('where') +
    fpTriggerMarkup('when') +
    fpTriggerMarkup('guests') +
    '<button type="submit" class="btn gold finderCta">' +
    I('Search') +
    '<span>Find trips</span></button>' +
    '</form>'
  )
}

/* ---------- #quickSearch Modal Dialog ---------- */

function finderModalContent() {
  fpSyncPlanLabels()
  const selected = fpSelectedCountries()
  const count = fpSelectedTripsCount(selected)
  const enterCls = fpState.modalWhenOpen && fpState.modalWhenJustOpened ? ' isEntering' : ''
  return (
    '<div class="fmHead">' +
    '<div class="fmHeadLeft">' +
    '<h3>Find your trip</h3>' +
    '<p>Tailored by our team \u00b7 ' +
    count +
    ' ' +
    esc(fpCountriesListLabel(selected)) +
    (count === 1 ? ' itinerary' : ' itineraries') +
    '</p>' +
    '</div>' +
    '<div class="fmHeadRight">' +
    '<div class="fmAvatar" title="Nashivai safari specialist"><img src="/assets/206.webp" alt="Nashivai safari specialist" width="46" height="46"></div>' +
    button('close', I('X'), 'close', 'Close') +
    '</div></div>' +
    '<form id="quickSearch" class="fmForm" novalidate>' +
    '<div class="fmSection">' +
    '<div class="fmSecLabel"><span>Where?</span><small>' +
    (selected.length > 1 ? selected.length + ' countries selected' : 'Select one or more') +
    '</small></div>' +
    fpCountryCards('modal') +
    '</div>' +
    '<div class="fmSection">' +
    '<div class="fmSecLabel"><span>Travel period</span></div>' +
    '<button type="button" class="fmWhenToggle' +
    (fpState.modalWhenOpen ? ' open' : '') +
    '" data-fp="modalWhen" aria-expanded="' +
    fpState.modalWhenOpen +
    '">' +
    '<span class="fpIconWrap">' +
    I('CalendarDays') +
    '</span>' +
    '<span class="fmWhenText">' +
    esc(fpWhenText(false)) +
    '</span>' +
    '<span class="fpChev">' +
    I('ChevronDown') +
    '</span></button>' +
    (fpState.modalWhenOpen
      ? '<div class="fmWhenPanel' + enterCls + '">' + fpWhenBodyMarkup('modal') + '</div>'
      : '') +
    '</div>' +
    '<div class="fmSection">' +
    '<div class="fmSecLabel"><span>Travellers</span><small class="fpTabNums">' +
    esc(fpTravellersText(true)) +
    '</small></div>' +
    '<div class="fmGuestsBox">' +
    fpStepperMarkup(true) +
    '</div></div>' +
    '<button type="submit" class="btn gold fmCta">' +
    '<span>Find trips</span>' +
    I('ArrowRight') +
    '</button>' +
    '<p class="fmTrust">Completely free, no payment required</p>' +
    '</form>'
  )
}

function fpRefreshUI(selection = finderSelection) {
  if (selection === plan) {
    fpSyncPlanLabels(plan)
    refreshQuoteSections()
    saveSessionState()
    return
  }
  const calendarScroll = document.getElementById('fpPopWhen')?.scrollTop
  const sheetScroll = document.getElementById('fpSheetBody')?.scrollTop
  fpSyncPlanLabels()
  if (dialog.open && dialog.classList.contains('finderDialog')) {
    const scroll = dialog.scrollTop
    dialog.innerHTML = finderModalContent()
    dialog.scrollTop = scroll
    fpState.modalWhenJustOpened = false
    return
  }
  const bar = document.getElementById('finder')
  if (bar) {
    const tmp = document.createElement('template')
    tmp.innerHTML = finderBar()
    bar.replaceWith(tmp.content.firstElementChild)
    if (calendarScroll && fpState.openBar === 'when') {
      document.getElementById('fpPopWhen').scrollTop = calendarScroll
    }
    if (sheetScroll && fpState.mobileTab) {
      const sb = document.getElementById('fpSheetBody')
      if (sb) sb.scrollTop = sheetScroll
    }
  }
  const quick = document.querySelector('.quick')
  if (quick) {
    const focused = quick === document.activeElement
    quick.outerHTML = quickPicker()
    if (focused) document.querySelector('.quick')?.focus({ preventScroll: true })
  }
  fpState.justOpened = false
  fpState.mobileJustOpened = false
  fpState.modalWhenJustOpened = false
}

function fpSetOpenBar(key) {
  const opening = fpState.openBar !== key
  fpState.openBar = opening ? key : ''
  fpState.justOpened = opening
  fpRefreshUI()
}

function fpJumpCalendarToMonth(calendar, idx) {
  const now = new Date()
  let y = now.getFullYear()
  if (idx < now.getMonth()) y++
  calendar.calYear = y
  calendar.calMonth = idx
}

function fpHandleAction(raw, selection) {
  const calendar = selection === plan ? plannerCalendar : fpState
  const parts = raw.split(':')
  const action = parts[0]
  const arg = parts[1]
  const arg2 = parts[2]

  if (action === 'toggle') {
    fpSetOpenBar(arg)
    return
  }
  if (action === 'mobileOpen') {
    fpState.openBar = ''
    fpState.mobileTab = arg || 'where'
    fpState.mobileJustOpened = true
    fpRefreshUI(selection)
    return
  }
  if (action === 'mobileTab') {
    if (['where', 'when', 'guests'].includes(arg)) {
      fpState.mobileTab = arg
      fpState.mobileJustOpened = false
      fpRefreshUI(selection)
    }
    return
  }
  if (action === 'mobileClose') {
    fpState.mobileTab = ''
    fpState.mobileJustOpened = false
    fpRefreshUI(selection)
    return
  }
  if (action === 'modalWhen') {
    fpState.modalWhenOpen = !fpState.modalWhenOpen
    fpState.modalWhenJustOpened = fpState.modalWhenOpen
    fpRefreshUI(selection)
    return
  }
  if (action === 'country' || action === 'planCountry') {
    if (!COUNTRY_META[arg]) return
    const exists = selection.countries.includes(arg)
    if (exists) {
      if (selection.countries.length > 1) {
        selection.countries = selection.countries.filter((c) => c !== arg)
      } else {
        // Keep at least one country selected
        return
      }
    } else {
      selection.countries = [...selection.countries, arg]
    }
    if (selection === plan) destination = selection.countries[0]
    // Drop selected parks belonging to countries no longer selected
    const allowedParkNames = new Set()
    selection.countries.forEach((cid) => {
      ;(PLAN_COUNTRY_PLACES[cid] || []).forEach((pid) => {
        if (places[pid]) allowedParkNames.add(places[pid][0])
      })
    })
    selection.places = selection.places.filter((p) => allowedParkNames.has(p))
    fpRefreshUI(selection)
    return
  }
  if (action === 'planPlace') {
    const placeName = places[arg]?.[0]
    if (!placeName) return
    if (selection.places.includes(placeName)) {
      selection.places = selection.places.filter((p) => p !== placeName)
    } else {
      selection.places = [...selection.places, placeName]
    }
    fpRefreshUI(selection)
    return
  }
  if (action === 'planStyle') {
    selection.style = raw.slice('planStyle:'.length)
    fpRefreshUI(selection)
    return
  }
  if (action === 'planDuration') {
    selection.duration = raw.slice('planDuration:'.length)
    fpRefreshUI(selection)
    return
  }
  if (action === 'planBudget') {
    selection.budget = raw.slice('planBudget:'.length)
    fpRefreshUI(selection)
    return
  }
  if (action === 'flex') {
    selection.dateMode = 'flexible'
    selection.months = []
    selection.month = months[0]
    selection.startDate = ''
    selection.endDate = ''
    fpRefreshUI(selection)
    return
  }
  if (action === 'month') {
    const idx = Number(arg)
    if (idx >= 0 && idx < 12) {
      selection.startDate = ''
      selection.endDate = ''
      if (selection.dateMode !== 'month') {
        selection.dateMode = 'month'
        selection.months = [idx]
        fpJumpCalendarToMonth(calendar, idx)
      } else if (selection.months.includes(idx)) {
        selection.months = selection.months.filter((m) => m !== idx)
        if (!selection.months.length) {
          selection.dateMode = 'flexible'
          selection.month = months[0]
        } else {
          fpJumpCalendarToMonth(calendar, selection.months[selection.months.length - 1])
        }
      } else {
        selection.months = [...selection.months, idx].sort((a, b) => a - b)
        fpJumpCalendarToMonth(calendar, idx)
      }
      fpRefreshUI(selection)
    }
    return
  }
  if (action === 'cal') {
    const delta = Number(arg)
    let nm = calendar.calMonth + delta
    let ny = calendar.calYear
    if (nm > 11) {
      nm = 0
      ny++
    } else if (nm < 0) {
      nm = 11
      ny--
    }
    const now = new Date()
    if (ny < now.getFullYear() || (ny === now.getFullYear() && nm < now.getMonth())) return
    calendar.calYear = ny
    calendar.calMonth = nm
    fpRefreshUI(selection)
    return
  }
  if (action === 'date') {
    const iso = arg
    if (!iso || iso < fpTodayIso()) return
    selection.dateMode = 'exact'
    selection.months = []
    if (!selection.startDate || (selection.startDate && selection.endDate)) {
      selection.startDate = iso
      selection.endDate = ''
    } else if (iso < selection.startDate) {
      selection.endDate = selection.startDate
      selection.startDate = iso
    } else if (iso === selection.startDate) {
      selection.endDate = ''
    } else {
      selection.endDate = iso
    }
    const dt = fpParseIso(iso)
    if (dt) {
      calendar.calYear = dt.getFullYear()
      calendar.calMonth = dt.getMonth()
    }
    fpRefreshUI(selection)
    return
  }
  if (action === 'step') {
    const delta = Number(arg2)
    if (arg === 'adults') selection.adults = Math.max(1, Math.min(12, selection.adults + delta))
    if (arg === 'children') selection.children = Math.max(0, Math.min(8, selection.children + delta))
    fpRefreshUI(selection)
    return
  }
  if (action === 'preset') {
    selection.adults = Number(arg) || 1
    selection.children = Number(arg2) || 0
    fpRefreshUI(selection)
    return
  }
}

/* ---------- Delegated Global Listeners ---------- */

document.addEventListener('click', (e) => {
  const fpBtn = e.target.closest('[data-fp]')
  if (fpBtn) {
    e.preventDefault()
    e.stopPropagation()
    if (fpBtn.disabled) return
    const inModal = Boolean(fpBtn.closest('.finderDialog'))
    const action = fpBtn.dataset.fp
    const trigger = action === 'doneWhere' ? 'toggle:where' : inModal ? 'modalWhen' : 'toggle:when'
    const isCloseAction = action === 'done' || action === 'doneWhere'
    fpHandleAction(isCloseAction ? trigger : action, fpBtn.closest('#planner') ? plan : finderSelection)
    // Recreating the finder replaces the focused button, including on keyboard input.
    if (e.detail === 0 || isCloseAction) {
      const scope = inModal ? dialog : document
      const target = isCloseAction ? trigger : action
      const next = scope.querySelector('[data-fp="' + CSS.escape(target) + '"]')
      next?.focus({ preventScroll: true })
    }
    return
  }
  if (fpState.openBar && !e.target.closest('.fpField') && !e.target.closest('.finderCta') && !e.target.closest('.fpMobileDock') && !e.target.closest('.fpMobileSheet')) {
    fpState.openBar = ''
    fpRefreshUI()
  }
})

function previewSeason(e) {
  if (e.type.startsWith('pointer') && e.pointerType !== 'mouse') return
  const cell = e.target.closest('.fpMonthCell[data-month-idx]')
  if (!cell || cell.contains(e.relatedTarget)) return
  const inPlanner = cell.closest('#planner')
  const idx = e.type.endsWith('out') ? (inPlanner ? plannerCalendar : fpState).calMonth : Number(cell.dataset.monthIdx)
  const container = cell.closest('.fpPopWhen, .fmWhenPanel, .qWhenInline')
  const slot = container?.querySelector('.fpTipSlot')
  const cid = (inPlanner ? plan : finderSelection).countries[0]
  if (slot) slot.innerHTML = fpSeasonTipMarkup(cid, idx)
}
for (const event of ['pointerover', 'pointerout', 'focusin', 'focusout']) {
  document.addEventListener(event, previewSeason)
}

document.addEventListener(
  'keydown',
  (e) => {
    if (e.key !== 'Escape') return
    if (fpState.mobileTab) {
      e.preventDefault()
      fpState.mobileTab = ''
      fpRefreshUI()
      document.querySelector('.fpMobileSummary')?.focus()
      return
    }
    if (fpState.openBar) {
      e.preventDefault()
      const prevKey = fpState.openBar
      fpState.openBar = ''
      fpRefreshUI()
      document.querySelector('[data-fp="toggle:' + prevKey + '"]')?.focus()
      return
    }
    if (dialog?.open && dialog.classList.contains('finderDialog') && fpState.modalWhenOpen) {
      e.preventDefault()
      e.stopPropagation()
      fpState.modalWhenOpen = false
      fpRefreshUI()
      document.querySelector('[data-fp="modalWhen"]')?.focus()
    }
  },
  true,
)
