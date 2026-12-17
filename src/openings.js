import * as T from 'three'
import { mesh } from './parts.js'

const liner = new T.MeshStandardMaterial({ color: 0x616265, roughness: .63, side: T.DoubleSide })

// All contours run counterclockwise, seen from outside the phone.
// Upper and lower radii differ on parts meeting the straight slider seam.
export function outline(x, y, w, h, upper, lower = upper) {
  const r = x + w / 2, l = x - w / 2, t = y + h / 2, b = y - h / 2
  const path = new T.Path()
  path.moveTo(l + lower, b)
  path.lineTo(r - lower, b)
  path.absarc(r - lower, b + lower, lower, -Math.PI / 2, 0)
  path.lineTo(r, t - upper)
  path.absarc(r - upper, t - upper, upper, 0, Math.PI / 2)
  path.lineTo(l + upper, t)
  path.absarc(l + upper, t - upper, upper, Math.PI / 2, Math.PI)
  path.lineTo(l, b + lower)
  path.absarc(l + lower, b + lower, lower, Math.PI, Math.PI * 1.5)
  return path
}

export function circle(x, y, r) {
  return new T.Path().absarc(x, y, r, 0, Math.PI * 2)
}

// A faceplate with real openings, including metal roll-over on the cut edges.
export function plate(parent, material, outline, holes, back, face, bevel = .035) {
  const shape = new T.Shape()
  shape.curves = outline.curves
  shape.holes = holes
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: face - back - 2 * bevel,
    curveSegments: 24,
    bevelEnabled: bevel > 0, bevelSegments: 4, bevelSize: bevel, bevelThickness: bevel,
  })
  return mesh(parent, geometry, material, 0, 0, back + bevel)
}

// Subtract a convex opening from the curved housing. Split only intersecting
// triangles, carrying their original normals and stripe UVs through each split.
// The remaining edges are lined by the recessed inserts in ports.js.
export function cutOpening(shell, frame, path, depth, wallMaterial=liner) {
  const loop = path.getPoints(4)
  const planes = [v => v[2] + depth]
  for (let i = 1; i < loop.length; i++) {
    const a = loop[i - 1], b = loop[i]
    const dx = b.x - a.x, dy = b.y - a.y
    if (Math.hypot(dx, dy) > 1e-6) planes.push(v => dx * (v[1] - a.y) - dy * (v[0] - a.x))
  }
  const geo = shell.geometry
  const { position, normal, uv } = geo.attributes
  shell.updateWorldMatrix(true, false)
  frame.updateWorldMatrix(true, false)
  const relative = frame.matrixWorld.clone().invert().multiply(shell.matrixWorld)
  const vertices = Array.from({ length: position.count }, (_, i) => {
    const pos = new T.Vector3().fromBufferAttribute(position, i)
    return [
      ...pos.clone().applyMatrix4(relative).toArray(), ...pos.toArray(),
      normal.getX(i), normal.getY(i), normal.getZ(i), uv.getX(i), uv.getY(i),
    ]
  })
  const indices = [], walls = []
  const keep = poly => {
    for (let i = 2; i < poly.length; i++) indices.push(poly[0], poly[i - 1], poly[i])
  }
  const ids = geo.index.array
  for (let i = 0; i < ids.length; i += 3) {
    let poly = [ids[i], ids[i + 1], ids[i + 2]]
    if (planes.some(distance => poly.every(id => distance(vertices[id]) < 0))) {
      keep(poly)
      continue
    }
    for (const distance of planes) {
      const inside = [], outside = []
      for (let k = 0; k < poly.length; k++) {
        const id = poly[k], a = vertices[id], b = vertices[poly[(k + 1) % poly.length]]
        const da = distance(a), db = distance(b)
        if (da >= 0) inside.push(id)
        if (da <= 0) outside.push(id)
        if (da * db < 0) {
          const t = da / (da - db)
          const index = vertices.push(a.map((v, j) => v + t * (b[j] - v))) - 1
          inside.push(index)
          outside.push(index)
        }
      }
      keep(outside)
      poly = inside
      if (poly.length < 3) break
    }
    // Edges shared with a cutting plane trace the exact intersection of
    // the curved cover and the opening. Continue each one into the housing.
    if (poly.length < 3) continue
    for (let j = 0; j < poly.length; j++) {
      const a = vertices[poly[j]], b = vertices[poly[(j + 1) % poly.length]]
      if (!planes.some((d, k) => k && Math.abs(d(a)) < 1e-7 && Math.abs(d(b)) < 1e-7)) continue
      const u = [a[0], a[1], -depth], v = [b[0], b[1], -depth]
      walls.push(...a.slice(0, 3), ...b.slice(0, 3), ...u, ...u, ...b.slice(0, 3), ...v)
    }
  }
  if(wallMaterial){
    const lining = new T.BufferGeometry()
    lining.setAttribute('position', new T.Float32BufferAttribute(walls, 3))
    lining.computeVertexNormals()
    mesh(frame, lining, wallMaterial, 0, 0, 0)
  }
  const result = new T.BufferGeometry()
  for (const [name, offset, size] of [['position', 3, 3], ['normal', 6, 3], ['uv', 9, 2]]) {
    result.setAttribute(name, new T.Float32BufferAttribute(vertices.flatMap(v => v.slice(offset, offset + size)), size))
  }
  result.setIndex(indices)
  shell.geometry = result
  geo.dispose()
}
