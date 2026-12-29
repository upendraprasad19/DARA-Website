import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { buildDara } from '../robotics/dara.js'
import { clinic } from './clinic.js'
import { performancePass } from '../animations/performance.js'
import { mix, smooth as s, band as b, art } from '../config/story.js'

// The visor samples the next room in screen space. At the end of the dolly
// the glass is edge to edge and its projection coincides with the lobby.
function visor(material, update) {
  const load = (src) => {
    const image = new Image(),
      tex = new T.Texture(image)
    image.onload = () => {
      tex.needsUpdate = true
      update()
    }
    image.src = src
    tex.colorSpace = T.SRGBColorSpace
    return { value: tex }
  }
  const u = {
    city: load('/art/dawn.webp'),
    lobby: load(art(4)),
    progress: { value: 0 },
    screen: { value: new T.Vector2() },
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u)
    shader.fragmentShader =
      'uniform sampler2D city,lobby;uniform float progress;uniform vec2 screen;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec2 screenUv=gl_FragCoord.xy/screen;
    vec2 uv=screenUv-.5;
    uv*=min(vec2(1.),vec2(screen.x/screen.y*.5,2.*screen.y/screen.x));
    float enter=smoothstep(1.48,2.7,progress);
    vec2 reflected=vec2(.28,.485)+vec2((screenUv.x-(screen.x/screen.y<1.15?.5:.69))*1.36,(screenUv.y-.51)*1.24);
    reflected+=.064*normal.xy+vec2(.16*progress,0.);
    vec3 skyline=texture2D(city,reflected).rgb;
    vec3 reception=texture2D(lobby,.5+uv*mix(.67,1.,enter)+normal.xy*.17*(1.-enter)).rgb;
    outgoingLight=outgoingLight*.54+skyline*vec3(.079,.076,.066)*(1.-enter);
    outgoingLight=mix(outgoingLight,reception,enter);
    #include <opaque_fragment>`,
      )
  }
  return u
}
function props(scene) {
  const add = (p, g, m, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(g, m)
    p.add(mesh)
    mesh.position.set(x, y, z)
    return mesh
  }
  const steel = new T.MeshStandardMaterial({ color: 0xc8d2db, roughness: 0.25, metalness: 0.93 })
  const black = new T.MeshStandardMaterial({ color: 0x0d151f, roughness: 0.46, metalness: 0.67 })
  const neon = new T.MeshBasicMaterial({ color: 0x74faff })
  const tray = new T.Group(),
    dial = new T.Group()
  scene.add(tray, dial)
  const box = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, r)
  add(tray, box(3.62, 0.14, 1.9, 0.068), steel)
  for (const sign of [-1, 1]) {
    add(tray, box(3.59, 0.17, 0.055, 0.027), steel, 0, 0.1, 0.9 * sign)
    add(tray, box(0.058, 0.17, 1.8, 0.028), steel, 1.77 * sign, 0.1)
  }
  for (const [z, len] of [
    [-0.28, 1.93],
    [0.32, 2.23],
  ]) {
    const stick = add(tray, new T.CylinderGeometry(0.048, 0.053, len, 24), steel, -0.26, 0.128, z)
    stick.rotation.z = 1.57
    for (let i = 0; i < 12; i++) {
      add(
        tray,
        new T.TorusGeometry(0.052, 0.004, 5, 18),
        black,
        -1 + i * 0.04,
        0.128,
        z,
      ).rotation.y = 1.57
    }
  }
  add(tray, new T.CylinderGeometry(0.03, 0.03, 0.45, 20), steel, 0.92, 0.13, -0.28).rotation.z =
    1.57
  add(tray, new T.CylinderGeometry(0.246, 0.246, 0.05, 48), steel, 1.28, 0.128, -0.28)
  add(
    tray,
    new T.CylinderGeometry(0.215, 0.215, 0.008, 48),
    new T.MeshStandardMaterial({ metalness: 0.85, roughness: 0.08 }),
    1.28,
    0.157,
    -0.28,
  )
  const hook = new T.CatmullRomCurve3(
    [
      [0.8, 0.132, 0.32],
      [1.2, 0.12, 0.32],
      [1.28, 0.14, 0.24],
      [1.32, 0.16, 0.39],
    ].map((a) => new T.Vector3(...a)),
  )
  add(tray, new T.TubeGeometry(hook, 22, 0.013, 8), steel)
  const cylinder = (r, z, m) => {
    add(dial, new T.CylinderGeometry(r, r, 0.115, 96), m, 0, 0, z).rotation.x = Math.PI / 2
  }
  cylinder(1, 0, steel)
  cylinder(0.937, 0.04, black)
  add(dial, new T.TorusGeometry(0.945, 0.013, 8, 100), steel, 0, 0, 0.096)
  for (let i = 0; i < 60; i++) {
    const angle = (i * Math.PI) / 30
    add(
      dial,
      new T.BoxGeometry(0.009, i % 5 ? 0.03 : 0.092, 0.01),
      i % 5 ? steel : neon,
      0.841 * Math.sin(angle),
      0.841 * Math.cos(angle),
      0.109,
    ).rotation.z = -angle
  }
  const hands = [0.47, 0.74, 0.81].map((l, i) => {
    const pivot = new T.Group()
    dial.add(pivot)
    add(
      pivot,
      new T.BoxGeometry(i === 2 ? 0.009 : 0.038, l, 0.019),
      i === 2 ? neon : steel,
      0,
      l / 2,
      0.13 + i * 0.028,
    )
    return pivot
  })
  add(dial, new T.SphereGeometry(0.048, 24, 12), steel, 0, 0, 0.184)
  const sheet = new T.PlaneGeometry(1.1, 1.53, 32, 24)
  const paper = add(
    scene,
    sheet,
    new T.MeshStandardMaterial({ color: 0xeee2cf, side: T.DoubleSide, roughness: 0.87 }),
  )
  // A clinic check-in receipt, drawn at print resolution and curved as it
  // leaves the reader. All fields are fictional.
  const card = document.createElement('canvas')
  card.width = 600
  card.height = 336
  const c = card.getContext('2d')
  c.fillStyle = '#f5f3ed'
  c.fillRect(0, 0, 600, 336)
  c.fillStyle = '#123035'
  c.font = 'bold 22px Arial'
  c.fillText('DENTARA   /   RECEPTION', 30, 47)
  c.fillRect(30, 72, 540, 2)
  c.font = 'bold 110px Arial'
  c.fillText('A 014', 26, 196)
  c.font = '24px monospace'
  c.fillText('CHECKED IN', 32, 282)
  c.font = '24px monospace'
  c.fillText('08:00', 485, 47)
  c.fillStyle = '#217a80'
  for (let i = 0; i < 34; i++) c.fillRect(374 + i * 5.8, 234, 1 + (i % 4), 58)
  const tex = new T.CanvasTexture(card)
  tex.colorSpace = T.SRGBColorSpace
  const ticket = add(
    scene,
    new T.PlaneGeometry(2.2, 1.232, 24, 10),
    new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, toneMapped: false }),
  )
  // Longitude arcs rise out of the globe as the camera leaves Dubai.
  const globe = new T.Group()
  scene.add(globe)
  const routes = []
  for (let i = 0; i < 12; i++) {
    const end = new T.Vector3().setFromSphericalCoords(
      2.44,
      0.42 + ((i * 1.76) % 2.1),
      -1.52 + ((i * 0.97) % 3),
    )
    const origin = new T.Vector3(0, 0.26, 2.42)
    const control = origin
      .clone()
      .lerp(end, 0.5)
      .normalize()
      .multiplyScalar(3.35 + (i % 3) * 0.54)
    const curve = new T.QuadraticBezierCurve3(origin, control, end)
    const mat = new T.MeshBasicMaterial({ color: i % 3 ? 0x74e9ff : 0xffbf78, transparent: true })
    const track = add(globe, new T.TubeGeometry(curve, 60, 0.004, 4), mat)
    const point = add(globe, new T.SphereGeometry(0.027, 8, 6), mat)
    routes.push({ curve, track, point, mat })
  }
  return { tray, dial, hands, paper, ticket, globe, routes }
}
export function opening(container, refresh) {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1, 0.025, 110)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  const room = new RoomEnvironment(),
    pm = new T.PMREMGenerator(renderer)
  scene.environment = pm.fromScene(room, 0.025).texture
  scene.environmentIntensity = 0.52
  room.dispose()
  pm.dispose()
  const robot = buildDara(),
    { root, neck, legs, arms, assembly, parts, rotor } = robot
  const uniforms = visor(robot.glass, refresh)
  scene.add(root)
  const { tray, dial, hands, paper, ticket, globe, routes } = props(scene)
  const action = clinic(scene, robot, tray)
  const performance = performancePass(scene, robot, tray, refresh)
  let acted = false
  const left = assembly.clone()
  left.scale.copy(assembly.scale)
  left.rotation.y = Math.PI
  root.add(left)
  const platform = new T.Group()
  scene.add(platform)
  platform.position.y = -7.36
  for (const [r, w, color] of [
    [0, 2.58, 0x101720],
    [2.56, 0.016, 0xc7feff],
    [2.61, 0.008, 0x66eeff],
  ]) {
    const disk = new T.Mesh(
      new T.RingGeometry(r, r + w, 128),
      new T.MeshBasicMaterial({ color, transparent: true }),
    )
    disk.rotation.x = -Math.PI / 2
    platform.add(disk)
  }
  const fill = light(0xe0eeff, 0, 0.7, 1, 4)
  function light(c, i, x, y, z) {
    const l = new T.DirectionalLight(c, i)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  }
  const cool = light(0x8deaff, 6, 3, 3, -2),
    sun = light(0xffb164, 5, -3, 1, -2)
  light(0xd3e6ff, 1.35, -1, 3, 3)
  light(0xeafaff, 0.88, 4, 1, 2)
  const canvas = renderer.domElement
  canvas.className = 'modelPass'
  container.append(canvas)
  let w, h
  function camera(x, y, depth, ox = 0, oy = 0) {
    cam.position.set(ox, oy, depth)
    cam.setViewOffset(w, h, w * (0.5 - x), h * (0.5 - y), w, h)
  }
  return function paint(t, still, plate) {
    if (acted) {
      action.reset()
      acted = false
    }
    const shot = performance.sample(t)
    const open = t < 2.98,
      engineering = t >= 7.22 && t < 10.95,
      live = !!plate || !!shot
    const train = t >= 12.2 && t <= 13.91
    const transfer = t >= 23.32 && t <= 24.27
    root.visible = open || engineering || live
    tray.visible = train || transfer
    dial.visible = t >= 26.01 && t <= 27.9
    paper.visible = t >= 4.57 && t <= 6.41
    if (shot) paper.visible = dial.visible = false
    ticket.visible = t >= 18.95 && t <= 20.21
    // The network shot owns the map. Never overlay the standalone globe's last pose.
    globe.visible = !shot && t >= 33.19 && t < 35.05
    if (
      !root.visible &&
      !tray.visible &&
      !dial.visible &&
      !paper.visible &&
      !ticket.visible &&
      !globe.visible
    ) {
      canvas.style.display = 'none'
      return
    }
    canvas.style.display = 'block'
    if (w !== container.clientWidth || h !== container.clientHeight) {
      w = container.clientWidth
      h = container.clientHeight
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, Math.sqrt(2150000 / (w * h))))
      renderer.setSize(w, h, false)
      renderer.getDrawingBufferSize(uniforms.screen.value)
    }
    const a = w / h,
      small = a < 1.15,
      side = small ? 0.5 : 0.702
    const v = small ? 0.415 : 0.5
    let opacity
    sun.intensity = 3
    cool.intensity = 4
    fill.intensity = 0
    platform.visible = false
    if (root.visible) {
      const pull = s(t, 0, 1.08),
        approach = s(t, 1.02, 2.86),
        city = b(t, 0.02, 0.97, 1.22, 2.2)
      const unfold = b(t, 8.04, 9.99, 10.02, 10.94),
        rotate = s(t, 7.24, 10.95)
      const depth0 = Math.max(5.9, 7.2 / a),
        depth1 = small ? Math.max(24, 14 / a) : 25.6
      const headY = mix(1.34, -2.56, pull)
      const far = mix(depth0, depth1, pull)
      const depth = open
        ? mix(far, 0.94, approach)
        : mix(depth0 * 1.14, Math.max(29, 29 / a), unfold)
      const x = open ? mix(side, 0.5, s(t, 1.15, 2.48)) : mix(0.5, side, s(t, 7.45, 8.95))
      camera(
        x,
        open ? mix(small ? 0.426 : 0.48, 0.5, pull) : v,
        depth,
        0,
        open ? mix(headY, 1.65, approach) : mix(1, -2.17, unfold),
      )
      root.rotation.y = open ? -0.34 + pull * 0.92 - 0.58 * approach : -0.53 + 0.69 * rotate
      platform.visible = city > 0
      platform.children.forEach((m, i) => (m.material.opacity = city * (i ? 0.54 : 0.9)))
      fill.intensity = unfold * 2.9
      neck.rotation.y = open ? -0.097 - 0.66 * city + 0.097 * approach : -0.11 + 0.42 * rotate
      neck.rotation.z = open ? 0.071 * (1 - pull) : -0.04 * (1 - unfold)
      neck.rotation.x = open ? 0.053 * (1 - approach) - 0.033 * city : 0
      neck.position.y = 1.65 + unfold * 1.08
      legs.position.y = -unfold * 0.82
      arms.forEach((arm, i) => {
        const dir = i ? 1 : -1
        arm.parent.position.x = dir * (1.465 + unfold * 3.64)
        arm.rotation.x = -0.1 - (i ? 0.19 : 0.42) * city
        arm.rotation.z = dir * (0.063 + 0.094 * city + 0.24 * unfold)
      })
      assembly.position.set(1.459 + unfold * 1.55, 0.123, 0)
      parts.forEach((part, i) => {
        part.position.x = [-0.85, -0.28, 0.02, 0.27, 0.57][i] + (i - 2) * 1.52 * unfold
        part.rotation.x = (i - 2) * unfold * 0.49
      })
      rotor.rotation.x = unfold * 3.31
      left.visible = unfold > 0.02
      left.position.set(-assembly.position.x, 0.123, 0)
      left.children.forEach((part, i) => {
        part.position.copy(parts[i].position)
        part.rotation.copy(parts[i].rotation)
      })
      robot.aura.opacity = 0.75 + 0.23 * s(t, 0, 0.25)
      for (const eye of robot.eyes) eye.scale.y = 1 + 0.12 * city
      uniforms.progress.value = open ? t : 0
      cool.intensity = 5 - 3.8 * city + unfold * 2
      sun.intensity = 4.5 + 4 * city
      opacity = open ? 1 - s(t, 2.58, 2.92) : b(t, 7.46, 7.88, 10.45, 10.84)
      if (live) {
        acted = true
        sun.intensity = 4
        cool.intensity = 1.3
        fill.intensity = 1.55
        if (shot) {
          if (shot[0] === 'arrival') {
            const enter = s(t, 7.23, 8.04)
            cool.intensity += 3.7 * enter
            fill.intensity *= 1 - enter
          }
          const frame = performance.pose(t, shot, w, h)
          canvas.style.opacity = frame.opacity
          renderer.render(scene, frame.camera)
          return
        }
        const clinicCamera = action.pose(t, plate)
        canvas.style.opacity = plate.opacity
        renderer.render(scene, clinicCamera)
        return
      }
    } else if (tray.visible) {
      const p = train ? (t - 12.2) / 1.71 : (t - 23.32) / 0.95
      camera(
        mix(train ? 0.78 : 0.16, train ? 0.35 : 1.03, p),
        v - 0.07 * Math.sin(p * 3.14),
        Math.max(5.2, 6.5 / a) * (train ? 1.29 - 0.46 * p : 1.11 - 0.64 * p),
      )
      tray.rotation.set(train ? 0.26 + p * 1.04 : 0.32 - p * 0.21, -0.48 + p * 0.9, 0.24 - 0.44 * p)
      opacity = train ? b(p, 0, 0.42, 0.58, 1) : b(p, 0, 0.28, 0.6, 1)
    } else if (dial.visible) {
      const p = t - 26.01
      camera(0.5, 0.5, Math.max(3.24, 2.9 / a) + 0.8 * Math.cos(p * 2.9), 0, 0)
      dial.rotation.y = 0.44 * Math.sin(p * Math.PI)
      const hour = 8 + 11 * s(p, 0, 1.89)
      hands.forEach((hand, i) => (hand.rotation.z = -Math.PI * 2 * hour * [1 / 12, 1, 2.5][i]))
      opacity = b(p, 0, 0.68, 1.16, 1.89)
    } else if (ticket.visible) {
      const q = (t - 18.95) / 1.26
      const pos = ticket.geometry.attributes.position
      for (let i = 0; i < pos.count; i++) pos.setZ(i, 0.13 * Math.cos(pos.getX(i) * 2.2 + q * 4))
      pos.needsUpdate = true
      camera(
        0.5 + (small ? 0.04 : 0.18) * Math.sin(Math.PI * q),
        0.74 - 0.72 * q,
        Math.max(3.5, 5 / a) * (1.67 - 1.45 * q),
      )
      ticket.rotation.set(-0.84 + q * 1.39, 0.42 - q * 0.82, 0.21 - q * 0.6)
      opacity = b(q, 0, 0.24, 0.68, 1)
    } else if (globe.visible) {
      const q = (t - 33.19) / 1.86
      camera(0.517, 0.531, 8.6 - 3.62 * q)
      globe.rotation.y = 0.42 - q * 0.94
      for (const [i, r] of routes.entries()) {
        const p = s(q, 0.019 * i, 0.61 + 0.024 * i)
        const to = i % 3 ? p : 1 - p
        r.curve.getPoint(to, r.point.position)
        r.track.geometry.setDrawRange(i % 3 ? 0 : 24 * Math.floor(60 * to), Math.floor(60 * p) * 24)
        r.mat.opacity = 0.73
      }
      opacity = b(q, 0, 0.24, 0.69, 1)
    } else {
      const u = (t - 4.57) / 1.84
      const pos = paper.geometry.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          y = pos.getY(i)
        pos.setZ(i, 0.21 * Math.sin(x * 3 + y * 2 + u * 6.8) + x * y * 0.24)
      }
      paper.geometry.computeVertexNormals()
      pos.needsUpdate = true
      camera(0.84 - 0.65 * u * u, 0.08 + 0.94 * u, 5.5 - 4.2 * u)
      paper.rotation.set(-0.75 + u * 2.4, 0.72 - u * 1.4, -0.46 + u * 1.6)
      opacity = b(u, 0, 0.26, 0.71, 1)
    }
    canvas.style.opacity = opacity
    renderer.render(scene, cam)
  }
}
