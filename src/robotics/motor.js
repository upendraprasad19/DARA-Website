import * as T from 'three'
export function actuator(compact = false) {
  const assembly = new T.Group()
  const steel = new T.MeshStandardMaterial({ color: 0xa9b4bc, metalness: 0.93, roughness: 0.26 })
  const graphite = new T.MeshStandardMaterial({ color: 0x22252c, metalness: 0.6, roughness: 0.39 })
  const copper = new T.MeshStandardMaterial({ color: 0xbd885f, metalness: 0.91, roughness: 0.36 })
  const aqua = new T.MeshBasicMaterial({ color: 0x75f6fa })
  const group = () => {
    let g = new T.Group()
    assembly.add(g)
    return g
  }
  function ring(g, r, bore, width, mat, x = 0) {
    if (compact && r < 0.1) {
      const geo = new T.CylinderGeometry(r, r, width, 8)
      geo.rotateZ(Math.PI / 2)
      const m = new T.Mesh(geo, mat)
      g.add(m)
      m.position.x = x
      return m
    }
    const shape = new T.Shape()
    shape.absarc(0, 0, r, 0, Math.PI * 2, false)
    if (bore) {
      let hole = new T.Path()
      hole.absarc(0, 0, bore, 0, Math.PI * 2, true)
      shape.holes.push(hole)
    }
    let geo = new T.ExtrudeGeometry(shape, {
      depth: width,
      bevelSize: 0.012,
      bevelThickness: 0.01,
      bevelSegments: compact ? 1 : 3,
      curveSegments: compact ? 16 : 48,
    })
    geo.translate(0, 0, -width / 2)
    geo.rotateY(Math.PI / 2)
    let mesh = new T.Mesh(geo, mat)
    g.add(mesh)
    mesh.position.x = x
    return mesh
  }
  function array(g, count, r, template) {
    for (let i = 0; i < count; i++) {
      const ang = (i * Math.PI * 2) / count,
        m = i ? template.clone() : template
      m.rotation.x = ang
      m.position.y = r * Math.cos(ang)
      m.position.z = r * Math.sin(ang)
      if (i) g.add(m)
    }
  }
  const shell = group()
  ring(shell, 1.05, 0.3, 0.52, graphite)
  ring(shell, 0.99, 0.32, 0.05, steel, 0.28)
  ring(shell, 1.06, 1.02, 0.04, aqua, -0.13)
  array(shell, 10, 0.87, ring(shell, 0.059, 0, 0.06, graphite, 0.32))
  const stator = group()
  ring(stator, 0.96, 0.83, 0.33, steel)
  array(stator, 24, 0.691, ring(stator, 0.084, 0, 0.36, copper))
  ring(stator, 0.59, 0.53, 0.36, graphite)
  const rotor = group()
  ring(rotor, 0.51, 0.16, 0.7, steel)
  ring(rotor, 0.515, 0.49, 0.48, graphite)
  ring(rotor, 0.2, 0, 0.91, copper)
  const bearing = group()
  ring(bearing, 0.94, 0.84, 0.15, steel)
  ring(bearing, 0.61, 0.51, 0.15, steel)
  const ball = new T.Mesh(new T.SphereGeometry(0.112, compact ? 8 : 20, compact ? 6 : 12), steel)
  bearing.add(ball)
  array(bearing, 16, 0.723, ball)
  const cover = group()
  ring(cover, 1.03, 0.31, 0.2, graphite)
  ring(cover, 0.95, 0.4, 0.041, copper, 0.115)
  ring(cover, 0.84, 0, 0.14, steel, 0.165)
  ring(cover, 0.77, 0, 0.09, graphite, 0.25)
  ring(cover, 0.66, 0.645, 0.02, aqua, 0.3)
  return { assembly, rotor, parts: assembly.children }
}
