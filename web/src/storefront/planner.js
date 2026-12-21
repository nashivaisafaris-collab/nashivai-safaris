function tripPreferences() {
  return {
    countries: ['tanzania'],
    places: [],
    group: '2 travellers',
    adults: 2,
    children: 0,
    month: months[0],
    months: [],
    dateMode: 'flexible',
    startDate: '',
    endDate: '',
  }
}
const plan = {
  ...tripPreferences(),
  style: 'Open to suggestions',
  duration: 'Flexible',
  budget: 'Discuss with a specialist',
  trip: '',
  name: '',
  reply: '',
  note: '',
}
const stepKeys = ['plan', 'dates', 'budget', 'details', 'summary']
const steps = ['Destinations', 'Style & dates', 'Budget', 'Your details', 'Review']
const PLAN_DURATIONS = ['Flexible', '1-4 days', '5-7 days', '8-12 days', '13+ days']
const PLAN_BUDGETS = [
  'Discuss with a specialist',
  'Under $1,000',
  '$1,000 to $2,000',
  '$2,000 to $5,000',
  '$5,000 to $10,000',
  '$10,000+',
]
const field = (key, label, value = '', placeholder = '') =>
  '<label>' +
  label +
  '<input maxlength="120" autocomplete="off" name="' +
  key +
  '" value="' +
  esc(value) +
  '" placeholder="' +
  placeholder +
  '"></label>'
const notice = ''
function contactPage() {
  const email = esc(site.email)
  const whatsapp = 'https://wa.me/' + encodeURIComponent(site.whatsapp)
  const phoneLink = phone => `<a href="${telHref(phone)}">${esc(phone)}</a>`
  return `
    <section class="contactHero" aria-labelledby="contactTitle">
      ${photo(232, '', true)}
      <h1 id="contactTitle">Talk to our team</h1>
      <p>Ask us about routes, dates or your safari plan.</p>
      <div class="contactActions">
        <a href="${whatsapp}" target="_blank" rel="noopener">
          <img src="/assets/icons/social-whatsapp.svg?v=1" width="21" height="21" alt="">WhatsApp
        </a>
        <a href="${telHref(site.phone)}">${I('Phone')}Call</a>
        <a href="mailto:${email}">${I('Mail')}Email</a>
      </div>
    </section>
    <section class="wrap contactContent" aria-label="Enquiry and office details">
      <form id="contact" aria-labelledby="enquiryTitle">
        <h2 id="enquiryTitle">Your enquiry</h2>
        <div class="contactFields">
          ${field('name', 'Name', plan.name, 'Your name')}
          ${field('reply', 'Email or WhatsApp', plan.reply, 'Email or number')}
        </div>
        <label>Message<textarea maxlength="3000" name="note" placeholder="Tell us about your trip or ask a question.">${esc(plan.note)}</textarea></label>
        <div class="contactPreview">
          <small>Our team will reply within 24 hours.</small>
          <button type="submit" class="btn gold">Send enquiry ${I('ArrowRight')}</button>
        </div>
        <output class="contactStatus" role="status"></output>
      </form>
      <div class="contactOffices">
        <section>
          <h2>Arusha office</h2>
          <address>
            ${esc(site.address)}
            <div>WhatsApp <a href="${whatsapp}" target="_blank" rel="noopener">${esc(site.phone)}</a></div>
            ${site.officePhone ? `<div>Office ${phoneLink(site.officePhone)}</div>` : ''}
            <a href="mailto:${email}">${email}</a>
          </address>
        </section>
        ${site.usOffice || site.usPhone ? `
          <section>
            <h2>United States</h2>
            <address>${esc(site.usOffice)}
              ${site.usPhone ? `<div>${phoneLink(site.usPhone)}</div>` : ''}
            </address>
          </section>` : ''}
        ${go('flights', I('Plane') + 'Airport transfers' + I('ArrowUpRight'), 'link')}
      </div>
    </section>`
}
const itinerary = () =>
  plan.trip && trips[plan.trip]
    ? '<div class="route">' +
      go(plan.trip, esc(title(trips[plan.trip]))) +
      button('remove', I('X'), '', 'Remove selected trip') +
      '</div>'
    : ''

function quoteCountryBadges() {
  const list = Array.isArray(plan.countries) && plan.countries.length ? plan.countries : [destination || 'tanzania']
  return (
    '<div class="qSumFlags">' +
    map(list, (cid) => {
      const meta = typeof COUNTRY_META !== 'undefined' ? COUNTRY_META[cid] : null
      const name = countryNames[cid] || cid
      return '<span>' + (meta ? flag(meta.flag) : '') + esc(name) + '</span>'
    }) +
    '</div>'
  )
}

