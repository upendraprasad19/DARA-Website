// Source windows exclude the printed storyboard captions. Last pair tracks the
// point of interest that the camera flies through on the way to the next shot.
const frames = [
  ['hero', 0, 0, 1860, 846, 0.656, 0.35],
  ['origins', 692, 3, 679, 326, 0.51, 0.8],
  ['origins', 3, 385, 681, 312, 0.45, 0.17],
  ['origins', 692, 385, 679, 312, 0.45, 0.41],
  ['origins', 3, 750, 681, 334, 0.4, 0.15],
  ['origins', 692, 750, 679, 334, 0.62, 0.26],
  ['clinic', 4, 4, 493, 299, 0.64, 0.9],
  ['clinic', 503, 4, 615, 299, 0.88, 0.13],
  ['people', 1, 2, 1022, 507, 0.52, 0.78],
  ['people', 1, 514, 1022, 507, 0.7, 0.79],
  ['clinic', 4, 700, 551, 258, 0.42, 0.76],
  ['clinic', 563, 700, 555, 258, 0.58, 0.4],
  ['people', 1, 1026, 1022, 507, 0.5, 0.32],
]
const positions = [0.64, 0.5, 0.46, 0.46, 0.43, 0.62, 0.59, 0.27, 0.5, 0.46, 0.53, 0.57, 0.5]
const mix = (a, b, f) => a + (b - a) * f
export const clamp = (x) => Math.max(0, Math.min(1, x))
export function smooth(x, a, b) {
  const k = clamp((x - a) / (b - a))
  return k * k * (3 - 2 * k)
}

