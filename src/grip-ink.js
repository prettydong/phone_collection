import * as T from 'three'
import { mesh, finish } from './parts.js'

// On the 5300 the symbols are pad-printed directly on the rolled grip.
// The ink stays on the shell while the nearby raised button is pressed.
export function gripInk(frame,body,map,w,h,turn=0){
  const g=new T.PlaneGeometry(w,h,turn?2:14,turn?14:2)
  g.rotateZ(turn)
  frame.updateWorldMatrix(true,false)
  body.updateWorldMatrix(true,false)
  const p=g.attributes.position
  const ray=new T.Raycaster()
  ray.ray.direction.set(0,0,-1).transformDirection(frame.matrixWorld)
  for(let i=0;i<p.count;i++){
    ray.ray.origin.set(p.getX(i),p.getY(i),5).applyMatrix4(frame.matrixWorld)
    const hit=ray.intersectObject(body,false)[0]
    if(!hit)throw Error('Missing support for 5300 side ink')
    p.setZ(i,5-hit.distance+.012)
  }
  g.computeVertexNormals()
  const ink=finish(0xfaf9f1,.454,.042,{map,transparent:true,depthWrite:false})
  const stamp=mesh(frame,g,ink,0,0,0)
  stamp.name='5300 moulding print'
  return stamp
}