function summary() {
  if (typeof ensurePlanExtras === 'function') ensurePlanExtras()
  const primaryCountry = Array.isArray(plan.countries) && plan.countries.length ? plan.countries[0] : destination
  const season = typeof fpActiveSeason === 'function' ? fpActiveSeason(primaryCountry, plan) : null
  const travelWindow =
    plan.dateMode === 'exact' && typeof fpWhenText === 'function'
      ? fpWhenText(false, plan)
      : plan.month
  const travellersVal =
    typeof fpTravellersText === 'function'
      ? fpTravellersText(true, plan)
      : plan.group
  return (
    itinerary() +
    '<div class="qSumItem"><b>Countries</b>' +
    quoteCountryBadges() +
    '</div>' +
    entries(
      {
        Places: plan.places.join(', ') || 'Open to suggestions',
        'Travel dates': travelWindow,
        Travellers: travellersVal,
        Style: plan.style,
        Duration: plan.duration,
        'Budget per person': plan.budget,
        Name: plan.name,
        Contact: plan.reply,
        Notes: plan.note,
      },
      (k, v) => {
        if (!v) return ''
        const seasonChip =
          k === 'Travel dates' && season && (!Array.isArray(plan.months) || plan.months.length <= 1)
            ? ' <span class="qSeason">' + esc(season.tag) + '</span>'
            : ''
        const personal = ['Name', 'Contact', 'Notes'].includes(k) ? ' translate="no"' : ''
        return '<div class="qSumItem"><b>' + k + '</b><p' + personal + '>' + esc(v) + seasonChip + '</p></div>'
      },
    )
  )
}

function quotePlacesMarkup() {
  if (typeof ensurePlanExtras === 'function') ensurePlanExtras()
  const mapObj =
    typeof PLAN_COUNTRY_PLACES !== 'undefined'
      ? PLAN_COUNTRY_PLACES
      : { tanzania: Object.keys(places) }
  const multi = plan.countries.length > 1
  return map(plan.countries, (cid) => {
    const pids = (mapObj[cid] || []).filter((pid) => places[pid])
    if (!pids.length) return ''
    return (
      '<div class="qParkGroup">' +
      (multi ? '<span class="qParkGroupLabel">' + esc(countryNames[cid] || cid) + '</span>' : '') +
      '<div class="qChipRow">' +
      map(pids, (pid) => {
        const name = places[pid][0]
        const on = plan.places.includes(name)
        return (
          '<button type="button" class="qChip' +
          (on ? ' on' : '') +
          '" data-fp="planPlace:' +
          pid +
          '" aria-pressed="' +
          on +
          '">' +
          (on ? I('Check') : '') +
          '<span>' +
          esc(name) +
          '</span></button>'
        )
      }) +
      '</div></div>'
    )
  })
}

function quoteStyleChipsMarkup() {
  const styles = ['Open to suggestions', ...categories]
  return (
    '<div class="qChipRow">' +
    map(styles, (s) => {
      const on = plan.style === s
      return (
        '<button type="button" class="qChip' +
        (on ? ' on' : '') +
        '" data-fp="planStyle:' +
        esc(s) +
        '" aria-pressed="' +
        on +
        '">' +
        esc(s) +
        '</button>'
      )
    }) +
    '</div>'
  )
}

function quoteDurationChipsMarkup() {
  return (
    '<div class="qChipRow">' +
    map(PLAN_DURATIONS, (d) => {
      const on = plan.duration === d
      return (
        '<button type="button" class="qChip' +
        (on ? ' on' : '') +
        '" data-fp="planDuration:' +
        esc(d) +
        '" aria-pressed="' +
        on +
        '">' +
        esc(d) +
        '</button>'
      )
    }) +
    '</div>'
  )
}

function quoteBudgetChipsMarkup() {
  return (
    '<div class="qBudgetGrid">' +
    map(PLAN_BUDGETS, (b) => {
      const on = plan.budget === b
      return (
        '<button type="button" class="qBudgetOpt' +
        (on ? ' on' : '') +
        '" data-fp="planBudget:' +
        esc(b) +
        '" aria-pressed="' +
        on +
        '">' +
        esc(b) +
        '</button>'
      )
    }) +
    '</div>'
  )
}

