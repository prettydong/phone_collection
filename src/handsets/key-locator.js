import * as T from 'three'

// Tactile mark on the 5 key. Work in the moving cap's own coordinates:
// on the 7610 the two ends of the same key differ in tilt and height.
export function locator(cap, material, x, y, radius, rise) {
  const profile = [[0,-.24],[.87,-.24],[1,-.06],[.96,.28],
    [.82,.58],[.58,.83],[.28,.97],[0,1]]
  const geometry = new T.LatheGeometry(
    profile.map(([r,z]) => new T.Vector2(r*radius,z*rise)), 24,
  ).rotateX(Math.PI/2)
  const p = geometry.attributes.position
  cap.updateWorldMatrix(true,false)
  const ray = new T.Raycaster()
  const down = new T.Vector3(0,0,-1).transformDirection(cap.matrixWorld)
  const origin = new T.Vector3(), inverse = cap.matrixWorld.clone().invert()
  for (let i=0; i<p.count; i++) {
    origin.set(x+p.getX(i),y+p.getY(i),16).applyMatrix4(cap.matrixWorld)
    ray.set(origin,down)
    const hit = ray.intersectObject(cap,false)[0]
    if (!hit) throw Error('Tactile mark outside the 5 key')
    p.setZ(i,p.getZ(i)+hit.point.applyMatrix4(inverse).z)
  }
  geometry.computeVertexNormals()
  const dot = new T.Mesh(geometry,material)
  dot.position.set(x,y,0)
  dot.name = '5 key locator'
  cap.add(dot)
}
