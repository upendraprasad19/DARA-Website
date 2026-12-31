import * as T from 'three'

// Cross sections of the head in the portrait's 1254-unit calibration grid.
// Width, face depth and jaw taper are independent of the texture projection.
const profile = [
  [14, 27, 0.04],
  [25, 98, 0.15],
  [70, 222, 0.35],
  [128, 300, 0.49],
  [180, 383, 0.62],
  [240, 423, 0.73],
  [325, 464, 0.8],
  [420, 479, 0.85],
  [525, 450, 0.81],
  [595, 414, 0.76],
  [664, 386, 0.73],
  [742, 372, 0.76],
  [839, 337, 0.74],
  [948, 284, 0.71],
  [1030, 242, 0.68],
  [1102, 175, 0.64],
  [1170, 81, 0.57],
  [1190, 16, 0.51],
]
export function portrait(neck, map) {
  neck.clear()
  neck.position.y = 1.8
  const coordinates = [],
    uv = [],
    indices = []
  const bump = (x, y, a, b) => Math.exp(-((x / a) ** 2 + (y / b) ** 2))
  const count = 112
  for (let row = 0; row <= 128; row++) {
    const py = 14 + (1176 * row) / 128
    const j = profile.findIndex((r) => r[0] >= py)
    const hi = profile[j],
      lo = profile[Math.max(0, j - 1)]
    const lerp = (k) => T.MathUtils.lerp(lo[k], hi[k], (py - lo[0]) / (hi[0] - lo[0] || 1))
    const radius = lerp(1),
      depth = lerp(2)
    for (let col = 0; col <= count; col++) {
      const theta = (col / count - 0.5) * 2 * Math.PI
      const side = Math.sin(theta),
        front = Math.cos(theta)
      const px = radius * side
      const jaw = Math.max(0, (py - 845) / 345)
      const z0 = jaw ** 2 * 0.49
      let z = z0 + (front > 0 ? (depth - z0) * front ** 0.78 : 0.8 * (1 - jaw ** 3) * front)
      if (front > 0) {
        z +=
          0.205 * bump(px, py - 839, 68, 60) +
          0.123 * bump(px, py - 757, 53, 125) +
          0.046 * bump(px, py - 979, 130, 58) -
          0.06 * bump(Math.abs(px) - 151, py - 665, 95, 47) +
          0.045 * bump(Math.abs(px) - 161, py - 754, 106, 85)
      }
      coordinates.push(px / 685, (610 - py) / 650, z)
      // Turn the UVs back into the graphite hair behind the ear mechanisms.
      uv.push(
        (627 + px) / 1254,
        1 - (front >= 0 ? py : Math.min(py, 210 + (py - 210) * Math.max(0, 1 + front * 3))) / 1254,
      )
      if (col && row) {
        const a = row * (count + 1) + col
        indices.push(a - count - 2, a - 1, a, a - count - 2, a, a - count - 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(coordinates, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  map.colorSpace = T.SRGBColorSpace
  const face = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      map,
      color: 0xb4a69c,
      roughness: 0.86,
      emissiveMap: map,
      emissive: 0x515151,
      side: T.DoubleSide,
    }),
  )
  neck.add(face)
  const shell = new T.MeshStandardMaterial({ color: 0x302e32, metalness: 0.26, roughness: 0.55 })
  const skull = new T.Mesh(new T.SphereGeometry(1, 48, 32), shell)
  skull.scale.set(0.692, 0.74, 0.69)
  skull.position.set(0, 0.135, -0.17)
  neck.add(skull)
  for (const sign of [-1, 1]) {
    for (const [x, r, d, color] of [
      [0.52, 0.226, 0.15, 0x171a21],
      [0.588, 0.224, 0.068, 0xc5b5a9],
      [0.625, 0.205, 0.025, 0x454750],
      [0.649, 0.182, 0.032, 0xc1bebc],
    ]) {
      const part = new T.Mesh(
        new T.CylinderGeometry(r, r, d, 48),
        new T.MeshStandardMaterial({ color, metalness: 0.8, roughness: 0.32 }),
      )
      part.rotation.z = Math.PI / 2
      part.position.set(sign * x, -0.218, 0.045)
      neck.add(part)
    }
  }
}