function refreshQuoteSections() {
  const form = document.getElementById('planner') || document.getElementById('quoteForm')
  if (!form) return
  const cEl = document.getElementById('qCountriesSlot')
  if (cEl && typeof fpCountryCards === 'function') cEl.innerHTML = fpCountryCards('plan')
  const pEl = document.getElementById('qPlacesSlot')
  if (pEl) pEl.innerHTML = quotePlacesMarkup()
  const wEl = document.getElementById('qWhenSlot')
  if (wEl && typeof fpWhenBodyMarkup === 'function') wEl.innerHTML = fpWhenBodyMarkup('plan')
  const gEl = document.getElementById('qGuestsSlot')
  if (gEl && typeof fpStepperMarkup === 'function') gEl.innerHTML = fpStepperMarkup(false, plan)
  const stEl = document.getElementById('qStyleSlot')
  if (stEl) stEl.innerHTML = quoteStyleChipsMarkup()
  const duEl = document.getElementById('qDurationSlot')
  if (duEl) duEl.innerHTML = quoteDurationChipsMarkup()
  const buEl = document.getElementById('qBudgetSlot')
  if (buEl) buEl.innerHTML = quoteBudgetChipsMarkup()
  const railHero = document.getElementById('qRailPhoto')
  const primary = Array.isArray(plan.countries) && plan.countries.length ? plan.countries[0] : destination
  const picId = countries[primary]?.[2] || 130
  if (railHero && railHero.dataset.pic !== String(picId)) {
    railHero.dataset.pic = String(picId)
    railHero.src = '/assets/' + photoFiles(picId)[0] + '.webp'
    railHero.alt = photoCaption(picId) || countryNames[primary] || 'Safari landscape'
  }
  const sumEl = document.getElementById('qSummaryBody')
  if (sumEl) sumEl.innerHTML = summary()
  const cCount = document.getElementById('qCountryCount')
  if (cCount) {
    cCount.textContent =
      plan.countries.length + (plan.countries.length === 1 ? ' selected' : ' selected')
  }
}

