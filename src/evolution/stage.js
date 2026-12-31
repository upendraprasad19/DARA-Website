import { smooth as s, mix } from '../config/story.js'

// Framing is shared between each environment and the articulated foreground.
// The three clinic plates have a 1788 x 880 calibration space.
const shots = {
  0: ['city', 0, 0, 1, 1],
  5: ['studio', 0.002, 0.002, 0.495, 0.495],
  6: ['studio', 0.502, 0.002, 0.495, 0.495],
  7: ['busy', 503 / 1122, 4 / 1402, 615 / 1122, 299 / 1402],
  8: ['lobby', 0, 0, 1, 1],
  9: ['chair', 0, 0, 1, 1],
  10: ['studio', 0.002, 0.502, 0.495, 0.495],
  11: ['mountain', 0, 0, 1, 1],
  12: ['studio', 0.502, 0.502, 0.495, 0.495],
}
export function stage(refresh) {
  const images = {}
  let performer
  import('./actor.js')
    .then(({ actor }) => {
      performer = actor(refresh)
    })
    .catch(() => {
      performer = null
    })
  for (const [id, url] of Object.entries({
    studio: '/evolution/studio.webp',
    busy: '/evolution/clinic.webp',
    city: '/art/dawn.webp',
    lobby: '/film/lobby.webp',
    chair: '/film/chair.webp',
    mountain: '/film/mountain.webp',
  })) {
    const img = (images[id] = new Image())
    img.onload = refresh
    img.src = url
  }
  function project(c, i, t, w, h, mobile) {
    if (!performer?.ready() || !shots[i]) return false
    const [id, sx, sy, sw, sh] = shots[i],
      photo = images[id]
    if (!photo.naturalWidth) return false
    const square = id === 'studio',
      hero = i === 0
    const ratio = (photo.naturalWidth * sw) / (photo.naturalHeight * sh)
    const zoom = 1 + 0.08 * t + 0.18 * s(t, 0.09, 0.56) + 0.07 * (1 - s(t, -0.42, 0))
    const base = hero
      ? mobile
        ? Math.min(h * 0.62, w * 1.45)
        : h
      : mobile
        ? Math.min(h * 0.56, w * (square ? 1.04 : i === 9 ? 0.91 : 0.83))
        : Math.min(h, w * (square ? 0.65 : i === 9 ? 0.51 : 0.465))
    const height = base * zoom,
      width = height * ratio
    const anchor = hero
      ? 0.72
      : i === 9
        ? 0.656
        : i === 8
          ? 0.45
          : i === 11
            ? 0.437
            : i === 7
              ? 0.423
              : 0.5
    const x =
      (mobile ? 0.5 : hero ? 0.715 : i === 5 ? 0.665 : 0.699) * w -
      width * anchor +
      base * 0.054 * t
    const y = (mobile ? (hero ? 0.304 : 0.316) : 0.505) * h - height * 0.5
    const rect = { x, y, width, height }
    c.save()
    c.fillStyle = '#031417'
    c.fillRect(0, 0, w, h)
    const image = (X, Y, W, H) =>
      c.drawImage(
        photo,
        sx * photo.naturalWidth,
        sy * photo.naturalHeight,
        sw * photo.naturalWidth,
        sh * photo.naturalHeight,
        X,
        Y,
        W,
        H,
      )
    if (hero) {
      image(0, 0, w, h)
      c.fillStyle = '#001c29a8'
      c.fillRect(0, 0, w, h)
    } else image(x, y, width, height)
    performer.render(c, i, t, rect, w, h)
    if (i === 11) {
      c.save()
      c.strokeStyle = '#8bfff4b5'
      c.lineWidth = 1
      const u = mobile ? 0.04 : 0.467
      c.strokeRect(w * u, y + height * 0.078, w * (0.96 - u), height * 0.824)
      c.fillStyle = '#072326dd'
      c.fillRect(w * u, y + height * 0.078, 129, 26)
      c.fillStyle = '#96fff3'
      c.font = '10px monospace'
      c.fillText('●  REMOTE LINK', w * u + 12, y + height * 0.078 + 16)
      c.restore()
    }
    const fade = (a, b, stops) => {
      const grad = c.createLinearGradient(...a, ...b)
      for (const [p, alpha] of stops) grad.addColorStop(p, 'rgba(3,20,23,' + alpha + ')')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
    }
    if (!hero) {
      fade(
        [0, y],
        [0, y + height],
        [
          [0, 1],
          [0.135, 0],
          [0.83, 0],
          [1, 1],
        ],
      )
      fade(
        [x, 0],
        [x + width, 0],
        [
          [0, 1],
          [0.086, 0],
          [0.935, 0],
          [1, 1],
        ],
      )
    }
    if (mobile)
      fade(
        [0, 0],
        [0, h],
        [
          [0, 0.54],
          [0.17, 0],
          [0.4, 0],
          [0.605, 1],
        ],
      )
    else
      fade(
        [0, 0],
        [w, 0],
        [
          [0, 0.94],
          [0.33, 0.86],
          [0.5, 0.3],
          [0.62, 0],
        ],
      )
    c.restore()
    return [mix(w * 0.7, w * 0.52, s(t, 0.12, 0.56)), h * (mobile ? 0.32 : 0.49)]
  }
  project.ready = () => !!performer?.ready()
  project.insert = (ctx, i, t, w, h) => {
    if (performer?.ready() && ((i >= 1 && i <= 4) || i === 9) && t > 0.235 && t < 0.785)
      performer.insert(ctx, i, t, w, h)
  }
  return project
}
