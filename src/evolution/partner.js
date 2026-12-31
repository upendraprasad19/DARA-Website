import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { smooth as s, band } from '../config/story.js'

const V = (...a) => new T.Vector3(...a)
function node(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
function mat(color, roughness = 0.79) {
  return new T.MeshStandardMaterial({ color, roughness })
}
function mesh(p, m, geo, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, m)
  p.add(o)
  o.position.set(x, y, z)
  return o
}
function oval(p, m, x, y, z, a, b, c) {
  const o = mesh(p, m, new T.SphereGeometry(1, 28, 20), x, y, z)
  o.scale.set(a, b, c)
  return o
}
function cord(p, m, points, r) {
  return mesh(
    p,
    m,
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map((q) => V(...q))), 18, r, 6),
  )
}
// Elliptical sections, measured along the bone. Add small cloth folds
// with a consistent seam direction at each end of the sleeve.
function form(p, m, rows, fold = 0) {
  const verts = [],
    idx = [],
    n = 48
  rows.forEach(([y, rx, rz = rx, dz = 0], i) => {
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * Math.PI) / n,
        k = i * n + j,
        l = i * n + ((j + 1) % n)
      const f = 1 + fold * (Math.sin(a * 8 + y) * 0.72 + Math.cos(a * 17 - y * 4) * 0.28)
      verts.push(Math.sin(a) * rx * f, y, dz + Math.cos(a) * rz * f)
      if (i) idx.push(k - n, l - n, k, k, l - n, l)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return mesh(p, m, g)
}
function hairdo(head, hair) {
  const crown = node(head)
  const colors = [hair, mat(0x231912, 0.54), mat(0x33251e, 0.63)]
  oval(crown, hair, 0, 0.18, -0.12, 0.705, 0.785, 0.818)
  oval(crown, hair, 0, -0.14, -0.39, 0.61, 0.59, 0.581)
  oval(crown, hair, 0, -0.22, -1, 0.402, 0.383, 0.37)
  const runs = colors.map(() => [])
  for (let j = 0; j < 108; j++) {
    const a = (j * 2 * Math.PI) / 108
    const points = []
    for (let step = 0; step <= 16; step++) {
      const t = step / 16,
        b = -0.66 + 2.03 * t,
        az = a - 0.44 * t + 0.083 * Math.cos(t * 5 + a * 3),
        r = Math.cos(b) * (1 + 0.022 * Math.sin(j * 37))
      points.push(
        V(
          0.725 * r * Math.cos(az),
          0.18 + 0.797 * r * Math.sin(az) - 0.34 * t ** 3,
          -0.12 - 0.836 * Math.sin(b),
        ),
      )
    }
    runs[j % 3].push(
      new T.TubeGeometry(new T.CatmullRomCurve3(points), 20, 0.023 + 0.01 * Math.cos(j * 19), 6),
    )
    if (j % 2 === 0) {
      const curve = []
      for (let k = 0; k <= 14; k++) {
        const t = k / 14,
          b = -1.3 + 2.83 * t
        curve.push(
          V(
            0.407 * Math.cos(b) * Math.cos(a + 2 * t),
            -0.22 + 0.4 * Math.cos(b) * Math.sin(a + 2 * t),
            -1 - 0.38 * Math.sin(b),
          ),
        )
      }
      runs[j % 3].push(new T.TubeGeometry(new T.CatmullRomCurve3(curve), 16, 0.023, 5))
    }
  }
  runs.forEach((r, j) => mesh(crown, colors[j], mergeGeometries(r)))
  return crown
}
export function partner(scene) {
  const group = node(scene),
    body = node(group),
    head = node(body, 0, 1.53, 0.11)
  const skin = mat(0xad6a49),
    hair = mat(0x191312, 0.62),
    cloth = mat(0x10434a),
    trim = mat(0x082429),
    glove = mat(0x5284b2),
    mask = mat(0xc6dee0)
  cloth.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 weave;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nweave=position;',
      )
    shader.fragmentShader =
      'varying vec3 weave;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 float grain=fract(sin(dot(floor(weave*142.),vec3(17.,81.,41.)))*4171.);
 float fold=sin(weave.x*19.+weave.y*2.3+sin(weave.y*4.2));
 diffuseColor.rgb*=.61+grain*.16+fold*.032+.04*cos(weave.y*32.+fold*1.8);
 `,
      )
  }
  const torso = [
    [-7.3, 1.39, 0.81],
    [-4.15, 1.29, 0.8],
    [-4.11, 1.312, 0.81],
    [-4.04, 1.27, 0.789],
    [-3.9, 1.346, 0.813],
    [-3, 1.23, 0.73],
    [-2.6, 1.13, 0.694],
    [-2.45, 1.16, 0.71],
    [-2.36, 1.11, 0.7],
    [-1.81, 1.1, 0.688],
    [-1, 1.27, 0.79],
    [-0.71, 1.31, 0.76],
    [-0.08, 1.394, 0.678],
    [0.16, 1.345, 0.62],
    [0.32, 1.112, 0.587],
    [0.5, 0.61, 0.503],
    [0.59, 0.477, 0.436],
    [0.6, 0],
  ]
  form(body, cloth, torso, 0.025)
  form(
    body,
    trim,
    [
      [0.443, 0.78, 0.552],
      [0.47, 0.75, 0.539],
      [0.599, 0.54, 0.475],
      [0.63, 0.51, 0.448],
      [0.64, 0.39, 0.399],
    ],
    0.015,
  )
  form(body, skin, [
    [0.56, 0.457, 0.403],
    [0.88, 0.382, 0.369],
    [1.33, 0.421, 0.44, 0.05],
  ])
  cord(
    body,
    trim,
    [
      [0, 0.54, -0.509],
      [0, -0.12, -0.69],
      [0, -0.77, -0.782],
      [0, -1.14, -0.79],
    ],
    0.013,
  )
  for (const sign of [-1, 1]) {
    cord(
      body,
      trim,
      [
        [0, 0.49, -0.53],
        [sign * 0.55, 0.39, -0.465],
        [sign * 1, 0.238, -0.347],
        [sign * 1.24, 0.144, -0.177],
      ],
      0.014,
    )
  }
  form(head, skin, [
    [-0.784, 0.04, 0.062, 0.453],
    [-0.742, 0.226, 0.24, 0.32],
    [-0.57, 0.42, 0.398, 0.238],
    [-0.33, 0.57, 0.58, 0.103],
    [-0.12, 0.62, 0.683, 0.04],
    [0.17, 0.63, 0.705],
    [0.49, 0.549, 0.61],
    [0.69, 0.41, 0.43],
    [0.83, 0],
  ])
  const bun = hairdo(head, hair)
  const cap = node(head)
  oval(cap, hair, 0, 0.149, -0.121, 0.68, 0.7, 0.79)
  oval(cap, trim, 0, 0.19, -0.12, 0.713, 0.748, 0.795)
  form(
    cap,
    cloth,
    [
      [-0.076, 0.729, 0.838, -0.122],
      [0.016, 0.759, 0.864, -0.125],
      [0.059, 0.751, 0.852, -0.125],
      [0.107, 0.77, 0.881, -0.121],
      [0.496, 0.75, 0.811, -0.136],
      [0.672, 0.675, 0.716, -0.106],
      [0.919, 0.432, 0.46, -0.13],
      [1.03, 0.01, 0.01, -0.137],
    ],
    0.033,
  )
  for (const d of [-1, 1]) {
    oval(head, skin, d * 0.646, -0.183, 0.107, 0.089, 0.204, 0.122)
    oval(head, mat(0x784635), d * 0.712, -0.166, 0.11, 0.029, 0.123, 0.074)
    cord(
      head,
      skin,
      [
        [d * 0.696, -0.329, 0.108],
        [d * 0.728, -0.182, 0.017],
        [d * 0.728, -0.041, 0.055],
        [d * 0.699, -0.023, 0.175],
        [d * 0.69, -0.17, 0.187],
      ],
      0.029,
    )
  }
  for (const d of [-1, 1]) {
    cord(
      cap,
      trim,
      [
        [0.62 * d, 0.04, -0.611],
        [0.36 * d, 0.04, -0.914],
        [0, 0.01, -1.024],
        [0.13 * d, -0.13, -1.029],
        [0.223 * d, -0.39, -0.97],
      ],
      0.037,
    )
  }
  const ppe = node(head)
  form(
    ppe,
    mask,
    [
      [-0.803, 0.084, 0.13, 0.434],
      [-0.72, 0.331, 0.311, 0.357],
      [-0.521, 0.502, 0.4, 0.365],
      [-0.331, 0.581, 0.477, 0.346],
      [-0.224, 0.588, 0.474, 0.36],
      [-0.14, 0.552, 0.441, 0.39],
      [-0.07, 0.145, 0.067, 0.761],
    ],
    0.02,
  )
  for (const d of [-1, 1]) {
    cord(
      ppe,
      mask,
      [
        [d * 0.49, -0.488, 0.435],
        [d * 0.713, -0.311, 0.013],
        [d * 0.743, -0.035, 0.045],
        [d * 0.668, 0.014, 0.191],
        [d * 0.536, -0.165, 0.472],
      ],
      0.021,
    )
  }
  const shoulder = node(body, -1.17, -0.03, 0.04),
    upper = node(group),
    lower = node(group),
    palm = node(group)
  const down = V(0, -1, 0)
  form(
    upper,
    cloth,
    [
      [-1.98, 0.295],
      [-1.82, 0.347],
      [-1.69, 0.311],
      [-1.58, 0.366],
      [-1.45, 0.342],
      [-1.21, 0.386],
      [-0.736, 0.388],
      [-0.307, 0.415],
      [-0.08, 0.419],
      [0.14, 0.353],
      [0.258, 0.224],
      [0.31, 0.01],
    ],
    0.036,
  )
  form(
    lower,
    cloth,
    [
      [-1.7, 0.219],
      [-1.59, 0.247],
      [-1.533, 0.248],
      [-1.48, 0.231],
      [-1.36, 0.294],
      [-1.262, 0.277],
      [-0.84, 0.331],
      [-0.56, 0.353],
      [-0.43, 0.367],
      [-0.286, 0.337],
      [-0.137, 0.392],
      [0.067, 0.337],
      [0.176, 0.315],
      [0.277, 0.13],
      [0.3, 0],
    ],
    0.04,
  )
  form(lower, trim, [
    [-1.73, 0.215],
    [-1.695, 0.245],
    [-1.58, 0.249],
    [-1.54, 0.223],
  ])
  oval(body, cloth, 1.13, -1.36, 0.05, 0.43, 1.638, 0.429)
  oval(palm, glove, 0.251, 0, 0, 0.378, 0.232, 0.112)
  const fingers = []
  for (let k = 0; k < 4; k++) {
    const digit = node(palm, 0.42, 0.156 - k * 0.102, 0)
    const r = 0.063 - k * 0.004,
      len = [0.421, 0.458, 0.411, 0.338][k]
    cord(
      digit,
      glove,
      [
        [0, 0, 0],
        [len * 0.47, 0.01, 0.019],
        [len * 0.82, 0, 0.061],
        [len, 0, 0.134],
      ],
      r,
    )
    oval(digit, glove, len, 0, 0.134, r, r, r)
    fingers.push(digit)
  }
  cord(
    palm,
    glove,
    [
      [0.107, 0.12, 0],
      [0.21, 0.225, 0.049],
      [0.31, 0.319, 0.121],
      [0.415, 0.34, 0.17],
    ],
    0.081,
  )
  oval(palm, glove, 0.415, 0.34, 0.17, 0.082, 0.078, 0.08)
  // Solve the two bones towards a world-space target, using a low elbow pole.
  function aim(bone, from, to, length) {
    const v = to.clone().sub(from)
    bone.position.copy(from)
    bone.scale.y = v.length() / length
    bone.quaternion.setFromUnitVectors(down, v.normalize())
  }
  function move(i, t, contact, robot) {
    const guest = i === 8,
      tech = i === 10,
      remote = i === 11
    group.visible = i === 6 || guest || i === 9 || tech || remote
    if (!group.visible) return
    const u = s(t, -0.39, 0.31),
      lift = band(t, -0.32, -0.06, 0.12, 0.372),
      reach = s(t, -0.26, 0.14)
    const l = guest ? 1.29 : remote ? 1.11 : 1.13
    const x = guest ? -6.79 + 1.16 * u : remote ? -5.31 : tech ? -5.32 : -5.88
    const lean = tech ? 0.27 * reach : i === 9 ? 0.18 * reach : 0.083 * lift
    body.scale.setScalar(l)
    body.scale.x *= 1.08
    body.position.set(
      x + lean,
      guest ? -0.7 + 0.075 * Math.sin(u * Math.PI * 4) : -0.12 - 0.25 * lean,
      guest ? 5.2 : remote ? 3 : 3.6,
    )
    body.rotation.set(
      0.04 + lean,
      2.34 - 0.12 * lift + (guest ? 0.18 * (1 - u) : 0),
      0.014 + lean * 0.32,
    )
    head.rotation.set(
      (tech ? 0.36 : 0.17) * s(t, -0.16, 0.07) -
        0.12 * reach +
        0.17 * band(t, -0.14, 0.03, 0.074, 0.23),
      -0.18 + 0.46 * u,
      0.055 - 0.104 * lift,
    )
    cap.visible = remote || i === 9
    bun.visible = !cap.visible
    ppe.visible = !guest
    cloth.color.setHex(guest ? 0xb99573 : tech ? 0x172433 : remote ? 0x243c58 : 0x10434a)
    trim.color.setHex(guest ? 0x805b40 : tech ? 0x384453 : 0x082429)
    glove.color.setHex(guest ? 0x935839 : tech ? 0x232730 : 0x5284b2)
    const a = shoulder.getWorldPosition(V())
    const dest = V(
      a.x + (guest ? 0.98 : 1.54) + lift * (guest ? 0.39 : 0.61),
      a.y - 1.94 + lift * 2.15,
      a.z - 0.91,
    )
    if (i === 6) dest.set(a.x + 1.15 + 0.78 * lift, a.y - 2.33 + 1.06 * lift, a.z - 1.48)
    if (tech)
      dest
        .copy(robot.localToWorld(V(-0.7, -0.18, 0.23)))
        .add(V(-0.45 * (1 - reach), -1.17 * (1 - reach), 0.16))
    if (remote) dest.set(a.x + 0.76 + 0.44 * u, a.y - 1.37 + u * 1.56, a.z - 1.12)
    if (i === 9) dest.copy(contact)
    palm.visible = i !== 9
    palm.position.copy(dest)
    palm.rotation.set(
      tech ? 0.57 : 0.32,
      tech ? -0.26 : 0.17,
      i === 6 ? 0.34 : tech ? 0.196 : 0.4 + lift * 0.98 + 0.21 * Math.sin(u * Math.PI * 5) * lift,
    )
    fingers.forEach((f, j) => {
      f.rotation.z = (1.6 - j) * 0.104 * (0.32 + lift)
      f.rotation.y = i === 6 && j > 0 ? -1.12 : tech ? -0.42 : -0.15 * (1 - lift)
    })
    const axis = dest.clone().sub(a),
      dist = axis.length()
    axis.normalize()
    const pole = V(-0.18, -1, 0.46)
    pole.addScaledVector(axis, -axis.dot(pole)).normalize()
    const elbow = a
      .clone()
      .lerp(dest, 0.54)
      .addScaledVector(pole, Math.sqrt(Math.max(0.05, (1.79 * l) ** 2 - (dist / 2) ** 2)))
    aim(upper, a, elbow, 1.87)
    aim(lower, elbow, dest, 1.69)
  }
  return {
    move,
    hide() {
      group.visible = false
    },
  }
}
