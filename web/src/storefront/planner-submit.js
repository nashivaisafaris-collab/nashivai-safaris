let plannerObserver
let submittingPlan = false

function addTripStop(id) {
  const place = places[id]?.[0]
  const country = place ? destPlaceCountry(id) : id
  if (!countries[country]) return
  const alreadyAdded = plan.places.includes(place)
  if (!plan.countries.includes(country)) {
    const defaultOnly = !plan.trip && !plan.places.length && plan.countries.length === 1 && plan.countries[0] === 'tanzania'
    plan.countries = defaultOnly ? [country] : [...plan.countries, country]
  }
  if (place && !alreadyAdded) plan.places.push(place)
  saveSessionState()
  if (!place) return move('plan')

  openPanel(alreadyAdded ? 'Already in your trip' : 'Added to your trip', `
    <div class="tripStop">
      ${photo(places[id][1], '', true)}
      <div><strong>${esc(place)}</strong><small>${flag(countries[country][1])}${esc(countryNames[country])}</small></div>
      <span aria-hidden="true">${I('Check')}</span>
    </div>
    <div class="tripChoices">
      ${button('close', 'Keep exploring', 'btn outline')}
      ${action('plan', 'View my plan')}
    </div>`)
}

function setupPlanner() {
  plannerObserver?.disconnect()
  const confirmation = document.getElementById('planThanks')
  if (confirmation) {
    document.title = (current === 'contact' ? 'Enquiry received' : 'Trip request submitted') + ' · Nashivai Safaris'
    confirmation.focus({ preventScroll: true })
    return
  }
  const form = document.getElementById('planner')
  if (!form) return
  // Fixed actions do not contribute to the form's measured height on mobile.
  const dock = form.querySelector('.qStepFooter')
  plannerObserver = new IntersectionObserver(([entry]) => {
    dock.classList.toggle('pastForm', !entry.isIntersecting && entry.boundingClientRect.top < 0)
  }, { rootMargin: '-65px 0px 0px' })
  plannerObserver.observe(form)
}

function checkPlannerDetails() {
  const missing = !plan.name.trim() ? 'name' : plan.reply.trim().length < 3 ? 'reply' : ''
  if (!missing) return true
  if (current !== 'details') move('details')
  const input = document.getElementById('planner').elements[missing]
  input.setCustomValidity(localText(missing === 'name' ? 'Enter your name.' : 'Enter an email address or WhatsApp number.'))
  input.addEventListener('input', () => input.setCustomValidity(''), { once: true })
  input.focus()
  input.reportValidity()
  return false
}

async function advancePlanner(form) {
  if ((current === 'details' || current === 'summary') && !checkPlannerDetails()) return
  if (current !== 'summary') return move(stepKeys[stepKeys.indexOf(current) + 1])
  if (submittingPlan) return
  submittingPlan = true
  const submit = form.querySelector('.qSubmitBtn')
  const status = form.querySelector('.qSubmitStatus')
  const label = submit.innerHTML
  submit.disabled = true
  submit.textContent = 'Submitting…'
  submit.setAttribute('aria-label', 'Submitting')
  status.textContent = 'Sending your safari plan…'
  let result
  try {
    result = await postLocal('planner', { ...plan, kind: 'planner' })
  } catch {
    if (!form.isConnected) return
    submit.disabled = false
    submit.innerHTML = label
    submit.setAttribute('aria-label', 'Submit')
    status.textContent = 'We couldn’t send your request. Check your details and try again.'
    status.scrollIntoView({ block: 'center' })
    return
  } finally {
    submittingPlan = false
  }
  if (!form.isConnected) return
  showEnquiryConfirmation('planner', result)
}

function showEnquiryConfirmation(kind, result) {
  history.replaceState({ [kind + 'Submitted']: true, refCode: result.refCode || '' }, '')
  render()
}

function enquiryConfirmation(kind) {
  const ref = history.state?.refCode
  const contact = kind === 'contact'
  const receipt = contact ? 'Enquiry received' : 'Trip request received'
  const message = contact
    ? 'Thank you for getting in touch. Our team received your message and will reply within 24 hours.'
    : 'Thank you for planning with Nashivai. Our team will reply within 24 hours with route suggestions and pricing.'
  return `<div class="wrap travelGuide receiptPage">
    <div class="travelHero planSuccess">
      <div>
        <div class="planReceipt"><span aria-hidden="true">${I('Check')}</span>${ref ? 'Reference ' + esc(ref) : receipt}</div>
        <h1 tabindex="-1" id="planThanks">Asante!</h1>
        <p>${message}</p>
        <div class="experienceActions">
          ${action('safaris', 'Explore safaris')}
          ${action('home', 'Back to home', 'link')}
        </div>
      </div>
      <div class="experienceFilm" data-film="tarangire" data-landscape>
        ${photo('experiences/elephants', '', true)}
      </div>
    </div>
  </div>`
}
