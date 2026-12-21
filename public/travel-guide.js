function travelIntro(key, control) {
  const [title, intro] = guides[key] || guideIntros[key]
  const back = key === 'guide' ? tag('Travel guide') : go('guide', I('ArrowLeft') + 'Travel guide', 'link travelBack')
  return `<div class="travelHero travel-${key}">
    <div>${back}<h1>${esc(title)}</h1><p>${esc(intro)}</p>${control}</div>
    ${photo('travel/' + key, '', true)}
  </div>`
}

function travelLayout(content) {
  return '<div class="wrap travelGuide">' + content + '</div>' + invite()
}

function bookingGuide() {
  const [title, paymentTitle, payment, changesTitle, changes] = policies.booking
  const related = faq.flatMap((question, index) =>
    answers[index] && /deposit|cancel|postpon|reschedul/i.test(question) ? [index] : [])
  const sections = [
    [paymentTitle, `<p>${esc(payment)}</p>
      <ul class="bookingChecks">
        <li>${I('CalendarDays')}<span>Match the dates and number of nights to the itinerary you agreed on.</span></li>
        <li>${I('Tent')}<span>Check which camps, room types and permits the price includes.</span></li>
        <li>${I('Files')}<span>Keep the payment schedule and cancellation terms with your quote.</span></li>
      </ul>`],
    [changesTitle, `<p>${esc(changes)}</p>
      <p>Include your booking reference if you have one. If you want to move your trip, send your preferred new dates so we can check availability and any change in price.</p>
      <div class="bookingHelp">
        ${action('contact', 'Write to the team', 'link')}
        <a href="${telHref(site.phone)}">${I('Phone')}${esc(site.phone)}</a>
      </div>`],
  ]
  if (related.length) sections.push(['Booking questions', questions(related)])
  return `<div class="wrap travelGuide bookingGuide">
    <div class="travelHero">
      <div>${tag('Planning your safari')}
        <h1>${esc(title)}</h1>
        <p>Each safari has its own payment dates and cancellation terms. Ask for the written schedule for your camps and permits before you confirm.</p>
        <div class="experienceActions">
          ${action('contact', 'Ask about a booking')}
          <a class="link" href="#topic-0" data-jump="topic-0">Read the policy ${I('ChevronDown')}</a>
        </div>
      </div>
      ${photo(115, '', true)}
    </div>
    ${travelSections(sections)}
    <div class="travelLinks">
      ${action('terms', 'Terms &amp; conditions', 'link')}
      ${action('faq', 'All questions', 'link')}
      ${action('guide', 'Travel guide', 'link')}
    </div>
  </div>`
}

function guideIndex() {
  const groups = [
    ['Planning your journey', ['seasons', 'flights', 'entry', 'essentials']],
    ['Packing and equipment', ['packing', 'equipment', 'gear', 'preparation']],
    ['Stories and advice', ['journal', 'faq']],
  ]
  return travelLayout(travelIntro('guide', action('map', 'Explore the safari map')) +
    map(groups, ([label, keys]) => `<section class="travelGroup">
      <h2>${label}</h2><div class="travelTiles">${map(keys, key => {
        const [title, intro] = guides[key] || guideIntros[key]
        return go(key, `<div class="travelFrame">${photo('travel/' + key + '-small')}</div>
          <div><h3>${esc(title)} ${I('ArrowUpRight')}</h3><p>${esc(intro.split('.')[0])}.</p></div>`, 'travelTile travel-' + key)
      })}</div></section>`))
}

function travelSections(sections) {
  return `<div class="travelBody">
    <div class="travelRail">
      <h2>On this page</h2>
      <nav class="subnav travelNav" aria-label="On this page">${map(sections, ([title], i) =>
        `<a href="#topic-${i}" data-jump="topic-${i}">${esc(title)}</a>`)}
      </nav>
    </div>
    <div class="travelText">${map(sections, ([title, body], i) =>
      `<section id="topic-${i}" class="travelTopic"><h2>${esc(title)}</h2>${body}</section>`)}
    </div>
  </div>`
}

const guideSources = {
  entry: [
    ['https://visa.immigration.go.tz/guidelines', 'Tanzania visa guidelines'],
    ['https://visa.immigration.go.tz/', 'Official eVisa portal'],
    ['https://inbound.visitzanzibar.go.tz/', 'Zanzibar inbound insurance'],
  ],
  flights: [
    ['https://www.kilimanjaroairport.go.tz/', 'Kilimanjaro International Airport'],
    ['https://www.taa.go.tz/services/arusha-airport', 'Arusha Airport'],
  ],
  preparation: [null, null, ['https://wwwnc.cdc.gov/travel/page/travel-to-high-altitudes', 'CDC guidance on high altitudes']],
}

