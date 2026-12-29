import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { actuator } from './motor.js'

// Local origin is shoulder height. Chest faces +Z. Parts sharing a pivot are batched together.
export function buildDara() {
  const mat = (color, metalness = 0.8, roughness = 0.31) =>
    new T.MeshStandardMaterial({ color, metalness, roughness })
  const body = mat(0x353a42, 0.63, 0.38),
    edge = mat(0x181e25, 0.73, 0.28),
    rubber = mat(0x080d13, 0.22, 0.48)
  const steel = mat(0xb3bac2, 0.94, 0.24),
    warm = mat(0xc0a688, 0.89, 0.26),
    dark = mat(0x03080c, 0.25, 0.12)
  const glass = mat(0x020711, 0.49, 0.087),
    optic = mat(0x163846, 0.7, 0.14)
  const glow = new T.MeshBasicMaterial({ color: 0x66ffff, toneMapped: false }),
    inset = new T.MeshBasicMaterial({ color: 0x03060b })
  // Stippled anodized finish anchored in object space, independent of camera distance.
  body.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 surface;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nsurface=position;',
      )
    shader.fragmentShader =
      'varying vec3 surface;\n' +
      shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
    #include <roughnessmap_fragment>
    vec3 f=fract(floor(surface*215.)*.1031);
    f+=dot(f,f.yzx+33.33);
    float grain=fract((f.x+f.y)*f.z)-.5;
    roughnessFactor+=grain*.09;
    diffuseColor.rgb*=1.+grain*.24;
  `,
      )
  }
  const group = (parent, x = 0, y = 0, z = 0) => {
    let g = new T.Group()
    parent?.add(g)
    g.position.set(x, y, z)
    return g
  }
  const root = group(),
    torso = group(root),
    neck = group(root, 0, 1.65),
    legs = group(root)
  const put = (parent, geo, m, x, y, z) => {
    const item = new T.Mesh(geo, m)
    parent.add(item)
    item.position.set(x, y, z)
    return item
  }
  const rounded = (p, m, x, y, z, w, h, d, r, detail = 3) =>
    put(p, new RoundedBoxGeometry(w, h, d, detail, r), m, x, y, z)
  function cyl(p, m, x, y, z, r, h, dir = 'y', taper = r, n = 48) {
    const obj = put(p, new T.CylinderGeometry(r, taper, h, n), m, x, y, z)
    if (dir === 'x') obj.rotation.z = Math.PI / 2
    if (dir === 'z') obj.rotation.x = Math.PI / 2
    return obj
  }
  function smooth(item) {
    item.geometry.deleteAttribute('normal')
    item.geometry.deleteAttribute('uv')
    item.geometry = mergeVertices(item.geometry, 0.0001)
    item.geometry.computeVertexNormals()
  }
  function faceplate(material, w, h, z) {
    let item = rounded(neck, material, 0, 0, z, w, h, 0.6, 0.29, 12)
    const v = item.geometry.attributes.position
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i),
        y = v.getY(i)
      v.setXYZ(i, x * (1 - 0.085 * y * y), y, v.getZ(i) * 0.46 - 0.24 * x * x - 0.17 * y * y)
    }
    smooth(item)
  }
  const head = rounded(neck, body, 0, 0, 0, 1.79, 1.49, 1.44, 0.57, 10)
  const hv = head.geometry.attributes.position
  for (let i = 0; i < hv.count; i++) hv.setX(i, hv.getX(i) * (1 - 0.08 * hv.getY(i) ** 2))
  smooth(head)
  faceplate(edge, 1.745, 1.112, 0.69)
  faceplate(rubber, 1.71, 1.073, 0.698)
  faceplate(glass, 1.68, 1.042, 0.709)
  const lightMap = document.createElement('canvas')
  lightMap.width = lightMap.height = 128
  let paint = lightMap.getContext('2d'),
    grad = paint.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [k, c] of [
    [0, '#63ffff'],
    [0.19, '#17deef77'],
    [0.55, '#06bacc22'],
    [1, '#007fff00'],
  ])
    grad.addColorStop(k, c)
  paint.fillStyle = grad
  paint.fillRect(0, 0, 128, 128)
  const aura = new T.SpriteMaterial({
    map: new T.CanvasTexture(lightMap),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const eyes = []
  for (const s of [-1, 1]) {
    for (const [x, r, w, m] of [
      [0.878, 0.38, 0.096, rubber],
      [0.924, 0.367, 0.086, warm],
      [0.971, 0.334, 0.012, edge],
      [0.979, 0.32, 0.01, warm],
      [0.986, 0.286, 0.006, body],
      [0.99, 0.222, 0.008, edge],
      [0.996, 0.205, 0.01, body],
    ])
      cyl(neck, m, x * s, 0, 0, r, w, 'x')
    for (let j = 0; j < 24; j++)
      cyl(
        neck,
        inset,
        0.995 * s,
        0.253 * Math.cos((j * Math.PI) / 12),
        0.253 * Math.sin((j * Math.PI) / 12),
        0.009,
        0.013,
        'x',
        0.009,
        8,
      )
    const sensor = group(neck, s * 0.301, -0.178, 0.818)
    sensor.rotation.y = s * 0.145
    sensor.rotation.x = 0.065
    sensor.scale.set(0.92, 0.92, 0.25)
    for (const [z, r, m] of [
      [0, 0.137, rubber],
      [0.023, 0.127, edge],
      [0.029, 0.118, edge],
      [0.036, 0.1, dark],
      [0.042, 0.075, optic],
      [0.049, 0.064, dark],
      [0.053, 0.043, glass],
    ])
      cyl(sensor, m, 0, 0, z, r, 0.015, 'z')
    cyl(sensor, steel, -0.025, 0.023, 0.062, 0.013, 0.003, 'z', 0.013, 12)
    let eye = group(neck, s * 0.421, 0.134, 0.779)
    eye.rotation.y = s * 0.2
    rounded(eye, rubber, 0, 0, 0, 0.341, 0.088, 0.036, 0.018)
    rounded(eye, glow, 0, 0, 0.017, 0.298, 0.054, 0.046, 0.023)
    const light = new T.Sprite(aura)
    light.position.z = 0.066
    light.scale.set(0.89, 0.52, 1)
    eye.add(light)
    eyes.push(eye)
  }
  for (const [y, r, h, m] of [
    [0.74, 0.43, 0.4, rubber],
    [0.79, 0.45, 0.06, steel],
    [0.67, 0.57, 0.09, body],
    [0.639, 0.587, 0.042, glow],
    [0.58, 0.62, 0.08, edge],
  ])
    cyl(torso, m, 0, y, 0, r, h)
  // Tapered magnesium shell and inset vents.
  function shell(p, m, y, w, h, d, r, rate) {
    let o = rounded(p, m, 0, y, 0, w, h, d, r, 6)
    let a = o.geometry.attributes.position
    for (let i = 0; i < a.count; i++) {
      let u = Math.min(1, Math.max(0, a.getY(i) / h + 0.5))
      a.setX(i, a.getX(i) * (1 - rate * (1 - u) ** 1.5 - 0.09 * u ** 10))
    }
    smooth(o)
    return o
  }
  shell(torso, body, -0.401, 2.165, 2.01, 1.244, 0.27, 0.34)
  for (let k = 0; k < 5; k++)
    for (let j = 0; j < 15; j++) {
      const x = (j - 7) * 0.077 + (k % 2) * 0.038
      if (Math.abs(x) > 0.555 - k * 0.024) continue
      cyl(torso, inset, x, -0.608 - k * 0.066, 0.622, 0.026, 0.006, 'z', 0.026, 8)
    }
  function badge(parent, z, rotation) {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 112
    const ctx = c.getContext('2d')
    ctx.font = 'italic 600 78px Arial'
    ctx.fillStyle = '#eee'
    ctx.textAlign = 'center'
    ctx.fillText('DARA  01', 256, 84)
    const stamp = new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    })
    const b = put(parent, new T.PlaneGeometry(0.62, 0.137), stamp, 0.25, 0.105, z)
    b.rotation.y = rotation
  }
  badge(torso, 0.624, 0)
  rounded(torso, edge, 0, -0.36, -0.62, 1.3, 1.49, 0.139, 0.06)
  rounded(torso, body, 0, -0.36, -0.685, 1.24, 1.42, 0.058, 0.026)
  for (let j = 0; j < 9; j++)
    rounded(torso, inset, 0, -0.85 + j * 0.076, -0.716, 0.89, 0.039, 0.01, 0.004, 1)
  rounded(torso, glow, 0, 0.166, -0.715, 0.36, 0.024, 0.01, 0.004)
  for (const y of [-1.42, -1.53, -1.64, -1.77])
    cyl(torso, y === -1.64 ? warm : edge, 0, y, 0, 0.59, 0.118)
  shell(legs, edge, -2.17, 1.44, 0.75, 1, 0.13, 0.28)
  const { assembly, rotor, parts } = actuator(true)
  root.add(assembly)
  assembly.scale.setScalar(0.408)
  let outer
  const arms = [],
    elbows = [],
    wrists = [],
    hips = [],
    knees = [],
    ankles = []
  for (const s of [-1, 1]) {
    cyl(torso, edge, s * 0.993, 0.123, 0, 0.45, 0.21, 'x')
    for (const y of [0.246, -0.993]) {
      cyl(torso, rubber, s * (y > 0 ? 0.73 : 0.566), y, 0.611, 0.046, 0.022, 'z')
      cyl(torso, steel, s * (y > 0 ? 0.73 : 0.566), y, 0.625, 0.025, 0.009, 'z', 0.025, 6)
    }
    const arm = group(root, s * 1.465, 0.123, 0)
    if (s > 0) outer = arm
    else {
      cyl(arm, edge, 0, 0, 0, 0.403, 0.765, 'x')
      for (const x of [0.044, 0.16, 0.26]) cyl(arm, steel, x, 0, 0, 0.407, 0.067, 'x')
    }
    const limb = group(arm)
    cyl(limb, body, s * 0.367, 0, 0, 0.423, 0.152, 'x')
    cyl(limb, warm, s * 0.447, 0, 0, 0.351, 0.024, 'x')
    cyl(limb, edge, s * 0.463, 0, 0, 0.34, 0.026, 'x')
    cyl(limb, body, s * 0.48, 0, 0, 0.314, 0.018, 'x')
    cyl(limb, edge, 0, 0, 0, 0.325, 0.712, 'x')
    arms.push(limb)
    cyl(limb, rubber, 0, -0.74, 0, 0.282, 0.94)
    rounded(limb, body, 0, -0.946, 0, 0.577, 0.705, 0.637, 0.13)
    cyl(limb, steel, 0, -1.32, 0, 0.244, 0.124)
    function pivot(p, y, r) {
      cyl(p, edge, 0, y, 0, r, r * 1.9, 'x')
      for (const [x, size, m] of [
        [0.64, 1.01, warm],
        [0.975, 0.894, steel],
        [1.014, 0.72, edge],
        [1.056, 0.61, body],
      ])
        cyl(p, m, x * r * s, y, 0, size * r, 0.038, 'x')
    }
    pivot(limb, -1.66, 0.316)
    const forearm = group(limb, 0, -1.66)
    elbows.push(forearm)
    forearm.rotation.x = -0.159
    cyl(forearm, edge, 0, -0.88, 0, 0.24, 1.22)
    shell(forearm, body, -0.943, 0.607, 1.112, 0.615, 0.12, 0.24)
    rounded(forearm, glow, 0.122 * s, -0.91, 0.31, 0.034, 0.392, 0.012, 0.005)
    cyl(forearm, steel, 0, -1.534, 0, 0.195, 0.086)
    const hand = group(forearm, 0, -1.58)
    wrists.push(hand)
    rounded(hand, edge, 0, -0.229, 0, 0.27, 0.449, 0.406, 0.084)
    for (let j = -2; j < 2; j++)
      for (let k = 0; k < 3; k++)
        rounded(
          hand,
          k === 1 ? body : edge,
          -s * k * k * 0.023,
          -0.493 - k * 0.124 + Math.abs(j) * 0.028,
          (j + 0.5) * 0.098,
          0.098,
          0.115,
          0.087,
          0.029,
          1,
        )
    rounded(hand, body, -s * 0.12, -0.367, 0.243, 0.115, 0.31, 0.14, 0.042).rotation.x = -0.46
    const leg = group(legs, s * 0.62, -2.47)
    hips.push(leg)
    pivot(leg, 0, 0.387)
    cyl(leg, edge, 0, -1.061, 0, 0.275, 1.99)
    shell(leg, body, -1.13, 0.765, 1.595, 0.88, 0.133, 0.22)
    pivot(leg, -2.226, 0.364)
    const knee = group(leg, 0, -2.226)
    knees.push(knee)
    cyl(knee, edge, 0, -1.104, 0, 0.267, 1.88)
    shell(knee, body, -1.149, 0.656, 1.735, 0.693, 0.122, 0.222)
    pivot(knee, -2.134, 0.248)
    const ankle = group(knee, 0, -2.134)
    ankles.push(ankle)
    rounded(ankle, body, 0, -0.299, 0.182, 0.757, 0.3, 1.326, 0.127)
    rounded(ankle, rubber, 0, -0.46, 0.182, 0.76, 0.098, 1.348, 0.048)
  }
  // Merge rigid geometry by material without collapsing the articulated pivots.
  function batch(p) {
    const map = new Map()
    for (const m of [...p.children]) {
      if (!m.isMesh || m.material.transparent) continue
      m.geometry.deleteAttribute('uv')
      m.updateMatrix()
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      g.applyMatrix4(m.matrix)
      if (!map.has(m.material)) map.set(m.material, [])
      map.get(m.material).push(g)
      p.remove(m)
    }
    for (const [m, items] of map) put(p, mergeGeometries(items), m, 0, 0, 0)
  }
  root.traverse((o) => {
    if (o.isGroup) batch(o)
  })
  return {
    root,
    torso,
    legs,
    neck,
    eyes,
    arms,
    elbows,
    wrists,
    hips,
    knees,
    ankles,
    aura,
    glow,
    glass,
    outer,
    assembly,
    rotor,
    parts,
  }
}
