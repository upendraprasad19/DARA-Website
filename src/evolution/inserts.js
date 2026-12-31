import { smooth as s } from '../config/story.js'

// Original production plates, indexed by the outgoing chapter. Keep the
// clinical action inside the cut rather than advancing the background again.
const edit = {
  5: [14, 0.61, 0.46],
  6: [28, 0.5, 0.49],
  7: [6, 0.75, 0.48],
  8: [27, 0.5, 0.52],
  9: [32, 0.57, 0.45],
  10: [35, 0.49, 0.54],
  11: [40, 0.7, 0.43],
}
export function inserts() {
  const images = {}
  for (const [id] of Object.values(edit)) {
    const photo = (images[id] = new Image())
    photo.src = '/film/' + String(id).padStart(2, '0') + '.webp'
  }
  return (c, i, t, w, h) => {
    if (!edit[i] || t <= 0.27 || t >= 0.78) return
    const [id, ax, ay] = edit[i],
      photo = images[id]
    if (!photo.naturalWidth) return
    const p = s(t, 0.27, 0.78),
      rise = s(t, 0.27, 0.48),
      leave = s(t, 0.56, 0.78)
    const amount = rise - leave
    const mobile = w < h,
      unit = Math.min(w, h)
    const cx = w * (mobile ? 0.5 : 0.604),
      cy = h * (mobile ? 0.357 : 0.494)
    const circle = i === 6 || i === 8 || i === 10
    const r = unit * (mobile ? 0.473 : 0.382) * amount
    const H = mobile ? w * 0.69 : h * 0.69,
      W = mobile ? w : w * 0.89
    c.save()
    c.translate(cx, cy)
    if (circle) {
      c.rotate(0.44 * (1 - p))
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.closePath()
    } else {
      const a = -W * 0.5 + W * leave,
        b = -W * 0.5 + W * rise
      c.rotate((p - 0.5) * (i % 2 ? 0.18 : -0.18))
      c.beginPath()
      c.moveTo(a + 0.12 * H, -H / 2)
      c.lineTo(b + 0.12 * H, -H / 2)
      c.lineTo(b - 0.12 * H, H / 2)
      c.lineTo(a - 0.12 * H, H / 2)
      c.closePath()
    }
    c.save()
    c.clip()
    const scale =
      Math.max((circle ? unit : W) / photo.width, (circle ? unit : H) / photo.height) *
      (1.02 + 0.23 * p)
    const dw = photo.width * scale,
      dh = photo.height * scale
    c.fillStyle = '#04151c'
    c.fillRect(-w, -h, w * 2, h * 2)
    c.drawImage(
      photo,
      Math.min(-W / 2, Math.max(W / 2 - dw, -ax * dw + (p - 0.5) * 0.11 * unit)),
      -dh * ay,
      dw,
      dh,
    )
    if (i === 5 || i === 9) {
      const scan = (p - 0.5) * W * 1.6
      const beam = c.createLinearGradient(scan - unit * 0.13, 0, scan, 0)
      beam.addColorStop(0, '#36ffff00')
      beam.addColorStop(0.96, '#37ffff33')
      beam.addColorStop(1, '#afffff')
      c.fillStyle = beam
      c.fillRect(scan - unit * 0.13, -H / 2, unit * 0.13, H)
    }
    c.restore()
    c.shadowColor = '#84f8ff'
    c.shadowBlur = 12
    c.lineWidth = 1.5
    c.strokeStyle = '#b6fbff'
    c.stroke()
    c.restore()
  }
}