function guidePage(key) {
  const [, , topics] = guides[key]
  const related = {
    seasons: 'flights', flights: 'entry', entry: 'essentials', essentials: 'packing',
    packing: 'equipment', equipment: 'gear', gear: 'preparation', preparation: 'seasons',
  }[key]
  const controls = key === 'packing'
    ? '<div class="packStatus"><output aria-live="polite"></output><button type="button" id="clearPacking">Reset list</button></div>'
    : action(related, guides[related][0], 'link travelNext')
  const sections = topics.map(([name, text, items], i) => {
    const source = guideSources[key]?.[i]
    let body = '<p>' + esc(text) + '</p>'
    if (source) body += '<div class="travelSource">' + ext(...source) + '</div>'
    if (key === 'seasons' && !i) body += monthExplorer()
    if (items) body += '<div class="packItems">' + map(items, item =>
      `<label><input type="checkbox" value="${esc(item)}"><span>${esc(item)}</span></label>`) + '</div>'
    return [name, body]
  })
  return travelLayout(travelIntro(key, controls) + travelSections(sections) +
    `<div class="travelLinks">${action('faq', 'Common questions', 'link')}
      ${action('safaris', 'Safari packages', 'link')}${action('contact', 'Talk to our team', 'link')}</div>`)
}

function guideSearch(label, placeholder) {
  return `<label class="travelSearch">${I('Search')}
    <input type="search" aria-label="${label}" placeholder="${placeholder}">
  </label>`
}

function travelQuestions() {
  const groups = [['Booking', 0], ['On safari', 5], ['Trekking', 11], ['Islands', 16], ['Travel essentials', 19]]
  const sections = groups.map(([name, start], i) => [
    name, questions(faq.map((_, j) => j).slice(start, groups[i + 1]?.[1])),
  ]).filter(([, body]) => body)
  return travelLayout(travelIntro('faq', guideSearch('Search questions and answers', 'Search questions and answers')) +
    travelSections(sections) + '<div class="travelLinks">' + action('contact', 'Ask our team a question', 'link') + '</div>')
}

// Replace only the original archive illustrations, preserving new Studio selections.
function journalPhoto(id, image) {
  const replacement = { A04: [119, 'packing'], A08: [85, 'entry'], A10: [164, 'photographer'] }[id]
  return replacement && image === replacement[0] ? 'travel/' + replacement[1] : image
}

function travelJournal() {
  const order = [14, 10, 2, 4, 9, 13, 5, 11, 0, 1, 3, 6, 7, 8, 12]
  return travelLayout(travelIntro('journal', guideSearch('Search the travel journal', 'Search stories by topic or place')) +
    '<section class="travelGroup"><h2>Notes from the field</h2>' +
    articlesGrid(order.filter(i => articles[i]), 'travelStories') + '</section>')
}

function setupTravelGuide() {
  const root = document.querySelector('.travelGuide')
  if (!root) return
  const reset = root.querySelector('#clearPacking')
  if (reset) {
    const storageKey = 'nashivai.packing'
    const boxes = [...root.querySelectorAll('.packItems input')]
    try {
      const packed = new Set(JSON.parse(sessionStorage.getItem(storageKey) || '[]'))
      for (const box of boxes) box.checked = packed.has(box.value)
    } catch { /* The list also works with browser storage disabled. */ }
    function update() {
      const selected = boxes.filter(box => box.checked).map(box => box.value)
      root.querySelector('output').textContent = selected.length + ' of ' + boxes.length + ' packed'
      reset.disabled = !selected.length
      try { sessionStorage.setItem(storageKey, JSON.stringify(selected)) } catch { /* Keep the current selection. */ }
    }
    reset.onclick = () => {
      for (const box of boxes) box.checked = false
      update()
    }
    root.onchange = update
    update()
  }
  const search = root.querySelector('input[type="search"]')
  if (!search) return
  const items = [...root.querySelectorAll('.article, .fold')]
  const topics = [...root.querySelectorAll('.travelTopic')]
  const status = document.createElement('p')
  status.setAttribute('role', 'status')
  status.className = 'travelMatches'
  root.querySelector('.travelHero').after(status)
  search.oninput = () => {
    const query = search.value.trim().toLowerCase()
    root.classList.toggle('searching', Boolean(query))
    let count = 0
    for (const item of items) {
      item.hidden = !item.textContent.toLowerCase().includes(query)
      if (!item.hidden) count++
    }
    for (const topic of topics) {
      topic.hidden = !topic.querySelector('.fold:not([hidden])')
      root.querySelector('[data-jump="' + topic.id + '"]').hidden = topic.hidden
    }
    root.querySelector('.travelBody, .travelGroup').hidden = !count
    status.textContent = !query ? '' : count ? count + (count === 1 ? ' result' : ' results') : 'No matches. Try a different word or clear your search.'
  }
}
