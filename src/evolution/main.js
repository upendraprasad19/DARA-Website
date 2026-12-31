import { initAudio } from '../audio/sound.js'
import { film, clamp, smooth } from './film.js'

const scenes = [
  [
    'Awakening',
    'Dentara Robotics  /  DARA 01',
    'The evolution<br>of <em>care.</em>',
    'A humanoid in training for the dental team.',
  ],
  [
    'First steps',
    '1973  /  WABOT-1',
    'The first <em>steps.</em>',
    'At Waseda University, a machine stands on two feet and takes a step.',
  ],
  [
    'Walking',
    '2000  /  ASIMO',
    'Finding a <em>stride.</em>',
    'Honda introduces ASIMO. With a more natural gait, a humanoid can move through spaces built for people.',
  ],
  [
    'Expression',
    '2009  /  KOBIAN',
    'A familiar <em>expression.</em>',
    'A raised eyebrow. A smile. Waseda researchers explore how robots can communicate through the face and body.',
  ],
  [
    'The patient',
    '2011  /  Showa Hanako II',
    'In the <em>dental chair.</em>',
    'A robotic patient gives dental students a place to practise before they treat a person.',
  ],
  [
    'Meet DARA',
    'Dubai  /  Prototype in testing',
    'Meet <em>DARA 01.</em>',
    'Robots helped dentists learn. Now we’re teaching robots to help dentists.',
  ],
  [
    'AI training',
    'Dentara AI  /  In development',
    '“The tray, <em>please.”</em>',
    'Our Dubai software team is training DARA to connect a spoken request with the right instruments and a precise handover.',
  ],
  [
    'Staffing',
    'The clinic  /  08:00',
    'One pair of hands <em>short.</em>',
    'The phone rings. Patients arrive. With a colleague away, the team has to choose who waits.',
  ],
  [
    'Reception',
    'Reception  /  Concept',
    'A warmer <em>welcome.</em>',
    'DARA could help patients check in, issue queue numbers and handle payments while staff focus on questions.',
  ],
  [
    'Chairside',
    'Dental assistance  /  Concept',
    'Ready for the <em>next patient.</em>',
    'DARA could carry closed cassettes and present prepared trays. Trained staff oversee sterilization and safety checks.',
  ],
  [
    'Dubai support',
    'Dubai  /  Planned support',
    'More time <em>in service.</em>',
    'Annual maintenance, replacement parts and software updates would help reduce downtime, backed by 24/7 support from Dubai.',
  ],
  [
    'Remote care',
    'Future vision  /  Specialist control',
    'Across the <em>distance.</em>',
    'Could a specialist in another city guide DARA remotely? Our long-term goal is to bring specialist care to underserved communities.',
  ],
  [
    'Partnership',
    'Dentara Robotics  /  Dubai',
    'Shape what <em>comes next.</em>',
    'We welcome dental teams exploring DARA and suppliers building the components that make movement possible.',
  ],
]
const $ = (q) => document.querySelector(q),
  num = (n) => String(n + 1).padStart(2, '0')
const stage = $('#film'),
  copy = $('article'),
  panel = $('dialog'),
  track = $('#track'),
  tour = $('#tour')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const audio = initAudio()
const end = scenes.length - 1
const bounds = (x) => Math.min(end, Math.max(0, x))
let at = 0,
  target = 0,
  selected = -1,
  playing = false,
  idleEnabled = true,
  drive = null,
  raf = 0,
  last = 0,
  idle,
  touch,
  drag = false
