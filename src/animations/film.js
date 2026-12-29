import { opening } from '../scenes/opening.js'
import { art, clamp, mix, smooth as s, band as b } from '../config/story.js'
import { signals } from './signals.js'

// [image, camera centre x/y, zoom, horizontal/vertical velocity, transition out]
// The image planes overlap at the joins. Camera coordinates refer to the source
// frame so a single crop can be followed across different screen shapes.
const plan = [
  [1, 55, 52, 1.1, 7, 0, 'dolly'],
  [2, 71, 53, 1.08, -8, -3, 'visor'],
  [3, 46, 49, 1.1, 1, 0, 'visor'],
  [4, 55, 51, 1.07, 7, -3, 'pan'],
  [5, 40, 46, 1.13, -8, 6, 'tilt'],
  [6, 55, 52, 1.04, 2, 3, 'dolly'],
  [7, 51, 48, 1.07, -4, -6, 'rise'],
  [8, 46, 48, 1.04, 5, -2, 'dolly'],
  [9, 50, 46, 1.05, 0, -2, 'blend'],
  [10, 50, 45, 1.02, -6, 0, 'blend'],
  [11, 50, 50, 1, 3, 0, 'pulse'],
  [12, 37, 43, 1.07, 8, -3, 'wave'],
  [13, 50, 46, 1.03, 6, 1, 'wave'],
  [14, 55, 50, 1.04, 6, 3, 'tilt'],
  [15, 50, 54, 1.05, 0, 3, 'match'],
  [16, 52, 45, 1.07, 6, -4, 'pan'],
  [17, 51, 51, 1.08, 0, -4, 'pull'],
  [18, 56, 46, 1.06, 9, 0, 'glass'],
  [19, 51, 45, 1.05, -6, 4, 'tilt'],
  [20, 52, 63, 1.08, 6, -1, 'glass'],
  [21, 53, 47, 1.09, 5, 0, 'match'],
  [22, 47, 48, 1.09, 6, 0, 'pan'],
  [23, 59, 46, 1.06, 6, 4, 'tilt'],
  [24, 52, 54, 1.09, 8, 0, 'rim'],
  [25, 57, 53, 1.15, 9, 0, 'pull'],
  [26, 57, 48, 1.06, 6, 1, 'dolly'],
  [27, 50, 50, 1.02, 0, 0, 'dial'],
  [28, 50, 50, 1, 0, 0, 'pull'],
  [29, 50, 50, 1.04, 0, 0, 'time'],
  [30, 50, 50, 1.04, 0, 0, 'dolly'],
  [31, 54, 53, 1.05, 7, -3, 'rise'],
  [32, 55, 49, 1.11, 6, -4, 'pull'],
  [33, 50, 46, 1.06, 0, -6, 'glass'],
  [34, 52, 52, 1.11, 0, -7, 'pull'],
  [35, 48, 50, 1.05, 6, 0, 'cloud'],
  [36, 56, 52, 1.08, 7, 3, 'dolly'],
  [37, 59, 51, 1.09, 7, -2, 'glass'],
  [38, 55, 44, 1.07, 7, 0, 'visor'],
  [39, 51, 46, 1.1, 0, 0, 'visor'],
  [40, 48, 42, 1.08, 8, 1, 'pan'],
  [41, 50, 47, 1.07, 0, -2, 'pulse'],
  [42, 50, 48, 1.06, 0, 0, 'pull'],
  [43, 50, 43, 1.02, 0, 0, 'match'],
]
const axes = {
  pan: 270,
  glass: 270,
  tilt: 0,
  rise: 180,
  rim: 0,
  wave: 255,
  cloud: 155,
  pulse: 90,
  match: 0,
}
const groupShots = new Set([4, 8, 13, 17, 18, 19, 20, 23, 26, 32, 38, 40])
export function film(host, motion) {
  const sky = host.querySelector('.horizon'),
    sun = host.querySelector('.sun'),
    studio = host.querySelector('.studio')
  const planes = plan.map(([n]) => {
    const img = new Image()
    img.alt = ''
    img.className = 'plane'
    img.src = art(n)
    img.decoding = 'async'
    host.append(img)
    return img
  })
  const surround = document.createElement('div')
  surround.className = 'surround'
  host.insertBefore(surround, planes[0])
  let last = 0,
    model
  const refresh = () => draw(last)
  try {
    model = opening(host, refresh)
  } catch (err) {
    console.warn('Illustrated rendering mode', err)
  }
  if (model) {
    planes[18].src = '/film/lobby.webp'
    planes[22].src = '/film/chair.webp'
  }
  host.classList.toggle('illustrated', !model)
  const fx = signals(document.querySelector('#space'))
  let previous = []
  function draw(t) {
    last = t
    const w = host.clientWidth,
      h = host.clientHeight,
      portrait = innerWidth / innerHeight < 1.15,
      still = motion.matches
    // Hold the camera on the performers through each gesture. Reserve the
    // ends of these intervals for entering and leaving the room.
    const live = model && ((t >= 17 && t < 19) || (t >= 21 && t < 23))
    const centre = t < 20 ? 18 : 22,
      part = live ? centre + (t - centre) ** 3 : t
    const a = Math.min(41, Math.floor(part)),
      u = part - a
    let plate
    const type = plan[a][6],
      angle = axes[type],
      intensity = Math.sin(Math.PI * u) ** 2
    const focus = Math.round(part) + 1
    if (portrait && groupShots.has(focus) && focus > 4) {
      surround.style.backgroundImage = 'url(' + planes[focus - 1].src + ')'
      surround.style.opacity = 0.6 * s(Math.abs(part - focus + 1), 0.5, 0.1)
    } else surround.style.opacity = 0
    const opening = model && t < 3,
      mechanics = model && t >= 7 && t < 11
    const pair = opening ? [3] : mechanics ? [7, 11] : [a, a + 1]
    for (const i of previous) if (!pair.includes(i)) planes[i].style.display = 'none'
    previous = pair
    const visiting = b(t, 0, 0.98, 1.43, 2.48)
    sky.style.opacity = model ? 1 - s(t, 1.67, 2.47) : 0
    sky.style.transform =
      'translate3d(' + (4 - 8 * visiting) + '%,0,0) scale(' + (1.22 - 0.12 * visiting) + ')'
    sky.style.setProperty('--day', visiting)
    sun.style.opacity = model ? 1 - s(t, 1.6, 2.32) : 0
    studio.style.opacity = mechanics ? b(t, 7.23, 7.97, 10, 10.87) : 0
    studio.style.transform = 'scale(' + (1.08 + 0.11 * Math.cos(t * 2)) + ')'
    if (!model && t < 1) host.style.backgroundImage = 'url(/art/0.webp)'
    else host.style.backgroundImage = 'none'
    let edge = 0
    for (const i of pair) {
      const el = planes[i],
        style = el.style
      style.display = 'block'
      let [n, x, y, zoom, dx, dy, out] = plan[i]
      const incoming = i > a,
        rel = part - i
      const inside = plan[i - 1]?.[6]
      let alpha = 1,
        mask = 'none'
      const prog = s(u, 0.09, 0.94)
      if (opening) {
        alpha = s(t, 1.97, 2.6)
      } else if (mechanics) {
        alpha = i === 7 ? 1 - s(t, 7.12, 7.63) : s(t, 10.56, 10.98)
      } else if (incoming) {
        if (angle != null && !still) {
          const soft = type === 'glass' ? 2.5 : type === 'rim' ? 4 : type === 'cloud' ? 36 : 13
          const pos = mix(-soft, 100 + soft, prog)
          mask =
            'linear-gradient(' +
            angle +
            'deg,black ' +
            (pos - soft) +
            '%,transparent ' +
            (pos + soft) +
            '%)'
          edge = prog
        } else if (['visor', 'dial', 'dolly', 'pull'].includes(type) && !still) {
          const x =
            { 5: 67, 16: 55, 24: 66, 25: 53, 29: 50, 31: 46, 33: 51, 35: 72, 37: 76 }[a] || 50
          const softness = type === 'visor' ? 11 : 23
          mask =
            'radial-gradient(ellipse at ' +
            x +
            '% 48%,black ' +
            (prog * (100 + softness) - softness) +
            '%, transparent ' +
            prog * (100 + softness) +
            '%)'
          alpha = s(u, 0.1, 0.33)
        } else alpha = s(u, type === 'match' ? 0.12 : 0.21, 0.91)
      }
      if (!model && i === 0) alpha = still ? 0 : s(t, 0, 0.5) * (1 - s(t, 0.55, 1))
      if (model && i === 2) alpha = 0
      if (model && i === 8) alpha = 0
      if (!incoming && !mechanics && portrait && groupShots.has(i + 2))
        alpha *= 1 - s(u, 0.46, 0.96)
      if (model && !still) {
        // Pass behind a solid foreground object at the cut, without leaving
        // duplicate trays, clock faces or silhouettes under the model.
        alpha *=
          1 -
          Math.max(
            b(t, 12.24, 12.83, 13.17, 13.82) * 0.9,
            b(t, 23.32, 23.63, 23.84, 24.18) * 0.87,
            b(t, 26.16, 26.7, 27.24, 27.88) * 0.9,
          )
      }
      if (still && !opening && !mechanics) {
        alpha = i === t && (model || i !== 0) ? 1 : 0
        mask = 'none'
      }
      if (t === 42) alpha = i === 42 ? 1 : 0
      style.opacity = alpha
      style.maskImage = mask
      const r = clamp(Math.abs(rel))
      const direction = rel < 0 ? -1 : 1
      const move = rel < 0 ? inside : out
      const lens =
        move === 'dolly' || move === 'visor'
          ? direction > 0
            ? 0.74
            : -0.2
          : move === 'pull'
            ? direction < 0
              ? -0.65
              : 0.09
            : move === 'dial'
              ? 0.34
              : 0.095
      const drift = move === 'pan' || move === 'glass' ? 15 : 0
      if (!still) {
        zoom += lens < 0 ? Math.abs(lens) * s(r, 0, 1) : lens * r * r
        x += Math.min(1, Math.max(-1, rel)) * (dx + drift * r)
        y +=
          Math.min(1, Math.max(-1, rel)) *
          (dy + (move === 'tilt' ? 14 : move === 'rise' ? -12 : 0) * r)
      }
      if (model && i === 3 && t <= 3) {
        zoom = 1 + 0.07 * s(t, 2.68, 3)
        x = 50 + 5 * s(t, 2.68, 3)
        y = 50 + s(t, 2.68, 3)
      }
      if (model && i === 7 && t > 7) {
        zoom = 1.04 + 1.65 * s(t, 7, 7.82)
        x = 46 + 2 * (t - 7)
        y = 48 - 14 * s(t, 7, 7.82)
      }
      if (model && i === 11 && t < 11) {
        zoom = 1.07 + 0.43 * s(11 - t, 0, 0.55)
      }
      const actor = live && (i === 18 || i === 22)
      if (actor) {
        const chair = i === 22
        alpha = still ? 1 : b(t, i - 1, i - 0.67, i + 0.62, i + 0.99)
        style.opacity = alpha
        mask = 'none'
        style.maskImage = mask
        zoom = 1 + 0.09 * s(t, i - 0.92, i + 0.94)
        x = chair ? 68 + 4 * (t - i) : 52 + 4 * (t - i)
        y = 46
      }
      const ratio = el.naturalWidth / el.naturalHeight || 2
      const group = portrait && groupShots.has(n)
      const full = group ? (actor ? 1 : mix(1, 0, s(Math.abs(rel), 0.12, 0.9))) : 0
      const wide = Math.min(h * ratio, 1.2 * w)
      const size = Math.max(w, mix(h * ratio, wide, full)) * zoom,
        hh = size / ratio
      const tx = Math.min(0, Math.max(w - size, 0.5 * w - size * x * 0.01))
      const ty = hh >= h ? Math.min(0, Math.max(h - hh, 0.5 * h - hh * y * 0.01)) : (h - hh) * 0.5
      if (actor) plate = { tx, ty, size, w, h, opacity: alpha }
      if (group) {
        const edgeFade = 'linear-gradient(transparent,black 14%,black 83%,transparent)'
        style.maskImage = mask === 'none' ? edgeFade : mask + ',' + edgeFade
        style.maskComposite = 'intersect'
      }
      style.width = w + 'px'
      style.height = w / ratio + 'px'
      style.transform =
        'translate3d(' +
        tx.toFixed(3) +
        'px,' +
        ty.toFixed(3) +
        'px,0) scale(' +
        (size / w).toFixed(6) +
        ')'
    }
    model?.(t, still, plate)
    fx(t, w, h, type, edge, still ? 0 : intensity, portrait, !!model)
  }
  return { draw, refresh }
}
