import { partner } from './partner.js'
import { actuator } from '../robotics/motor.js'
import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { buildDara } from '../robotics/dara.js'
import { handover } from './handover.js'
import { portrait } from './portrait.js'
import { mix, smooth as s, band } from '../config/story.js'

function instruments() {
  const group = new T.Group()
  const steel = new T.MeshStandardMaterial({ color: 0xc5cdcf, roughness: 0.22, metalness: 0.82 })
  const mirror = new T.Group()
  group.add(mirror)
  const add = (geo, x, y, z, mat = steel) => {
    const obj = new T.Mesh(geo, mat)
    group.add(obj)
    obj.position.set(x, y, z)
    return obj
  }
  const box = (x, y, z, W, H, D) => add(new RoundedBoxGeometry(W, H, D, 2, 0.04), x, y, z)
  box(0, 0, 0, 3.39, 0.075, 1.48)
  for (const d of [-1, 1]) {
    box(0, 0.06, d * 0.72, 3.39, 0.14, 0.055)
    box(1.67 * d, 0.06, 0, 0.055, 0.14, 1.44)
  }
  for (let k = -1; k <= 1; k++) {
    add(new T.CylinderGeometry(0.046, 0.059, 2.06, 14), -0.26, 0.1, k * 0.4).rotation.z = 1.57
    add(new T.CylinderGeometry(0.019, 0.028, 0.43, 14), 0.92, 0.1, k * 0.4).rotation.z = 1.57
  }
  add(new T.CylinderGeometry(0.2, 0.2, 0.05, 32), 1.28, 0.11, -0.4)
  add(
    new T.CylinderGeometry(0.169, 0.169, 0.02, 32),
    1.28,
    0.14,
    -0.4,
    new T.MeshBasicMaterial({ color: 0xc3efee }),
  )
  for (const part of [group.children[6], group.children[7], ...group.children.slice(-2)])
    mirror.add(part)
  return group
}
export function actor(refresh) {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true })
  if (!gl) return null
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true })
  const scene = new T.Scene()
  const env = new RoomEnvironment(),
    pm = new T.PMREMGenerator(renderer)
  scene.environment = pm.fromScene(env, 0.025).texture
  scene.environmentIntensity = 0.81
  pm.dispose()
  env.dispose()
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 150)
  const drive = actuator(true)
  scene.add(drive.assembly)
  function fit(w, h) {
    const d = Math.min(devicePixelRatio, 2, Math.sqrt(2120000 / (w * h)))
    if (canvas.width !== Math.floor(d * w) || canvas.height !== Math.floor(d * h))
      renderer.setSize(Math.floor(w * d), Math.floor(h * d), false)
  }
  const body = buildDara()
  const { root, neck, arms, elbows, wrists, hips, knees, ankles, assembly, parts } = body
  assembly.position.set(1.459, 0.123, 0)
  parts.forEach((m, j) => (m.position.x = [-0.85, -0.28, 0.02, 0.27, 0.57][j]))
  const face = new T.TextureLoader().load('/evolution/portrait.webp', refresh)
  portrait(neck, face)
  const collar = new T.Mesh(
    new T.CylinderGeometry(0.335, 0.359, 0.71, 40),
    new T.MeshStandardMaterial({ color: 0x23282c, metalness: 0.6 }),
  )
  collar.position.set(0, 1.06, -0.052)
  root.add(collar)
  for (let n = 0; n < 4; n++) {
    const ring = new T.Mesh(
      new T.CylinderGeometry(0.362 - 0.004 * n, 0.364 - 0.004 * n, 0.023, 56),
      new T.MeshStandardMaterial({ color: 0x090e16, metalness: 0.7, roughness: 0.38 }),
    )
    ring.position.set(0, 0.945 + n * 0.072, -0.052)
    root.add(ring)
  }
  const tray = instruments()
  root.add(tray)
  const human = partner(scene)
  const take = handover(scene, tray.children[0])
  scene.add(root)
  for (const [color, power, x, y, z] of [
    [0xfff2e1, 1.15, -4, 5, 4],
    [0x8defff, 3.2, 3, 2, -3],
    [0xffd69a, 2.7, -3, 3, -3],
    [0xeefaff, 0.7, 3, 2, 3],
  ]) {
    const sun = new T.DirectionalLight(color, power)
    sun.position.set(x, y, z)
    scene.add(sun)
  }
  function solveTray(drop, reach) {
    // Two-link inverse kinematics in each shoulder's local sagittal plane.
    const a = 1.66,
      b = 1.58
    const angle = Math.acos(
      T.MathUtils.clamp((drop * drop + reach * reach - a * a - b * b) / (2 * a * b), -1, 1),
    )
    const shoulder =
      Math.atan2(reach, drop) - Math.atan2(b * Math.sin(angle), a + b * Math.cos(angle))
    for (let j = 0; j < 2; j++) {
      arms[j].rotation.set(-shoulder, 0, 0)
      elbows[j].rotation.x = -angle
      wrists[j].rotation.set(shoulder + angle - Math.PI / 2, j ? Math.PI / 2 : -Math.PI / 2, 0)
    }
    tray.visible = true
    tray.position.set(0, 0.29 - drop, reach + 0.32)
  }
  function pose(i, t) {
    // Evaluate every articulated channel from scroll position, never frame history.
    const u = s(t, -0.42, 0.4),
      lift = band(t, -0.37, -0.05, 0.14, 0.43)
    const turn = s(t, -0.26, 0.25),
      wave = Math.sin(u * Math.PI * 3)
    const walk = i === 5 || i === 8 || i === 7
    const gait = walk ? s(t, -0.53, 0.16) * Math.PI * 4 : 0
    const stride = Math.sin(gait) * 0.32
    const nod = band(t, -0.12, 0.025, 0.08, 0.22)
    root.position.set(0, -0.08 * Math.sin(gait) ** 2, 0)
    root.rotation.set(0, -0.2, 0)
    neck.rotation.set(0.05 + 0.11 * nod, 0.05, 0.025 * wave)
    tray.visible = false
    for (let j = 0; j < 2; j++) {
      const sign = j ? 1 : -1
      const bend = 0.39 * Math.max(0, sign * Math.sin(gait))
      hips[j].rotation.x = -stride * sign - bend / 2
      knees[j].rotation.x = bend
      ankles[j].rotation.x = stride * sign - bend / 2
      arms[j].rotation.set(stride * sign * 0.72 - 0.04, 0, sign * 0.082)
      elbows[j].rotation.set(-0.18, 0, 0)
      wrists[j].rotation.set(0, 0, 0)
    }
    const liftArm = (j, f, roll) => {
      const sign = j ? 1 : -1
      arms[j].rotation.set(-0.39 * f, 0, sign * (0.082 + 0.43 * f))
      elbows[j].rotation.x = -0.17 - 1.94 * f
      wrists[j].rotation.set(-0.52 * f, sign * 1.21 * f, roll)
    }
    if (i === 0) {
      root.rotation.y = -0.67 + 0.58 * s(t, 0, 0.43)
      neck.rotation.set(0.025 - 0.084 * turn, 0.43 - 0.31 * turn, -0.065 + 0.09 * turn)
    } else if (i === 5) {
      root.rotation.y = -0.91 + 0.97 * u
      neck.rotation.y = 0.41 * (1 - u)
      liftArm(1, s(t, 0.04, 0.4) * 0.81, 0.08)
    } else if (i === 6 || i === 9) {
      const reach = s(t, -0.24, 0.085)
      root.rotation.y = (i === 9 ? -0.65 : -0.4) - 0.4 * reach
      neck.rotation.set(0.32 - 0.28 * reach + 0.1 * nod, 0.14 + 0.28 * reach, 0.02)
      solveTray(
        1.82 - (i === 9 ? 0.53 : 0.74) * reach + 0.23 * s(t, 0.32, 0.49),
        1.52 + 1.29 * reach,
      )
    } else if (i === 7) {
      root.rotation.y = -1.14
      neck.rotation.y = 0.45
    } else if (i === 8) {
      root.rotation.y = -0.52 - 0.37 * u
      neck.rotation.set(-0.03 + 0.26 * nod, 0.24, -0.058 * lift)
      liftArm(0, band(t, -0.19, 0.025, 0.18, 0.4), 0.33 * Math.sin(t * 23) * lift)
    } else if (i === 10) {
      root.rotation.y = -0.5 - 0.29 * turn
      neck.rotation.set(0.28 + 0.23 * turn, 0.17, 0.08 * lift)
      arms[0].rotation.x = -0.28 * turn
      elbows[0].rotation.x = -0.31 - 1.02 * turn
      wrists[0].rotation.y = turn * 0.82
    } else if (i === 11) {
      root.rotation.y = -0.88 + 0.23 * turn
      neck.rotation.set(0.13 + 0.19 * turn, 0.28 - 0.19 * turn, 0.045 * lift)
      arms[1].rotation.x = -0.17 - 0.91 * u
      elbows[1].rotation.x = -1 - 0.62 * lift
      wrists[1].rotation.x = 0.25 + 0.43 * u
      liftArm(0, 0.31 + 0.65 * u, 0.15 * Math.sin(5 * u))
    } else if (i === 12) {
      const meet = s(t, -0.42, 0)
      root.rotation.y = -0.43 + 0.65 * meet
      neck.rotation.y = -0.17 + 0.38 * meet
      neck.rotation.x = 0.14 * band(t, -0.25, -0.13, -0.1, 0)
      for (let j = 0; j < 2; j++) {
        const f = s(t, -0.41 + j * 0.11, 0)
        arms[j].rotation.set(-0.23 * f, 0, (j ? 1 : -1) * (0.08 + 0.35 * f))
        elbows[j].rotation.x = -0.28 - 1.37 * f
        wrists[j].rotation.set(-0.2 * f, (j ? 1 : -1) * 1.54 * f, 0)
      }
    }
  }
  // Shot measurements are expressed in plate heights, with the shoulders as origin.
  function render(ctx, i, t, rect, w, h) {
    if (!face.image || gl.isContextLost()) return false
    const { x, y, width, height } = rect
    const approach = s(t, -0.51, 0.19)
    const [cx, cy, k] = {
      0: [0.72, 1.11, 0.33],
      5: [mix(0.8, 0.59, approach), 0.39, 0.072],
      6: [0.713, 0.437, 0.11],
      7: [mix(1.08, 0.66, s(t, -0.09, 0.43)), 0.39, 0.115],
      8: [mix(0.85, 0.678, approach), 0.38, 0.078],
      9: [mix(0.759, 0.722, approach), 0.402, 0.107],
      10: [0.709, 0.406, 0.111],
      11: [0.721, 0.396, 0.1],
      12: [0.505, 0.433, 0.11],
    }[i]
    const scale = height * k
    const tilt = i === 9 || i === 6 ? 0.15 : 0.024
    cam.left = -(x + width * cx) / scale
    cam.right = cam.left + w / scale
    cam.top = (y + height * cy) / scale
    cam.bottom = cam.top - h / scale
    cam.position.set(0, 60 * Math.sin(tilt), 60 * Math.cos(tilt))
    cam.lookAt(0, 0, 0)
    cam.updateProjectionMatrix()
    fit(w, h)
    root.visible = true
    drive.assembly.visible = false
    pose(i, t)
    if (i === 5 || i === 8) {
      ctx.save()
      ctx.translate(x + cx * width, y + height * cy + scale * 7.34)
      ctx.scale(scale * 2, scale * 0.28)
      const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
      shade.addColorStop(0, '#160f11aa')
      shade.addColorStop(1, '#160f1100')
      ctx.fillStyle = shade
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
    }
    human.move(i, t, take(i, t), wrists[0])
    renderer.render(scene, cam)
    ctx.drawImage(canvas, 0, 0, w, h)
    return true
  }
  // Macro inserts match the historical milestone to the corresponding
  // physical mechanism on DARA, without putting her in the archival scene.
  function insert(ctx, i, t, w, h) {
    fit(w, h)
    human.hide()
    const p = s(t, 0.235, 0.785)
    root.visible = i !== 9
    drive.assembly.visible = i === 9
    if (i === 9) {
      root.visible = false
      take(i + 1, t)
      const u = Math.min(w, h) * 0.19
      const a = w * (1.5 - 2.1 * p),
        b = h * (w < h ? 0.34 : 0.5)
      cam.left = -a / u
      cam.right = cam.left + w / u
      cam.top = b / u
      cam.bottom = cam.top - h / u
      cam.position.set(0, 0, 60)
      cam.lookAt(0, 0, 0)
      cam.updateProjectionMatrix()
      drive.assembly.rotation.set(0.15, -1.35 + p * 1.4, 0.23)
      drive.parts.forEach((m, j) => {
        m.position.x = (j - 2) * (0.45 + 0.94 * Math.sin(p * Math.PI))
        m.rotation.x = p * (j + 1) * 1.9
      })
      renderer.render(scene, cam)
      ctx.drawImage(canvas, 0, 0, w, h)
      return
    }
    const walking = i === 1 || i === 2
    const target = i === 1 ? -5.45 : i === 2 ? -2.65 : i === 3 ? 1.83 : -0.65
    const size = Math.min(w, h) * (i === 3 ? 0.54 : i === 4 ? 0.29 : 0.265)
    const u = (w < h ? 0.5 : 0.64) * w
    const v = (w < h ? 0.325 : 0.495) * h
    const center = target + (p - 0.5) * (walking ? 1.55 : 0.27)
    cam.left = -u / size
    cam.right = cam.left + w / size
    cam.top = center + v / size
    cam.bottom = cam.top - h / size
    cam.position.set(0, 3, 60)
    cam.lookAt(0, 0, 0)
    cam.updateProjectionMatrix()
    pose(i === 3 ? 0 : i === 4 ? 6 : 5, p * 0.6 - 0.36)
    if (walking) {
      root.rotation.y = -1.25 + 0.68 * p
      for (let j = 0; j < 2; j++) {
        const swing = Math.sin(p * Math.PI * 2 + 0.97 + j * Math.PI)
        hips[j].rotation.x = -swing * 0.54
        knees[j].rotation.x = 0.59 * Math.max(0, swing)
        ankles[j].rotation.x = -hips[j].rotation.x - knees[j].rotation.x
      }
    }
    if (i === 3) neck.rotation.y = 0.06 + 0.77 * p
    take(i, t)
    renderer.render(scene, cam)
    const drift = (p - 0.5) * 1.54 * w
    const half = Math.sin(Math.PI * p) * Math.min(w * 0.29, h * 0.58)
    const mid = u + (i % 2 ? -1 : 1) * drift
    const tilt = h * (i % 2 ? 0.25 : -0.25)
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(mid - half - tilt / 2, 0)
    ctx.lineTo(mid + half - tilt / 2, 0)
    ctx.lineTo(mid + half + tilt / 2, h)
    ctx.lineTo(mid - half + tilt / 2, h)
    ctx.closePath()
    ctx.clip()
    const light = ctx.createRadialGradient(u, v, 0, u, v, h * 0.55)
    light.addColorStop(0, '#3d686c')
    light.addColorStop(1, '#020e18')
    ctx.fillStyle = light
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(canvas, 0, 0, w, h)
    ctx.strokeStyle = '#a3fff5'
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.restore()
  }
  return { render, insert, ready: () => !!face.image && !gl.isContextLost() }
}
