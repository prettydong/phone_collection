// Run from the project Vite page:
// playwright-cli run-code --filename=tools/check-19b.js
// Local checks for moving parts only. Static press fits are not tested.
async page => page.evaluate(async () => {
  const source = await (await fetch('/src/studio.js')).text()
  const T = await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const { collection } = await import('/src/collection.js')
  const { makeLCD } = await import('/src/lcd.js')
  const { disposePhone } = await import('/src/dispose.js')
  const steps = 180
  const point = new T.Vector3()
  function insideFrame(node, frame) {
    return frame.matrixWorld.clone().invert().multiply(node.matrixWorld)
  }
  function vertices(node, frame, apply) {
    const transform = insideFrame(node, frame)
    const p = node.geometry.attributes.position
    for (let i = 0; i < p.count; i++) apply(point.fromBufferAttribute(p, i).applyMatrix4(transform))
  }
  function box(node, frame) {
    const result = new T.Box3()
    vertices(node, frame, p => result.expandByPoint(p))
    return result
  }
  // Triangular facets, including the chord between neighbouring vertices,
  // bound the usable radius of the central hole in each annular part.
  function boreRadius(mesh) {
    const { index, attributes: { position } } = mesh.geometry
    const n = index?.count ?? position.count
    let r = Infinity
    const a = new T.Vector2(), b = new T.Vector2()
    for (let i = 0; i < n; i += 3) {
      for (let j = 0; j < 3; j++) {
        const u = i + j, v = i + (j + 1) % 3
        a.fromBufferAttribute(position, index ? index.getX(u) : u)
        b.fromBufferAttribute(position, index ? index.getX(v) : v).sub(a)
        const t = T.MathUtils.clamp(-a.dot(b) / (b.lengthSq() || 1), 0, 1)
        r = Math.min(r, a.addScaledVector(b, t).length())
      }
    }
    return r
  }
  function check(name, values) {
    for (const [k, v] of Object.entries(values)) {
      if (!Number.isFinite(v) || v <= 0) throw Error(name + ' ' + k + ' = ' + v)
      values[k] = Number(v.toFixed(5))
    }
    return { poses: steps + 1, ...values }
  }
  // Equal steps of displacement under the exponential dampers used by
  // the viewer. The last frame reaches the exact detent.
  function dt(i, damping) {
    return i === steps ? 1 : Math.log((steps - i + 1) / (steps - i)) / damping
  }
  function n95(phone, get) {
    const cam = get('Carl Zeiss Tessar · manual lens cover')
    const lower = get('N95 lower shutter blade'), upper = get('N95 upper shutter blade')
    const mask = get('N95 shutter mask'), track = get('N95 shutter track')
    const dial = get('N95 shutter slider'), ring = get('N95 outer camera ring')
    const aperture = new T.Box2().setFromPoints(mask.geometry.parameters.shapes.holes[0].getPoints(24))
    const radius = boreRadius(ring)
    const maskZ = box(mask, cam).min.z, trackZ = box(track, cam).max.z
    const gaps = { bladeSeparation: Infinity, underMask: Infinity, insideRing: Infinity, aboveTrack: Infinity }
    phone.action('shutter')
    for (let i = 0; i <= steps; i++) {
      if (i) phone.tick(dt(i, 14.3))
      phone.root.updateMatrixWorld(true)
      const a = box(lower, cam), b = box(upper, cam)
      gaps.bladeSeparation = Math.min(gaps.bladeSeparation, b.min.z - a.max.z)
      gaps.underMask = Math.min(gaps.underMask, maskZ - b.max.z)
      gaps.aboveTrack = Math.min(gaps.aboveTrack, box(dial, cam).min.z - trackZ)
      for (const part of [lower, upper]) vertices(part, cam, p => {
        gaps.insideRing = Math.min(gaps.insideRing, radius - Math.hypot(p.x, p.y))
      })
      if (!i) gaps.closedOverlapY = a.max.y - b.min.y
      if (i === steps) gaps.openWindowY = Math.min(aperture.min.y - a.max.y, b.min.y - aperture.max.y)
    }
    return check('N95', gaps)
  }
  // Recover the cut-opening polygon from the physical liner. It is
  // convex, so every point below the exterior plane must lie inside it.
  function polygon(liner, frame) {
    const xy = []
    vertices(liner, frame, p => xy.push(new T.Vector2(p.x, p.y)))
    xy.sort((a, b) => a.x - b.x || a.y - b.y)
    function chain(data) {
      const pts = []
      for (const p of data) {
        while (pts.length > 1) {
          const a = pts.at(-2), b = pts.at(-1)
          if ((b.x-a.x)*(p.y-a.y) - (b.y-a.y)*(p.x-a.x) > 1e-8) break
          pts.pop()
        }
        pts.push(p)
      }
      pts.pop()
      return pts
    }
    const hull = chain(xy).concat(chain(xy.reverse()))
    if (hull.length < 3) throw Error('Missing KG90 aperture')
    return hull.map((a, i) => {
      const d = hull[(i+1)%hull.length].clone().sub(a).normalize()
      return (x,y) => d.x*(y-a.y) - d.y*(x-a.x)
    })
  }
  function kg90(phone, get) {
    const flap = get('KG90 port flap'), port = flap.parent
    const supports = [-1,1].map(s => box(get('KG90 pin support '+s), port))
    const planes = polygon(get('KG90 port lining'), port)
    const depth = box(get('KG90 lower housing'), port).max.z
    const sleeve = get('KG90 cover sleeve'), pin = get('KG90 cover pin')
    const gaps = { atOpening: Infinity, pinRadial: Infinity, sleeveAxial: Infinity }
    const bore = boreRadius(sleeve)
    const tri = new T.Triangle(), temp = new T.Vector3()
    const pieces = []
    flap.traverse(node => {
      if (node.isMesh && !node.material.transparent) pieces.push(node)
    })
    function sample(p) {
      for (const d of planes) gaps.atOpening = Math.min(gaps.atOpening, d(p.x,p.y))
    }
    for (let i = 0; i <= steps; i++) {
      if (i) phone.focus('top', dt(i, 13))
      phone.root.updateMatrixWorld(true)
      vertices(pin, sleeve, p => {
        gaps.pinRadial = Math.min(gaps.pinRadial, bore - Math.hypot(p.x, p.y))
      })
      const ring = box(sleeve, port)
      gaps.sleeveAxial = Math.min(gaps.sleeveAxial, ring.min.y - supports[0].max.y, supports[1].min.y - ring.max.y)
      for (const part of pieces) {
        const points = []
        vertices(part, port, p => {
          points.push(p.clone())
          if (p.z <= depth) sample(p)
        })
        const index = part.geometry.index, n = index?.count ?? points.length
        for (let k = 0; k < n; k += 3) {
          const edge = j => points[index ? index.getX(k+j) : k+j]
          tri.set(edge(0),edge(1),edge(2))
          // The support's enclosing box is conservative; an overlapping
          // triangle warrants a closer inspection of the rounded post.
          for (const support of supports) {
            if (support.intersectsTriangle(tri)) throw Error('KG90 flap touches support at step ' + i + ' / ' + part.name)
          }
          // Include intersections along triangle edges, not only vertices.
          for (let j = 0; j < 3; j++) {
            const a = edge(j), b = edge((j+1)%3)
            if ((a.z-depth)*(b.z-depth) < 0) sample(temp.lerpVectors(a,b,(depth-a.z)/(b.z-a.z)))
          }
        }
      }
    }
    if (Math.abs(flap.rotation.y - .71*Math.PI) > 1e-5) throw Error('KG90 incomplete travel')
    return {...check('KG90', gaps), supportIntersections:0}
  }
  const out = {}
  for (const [id, test] of Object.entries({n95,kg90})) {
    const s = collection.find(phone => phone.id === id)
    const lcd = makeLCD(s), phone = s.createPhone(lcd.map)
    try {
      phone.paint(s.finishes[0])
      phone.slide(0)
      phone.root.updateMatrixWorld(true)
      const get = name => {
        const n = phone.root.getObjectByName(name)
        if (!n) throw Error('Missing ' + name)
        return n
      }
      out[id] = test(phone, get)
    } finally { disposePhone(phone,lcd) }
  }
  return out
})
