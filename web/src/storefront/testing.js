async function postLocal(kind, payload) {
  const res = await fetch('/api/' + (kind === 'newsletter' ? 'newsletter' : 'enquiries'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw Error('Request failed')
  return res.json().catch(() => ({}))
}

async function submitLocal(kind, element) {
  const newsletter = kind === 'newsletter'
  const root = element.closest('form') || element
  const output = root.querySelector('output')
  const submit = root.querySelector('button[type="submit"], button:not([type])') || root.querySelector('button')
  if (submit?.disabled) return
  const payload = newsletter
    ? Object.fromEntries(new FormData(element))
    : { name: plan.name, reply: plan.reply, note: plan.note, kind: 'contact' }

  if (!newsletter && (!String(payload.name || '').trim() || String(payload.reply || '').trim().length < 3)) {
    if (output) output.textContent = 'Please add your name and email or WhatsApp number.'
    const missingField = !String(payload.name || '').trim() ? 'name' : 'reply'
    root.elements?.[missingField]?.focus()
    return
  }

  const prevLabel = submit ? submit.innerHTML : ''
  if (submit) {
    submit.disabled = true
    submit.textContent = newsletter ? 'Signing up…' : 'Sending…'
  }
  if (output) output.textContent = ''

  let data
  try {
    data = await postLocal(kind, payload)
  } catch {
    if (output) output.textContent = 'We couldn’t send your request right now. Please check your details and try again.'
    return
  } finally {
    if (submit && (newsletter || !data)) {
      submit.disabled = false
      submit.innerHTML = prevLabel
    }
  }
  if (newsletter) {
    element.reset()
    if (output) output.textContent = 'Subscribed. Look out for seasonal updates from our team.'
    if (typeof showToast === 'function') showToast('Subscribed to Nashivai Safari notes', 'ok')
    return
  }
  if (!root.isConnected) return
  if (plan.note === payload.note) plan.note = ''
  saveSessionState()
  showEnquiryConfirmation('contact', data)
}