const strip = scenes.map(() => track.appendChild(document.createElement('i')))
const screen = film($('canvas'), () => paint(at))
function paint(x) {
  at = bounds(x)
  const i = Math.min(end, Math.floor(at + 0.46))
  if (!playing && (at === end || selected === end))
    tour.querySelector('span').textContent = at === end ? 'Replay tour' : 'Guided tour'
  if (i !== selected) {
    selected = i
    stage.dataset.scene = i + 1
    const [title, tag, headline, body] = scenes[i]
    $('#kicker').textContent = tag
    $('h1').innerHTML = headline
    $('article p').textContent = body
    $('#current').textContent = num(i)
    track.setAttribute('aria-valuenow', i + 1)
    track.setAttribute('aria-valuetext', title)
    $('#next').setAttribute('aria-label', i === end ? 'Back to start' : 'Next scene')
    audio.scene([0, 1, 2, 3, 7, 8, 4, 9, 5, 6, 10, 11, 12][i])
  }
  $('#prev').disabled = at === 0
  stage.dataset.position = at.toFixed(4)
  const d = at - i,
    fade = smooth(d, -0.46, -0.13) * (1 - smooth(d, 0.16, 0.54))
  copy.style.opacity = fade
  copy.style.marginTop = 28 * (1 - smooth(d, -0.46, -0.13) - smooth(d, 0.16, 0.54)) + 'px'
  copy.inert = fade < 0.32
  strip.forEach((s, j) => {
    s.style.setProperty(
      '--amount',
      clamp(j === 0 ? at / 0.54 : j === end ? (at - end + 0.46) / 0.46 : at + 0.46 - j),
    )
    s.classList.toggle('active', j === i)
  })
  screen.draw(at, motion.matches)
}
function frame(now) {
  raf = 0
  const dt = Math.max(0, Math.min(50, now - last)) / 1000
  last = now
  if (drive) {
    drive.time += dt
    const f = clamp(drive.time / drive.duration)
    const u = drive.manual ? f * f * (3 - 2 * f) : f - Math.sin(2 * Math.PI * f) * 0.095
    if (f === 1 || (!motion.matches && f > 0)) paint(drive.from + (drive.to - drive.from) * u)
    if (f === 1) {
      target = drive.to
      drive = null
      if (playing && at < end) leg(Math.floor(at) + 1, false, at < 5 ? 0.55 : 2.4)
      else if (playing) halt()
    }
  } else {
    const delta = target - at
    const step = Math.min(Math.abs(delta) * (1 - Math.exp(-dt * 16)), dt * (at < 5 ? 0.62 : 0.39))
    paint(Math.abs(delta) < 0.00045 ? target : at + Math.sign(delta) * step)
  }
  if (!raf && (drive || target !== at)) raf = requestAnimationFrame(frame)
}
function wake() {
  if (!raf) {
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }
}
function halt() {
  clearTimeout(idle)
  cancelAnimationFrame(raf)
  raf = 0
  drive = null
  target = at
  playing = false
  tour.querySelector('span').textContent = at === end ? 'Replay tour' : 'Guided tour'
  tour.querySelector('use').setAttribute('href', '#play')
}
function leg(to, manual, delay = 0) {
  const length = Math.abs(to - at)
  drive = {
    from: at,
    to,
    time: -delay,
    manual,
    duration: manual
      ? Math.min(1.65, 0.95 * Math.sqrt(length) + 0.1)
      : Math.max(0.35, length * (at < 5 ? 3.6 : 7.6)),
  }
  wake()
}
function go(n) {
  halt()
  const next = bounds(n)
  if (motion.matches || Math.abs(next - at) > 1.6) {
    target = next
    paint(next)
  } else leg(next, true)
}
function toggle() {
  if (playing) {
    idleEnabled = false
    halt()
    return
  }
  halt()
  idleEnabled = true
  if (at >= end - 0.002) {
    paint(0)
    target = 0
  }
  playing = true
  tour.querySelector('span').textContent = 'Stop tour'
  tour.querySelector('use').setAttribute('href', '#pause')
  leg(Math.floor(at) + 1, false, at === 0 ? 1.6 : 0)
}
function schedule() {
  clearTimeout(idle)
  if (idleEnabled && !motion.matches)
    idle = setTimeout(() => {
      if (
        !touch &&
        !drag &&
        !playing &&
        !drive &&
        !document.hidden &&
        !panel.open &&
        at > 0.002 &&
        at < end - 0.002
      )
        toggle()
    }, 4000)
}
let lastStep = -1000
function move(delta) {
  if (!delta) return
  if (drive) halt()
  if (motion.matches) {
    if (performance.now() - lastStep > 500) {
      go(selected + Math.sign(delta))
      lastStep = performance.now()
    }
    return
  }
  if ((target - at) * delta < 0) target = at
  target = bounds(at + Math.max(-0.24, Math.min(0.24, target - at + delta)))
  wake()
}
window.addEventListener(
  'wheel',
  (e) => {
    if (panel.open || e.ctrlKey || !e.deltaY) return
    e.preventDefault()
    move(
      (e.deltaY * (e.deltaMode === 1 ? 22 : e.deltaMode === 2 ? innerHeight : 1)) /
        (at < 5 ? 650 : 940),
    )
    schedule()
  },
  { passive: false },
)
stage.addEventListener(
  'touchstart',
  (e) => {
    if (e.touches.length !== 1 || track.contains(e.target) || window.visualViewport?.scale > 1) {
      touch = null
      return
    }
    touch = { y: e.touches[0].clientY, moved: false }
  },
  { passive: true },
)
stage.addEventListener(
  'touchmove',
  (e) => {
    if (!touch || e.touches.length !== 1) return
    const y = e.touches[0].clientY,
      delta = touch.y - y
    if (!touch.moved && Math.abs(delta) < 5) return
    if (e.cancelable) e.preventDefault()
    clearTimeout(idle)
    touch.moved = true
    touch.y = y
    move(delta / (Math.min(innerHeight, 850) * (at < 5 ? 0.6 : 0.85)))
  },
  { passive: false },
)
for (const event of ['touchend', 'touchcancel'])
  stage.addEventListener(event, () => {
    if (touch?.moved) schedule()
    touch = null
  })
