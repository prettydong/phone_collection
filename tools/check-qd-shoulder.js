// On the gallery's Vite page run playwright-cli run-code --filename=tools/check-qd-shoulder.js
// All readings are in the closed QD's own coordinate system, in mm.
// A positive seating depth means the fixed pieces meet. Moving keycaps
// instead require positive clearance after their full downward stroke.
async page => page.evaluate(async () => {
  const {collection} = await import('/src/collection.js')
  const {assembled, partExtent} = await import('/tools/size-readings.js')
  const {profiles} = await import('/tools/w550i-fit.js')
  const url = performance.getEntriesByType('resource').map(e => e.name)
    .find(u => /\/three(?:\.module)?\.js(?:\?|$)/.test(u))
  const {Vector3, Raycaster, MathUtils} = await import(url)
  const sample = assembled(collection.find(s => s.id === 'ngage'))
  const {root, buttons} = sample.phone
  const check = (ok, message) => { if (!ok) throw Error('QD ' + message) }
  const mm = value => +value.toFixed(5)
  const ray = new Raycaster()
  const front = new Vector3(0,0,1), right = new Vector3(1,0,0)
  const point = new Vector3()
  function hit(origin, direction, targets) {
    ray.set(origin, direction)
    return ray.intersectObjects(targets, false)[0]?.object
  }

  // Use referenced vertices only. The cut openings retain unused vertices.
  function vertices(part) {
    const {index, attributes:{position}} = part.geometry
    const ids = index ? new Set(index.array) : Array.from({length:position.count}, (_,i) => i)
    return Array.from(ids, i => new Vector3().fromBufferAttribute(position, i).applyMatrix4(part.matrixWorld))
  }

  // Compare the outer edges on each cut, retaining the narrowest margin
  // on either side. This is silhouette containment, not a 3-D distance.
  function outlineMargins(layers, axis, slices) {
    const across = axis === 'x' ? 'y' : 'x'
    let outer
    const margins = []
    for (const layer of layers) {
      const inner = profiles(layer, root, slices, axis).map(lines => {
        if (!lines.length) return null
        const coordinates = lines.flat().map(v => v[across])
        return [Math.min(...coordinates), Math.max(...coordinates)]
      })
      if (outer) {
        let low = Infinity, high = Infinity
        inner.forEach((edge, i) => {
          if (!edge) return
          check(outer[i], 'outside casing at ' + axis + '=' + slices[i])
          low = Math.min(low, edge[0]-outer[i][0])
          high = Math.min(high, outer[i][1]-edge[1])
        })
        check(Number.isFinite(low) && Math.min(low,high) >= 0,
          'outline overlap on ' + axis + ' cuts: ' + [low,high])
        margins.push([mm(low), mm(high)])
      }
      outer = inner
    }
    return margins
  }

  // Shoot through the part's underside towards the support, then approach
  // the support from outside. Sample only the actual footprint, not corners
  // of its bounding rectangle or the LCD aperture.
  function seatDepth(part, support, axis, u, v, nx, ny) {
    const dir = axis === 'x' ? right : front
    const back = dir.clone().negate(), box = partExtent(part)
    let count = 0, minimum = Infinity
    for (let i=0; i<nx; i++) for (let j=0; j<ny; j++) {
      // Test near both rounded edges while avoiding tangent rays.
      point[u] = MathUtils.lerp(box.min[u]+.016, box.max[u]-.016, i/(nx-1))
      point[v] = MathUtils.lerp(box.min[v]+.018, box.max[v]-.018, j/(ny-1))
      point[axis] = box.min[axis]-1
      ray.set(point, dir)
      const foot = ray.intersectObject(part, false)[0]
      if (!foot) continue
      point[axis] = box.max[axis]+1
      ray.set(point, back)
      const base = ray.intersectObject(support, false)[0]
      check(base, 'no support at ' + point.toArray().map(mm))
      const overlap = base.point[axis] - foot.point[axis]
      check(overlap >= 0, 'unsupported edge at ' + point.toArray().map(mm))
      minimum = Math.min(minimum, overlap)
      count++
    }
    check(count, 'empty mounting surface')
    return {count, minEmbed:mm(minimum)}
  }

  // Convex hulls give a conservative plan-view separation even where the
  // battery cover and speaker lip curl over the rounded shoulder.
  function hull(part) {
    const unique = new Map(vertices(part).map(p => [p.x+','+p.y, p]))
    const pts = [...unique.values()].sort((a,b) => a.x-b.x || a.y-b.y)
    function chain(points) {
      const edges = []
      for (const p of points) {
        while (edges.length >= 2) {
          const a = edges.at(-2), b = edges.at(-1)
          if ((b.x-a.x)*(p.y-a.y) > (b.y-a.y)*(p.x-a.x)) break
          edges.pop()
        }
        edges.push(p)
      }
      edges.pop()
      return edges
    }
    return chain(pts).concat(chain(pts.reverse()))
  }
  function projectionGap(a, b) {
    let best = -Infinity
    for (const loop of [a,b]) for (let i=0; i<loop.length; i++) {
      const p = loop[i], q = loop[(i+1)%loop.length]
      const length = Math.hypot(q.x-p.x, q.y-p.y)
      const dot = v => ((q.x-p.x)*v.y - (q.y-p.y)*v.x)/length
      const x = a.map(dot), y = b.map(dot)
      best = Math.max(best, Math.min(...x)-Math.max(...y), Math.min(...y)-Math.max(...x))
    }
    check(best>0, 'speaker and cover projections no longer separated')
    return mm(best)
  }

  try {
    const solids = []
    root.traverseVisible(m => {
      if (m.isMesh && m.material.visible && !m.material.transparent &&
          m.geometry.type !== 'PlaneGeometry') solids.push(m)
    })
    const shells = root.children.filter(m => m.isMesh && partExtent(m).max.x > 47)
      .sort((a,b) => partExtent(a).min.z - partExtent(b).min.z)
    const [rear, bumper, cover] = shells
    const bed = solids.find(m => m.geometry.type === 'ExtrudeGeometry' &&
      partExtent(m).max.x > 45 && partExtent(m).min.x < -45)
    const power = root.children.find(n => n.userData.action === 'exit' && n.position.x > 50)
    check(shells.length === 3 && bed && power, 'missing shell, keypad bed or side switch')
    const foot = power.children.filter(n => n.isMesh).sort((a,b) => partExtent(a).min.x-partExtent(b).min.x)[0]
    const bedMount = seatDepth(bed, cover, 'z', 'x', 'y', 142, 65)
    const powerMount = seatDepth(foot, bumper, 'x', 'y', 'z', 41, 16)

    const caps = [], keyClearance = {}
    const down = front.clone().negate()
    for (const [id, {key, depth}] of buttons) {
      const cap = key.children.find(m => m.isMesh && m.geometry.type === 'BufferGeometry')
      if (!cap || partExtent(cap).min.x <= 0) continue
      caps.push(cap)
      const bottom = partExtent(cap).min.z
      let count = 0, minimum = Infinity
      for (const v of vertices(cap)) {
        if (v.z > bottom + .0001) continue
        ray.set(v, down)
        const base = ray.intersectObject(bed, false)[0]
        check(base && base.distance > depth, id + ' unsupported or blocked at ' + v.toArray().map(mm))
        minimum = Math.min(minimum, base.distance-depth)
        count++
      }
      check(count, 'empty key foot ' + id)
      keyClearance[id] = {count, fullPress:mm(minimum)}
    }
    check(caps.length === 16 && [...'123456789*0#'].every(s => keyClearance['key:'+s]),
      'incomplete numeric wing')
    const xs = Array.from({length:701}, (_,i) => -59.057+i*.169)
    const ys = Array.from({length:390}, (_,i) => -30.791+i*.158)
    const layers = [[bumper],[cover],[bed],caps]
    const vertical = outlineMargins(layers,'x',xs)
    const horizontal = outlineMargins(layers,'y',ys)
    const rearMargins = outlineMargins([[bumper],[rear]],'x',xs)[0]

    const bores = root.getObjectsByProperty('name','QD receiver bore')
    const cloths = root.getObjectsByProperty('name','QD speaker cloth')
    check(bores.length === 3 && cloths.length === 3, 'incorrect number of apertures')
    const earpiece = bores.map(bore => {
      if (!bore.geometry.boundingBox) bore.geometry.computeBoundingBox()
      const {min,max} = bore.geometry.boundingBox
      const half = (max.y-min.y)*.5
      let count = 0
      for (const y of [-.7,-.35,0,.35,.7]) for (const x of [-.19,0,.19]) {
        const v = bore.localToWorld(new Vector3(x,y*half,4))
        check(hit(v,down,solids) === bore, 'earpiece occlusion')
        count++
      }
      return count
    })
    const seat = hull(root.getObjectByName('QD cover seat'))
    const lid = hull(root.getObjectByName('QD wraparound cover'))
    const speakers = cloths.map(cloth => {
      const lip = hull(cloth.parent.getObjectByName('QD speaker cloth lip'))
      let count = 0
      for (let i=-12; i<=12; i++) for (let j=-4; j<=4; j++) {
        const x = i*1.45/12, y = j*.477/4
        if (Math.hypot(Math.max(0,Math.abs(x)-1.04),y) > .501) continue
        const v = cloth.localToWorld(new Vector3(x,y,6))
        check(hit(v,front,solids) === cloth, 'rear sound outlet occlusion')
        count++
      }
      return {count, minSeatXY:projectionGap(lip,seat), minLidXY:projectionGap(lip,lid)}
    })
    const outline = {
      horizontalCuts:ys.length, verticalCuts:xs.length,
      frontInsideBumper:{leftRight:horizontal[0], bottomTop:vertical[0]},
      rearInsideBumper:{bottomTop:rearMargins},
      bedInsideCover:{leftRight:horizontal[1], bottomTop:vertical[1]},
      numberKeysInsideBed:{right:horizontal[2][1], bottomTop:vertical[2]},
    }
    return {bedMount, powerMount, outline, keyClearance, earpiece, speakers}
  } finally {
    sample.dispose()
  }
})
