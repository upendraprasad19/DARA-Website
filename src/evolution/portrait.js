import * as T from 'three'

// Sculpt in portrait coordinates. Each ring specifies height, half width,
// front plane, back plane and setback at the temples in the same units.
const rings = [
  [5, 3, 0, 0, 0],
  [12, 42, 41, -35, 0],
  [27, 78, 81, -66, 0],
  [48, 108, 119, -94, 0],
  [75, 131, 151, -121, 0],
  [103, 143, 159, -143, 0],
  [126, 151, 151, -154, 0],
  [152, 152, 142, -160, 0],
  [179, 145, 141, -157, 0],
  [201, 137, 133, -151, 0],
  [224, 128, 138, -142, 0],
  [248, 119, 139, -127, 2],
  [269, 105, 136, -100, 8],
  [294, 93, 136, -50, 19],
  [312, 79, 131, 2, 44],
  [329, 62, 130, 37, 66],
  [345, 44, 133, 70, 93],
  [355, 27, 128, 93, 108],
  [361, 9, 118, 106, 112],
  [362, 1, 113, 113, 113],
]
export function portrait(neck, map) {
  neck.clear()
  neck.position.set(0, 1.863, 0.046)
  const v = [],
    uv = [],
    index = []
  const bump = (x, y, a, b) => Math.exp(-((x / a) ** 2 + (y / b) ** 2))
  const N = 144
  for (let row = 0; row <= 154; row++) {
    const y = 5 + (357 * row) / 154,
      j = Math.max(
        1,
        rings.findIndex((r) => r[0] >= y),
      )
    const at = (k) => {
      const a = rings[j - 1],
        b = rings[j],
        prev = rings[Math.max(0, j - 2)],
        next = rings[Math.min(rings.length - 1, j + 1)]
      const span = b[0] - a[0],
        t = (y - a[0]) / span
      const m0 = (span * (b[k] - prev[k])) / (b[0] - prev[0]),
        m1 = (span * (next[k] - a[k])) / (next[0] - a[0])
      return (
        T.MathUtils.lerp(a[k], b[k], t * t * (3 - 2 * t)) + t * (1 - t) * ((1 - t) * m0 - t * m1)
      )
    }
    const r = at(1),
      mid = at(4)
    for (let col = 0; col <= N; col++) {
      const a = (col / N - 0.5) * Math.PI * 2,
        c = Math.cos(a),
        x = r * Math.sin(a),
        u = Math.abs(x)
      const hair = bump(x + 39, y - 86, 66, 37) + 0.54 * bump(x - 79, y - 109, 37, 44)
      const temple = bump(u - 111, y - 225, 18, 43)
      let z = mid + (c > 0 ? (at(2) - mid) * c ** 0.81 : (mid - at(3)) * c)
      if (c > 0) {
        z +=
          Math.min(1, c * 5) *
          (19 * hair +
            11 * temple +
            25 * bump(x, y - 257, 17, 15) +
            22 * bump(x, y - 232, 14, 35) +
            9 * bump(u - 16, y - 263, 9, 8) -
            10 * bump(u - 46, y - 201, 29, 14) +
            7 * bump(u - 43, y - 179, 34, 12) +
            9 * bump(u - 55, y - 231, 35, 26) +
            6 * bump(x, y - 295, 38, 5) +
            6 * bump(x, y - 306, 29, 6) -
            3 * bump(x, y - 318, 26, 6))
      }
      const edge = Math.sin(12 * a + y * 0.044) * 2.1 + Math.sin(24 * a + y * 0.067) * 1.3
      const volume =
        1 +
        (edge / 105) * T.MathUtils.smoothstep(194 - y, 0, 73) -
        0.173 * bump(y - 231, c, 55, 0.48)
      v.push((x * volume) / 201, (183 - y) / 205, (z * volume) / 201)
      const back = T.MathUtils.smoothstep(-c, 0, 0.48)
      uv.push(
        (190 + x * (0.978 - 0.36 * back)) / 380,
        1 - T.MathUtils.lerp(y, Math.min(93, y), back) / 380,
      )
      if (row && col) {
        const n = row * (N + 1) + col
        index.push(n - N - 2, n - 1, n, n - N - 2, n, n - N - 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  map.minFilter = T.LinearMipmapNearestFilter
  const surface = new T.MeshStandardMaterial({
    map,
    roughness: 0.95,
    color: 0x92847f,
    emissiveMap: map,
    emissive: 0x999594,
  })
  neck.add(new T.Mesh(geo, surface))
  // Flush acoustic housings sit behind the articulated jaw, under the hair.
  for (const sign of [-1, 1]) {
    const arc = new T.Mesh(
      new T.TorusGeometry(0.149, 0.004, 8, 42, 1.9),
      new T.MeshBasicMaterial({ color: 0x63fff7 }),
    )
    arc.rotation.y = (sign * Math.PI) / 2
    arc.rotation.z = 0.68
    arc.position.set(sign * 0.64, -0.202, 0.143)
    neck.add(arc)
    for (const [x, r, d, color] of [
      [0.523, 0.209, 0.155, 0x282428],
      [0.596, 0.194, 0.042, 0xd4bba8],
      [0.62, 0.17, 0.012, 0x424144],
      [0.628, 0.16, 0.01, 0xc8b8aa],
      [0.636, 0.143, 0.01, 0x24232a],
      [0.641, 0.135, 0.007, 0x565356],
      [0.646, 0.128, 0.005, 0xa39287],
    ]) {
      const part = new T.Mesh(
        new T.CylinderGeometry(r, r, d, 52),
        new T.MeshStandardMaterial({ color, metalness: 0.82, roughness: 0.33 }),
      )
      part.rotation.z = Math.PI / 2
      part.position.set(sign * x, -0.202, 0.143)
      neck.add(part)
    }
  }
}
