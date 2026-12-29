import { gsap } from 'gsap'
import { film } from '../animations/film.js'
import { caption, marks, starts, section, smooth, band, clamp, mix } from '../config/story.js'
const end = marks.at(-1)
const clampT = (t) => clamp(t / end) * end
export function journey({ stage, copies, motion, select, stop, playing, resume }) {
  const screen = film(document.querySelector('#shots'), motion)
  const strip = document.querySelector('#steps'),
    buttons = [...strip.children]
  const tracks = document.querySelector('#tracks')
  const clock = document.querySelector('#time'),
    cue = document.querySelector('#cue')
  const shade = document.querySelector('#shade')
  let pitch = 1,
    active = -1,
    shown = -1,
    t = -1,
    target = 0,
    raf = 0,
    last = 0,
    travel,
    driving = false
  function paint(pos) {
    const n = section(pos)
    t = motion.matches ? marks[n] : pos
    if (active !== n) {
      active = n
      select(n)
    }
    stage.dataset.position = t.toFixed(5)
    stage.style.setProperty('--progress', t / end)
    stage.style.setProperty(
      '--daylight',
      Math.max(
        band(t, 2.53, 3.07, 7.1, 7.52),
        band(t, 16.65, 17.45, 25.76, 26.36),
        band(t, 27.52, 28, 28.21, 28.8),
        band(t, 35, 36, 37.2, 38),
      ),
    )
    const text = caption.findLastIndex(([a]) => a <= t)
    // Text changes only while its predecessor is transparent.
    let k = text
    if (text > 0 && t < (caption[text][0] + caption[text - 1][1]) / 2) k--
    if (k !== shown) {
      if (shown >= 0) {
        const prev = copies[shown]
        prev.inert = true
        prev.setAttribute('aria-hidden', 'true')
        prev.classList.remove('active')
      }
      shown = k
      const c = copies[k]
      c.classList.add('active')
      c.removeAttribute('aria-hidden')
      c.inert = false
      stage.dataset.mode = caption[k][2]
      stage.dataset.copy = k
    }
    const [start, finish] = caption[k]
    const here = caption[k - 1]?.[1] ?? -1
    const next = caption[k + 1]?.[0] ?? 43
    const a = (start + here) / 2,
      z = (finish + next) / 2
    const enter = smooth(t, a, a + 0.38),
      exit = smooth(t, z - 0.38, z)
    const level = motion.matches ? 1 : enter * (1 - exit)
    copies[k].style.opacity = level
    copies[k].style.transform = motion.matches
      ? 'none'
      : 'translate3d(0,' + (1 - enter - exit) * 28 + 'px,0)'
    copies[k].style.pointerEvents = level > 0.25 ? 'auto' : 'none'
    shade.style.setProperty('--lit', 0.54 + level * 0.46)
    for (let i = 0; i < buttons.length; i++) {
      const start = starts[i],
        finish = starts[i + 1]
      buttons[i].style.setProperty('--fill', clamp((t - start) / (finish - start)) * 100 + '%')
    }
    clock.style.opacity = band(t, 26.8, 27.41, 29.12, 29.7)
    const minutes = Math.floor(mix(480, 1140, smooth(t, 26.8, 29.03)))
    clock.textContent =
      String(Math.floor(minutes / 60)).padStart(2, '0') +
      ':' +
      String(minutes % 60).padStart(2, '0')
    cue.textContent =
      t < 13.3
        ? ''
        : t < 14.65
          ? '01   /   Tray identified'
          : t < 15.8
            ? '02   /   Planning the reach'
            : t < 16.8
              ? '03   /   Handover'
              : ''
    cue.style.opacity = band(t, 13.45, 13.92, 16.11, 16.82)
    screen.draw(t)
  }
  function tick(now) {
    raf = 0
    const dt = Math.max(0, Math.min(42, now - last))
    last = now
    const diff = target - t
    if (Math.abs(diff) < 0.00052 || motion.matches) paint(target)
    else {
      const step = Math.min(
        Math.abs(diff) * (1 - Math.exp(-dt / 74)),
        Math.abs(diff) > 0.42 ? Infinity : dt * 0.00132,
      )
      paint(t + Math.sign(diff) * step)
      raf = requestAnimationFrame(tick)
    }
  }
  function sync() {
    if (driving) return
    target = clampT(scrollY / pitch)
    if (!raf) {
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
  }
  function jump(x) {
    window.scrollTo({ top: Math.round(pitch * clampT(x)), behavior: 'instant' })
  }
  let idle
  function scheduleTour() {
    clearTimeout(idle)
    if (motion.matches || document.hidden) return
    idle = setTimeout(() => {
      if (!driving && t > 0 && t < end - 0.04 && !document.hidden && !motion.matches) resume()
    }, 4000)
  }
  function halt() {
    clearTimeout(idle)
    travel?.kill()
    travel = null
    driving = false
    if (playing()) stop()
  }
  function drive(destination, auto = false, fromScroll = false) {
    clearTimeout(idle)
    haltTravel()
    if (motion.matches && !auto) {
      jump(destination)
      paint(destination)
      return
    }
    const cursor = { at: auto && t >= end - 0.04 ? 0 : t }
    driving = true
    travel = gsap.timeline({
      onUpdate() {
        jump(cursor.at)
        paint(cursor.at)
      },
      onComplete() {
        driving = false
        travel = null
        if (auto) stop()
      },
    })
    if (auto) {
      if (!fromScroll) travel.to(cursor, { at: cursor.at, duration: 1.5 })
      for (const landmark of marks) {
        if (landmark <= cursor.at + 0.015) continue
        const from = Math.max(cursor.at, marks[marks.indexOf(landmark) - 1] || 0)
        travel.to(cursor, {
          at: landmark,
          duration: (landmark - from) * (landmark >= 38 ? 3.55 : 2.3),
          ease: 'sine.inOut',
        })
        travel.to(cursor, { at: landmark, duration: 1.45 })
      }
    } else
      travel.to(cursor, {
        at: destination,
        duration: Math.min(2.55, 1.05 * Math.sqrt(Math.abs(destination - t))),
        ease: 'power2.inOut',
      })
  }
  function haltTravel() {
    travel?.kill()
    cancelAnimationFrame(raf)
    raf = 0
    driving = false
  }
  function resize() {
    const old = t < 0 ? 0 : motion.matches ? t : scrollY / pitch
    pitch = Math.round(Math.max(540, innerHeight) * (innerWidth < innerHeight ? 0.325 : 0.55))
    tracks.style.height = end * pitch + innerHeight + 'px'
    target = clampT(old)
    jump(target)
    paint(target)
  }
  window.addEventListener('resize', resize)
  motion.addEventListener('change', () => {
    halt()
    resize()
  })
  window.addEventListener('scroll', sync, { passive: true })
  let drag = false,
    origin = null
  strip.addEventListener('pointerdown', (e) => {
    if (e.button === 0) {
      clearTimeout(idle)
      origin = e.clientX
      drag = false
    }
  })
  strip.addEventListener('pointermove', (e) => {
    if (origin === null || !e.buttons || (Math.abs(e.clientX - origin) < 4 && !drag)) return
    if (!drag) {
      halt()
      drag = true
      strip.setPointerCapture(e.pointerId)
    }
    const r = strip.getBoundingClientRect()
    const p = clamp((e.clientX - r.left) / r.width) * 12
    const idx = Math.min(11, Math.floor(p))
    jump(mix(starts[idx], idx === 11 ? end : starts[idx + 1], p - idx))
  })
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    window.addEventListener(ev, () => {
      if (origin !== null && drag) scheduleTour()
      origin = null
    })
  strip.addEventListener(
    'click',
    (e) => {
      if (drag && e.detail) {
        e.preventDefault()
        e.stopPropagation()
      }
      drag = false
    },
    true,
  )
  // Suppress momentum tails without quantising a wheel notch to a whole scene.
  let dir = 0,
    residue = 0
  window.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || !e.deltaY || document.querySelector('dialog[open]')) return
      e.preventDefault()
      if (driving) halt()
      scheduleTour()
      const px = e.deltaY * (e.deltaMode === 1 ? 28 : e.deltaMode === 2 ? innerHeight : 1)
      const reverse = dir && Math.sign(px) !== dir
      if (reverse) residue = 0
      dir = Math.sign(px)
      residue += px
      const pixels = Math.trunc(residue)
      residue -= pixels
      if (pixels) {
        const next = (reverse ? t : scrollY / pitch) + pixels / pitch
        // At most a short fraction of a pose can be outstanding, even when a
        // trackpad sends hundreds of deltas before the next animation frame.
        jump(motion.matches ? next : Math.max(t - 0.38, Math.min(t + 0.38, next)))
      }
    },
    { passive: false },
  )
  // Touch movement follows the finger. Native inertial flings can skip a whole act.
  let touch = null
  stage.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1 || e.target.closest('#steps')) {
        touch = null
        return
      }
      touch = { y: e.touches[0].clientY, from: scrollY }
    },
    { passive: true },
  )
  stage.addEventListener(
    'touchmove',
    (e) => {
      if (!touch || e.touches.length !== 1) return
      if (e.cancelable) e.preventDefault()
      if (driving) halt()
      clearTimeout(idle)
      const y = e.touches[0].clientY
      const next = (touch.from + touch.y - y) / pitch
      jump(motion.matches ? next : Math.max(t - 0.38, Math.min(t + 0.38, next)))
      touch = { from: scrollY, y, moved: true }
    },
    { passive: false },
  )
  for (const event of ['touchend', 'touchcancel']) {
    stage.addEventListener(
      event,
      () => {
        if (touch?.moved) scheduleTour()
        touch = null
      },
      { passive: true },
    )
  }
  resize()
  return {
    move(n) {
      halt()
      drive(marks[Math.max(0, Math.min(12, n))])
    },
    tour(fromScroll) {
      drive(end, true, fromScroll)
    },
    halt,
  }
}
