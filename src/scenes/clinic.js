import * as T from 'three'
import { smooth as s, band as b, mix } from '../config/story.js'

// Measurements in the 1788 x 880 clean plates. Camera framing and character
// projection share this coordinate system, including on narrow displays.
export function clinic(scene, robot, tray) {
  const { root, arms, elbows, wrists, hips, knees, ankles, neck } = robot
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 200)
  const map = document.createElement('canvas')
  map.width = map.height = 128
  const ctx = map.getContext('2d'),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#271806bb')
  g.addColorStop(0.45, '#36200b54')
  g.addColorStop(1, '#22150900')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const shade = new T.Mesh(
    new T.PlaneGeometry(5, 0.88),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(map),
      transparent: true,
      depthWrite: false,
    }),
  )
  scene.add(shade)
  shade.visible = false
  function reset() {
    shade.visible = false
    root.position.set(0, 0, 0)
    tray.removeFromParent()
    scene.add(tray)
    tray.position.set(0, 0, 0)
    tray.scale.setScalar(1)
    for (const list of [wrists, hips, knees, ankles])
      for (const joint of list) joint.rotation.set(0, 0, 0)
    for (const e of elbows) e.rotation.set(-0.159, 0, 0)
  }
  function pose(t, { tx, ty, size, w, h }) {
    const chair = t > 20,
      scale = chair ? 90 : 56
    const k = (scale * size) / 1788
    const walk = s(t, 17.21, 17.98),
      wave = b(t, 17.67, 18.13, 18.34, 18.9)
    const reach = s(t, 21.45, 22.31),
      settle = s(t, 22.27, 22.55)
    const x = chair ? mix(1656, 1470, s(t, 21.08, 22.11)) : mix(1318, 1162, walk)
    const y = chair ? 307 : mix(316, 349, walk)
    // A slightly elevated view exposes the contents of the level tray.
    const tilt = chair ? 0.134 : 0.04
    cam.left = -(tx + (x * size) / 1788) / k
    cam.right = cam.left + w / k
    cam.top = (ty + (y * size) / 1788) / k
    cam.bottom = cam.top - h / k
    cam.position.set(0, 70 * Math.sin(tilt), 70 * Math.cos(tilt))
    cam.lookAt(0, 0, 0)
    cam.updateProjectionMatrix()
    root.rotation.y = chair ? mix(-0.68, -1.06, reach) : -0.45 - 0.57 * walk + 0.27 * wave
    const nod = b(t, 17.91, 18.1, 18.13, 18.32)
    neck.rotation.set(
      chair ? 0.12 + 0.17 * reach : 0.21 * nod - 0.12,
      chair ? -0.27 + 0.35 * reach : -0.29 + 0.1 * wave,
      0.05 * wave,
    )
    shade.visible = !chair
    shade.position.set(0, -7.32, -0.1)
    const gait = walk * Math.PI * 3
    root.position.y = chair ? 0 : -0.09 * Math.sin(gait) ** 2
    for (let i = 0; i < 2; i++) {
      const phase = gait + i * Math.PI
      const stride = chair ? 0 : 0.34 * Math.sin(phase),
        bend = chair ? 0 : 0.42 * Math.max(0, Math.sin(phase))
      hips[i].rotation.x = -stride - bend / 2
      knees[i].rotation.x = bend
      ankles[i].rotation.x = stride - bend / 2
      if (!chair) {
        const raise = i ? 0.08 * wave : wave
        arms[i].rotation.set(0.75 * stride - 0.55 * raise, 0, (i ? 1 : -1) * (0.065 + 0.43 * raise))
        elbows[i].rotation.x = -0.22 - 1.86 * raise
        wrists[i].rotation.set(-0.62 * raise, -1.24 * raise, 0.31 * raise * Math.sin((t - 18) * 18))
      } else {
        // Two-link arm solution to a common target. Keep both wrists parallel
        // to the floor as the elbow opens and the tray lowers onto the glove.
        const drop = 1.86 - 0.68 * reach + 0.5 * settle
        const z = 1.72 + 1.12 * reach - 0.1 * settle
        const angle = Math.acos((drop * drop + z * z - 1.66 ** 2 - 1.58 ** 2) / (2 * 1.66 * 1.58))
        const shoulder =
          Math.atan2(z, drop) - Math.atan2(1.58 * Math.sin(angle), 1.66 + 1.58 * Math.cos(angle))
        arms[i].rotation.set(-shoulder, 0, 0)
        elbows[i].rotation.x = -angle
        wrists[i].rotation.set(shoulder + angle - Math.PI / 2, i ? Math.PI / 2 : -Math.PI / 2, 0)
        tray.position.set(0, 0.123 - drop + 0.166, z + 0.32)
      }
    }
    if (chair) {
      root.add(tray)
      tray.visible = true
      tray.scale.set(0.91, 1, 1.08)
      tray.rotation.set(0, 0, 0)
    }
    return cam
  }
  return { pose, reset }
}
