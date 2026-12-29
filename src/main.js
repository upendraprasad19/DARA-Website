import { journey } from './core/journey.js'
import { caption, sections, posters, art } from './config/story.js'
import { initAudio } from './audio/sound.js'
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)]
const icon = (name = 'arrow', cls = '') =>
  '<svg aria-hidden="true" class="' + cls + '"><use href="#' + name + '"/></svg>'
const num = (i) => ('0' + (i + 1)).slice(-2)
const stage = $('#stage'),
  menu = $('#index'),
  contact = $('#enquiry'),
  motion = matchMedia('(prefers-reduced-motion: reduce)')
const button = (name, id) =>
  '<button class="pill ' +
  (id === 'supplier' ? 'glass' : 'primary') +
  '" data-action="' +
  id +
  '">' +
  name +
  icon('arrow', id === 'next' ? 'down' : 'ne') +
  '</button>'
caption.forEach(([, , mode, tag, title, body, action, label], i) => {
  const h = i ? 'h2' : 'h1'
  const more =
    i === 4
      ? button('Become a supplier', 'supplier')
      : i === caption.length - 1
        ? button('For suppliers', 'supplier')
        : ''
  $('#chapters').insertAdjacentHTML(
    'beforeend',
    '<section aria-hidden="true" class="copy ' +
      mode +
      '"><div class="eyebrow">' +
      tag +
      '</div><' +
      h +
      '>' +
      title +
      '</' +
      h +
      '>' +
      (body ? '<p>' + body + '</p>' : '') +
      (label ? '<div class="actions">' + button(label, action) + more + '</div>' : '') +
      '</section>',
  )
})
sections.slice(0, 12).forEach((name, i) => {
  $('#steps').insertAdjacentHTML(
    'beforeend',
    '<button aria-label="Scene ' + num(i) + ': ' + name + '" title="' + name + '"></button>',
  )
  $('#tiles').insertAdjacentHTML(
    'beforeend',
    '<button style="background-image:linear-gradient(transparent 20%,#02080ff2),url(' +
      art(posters[i]) +
      ')"><span>' +
      num(i) +
      '</span>' +
      name +
      '</button>',
  )
})
const copies = all('.copy'),
  tiles = all('#tiles button'),
  steps = all('#steps button')
const sound = initAudio()
let current = -1,
  playing = false,
  inspect,
  camera
