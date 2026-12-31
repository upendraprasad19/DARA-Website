import * as T from 'three'
import { smooth as s } from '../config/story.js'

// A second actor reaches from the foreground. The contact frame is computed
// from the instrument's transform, including the shoulder and tray rotations.
export function handover(scene, mirror) {
  const hand = new T.Group()
  scene.add(hand)
  const glove = new T.MeshStandardMaterial({ color: 0x72b8e9, roughness: 0.64 })
  const sleeve = new T.MeshStandardMaterial({ color: 0x093844, roughness: 0.84 })
  function segment(parent, from, to, start, end, material = glove) {
    const a = new T.Vector3(...from),
      b = new T.Vector3(...to)
    const bone = new T.Mesh(new T.CylinderGeometry(end, start, a.distanceTo(b), 20), material)
    bone.position.lerpVectors(a, b, 0.5)
    bone.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize())
    const tip = new T.Mesh(new T.SphereGeometry(end, 16, 12), material)
    tip.position.copy(b)
    parent.add(bone, tip)
  }
  const sleeveProfile = [
    [-3.85, -4.5, 3.6, 0.56],
    [-2.75, -2.29, 2.23, 0.49],
    [-2.38, -1.64, 1.84, 0.425],
    [-2.36, -1.53, 1.79, 0.448],
    [-2.27, -1.42, 1.72, 0.397],
    [-2.1, -1.18, 1.54, 0.399],
    [-1.69, -0.44, 1.03, 0.31],
    [-1.56, -0.15, 0.81, 0.29],
  ]
  for (let j = 1; j < sleeveProfile.length; j++) {
    const a = sleeveProfile[j - 1],
      b = sleeveProfile[j]
    segment(hand, a, b, a[3], b[3], sleeve)
  }
  segment(hand, [-1.62, -0.22, 0.89], [-1.22, 0.22, 0.35], 0.285, 0.197)
  const palm = new T.Mesh(new T.SphereGeometry(1, 32, 18), glove)
  palm.position.set(-0.906, 0.257, 0.222)
  palm.scale.set(0.485, 0.182, 0.35)
  palm.rotation.y = 0.32
  hand.add(palm)
  const fingers = []
  for (let j = 0; j < 4; j++) {
    const finger = new T.Group()
    hand.add(finger)
    fingers.push(finger)
    finger.position.set(-0.705 - 0.061 * j, 0.307, 0.01 + 0.145 * j)
    const length = 0.71 - 0.075 * j
    segment(finger, [0, 0, 0], [0.49 * length, 0.016, 0], 0.111, 0.095)
    segment(finger, [0.49 * length, 0.016, 0], [0.83 * length, -0.068, 0], 0.095, 0.078)
    segment(finger, [0.83 * length, -0.068, 0], [length, -0.183, 0], 0.078, 0.07)
  }
  const thumb = new T.Group()
  hand.add(thumb)
  thumb.position.set(-0.84, 0.19, -0.015)
  segment(thumb, [0, 0, 0], [0.32, -0.17, -0.168], 0.162, 0.117)
  segment(thumb, [0.32, -0.17, -0.168], [0.571, -0.288, -0.105], 0.117, 0.09)
  segment(thumb, [0.571, -0.288, -0.105], [0.79, -0.319, 0], 0.09, 0.077)
  return (i, t) => {
    mirror.position.set(0, 0, 0)
    mirror.rotation.set(0, 0, 0)
    hand.visible = i === 9 && t > -0.075
    if (!hand.visible) return
    const reach = s(t, -0.075, 0.157),
      grip = s(t, 0.117, 0.199),
      lift = s(t, 0.199, 0.38)
    mirror.position.set(-0.68 * lift, 1.17 * lift, 0.71 * lift)
    mirror.rotation.set(0, 0.43 * lift, 0.39 * lift)
    hand.position.copy(mirror.localToWorld(new T.Vector3(-0.56, 0.1, -0.4)))
    hand.position.x -= 1.8 * (1 - reach)
    hand.position.y -= 5.8 * (1 - reach)
    hand.position.z += 1.92 * (1 - reach)
    hand.rotation.z = -0.11 + 0.11 * grip + 0.18 * lift
    fingers.forEach((finger, j) => {
      finger.rotation.z = 0.34 * (1 - grip) - j * 0.21
      finger.rotation.y = -j * 0.04
    })
    thumb.rotation.z = -0.28 * (1 - grip)
  }
}
