import * as T from 'three'

// The sampled underside is compared with fixed solids, including the
// adjacent keys at rest. This is an axial test, not a mesh-wide bound.
export function keyClearance(phone, command, steps = 46) {
  const { key, depth = .135 } = phone.buttons.get(command)
  const solid = n => n.isMesh && n.material.visible && n.material.colorWrite && !n.material.transparent
  const round = n => Number(n.toFixed(5))
  const ray = new T.Raycaster()
  const up = new T.Vector3(0, 0, 1), down = new T.Vector3(0, 0, -1)

  const plunger = [], support = []
  const bounds = new T.Box3().setFromObject(key, true)
  const search = bounds.clone()
  search.min.z -= depth + 1
  key.traverseVisible(mesh => {
    if (solid(mesh)) plunger.push(mesh)
  })
  phone.root.traverseVisible(mesh => {
    if (!solid(mesh) || plunger.includes(mesh)) return
    if (search.intersectsBox(new T.Box3().setFromObject(mesh, true))) support.push(mesh)
  })

  // These keys move linearly along root -Z. At a given XY the lowest
  // moving face and the highest fixed face approach by exactly depth.
  const point = new T.Vector3()
  let tested = 0, overlap = 0, minRest = Infinity
  for (let j = 0; j <= steps; j++) for (let i = 0; i <= steps; i++) {
    point.x = T.MathUtils.lerp(bounds.min.x, bounds.max.x, i/steps)
    point.y = T.MathUtils.lerp(bounds.min.y, bounds.max.y, j/steps)
    point.z = search.min.z
    ray.set(point, up)
    const moving = ray.intersectObjects(plunger, false)[0]
    if (!moving) continue
    point.z = bounds.max.z + 1
    ray.set(point, down)
    const fixed = ray.intersectObjects(support, false)[0]
    if (!fixed) continue
    const gap = moving.point.z - fixed.point.z
    tested++
    minRest = Math.min(minRest, gap)
    if (gap <= depth) overlap++
  }
  if (!tested || overlap) throw Error(command + ' ' + overlap + '/' + tested + ' intersections')
  return { depth, tested, overlap, minRest: round(minRest), minPressed: round(minRest - depth) }
}