const anyOpen = () => !!$('dialog[open]')
const autoBtn = $('#auto')
let autoResume = true
function tour(on, fromScroll = false) {
  if (on) autoResume = true
  if (!on && playing) {
    playing = false
    camera.halt()
  }
  playing = on
  autoBtn.classList.toggle('playing', on)
  autoBtn.innerHTML =
    icon(on ? 'pause' : 'play') + '<span>' + (on ? 'Stop tour' : 'Tour') + '</span>'
  autoBtn.title = on ? 'Stop guided tour' : 'Play guided tour'
  autoBtn.setAttribute('aria-label', autoBtn.title)
  $('#hint').textContent = on
    ? 'Scroll to take control'
    : current === 12
      ? 'Back to start'
      : 'Scroll to explore'
  if (on) camera.tour(fromScroll)
}
function stopTour() {
  autoResume = false
  tour(false)
}
autoBtn.onclick = () => (playing ? stopTour() : tour(true))
$('#scroll').onclick = () => (playing ? stopTour() : go((current + 1) % 13))
function hideReveal() {
  stage.classList.remove('reveal')
  const b = $('[data-action="reveal"]')
  b.innerHTML = 'See through DARA’s eyes' + icon('arrow', 'ne')
  b.setAttribute('aria-pressed', 'false')
}
function select(n) {
  current = n
  hideReveal()
  stage.dataset.scene = n
  $('#num').textContent = num(Math.min(11, n))
  $('#hint').textContent = playing
    ? 'Scroll to take control'
    : n === 12
      ? 'Back to start'
      : n === 11
        ? 'Contact the team'
        : 'Scroll to explore'
  steps.forEach((b, i) => {
    b.classList.toggle('lit', i <= n)
    b.setAttribute('aria-current', Math.min(11, n) === i)
  })
  tiles.forEach((b, i) => b.setAttribute('aria-current', n === i))
  $('#prev').disabled = !n
  $('#next').title = n === 12 ? 'Back to start' : 'Next scene'
  sound.scene(n)
}
camera = journey({
  stage,
  copies,
  motion,
  select,
  playing: () => playing,
  stop: () => tour(false),
  resume() {
    if (autoResume && !anyOpen() && !stage.classList.contains('reveal') && current !== 12)
      tour(true, true)
  },
})
function go(n) {
  hideReveal()
  camera.move(n)
}
$('#prev').onclick = () => go(current - 1)
$('#next').onclick = () => go((current + 1) % 13)
$('#brand').onclick = () => go(0)
function open(d) {
  camera.halt()
  sound.pauseVoice()
  d.showModal()
  document.documentElement.style.overflow = 'hidden'
}
function closed() {
  if (!anyOpen()) document.documentElement.style.overflow = ''
}
for (const d of [menu, contact]) {
  d.onclose = closed
  d.onclick = (e) => {
    const r = d.getBoundingClientRect()
    if (
      e.target === d &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    )
      d.close()
  }
}
all('.exit').forEach((b) => (b.onclick = () => b.closest('dialog').close()))
$('#menu').onclick = $('#num').onclick = () => {
  open(menu)
  tiles[Math.min(11, current)].focus()
}
$('#tour').onclick = () => {
  menu.close()
  tour(true)
}
tiles.forEach(
  (b, i) =>
    (b.onclick = () => {
      menu.close()
      closed()
      go(i)
    }),
)
steps.forEach((b, i) => (b.onclick = () => go(i)))
window.addEventListener('keydown', (e) => {
  if (anyOpen() || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.key === 'Escape') {
    hideReveal()
    stopTour()
    return
  }
  if (e.key === ' ' && e.target.closest('button')) return
  const map = {
    ArrowRight: current + 1,
    ArrowLeft: current - 1,
    ArrowDown: Math.min(12, current + 1),
    ArrowUp: Math.max(0, current - 1),
    PageDown: Math.min(12, current + 1),
    PageUp: Math.max(0, current - 1),
    Home: 0,
    End: 12,
    ' ': Math.min(12, current + 1),
  }
  if (e.key in map) {
    e.preventDefault()
    if (!e.repeat) go(map[e.key])
  }
})
const lead = $('#lead')
const localInbox = ['localhost', '127.0.0.1'].includes(location.hostname)
if (!localInbox) {
  lead.querySelector('.note').textContent =
    'This concept preview does not accept enquiries. Please do not enter personal or patient information.'
  for (const field of lead.elements) field.disabled = true
}
let kind = 'clinic'
function setKind(k) {
  kind = k
  all('[data-kind]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.kind === k))
  $('#ask').textContent =
    k === 'clinic'
      ? 'What would you like DARA to help with?'
      : 'Which parts do you supply, and at what capacity?'
}
function enquiry(k) {
  menu.close()
  setKind(k)
  open(contact)
}
$('#contact').onclick = $('#request').onclick = () => enquiry('clinic')
all('[data-kind]').forEach((b) => (b.onclick = () => setKind(b.dataset.kind)))
contact.addEventListener('close', () => {
  lead.hidden = false
  $('#receipt').hidden = true
  $('#error').textContent = ''
})
lead.onsubmit = async (e) => {
  e.preventDefault()
  if (!localInbox) return
  const button = lead.querySelector('[type=submit]')
  button.disabled = true
  const data = { ...Object.fromEntries(new FormData(lead)), kind }
  try {
    if (Object.values(data).some((v) => !v.trim())) throw Error('Please complete all fields.')
    const res = await fetch('/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    const result = await res.json()
    if (!res.ok || !result.saved) throw Error()
    lead.hidden = true
    $('#receipt').hidden = false
    $('#receipt p').textContent =
      'Your ' +
      (data.kind === 'clinic' ? 'clinic' : 'supplier') +
      ' enquiry was saved on this preview server. No email was sent.'
    lead.reset()
  } catch (err) {
    $('#error').textContent = err.message.startsWith('Please')
      ? err.message
      : 'Could not save. Check your email and server connection, then try again.'
  } finally {
    button.disabled = false
  }
}
async function joint() {
  if (!inspect) inspect = (await import('./components/joint.js')).createJoint(closed)
  open(inspect)
  inspect.start()
}
function reveal(on) {
  if (!on) return hideReveal()
  tour(false)
  stage.classList.add('reveal')
  const b = $('[data-action="reveal"]')
  b.setAttribute('aria-pressed', 'true')
  b.innerHTML = 'Return to clinic' + icon('arrow', 'back')
}
all('[data-action]').forEach((b) => {
  const id = b.dataset.action
  if (id === 'reveal') {
    let began = 0,
      held = false
    b.onpointerdown = (e) => {
      began = performance.now()
      held = false
      b.setPointerCapture(e.pointerId)
      if (!stage.classList.contains('reveal')) {
        held = true
        reveal(true)
      }
    }
    b.onpointerup = () => {
      if (held && performance.now() - began > 420) reveal(false)
    }
    b.onpointercancel = () => reveal(false)
    b.onclick = (e) => {
      if (!e.detail || !held) reveal(!stage.classList.contains('reveal'))
      held = false
    }
  } else b.onclick = () => (id === 'next' ? go(1) : id === 'motor' ? joint() : enquiry(id))
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) camera.halt()
})

all('[data-path]').forEach((b) => (b.onclick = () => enquiry(b.dataset.path)))
all('.center .actions button').forEach((b) => {
  const focus = () => (stage.dataset.path = b.dataset.action)
  const blur = () => delete stage.dataset.path
  b.onpointerenter = b.onfocus = focus
  b.onpointerleave = b.onblur = blur
})
