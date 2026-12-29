import { clamp, mix, band, smooth } from '../config/story.js'
export function signals(canvas) {
  const ctx = canvas.getContext('2d'),
    pi = Math.PI,
    tau = pi * 2
  let seed = 93
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const dust = Array.from({ length: 185 }, () => [random(), random(), random()])
  const cyan = '#80faff'
  let w, h, unit
  function path(points, opacity, width = 1, c = cyan) {
    ctx.globalAlpha = clamp(opacity)
    ctx.strokeStyle = c
    ctx.lineWidth = width
    ctx.beginPath()
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.stroke()
  }
  function light(x, y, r, alpha, c = '94,242,255') {
    if (alpha <= 0) return
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, 'rgba(' + c + ',1)')
    g.addColorStop(0.13, 'rgba(' + c + ',.41)')
    g.addColorStop(1, 'rgba(' + c + ',0)')
    ctx.globalAlpha = clamp(alpha)
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  function trace(ax, ay, bx, by, curve, t, a, c = cyan) {
    const points = [],
      n = Math.max(1, Math.floor(72 * clamp(t)))
    for (let i = 0; i <= n; i++) {
      const f = i / 72
      points.push([mix(ax, bx, f) * w, (mix(ay, by, f) - curve * Math.sin(f * pi)) * h])
    }
    path(points, 0.76 * a, 1.1, c)
    const [x, y] = points.at(-1)
    light(x, y, 17, a, c === cyan ? '101,245,255' : '255,181,98')
  }
  return function draw(t, width, height, type, edge, intensity, portrait, model) {
    w = width
    h = height
    unit = Math.min(w, h)
    const d = Math.min(window.devicePixelRatio, 1.5, Math.sqrt(1600000 / (w * h)))
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
      canvas.width = Math.round(w * d)
      canvas.height = Math.round(h * d)
    }
    ctx.setTransform(d, 0, 0, d, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const airborne = Math.max(
      1 - smooth(t, 1.5, 2.7),
      band(t, 7.1, 8.2, 11.2, 12.9),
      band(t, 32.4, 33.1, 34.7, 35.14),
      smooth(t, 40, 41),
    )
    if (airborne) {
      for (const [px, py, z] of dust) {
        const x = ((px + ((t * (z + 0.19) * 0.13) % 1)) % 1) * w,
          y = ((py + z * t * 0.053) % 1) * h
        ctx.fillStyle = z > 0.6 ? '#ffd6a1' : '#bef7ff'
        ctx.globalAlpha = airborne * (0.1 + z * 0.4)
        ctx.beginPath()
        ctx.arc(x, y, 0.25 + z * z * 1.16, 0, tau)
        ctx.fill()
      }
    }
    if (type === 'glass' && edge > 0 && edge < 1) {
      const x = (1 - edge) * w
      const g = ctx.createLinearGradient(x - 0.14 * w, 0, x + 0.1 * w, 0)
      g.addColorStop(0, '#66cbff00')
      g.addColorStop(0.5, '#bce2ff17')
      g.addColorStop(0.585, '#fff7da80')
      g.addColorStop(0.59, '#ffdfab17')
      g.addColorStop(1, '#fff0')
      ctx.globalAlpha = 0.9 * intensity
      ctx.fillStyle = g
      ctx.fillRect(x - 0.14 * w, 0, w * 0.24, h)
    }
    if (t > 8 && t < 11) {
      const a = band(t, 8, 9.6, 10.18, 11)
      const cx = portrait ? 0.5 : 0.702,
        cy = portrait ? 0.415 : 0.5
      for (let j = 0; j < 3; j++) {
        const r = unit * (0.29 + j * 0.042) * a
        ctx.globalAlpha = a * (0.34 - j * 0.06)
        ctx.lineWidth = 0.8
        ctx.strokeStyle = cyan
        ctx.beginPath()
        ctx.arc(cx * w, cy * h, r, t * j * 0.47, t * j * 0.47 + 4.76)
        ctx.stroke()
        if (j === 1)
          light(cx * w + r * Math.cos(t * j * 0.47), cy * h + r * Math.sin(t * j * 0.47), 21, a)
      }
    }
    if (t > 10.2 && t < 13.65) {
      const a = band(t, 10.2, 11.4, 12.62, 13.65)
      const x = (t - 10.2) / 3.45
      for (let j = 0; j < 6; j++) {
        const pts = []
        for (let i = 0; i < 141; i++) {
          const q = i / 140,
            y =
              0.385 +
              (0.044 + 0.006 * j) *
                Math.sin(q * 51 - t * 14 + j * 0.4) *
                Math.exp(-((q - x) ** 2) * 28)
          pts.push([q * w, y * h])
        }
        path(pts, a * (0.37 - j * 0.046), 1)
      }
      light(w * x, h * 0.385, 42, a)
    }
    if (t > 13.5 && t < 15.84) {
      const a = band(t, 13.5, 14, 15.15, 15.84)
      trace(0.81, 0.83, 0.57, 0.52, 0.13, (t - 14) / 1.15, a)
      const y = h * (0.21 + 0.5 * smooth(t, 13.66, 14.88))
      path(
        [
          [0.25 * w, y],
          [0.75 * w, y],
        ],
        a * 0.45,
        1,
      )
      light(w * 0.5, y, 35, 0.5 * a)
    }
    if (t > 16.5 && t < 18.5) {
      const a = band(t, 16.5, 17.1, 17.45, 18.5)
      for (let i = 0; i < 18; i++) {
        const x = (i / 17 + (t - 17) * 0.48) * w
        path(
          [
            [x, 0],
            [x, h],
          ],
          0.26 * a * (1 - i / 18),
          0.85,
        )
        light(x, h * (0.5 + 0.22 * Math.sin(i * 4.3)), 10, a * 0.64)
      }
    }
    if (t > 19 && t < 19.8) light(w * 0.49, h * 0.65, unit * 0.18, band(t, 19, 19.25, 19.32, 19.8))
    if (t > 28 && t < 30.8) {
      const a = band(t, 28, 28.9, 29.26, 30.8)
      trace(0.5, 0.51, 0.5, 1.04, 0, (t - 28.45) * 1.3, a)
    }
    if (model && t > 29.56 && t < 30.99) {
      const progress = smooth(t, 29.61, 30.91),
        y = (0.21 + 0.47 * progress) * h
      const alpha = band(t, 29.56, 29.94, 30.59, 30.99)
      const centre = 0.5 + 0.172 * smooth(t, 29.13, 31.05)
      for (let i = -3; i <= 3; i++)
        path(
          [
            [(centre - 0.19) * w, y + i],
            [(centre + 0.19) * w, y + i],
          ],
          alpha * (i ? 0.09 : 0.92),
          1,
        )
      light(w * centre, y, unit * 0.125, alpha)
    }
    if (t > 30.7 && t < 32.1)
      for (let j = 0; j < 5; j++)
        trace(
          0.45,
          0.46,
          0.59 + j * 0.04,
          0.23 + 0.012 * j * j,
          0.055,
          (t - 30.7) * 1.4,
          band(t, 30.7, 31, 31.4, 32),
        )
    if (t > 32.6 && t < 35.87) {
      const a = band(t, 32.6, 33.14, 34.79, 35.87)
      for (let j = 0; j < 8; j++) {
        const x = [0.01, 0.11, 0.23, 0.82, 0.95, 0.88, 0.06, 0.75][j]
        const y = [0.67, 0.32, 0.79, 0.18, 0.75, 0.41, 0.16, 0.8][j]
        if (j % 2)
          trace(
            x,
            y,
            0.52,
            0.47,
            0.19,
            (t - 32.64 - j * 0.045) * 1.43,
            a * (1 - smooth(t, 34.07, 34.78)),
            '#ffba78',
          )
        else trace(0.52, 0.47, x, y, 0.19, (t - 33.41 - j * 0.06) * 1.18, a)
      }
      light(0.52 * w, 0.47 * h, 48, a, '255,187,110')
    }
    if (t > 39.4 && t < 41) {
      light(w * 0.5, h * 0.36, 0.14 * unit, band(t, 39.4, 40, 40.3, 41))
      path(
        [
          [w / 2, 0],
          [w / 2, h],
        ],
        band(t, 39.5, 40.1, 40.4, 41) * 0.36,
        1,
      )
    }
  }
}
