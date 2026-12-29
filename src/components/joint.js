import { actuator } from '../robotics/motor.js'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
export function createJoint(onClose) {
  const d = document.createElement('dialog')
  d.id = 'joint'
  d.innerHTML =
    '<div class="panelTop"><span class="mono">DARA 01 / Shoulder study</span><button class="round" aria-label="Close joint study"><svg><use href="#close"/></svg></button></div><div class="model"></div><div class="jointCaption">Drag to rotate the joint. Slide to separate the parts.</div><label><span>Assembled</span><input aria-label="Explode assembly" type="range" min="0" max="100" value="75"><span>Exploded</span></label><p class="note">Illustrative model of a rotary actuator. Actual components may vary.</p>'
  document.body.append(d)
  d.querySelector('button').onclick = () => d.close()
  const host = d.querySelector('.model'),
    input = d.querySelector('input')
  let renderer
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  } catch {
    host.innerHTML = '<div class="flat"></div>'
    d.querySelector('.jointCaption').textContent = 'Slide to magnify the shoulder assembly.'
    input.oninput = () => {
      host.firstChild.style.transform = 'scale(' + (1 + input.value / 100) + ')'
    }
    d.onclose = onClose
    d.start = () => {}
    return d
  }
  host.append(renderer.domElement)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(33, 1, 0.1, 100)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enablePan = false
  controls.enableZoom = false
  controls.enableDamping = true
  const pm = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment()
  scene.environment = pm.fromScene(room).texture
  room.dispose()
  pm.dispose()
  const { assembly, rotor } = actuator()
  scene.add(assembly)
  const light = new T.DirectionalLight(0x96faff, 2)
  light.position.set(0, 4, -2)
  scene.add(light)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  controls.autoRotate = !reduce
  controls.autoRotateSpeed = 0.58
  controls.addEventListener('start', () => (controls.autoRotate = false))
  const size = () => {
    if (!d.open) return
    camera.aspect = host.clientWidth / host.clientHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6))
    renderer.setSize(host.clientWidth, host.clientHeight)
  }
  new ResizeObserver(size).observe(host)
  let alpha = 0
  d.start = () => {
    size()
    camera.position.set(3, 2.6, 7.4).setLength(Math.max(7, 12 / camera.aspect))
    alpha = 0
    controls.autoRotate = !reduce
    renderer.setAnimationLoop(() => {
      alpha += (input.value / 100 - alpha) * (reduce ? 1 : 0.075)
      assembly.children.forEach(
        (part, i) =>
          (part.position.x = [-0.85, -0.28, 0.02, 0.27, 0.57][i] + alpha * (i - 2) * 1.13),
      )
      if (!reduce) rotor.rotation.x += 0.01
      controls.update()
      renderer.render(scene, camera)
    })
  }
  d.onclose = () => {
    renderer.setAnimationLoop(null)
    onClose()
  }
  return d
}