function scrub(e) {
  const r = track.getBoundingClientRect()
  const x = bounds(((e.clientX - r.x) / r.width) * 13 - 0.46)
  target = motion.matches ? Math.round(x) : x
  paint(target)
}
track.onpointerdown = (e) => {
  halt()
  drag = true
  track.setPointerCapture(e.pointerId)
  scrub(e)
}
track.onpointermove = (e) => {
  if (drag) scrub(e)
}
track.onlostpointercapture = () => {
  drag = false
  schedule()
}
tour.onclick = toggle
$('#prev').onclick = () => go(Math.max(0, selected - 1))
$('#next').onclick = () => go(selected === end ? 0 : selected + 1)
$('#start').onclick = () => go(1)
$('.brand').onclick = () => go(0)
function show(title) {
  halt()
  audio.pauseVoice()
  $('#panelTitle').textContent = title
  $('#contents').replaceChildren()
  panel.showModal()
}
$('#menu').onclick = () => {
  show('The evolution of care')
  scenes.forEach(([name], i) => {
    const b = document.createElement('button')
    b.innerHTML = '<b>' + num(i) + '</b>' + name
    b.setAttribute('aria-current', i === selected)
    b.onclick = () => {
      panel.close()
      go(i)
    }
    $('#contents').append(b)
  })
  $('#contents [aria-current=true]').scrollIntoView({ block: 'nearest' })
}
for (const button of document.querySelectorAll('[data-kind]'))
  button.onclick = () => {
    const clinic = button.dataset.kind === 'clinic'
    show(button.textContent.replace(' ↗', ''))
    $('#contents').innerHTML =
      '<h2>' +
      (clinic ? 'Explore a clinic pilot' : 'Supply a component') +
      '</h2><p>' +
      (clinic
        ? 'Tell us which work takes your team away from patients, how many chairs you operate and where your clinic is based.'
        : 'We’re interested in sensors, motors, precision parts and service partners. Include your capabilities, location and lead times.') +
      '</p><p>DARA 01 is in testing. Enquiries are closed in this concept preview.</p><a href="/">Visit Dentara Robotics ↗</a>'
  }
$('#close').onclick = () => panel.close()
panel.onclick = (e) => {
  if (e.target === panel) panel.close()
}
window.addEventListener('keydown', (e) => {
  if (panel.open || e.ctrlKey || e.metaKey || e.altKey) return
  const dest = {
    ArrowDown: selected + 1,
    ArrowRight: selected + 1,
    PageDown: selected + 1,
    ArrowUp: selected - 1,
    ArrowLeft: selected - 1,
    PageUp: selected - 1,
    Home: 0,
    End: end,
  }
  if (e.key in dest) {
    e.preventDefault()
    if (!e.repeat) go(dest[e.key])
  }
  if (e.key === 'Escape') {
    idleEnabled = false
    halt()
  }
  if (e.key === ' ' && !e.target.closest('button')) {
    e.preventDefault()
    toggle()
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) halt()
})
window.addEventListener('resize', () => {
  screen.size()
  paint(at)
})
motion.addEventListener('change', () => go(selected))
paint(0)