function plannerView(k) {
  if (k === 'summary' && history.state?.plannerSubmitted) return enquiryConfirmation('planner')
  if (k === 'contact' && history.state?.contactSubmitted) return enquiryConfirmation('contact')
  if (k === 'contact' || k === 'enquiry') return contactPage()
  if (typeof ensurePlanExtras === 'function') ensurePlanExtras()
  if (typeof fpSyncPlanLabels === 'function') fpSyncPlanLabels(plan)
  const stepIdx = Math.max(0, stepKeys.indexOf(k))
  const stepLabels = ['Destinations', 'Dates & style', 'Budget', 'Your details', 'Review']
  const primary = plan.countries[0] || destination || 'tanzania'
  const picId = countries[primary]?.[2] || 130

  const stepNav =
    '<nav class="qProgress" aria-label="Trip planning steps">' +
    map(stepKeys, (sk, i) => {
      const isCurrent = i === stepIdx
      const isDone = i < stepIdx
      return (
        '<a href="' +
        pathFor(sk) +
        '" data-page="' +
        sk +
        '" class="qStepTab' +
        (isCurrent ? ' isActive' : '') +
        (isDone ? ' isDone' : '') +
        '"' +
        (isCurrent ? ' aria-current="step"' : '') +
        '>' +
        '<span class="qStepIndex">' +
        (isDone ? I('Check') : i + 1) +
        '</span>' +
        '<span class="qStepText">' +
        esc(stepLabels[i]) +
        '</span>' +
        '</a>'
      )
    }) +
    '</nav>'

  const nextLabel = ['Continue to dates &amp; style', 'Continue to budget', 'Continue to your details', 'Review trip outline', 'Submit'][stepIdx]
  const shortLabel = k === 'summary' ? 'Submit' : k === 'details' ? 'Review' : 'Continue'
  const stepFooter =
    '<div class="qStepFooter" role="group" aria-label="Trip planning actions">' +
    (stepIdx ? go(stepKeys[stepIdx - 1], I('ArrowLeft') + 'Back', 'btn outline qBackBtn') : '') +
    '<button type="submit" class="btn gold qSubmitBtn" aria-label="' + nextLabel + '">' +
      '<span class="qFullLabel">' + nextLabel + '</span><span class="qShortLabel">' +
      shortLabel + '</span>' + I('ArrowRight') + '</button>' +
    '</div>'

  let inner = ''
  if (k === 'summary') {
    inner =
      '<section class="qCard" id="q-summary">' +
      '<div class="qCardHead"><h2>Check your details</h2>' +
      go('plan', 'Edit from start', 'link') + '</div>' +
      '<p class="qSaveBlock">Review your preferences below. Submitting sends your request directly to our team—no payment required.</p>' +
      '<div class="qReviewCard qReviewInline">' +
      summary() +
      '</div>' +
      '<output class="qSubmitStatus" role="status"></output></section>'
  } else {
    if (k === 'plan') {
      inner =
        '<section class="qCard" id="q-countries">' +
        '<div class="qCardHead"><div><h2>Choose your countries</h2></div>' +
        '<small id="qCountryCount">' +
        plan.countries.length +
        ' selected</small></div>' +
        '<div id="qCountriesSlot">' +
        fpCountryCards('plan') +
        '</div>' +
        '<div class="qSubBlock"><div class="qSubLabel"><b>Parks &amp; highlights</b><span>Optional · choose any</span></div>' +
        '<div id="qPlacesSlot">' +
        quotePlacesMarkup() +
        '</div></div>' +
        '</section>'
    } else if (k === 'dates') {
      inner =
        '<section class="qCard" id="q-when">' +
        '<div class="qCardHead"><div><h2>When would you like to travel?</h2></div>' +
        '</div>' +
        '<div id="qWhenSlot" class="qWhenInline">' +
        fpWhenBodyMarkup('plan') +
        '</div></section>' +
        '<section class="qCard" id="q-guests">' +
        '<div class="qCardHead"><div><h2>Travellers &amp; trip style</h2></div>' +
        '<small>Private 4x4 safari</small></div>' +
        '<div class="qTwoCol">' +
        '<div class="qGuestPane"><div class="qSubLabel"><b>Who is going?</b></div>' +
        '<div id="qGuestsSlot">' +
        fpStepperMarkup(false, plan) +
        '</div></div>' +
        '<div class="qStylePane"><div class="qSubLabel"><b>Trip length</b></div>' +
        '<div id="qDurationSlot">' +
        quoteDurationChipsMarkup() +
        '</div>' +
        '<div class="qSubLabel qSpaceTop"><b>Travel style</b></div>' +
        '<div id="qStyleSlot">' +
        quoteStyleChipsMarkup() +
        '</div></div></div>' +
        '</section>'
    } else if (k === 'budget') {
      inner =
        '<section class="qCard" id="q-budget">' +
        '<div class="qCardHead"><div><h2>Budget per person (USD)</h2></div>' +
        '<small>Guide only</small></div>' +
        '<div id="qBudgetSlot">' +
        quoteBudgetChipsMarkup() +
        '</div>' +
        '</section>'
    } else if (k === 'details') {
      inner =
        '<section class="qCard" id="q-details">' +
        '<div class="qCardHead"><div><h2>Your details</h2></div>' +
        '<small>Free safari plan</small></div>' +
        '<div class="qFieldsGrid">' +
        field('name', 'Name', plan.name, 'Your name') +
        field('reply', 'Email or WhatsApp', plan.reply, 'Preferred way to reach you') +
        '</div>' +
        '<label>Notes<textarea maxlength="3000" name="note" placeholder="Interests, must-see wildlife, dietary needs or questions">' +
        esc(plan.note) +
        '</textarea></label>' +
        notice +
        '<small class="qTrustNote">Completely free, no payment required</small>' +
        '</section>'
    }
  }
  const stepContent = '<form id="planner" class="quoteForm qStepPanel isStepEntering" novalidate>' +
    inner + stepFooter + '</form>'

  return block(
    '<div class="quoteMain">' +
      '<div class="qIntro">' +
      '<h1 class="tag">Step ' + (stepIdx + 1) + ' of ' + stepKeys.length + ' · ' +
      (k === 'summary' ? 'Your trip outline' : stepLabels[stepIdx]) + '</h1>' +
      stepNav +
      '</div>' +
      stepContent +
      '</div>' +
      (k === 'summary' ? '' : '<div class="quoteRail">' +
      '<div class="qRailCard">' +
      '<img id="qRailPhoto" class="photo qRailImg" data-pic="' +
      picId +
      '" src="/assets/' +
      photoFiles(picId)[0] +
      '.webp" alt="' +
      esc(photoCaption(picId) || 'Safari landscape') +
      '">' +
      '<div class="qSpecialist">' +
      '<div class="fmAvatar"><img src="/assets/206.webp" alt="Nashivai safari specialist" width="40" height="40"></div>' +
      '<div><b>Our team</b><small>Custom route &amp; transparent plan</small></div>' +
      '</div>' +
      '<aside class="qSummaryAside"><h3>Your safari</h3><div id="qSummaryBody">' +
      summary() +
      '</div></aside></div></div>'),
    'quoteLayout planning',
  )
}
let pair = ['T02', 'T22']
function comparison() {
  return (
    headingPage(
      'Side by side',
      'Compare itineraries',
      'Choose two routes to compare the destinations and daily pace.',
    ) +
    block(
      '<div class="compare">' +
        map(pair, (id, i) => {
          let t = trips[id]
          return (
            '<div>' +
            input(
              'pair' + i,
              'Trip ' + (i + 1),
              Object.values(trips).map((x) => [x.id, esc(title(x)) + ' \u00b7 ' + x.id]),
              id,
            ) +
            photo(t.pic) +
            '<span class="badge">' + esc(stayLabel(t)) + '</span><h3>' +
            label(t) +
            '</h3><p>' +
            esc(t.type) +
            '</p>' +
            action(id, 'View trip', 'link') +
            map(t.route, ([h]) => '<p>' + esc(h) + '</p>') +
            '</div>'
          )
        }) +
        '</div>',
    )
  )
}
