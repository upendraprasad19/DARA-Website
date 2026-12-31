import { smooth, mix } from '../config/story.js'

// Edit on movement. Each panel cuts to a different part of the next shot at
// its own depth. No time-based playback, so the cuts also work in reverse.
export function cut(c, source, i, t, w, h) {
  const p = smooth(t, 0.32, 0.73),
    peak = Math.sin(p * Math.PI)
  const color = i === 4 || i === 11 ? '#ffdb9a' : '#94faff'
  const unit = Math.min(w, h)
  const flash = (x, y, r) => {
    const grad = c.createRadialGradient(x, y, 0, x, y, r)
    grad.addColorStop(0, color)
    grad.addColorStop(0.16, color + '77')
    grad.addColorStop(1, color + '00')
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.fillStyle = grad
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
    c.restore()
  }
  const edge = () => {
    c.save()
    c.strokeStyle = color
    c.lineWidth = 1.55
    c.shadowBlur = 18
    c.shadowColor = color
    c.globalAlpha = peak
    c.stroke()
    c.restore()
  }
  const slice = (shiftX = 0, shiftY = 0) => {
    c.save()
    c.clip()
    c.fillStyle = '#001014'
    c.fillRect(0, 0, w, h)
    c.drawImage(source, shiftX, shiftY, w, h)
    c.restore()
  }
  if ([0, 4, 6, 10].includes(i)) {
    // Irregular rotating iris. Eight machined leaves reveal the lab through
    // DARA's pupil, the dental lamp, a mirror and the service joint.
    const cx = w * (w < h ? 0.5 : 0.66),
      cy = h * (w < h ? 0.32 : 0.45)
    const radius = Math.hypot(w, h) * 1.19 * p * p
    const angle = p * 1.21
    const point = (k, r, offset = 0) => [
      cx + r * Math.cos(angle + (k * Math.PI) / 4 + offset),
      cy + r * Math.sin(angle + (k * Math.PI) / 4 + offset),
    ]
    c.beginPath()
    for (let j = 0; j < 8; j++) c.lineTo(...point(j, radius))
    c.closePath()
    slice()
    edge()
    c.save()
    c.globalAlpha = peak
    for (let j = 0; j < 8; j++) {
      c.beginPath()
      c.moveTo(...point(j, radius))
      c.lineTo(...point(j + 1, radius))
      c.lineTo(...point(j + 1, radius + unit * 0.16, 0.27))
      c.lineTo(...point(j, radius + unit * 0.078, 0.32))
      c.closePath()
      const grad = c.createLinearGradient(
        ...point(j, radius),
        ...point(j + 1, radius + unit * 0.09),
      )
      grad.addColorStop(0, '#061a21')
      grad.addColorStop(0.15, '#406069')
      grad.addColorStop(0.25, '#15292e')
      grad.addColorStop(1, '#030b12e0')
      c.fillStyle = grad
      c.fill()
      edge()
      if (j % 2 === 0) flash(...point(j, radius), unit * 0.082)
    }
    c.restore()
  } else if ([2, 5, 9].includes(i)) {
    // Hard editorial jump cuts between three slanted macro inserts.
    const dy = 0.19 * h
    for (let j = 0; j < 3; j++) {
      const f = smooth(p, [0.12, 0, 0.25][j], [0.92, 0.78, 1][j])
      if (!f) continue
      const left = ((w + dy) * j) / 3,
        right = ((w + dy) * (j + 1)) / 3 + 1
      const top = j === 1 ? 0 : h,
        bottom = j === 1 ? h * f : h * (1 - f)
      c.beginPath()
      for (const [x, y] of [
        [left, top],
        [right, top],
        [right, bottom],
        [left, bottom],
      ])
        c.lineTo(x - (dy * y) / h, y)
      c.closePath()
      slice(0, (1 - f) * h * 0.23 * (j === 1 ? -1 : 1))
      edge()
    }
  } else {
    // Refracted strips follow a physical foreground pass.
    const scan = i === 3 || i === 7
    const count = scan ? 28 : 6
    for (let j = 0; j < count; j++) {
      const a = j / count,
        b = (j + 1) / count
      const delay = scan ? 0.19 * (0.5 + 0.5 * Math.cos(j * 7)) : 0.16 * (j % 3)
      const k = smooth(p, delay, 0.72 + delay * 0.875)
      if (k <= 0) continue
      const line = (y) => w * mix(1.23, -0.24, k) + w * (y - 0.5) * (scan ? 0 : 0.37)
      c.beginPath()
      c.moveTo(line(a), a * h)
      c.lineTo(w, a * h)
      c.lineTo(w, b * h + 1)
      c.lineTo(line(b), b * h + 1)
      c.closePath()
      slice((1 - k) * w * (scan ? 0.08 : 0.17), 0)
      c.beginPath()
      c.moveTo(line(a), a * h)
      c.lineTo(line(b), b * h + 1)
      edge()
    }
    c.save()
    c.globalAlpha = peak * 0.65
    flash((1 - p) * w, h * 0.43, 0.22 * unit)
    c.restore()
  }
}