export function film(canvas, update) {
  const c = canvas.getContext('2d', { alpha: false })
  const sources = {}
  for (const id of ['hero', 'origins', 'clinic', 'people', 'dara', 'cassette']) {
    const img = (sources[id] = new Image())
    img.onload = update
    img.src = id === 'cassette' ? '/film/25.webp' : '/evolution/' + id + '.webp'
  }
  const layer = document.createElement('canvas'),
    g = layer.getContext('2d')
  let w, h, mobile, dpr
  function size() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    mobile = w <= h
    dpr = Math.min(devicePixelRatio, 2, Math.sqrt(2100000 / (w * h)))
    for (const ctx of [c, g]) {
      ctx.canvas.width = Math.round(w * dpr)
      ctx.canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
  }
  size()
  function gradient(ctx, x, y, X, Y, stops) {
    const grad = ctx.createLinearGradient(x, y, X, Y)
    for (const [f, color] of stops) grad.addColorStop(f, color)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
  }
  function plate(ctx, i, t, extra) {
    const [id, sx, sy, sw, sh, fx, fy] = extra || frames[i]
    const img = sources[id]
    ctx.fillStyle = '#031417'
    ctx.fillRect(0, 0, w, h)
    if (!img.naturalWidth) return
    const hero = id === 'hero',
      wide = id === 'people',
      vertical = id === 'dara'
    const group = [4, 6, 8, 9, 10, 11, 12].includes(i)
    const height = mobile
      ? hero
        ? h * 0.615
        : group
          ? Math.min(h * 0.51, w * (wide ? (i === 8 ? 0.79 : 0.63) : 0.79))
          : h * 0.56
      : group
        ? Math.min(h, (w * (wide ? 0.74 : 1.03) * sh) / sw)
        : h
    const width = mobile ? w : hero ? w : w * (wide ? 0.74 : 0.78)
    const center = mobile ? 0.5 : hero ? 0.73 : wide ? 0.68 : 0.71
    const enter = smooth(t, -0.65, 0),
      exit = smooth(t, 0, 0.86)
    const power = hero
      ? 2.95
      : [0, 0.35, 0.7, 0.72, 0.59, 0.53, 0.63, 0.59, 0.54, 0.51, 0.65, 0.32, 0][i]
    const zoom = (1 + 0.21 * (1 - enter) + power * exit) * (1 + 0.055 * t)
    const base = Math.max(width / sw, height / sh)
    const scale = base * zoom
    const dw = sw * scale,
      dh = sh * scale
    const travel = exit * 0.84
    const anchor = hero ? 0.637 : vertical ? 0.5 : mobile && i === 10 ? 0.6 : positions[i]
    const aim = mix(anchor, fx, travel)
    const cx = mix(center, 0.5, exit)
    const x = Math.max(
      w - dw,
      Math.min(
        hero || mobile ? 0 : w * 0.34,
        w * cx - dw * aim + width * 0.038 * t * (i % 2 ? -1 : 1),
      ),
    )
    const y0 =
      mobile && !hero ? Math.max(h * 0.067, h * 0.325 - height * 0.5) : hero ? 0 : (h - height) / 2
    const ay = vertical ? 0.29 : hero ? 0.43 : wide ? 0.27 : 0.43
    const y =
      y0 +
      Math.max(
        height - dh,
        Math.min(0, height * 0.44 - dh * mix(ay, fy, travel) + height * 0.06 * t),
      )
    ctx.drawImage(img, sx, sy, sw, sh, x, y, dw, dh)
    const point = [x + fx * dw, y + fy * dh]
    if (i === 6 && !extra) {
      // Tracking reticle travels from the fingertips to the mirror.
      const seen = smooth(t, -0.4, 0.03) * (1 - smooth(t, 0.23, 0.51))
      const r = 22 + 17 * (1 - seen),
        [a, b] = point
      ctx.save()
      ctx.strokeStyle = '#82fff3'
      ctx.globalAlpha = seen
      ctx.lineWidth = 1.6
      for (const X of [-1, 1])
        for (const Y of [-1, 1]) {
          ctx.beginPath()
          ctx.moveTo(a + X * r, b + Y * r * 0.5)
          ctx.lineTo(a + X * r, b + Y * r)
          ctx.lineTo(a + X * r * 0.5, b + Y * r)
          ctx.stroke()
        }
      ctx.restore()
    }
    if (mobile) {
      const cut = (y0 + height) / h
      gradient(ctx, 0, 0, 0, h, [
        [y0 / h, hero ? '#031417ad' : '#031417'],
        [(y0 + height * 0.19) / h, '#03141700'],
        [cut - (height * 0.29) / h, '#03141700'],
        [cut - (height * 0.09) / h, '#03141784'],
        [cut - 0.005, '#031417'],
      ])
    } else {
      if (height < h)
        gradient(ctx, 0, y0, 0, y0 + height, [
          [0, '#031417'],
          [0.16, '#03141700'],
          [0.83, '#03141700'],
          [1, '#031417'],
        ])
      const edge = Math.max(0, x / w)
      gradient(
        ctx,
        0,
        0,
        w,
        0,
        hero
          ? [
              [0, '#02131ba6'],
              [0.34, '#06181b70'],
              [0.61, '#04141800'],
            ]
          : [
              [0, '#031417'],
              [edge, '#031417'],
              [Math.max(0.39, edge + 0.05), '#031417df'],
              [wide ? 0.508 : 0.585, '#03141711'],
              [1, '#03141708'],
            ],
      )
    }
    return point
  }
  function composite(alpha = 1) {
    c.globalAlpha = alpha
    c.drawImage(layer, 0, 0, w, h)
    c.globalAlpha = 1
  }
  function cassette() {
    const img = sources.cassette
    return img.naturalWidth
      ? [
          'cassette',
          0,
          Math.round(img.naturalHeight * 0.34),
          img.naturalWidth,
          Math.floor(img.naturalHeight * 0.65),
          0.68,
          0.5,
        ]
      : null
  }
  function shot(ctx, i, t) {
    const point = plate(ctx, i, t)
    if (i === 0 && t > 0.22 && t < 0.78) {
      plate(g, i, t - 0.35, ['origins', 3, 3, 681, 326, 0.52, 0.5])
      composite(smooth(t, 0.22, 0.46))
    }
    if (ctx === c && i === 5 && t > 0 && t < 0.48) {
      plate(g, i, t, ['dara', 0, 0, 1024, 1536, 0.5, 0.24])
      composite(smooth(t, 0.02, 0.2) * (1 - smooth(t, 0.33, 0.48)))
    }
    return point || [w * 0.65, h * 0.4]
  }
  // A perspective field with independently projected depth planes. Direction
  // and lens focus are functions of the playhead, including on reverse.
  function depth(t, pass, x, y) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    const unit = Math.min(w, h)
    for (let j = 1; j <= 148; j++) {
      const z = 0.09 + ((j * 0.61803 + 30 - t * 0.36) % 1) * 3
      const a = j * 2.39996 + t * 0.19
      const r = (unit * (0.13 + ((j * 23) % 79) * 0.009)) / z
      const u = x + Math.cos(a) * r * 1.58,
        v = y + Math.sin(a) * r
      if (u < 0 || u > w || v < 0 || v > h) continue
      c.globalAlpha = (0.12 + 0.57 * pass) / (1 + z * 0.33)
      c.fillStyle = j % 4 ? '#8bfaff' : '#ffbd72'
      c.beginPath()
      c.arc(u, v, Math.min(3, 0.82 / z + 0.32), 0, 7)
      c.fill()
    }
    c.restore()
  }
  function lens(x, y, pass, glow, warm) {
    const unit = Math.min(w, h)
    c.save()
    c.translate(x, y)
    c.globalCompositeOperation = 'lighter'
    c.strokeStyle = warm ? '#ffc974' : '#9eeff8'
    for (let k = 0; k < 4; k++) {
      // A stack of concentric, offset apertures projected at varying depths.
      const z = 1.25 + k * 0.16 - 1.65 * pass
      if (z < 0.05) continue
      const radius = (unit * (0.18 + 0.028 * k)) / z
      const spin = (k % 2 ? 1 : -1) * pass * 1.5
      c.globalAlpha = glow * 0.28
      c.lineWidth = 1
      c.beginPath()
      for (let j = 0; j < 6; j++) {
        const a = spin + (j * Math.PI) / 3
        c.moveTo(radius * Math.cos(a), radius * Math.sin(a))
        c.arc(0, 0, radius, a, a + 0.89)
      }
      c.stroke()
      if (k !== 1) continue
      c.beginPath()
      for (let j = 0; j < 100; j++) {
        const a = spin + (j * Math.PI) / 50,
          b = radius * (j % 5 ? 0.979 : 0.947)
        c.moveTo(radius * Math.cos(a), radius * Math.sin(a))
        c.lineTo(b * Math.cos(a), b * Math.sin(a))
      }
      c.stroke()
    }
    c.restore()
  }
  function draw(pos, still) {
    const i = Math.floor(pos),
      t = pos - i
    const [px, py] = shot(c, i, t)
    const pass = smooth(t, 0.3, 0.78)
    const glow = Math.sin(pass * Math.PI)
    const x = mix(px, w * 0.58, pass),
      y = mix(py, h * (mobile ? 0.32 : 0.46), pass)
    if (pass > 0 && i < 12) {
      const j = i + 1
      if (j === 9) plate(g, j, t - 1, cassette())
      else shot(g, j, t - 1)
      if (pass < 1) {
        const size = Math.hypot(w, h)
        const circle = [0, 2, 4, 6, 10].includes(i)
        const r = (pass + 0.0001) * size * 1.32
        const mask = circle
          ? g.createRadialGradient(x, y, 0, x, y, r)
          : g.createLinearGradient(0, 0, w, h * 0.21)
        const p = circle ? 1 : 1.7 * pass - 0.35
        mask.addColorStop(clamp(p - (circle ? 0.83 : 0.35)), '#000')
        mask.addColorStop(clamp(p + (circle ? 0 : 0.35)), '#0000')
        g.globalCompositeOperation = 'destination-in'
        g.fillStyle = mask
        g.fillRect(0, 0, w, h)
        g.globalCompositeOperation = 'source-over'
      }
      // Resolve the soft edge before releasing the incoming plate.
      composite()
      if (pass > 0.72 && pass < 1) {
        if (j === 9) plate(g, j, t - 1, cassette())
        else shot(g, j, t - 1)
        composite(smooth(pass, 0.72, 1))
      }
      // The closed cassette gives way to the prepared tray before chapter 10.
      if (j === 9 && t > 0.7) {
        shot(g, j, t - 1)
        composite(smooth(t, 0.7, 0.95))
      }
      if (glow > 0.02) {
        const light = c.createRadialGradient(x, y, 0, x, y, Math.max(w, h) * 0.57)
        light.addColorStop(0, [1, 4, 11].includes(i) ? '#ffdc9dc9' : '#93ffff70')
        light.addColorStop(1, '#72e5ff00')
        c.globalAlpha = glow
        c.fillStyle = light
        c.fillRect(0, 0, w, h)
        c.globalAlpha = 1
      }
    }
    if (!still) {
      // The lens rings pass in front of the camera at the eye, visor, lamp and mirror.
      if ([0, 2, 4, 6, 10].includes(i) && glow > 0.01) lens(x, y, pass, glow, i === 4)
      depth(pos, glow, mix(w * 0.57, x, glow), mix(h * 0.43, y, glow))
    }
  }
  return { draw, size }
}
