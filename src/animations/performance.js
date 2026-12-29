import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { smooth as s, band as b, mix } from '../config/story.js'

// Overlapping intervals on the original film clock. No independent animation loops.
const takes = [
  ['arrival', 4.32, 5.1, 8.04, 8.04, 'lobby'],
  ['practice', 15.05, 15.55, 16.48, 16.97, 'dock'],
  ['care', 24.05, 24.53, 25.5, 25.99, 'care'],
  ['charge', 27.46, 27.94, 30.48, 31.05, 'dock'],
  ['network', 32.92, 33.66, 34.4, 35.02, '35'],
  ['remote', 36.12, 36.56, 37.42, 38, 'mountain'],
  ['response', 39.9, 40.6, 42, 43, 'dock'],
]
export function performancePass(scene, robot, tray, refresh) {
  const { root, arms, elbows, wrists, neck, hips, knees, ankles } = robot
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 200)
  const props = new T.Group()
  scene.add(props)
  const metal = new T.MeshStandardMaterial({ color: 0xb4c2cd, metalness: 0.88, roughness: 0.26 })
  const rubber = new T.MeshStandardMaterial({ color: 0x17212a, metalness: 0.36 })
  const glow = new T.MeshBasicMaterial({ color: 0x68ffff, toneMapped: false })
  const box = (p, m, x, y, z, w, h, d, r = 0.04) => {
    const item = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), m)
    item.position.set(x, y, z)
    p.add(item)
    return item
  }
  const cart = new T.Group(),
    dock = new T.Group()
  props.add(cart, dock)
  for (const side of [-1, 1]) {
    for (const z of [0, 3.7]) {
      box(cart, metal, side * 1.62, -3.24, z, 0.11, 6.08, 0.11)
      const tyre = new T.Mesh(new T.CylinderGeometry(0.27, 0.27, 0.16, 22), rubber)
      tyre.rotation.z = Math.PI / 2
      tyre.position.set(side * 1.62, -6.38, z)
      cart.add(tyre)
    }
    box(cart, metal, 0, side === 1 ? -1.1 : -4.7, 1.84, 3.55, 0.16, 4.04)
  }
  box(cart, metal, 0, -0.18, 0, 3.4, 0.14, 0.14)
  box(cart, metal, 0, -0.49, 1.98, 3.3, 1.05, 3.32, 0.11)
  box(cart, rubber, 0, -0.19, 1.98, 3.33, 0.049, 3.35)
  box(cart, metal, 0, -0.19, 0.27, 0.47, 0.31, 0.09)
  box(dock, rubber, 0, -7.48, 0, 3.8, 0.31, 2.4, 0.14)
  box(dock, glow, 0, -7.42, 1.2, 3.48, 0.036, 0.04)
  const mat = new T.MeshBasicMaterial({ toneMapped: false, depthWrite: false })
  const room = new T.Mesh(new T.PlaneGeometry(1, 1), mat)
  props.add(room)
  room.renderOrder = -5
  const loader = new T.TextureLoader(),
    maps = {}
  for (const id of new Set(takes.map((a) => a[5]))) {
    maps[id] = loader.load('/film/' + id + '.webp', refresh)
    maps[id].colorSpace = T.SRGBColorSpace
  }
  const shadow = new T.Mesh(
    new T.PlaneGeometry(6, 1.2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 v;void main(){gl_FragColor=vec4(.05,.035,.02,.64*(1.-smoothstep(.0,.48,length(v-.5))));}',
    }),
  )
  props.add(shadow)
  function sample(t) {
    props.visible = false
    return takes.find(([, a, , , d]) => t > a && t < d)
  }
  function pose(t, shot, w, h) {
    const [id, a, inAt, outAt, d, key] = shot
    props.visible = true
    const narrow = w / h < 1.15
    const u = s(t, a, d)
    let x,
      y,
      height,
      yaw,
      tilt = 0.04,
      gait = 0,
      point = 0,
      look = 0
    let bgZoom = 1 + 0.14 * u,
      pan = 0
    cart.visible = id === 'care'
    dock.visible = id === 'charge'
    shadow.visible = ['arrival', 'care', 'charge', 'remote'].includes(id)
    tray.visible = id === 'practice'
    mat.map = maps[key]
    mat.color.setScalar(1)
    if (id === 'arrival') {
      const walk = s(t, 4.6, 6.85),
        close = s(t, 6.85, 8.04)
      gait = walk * 4 * Math.PI
      x = mix(0.94, narrow ? 0.64 : 0.678, walk) - 0.09 * close
      yaw = -1.34 + 0.82 * s(t, 5.8, 7.65)
      height = mix(15.8, 11.93, walk) - 8 * close
      y = 0.31 + 0.05 * walk + 0.38 * close
      look = -0.27 * b(t, 4.42, 5.32, 6.58, 7.9)
      point = 0.7 * b(t, 5.72, 6.89, 7.14, 7.88)
      bgZoom += close * 0.85
      pan = -0.08 * close
      mat.color.setScalar(1 - 0.98 * close)
      if (t > 7.28) {
        // Converge on the engineering camera before handing over the rig.
        const align = s(t, 7.28, 8.04)
        x = mix(x, mix(0.5, narrow ? 0.5 : 0.702, s(8.04, 7.45, 8.95)), align)
        yaw = mix(yaw, -0.53 + 0.69 * s(8.04, 7.24, 10.95), align)
        height = mix(height, 1.14 * Math.max(5.9, (7.2 * h) / w) * 0.5735, align)
        y = mix(y, (narrow ? 0.415 : 0.5) + 1 / height, align)
        tilt *= 1 - align
      }
    } else if (id === 'practice') {
      x = narrow ? 0.65 : 0.73
      height = narrow ? 8.7 : 6.9
      y = 0.47
      yaw = -0.4 - 0.55 * u
      look = -0.25
      tilt = 0.17
      mat.color.setScalar(0.13)
      bgZoom = 1.7
    } else if (id === 'care') {
      x = mix(0.09, narrow ? 0.36 : 0.56, u)
      height = narrow ? 16.4 : 13.25
      y = 0.32
      yaw = 1.24
      gait = 6 * Math.PI * u
      look = -0.14 * s(t, 25, 25.84)
    } else if (id === 'charge') {
      const stop = s(t, 27.62, 29.05),
        zoom = s(t, 29.13, 31.05)
      x = mix(0.74, 0.5, stop) + 0.172 * zoom
      height = mix(12.8, 15.6, stop) - (narrow ? 9.9 : 11.6) * zoom
      yaw = -1.91 - 1.22 * stop - 2.52 * s(t, 28.86, 29.88)
      gait = 4 * Math.PI * stop
      y = 0.345 + 0.34 * zoom
      bgZoom = 1.01 + 0.53 * zoom
      mat.color.setScalar(0.82 - 0.68 * zoom)
      point = 0.8 * s(t, 29.75, 30.48)
    } else if (id === 'network') {
      x = narrow ? 0.17 : 0.22
      y = 0.54
      height = narrow ? 10.2 : 8.6
      yaw = 1.5 + 0.38 * u
      look = -0.34
      point = b(t, 32.96, 33.83, 34.28, 35.05)
      pan = -0.044 * u
    } else if (id === 'remote') {
      x = mix(0.9, narrow ? 0.76 : 0.705, s(t, 36.1, 37.19))
      height = 12.82
      y = narrow ? 0.425 : 0.36
      gait = Math.PI * 2 * s(t, 36.12, 37.08)
      yaw = -1.12 + 0.56 * s(t, 37, 38)
      look = -0.19
      point = 0.4 * b(t, 36.45, 36.96, 37.28, 37.85)
      bgZoom = 1 + 0.13 * u
      if (narrow) pan = Math.max(0, Math.min(0.19, 0.5 - w / (4.06 * h * bgZoom)))
    } else {
      const turn = s(t, 40.25, 41.94)
      x = mix(0.726, 0.5, turn)
      height = mix(6.8, narrow ? 4.8 : 4.42, turn)
      y = mix(0.51, 0.68, turn)
      yaw = -1.06 * (1 - turn)
      point = b(t, 39.91, 40.55, 40.85, 41.7)
      mat.color.setScalar(0.04 - 0.038 * turn)
    }
    const width = (height * w) / h
    camera.left = -x * width
    camera.right = (1 - x) * width
    camera.top = y * height
    camera.bottom = (y - 1) * height
    camera.position.set(0, 65 * Math.sin(tilt), 65 * Math.cos(tilt))
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    const size = Math.max(width, 2.03 * height) * bgZoom
    room.scale.set(size, size / 2.03, 1)
    room.position.set(
      (0.5 - x) * width + pan * size,
      Math.cos(tilt) * ((y - 0.5) * height) - 25 * Math.sin(tilt),
      -25 * Math.cos(tilt) + Math.sin(tilt) * ((y - 0.5) * height),
    )
    room.rotation.x = -tilt
    root.rotation.y = yaw
    root.position.y = -0.065 * Math.sin(gait) ** 2
    const incline =
      id === 'charge'
        ? 0.38 * b(t, 28.76, 29.51, 29.87, 30.39)
        : id === 'practice'
          ? 0.36 * (1 - u)
          : 0.14 * Math.sin(Math.PI * u)
    neck.rotation.set(incline, look, 0.046 * Math.sin(u * 6.28))
    shadow.position.set(0, -7.31, 0)
    const turnHand = id === 'response'
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1
      const stride = sign * Math.sin(gait),
        bend = 0.56 * Math.max(0, stride)
      hips[i].rotation.x = -0.34 * stride - bend * 0.5
      knees[i].rotation.x = bend
      ankles[i].rotation.x = 0.34 * stride - bend * 0.5
      const raise = point * (i === (id === 'network' ? 0 : id === 'response' ? 1 : 0) ? 1 : 0.045)
      arms[i].rotation.set(
        0.21 * stride - 0.09 - raise * (turnHand ? 0.85 : 1.19),
        0,
        sign * (0.082 + 0.3 * raise),
      )
      elbows[i].rotation.x = -0.2 - raise * (turnHand ? 1.14 : 0.32)
      wrists[i].rotation.set(-0.67 * raise, -sign * raise * 1.25, 0)
      if (cart.visible || tray.visible) {
        const release = tray.visible ? s(t, 16.29, 16.88) : 0
        const extension = tray.visible ? s(t, 15.33, 16.29) - release * 0.62 : 1
        const angle = 0.26 + 0.56 * extension
        arms[i].rotation.set(-angle, 0, sign * 0.17 * release)
        elbows[i].rotation.x = angle - 1.67
        wrists[i].rotation.set(0.1, sign * 1.51, 0)
        const wy = 0.123 - 1.66 * Math.cos(angle) + 0.156
        const wz = 1.66 * Math.sin(angle) + 1.57
        if (tray.visible) {
          root.add(tray)
          tray.scale.set(0.92, 1, 1.05)
          tray.rotation.set(0, 0, 0)
          tray.position.set(0, mix(wy + 0.17, -0.684, release), mix(wz + 0.32, 4.17, release))
        } else {
          cart.rotation.y = yaw
          cart.position.set((wz + 0.38) * Math.sin(yaw), wy + 0.18, (wz + 0.38) * Math.cos(yaw))
        }
      }
    }
    return { camera, opacity: id === 'arrival' ? s(t, a, inAt) : b(t, a, inAt, outAt, d) }
  }
  return { sample, pose }
}
