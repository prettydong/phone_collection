// In the development site, run await import('/tools/check-ad50.js').then(m=>m.checkAD50()).
// All distances are in mm. The fixture is independent of the visible scene.
import { Matrix4, Raycaster, Vector3 } from 'three'
import { handset } from '../src/handsets/5300.js'
import { makeLCD } from '../src/lcd.js'
import { disposePhone } from '../src/dispose.js'

const rounded=value=>Number(value.toFixed(7))
const tolerance=1e-6

// A mesh's extrema on the radial normal and the socket axis describe
// separating planes for every triangle, including the plug end caps.
function span(mesh,inverse,axis) {
  const matrix=new Matrix4().multiplyMatrices(inverse,mesh.matrixWorld)
  const p=mesh.geometry.attributes.position,v=new Vector3()
  let near=Infinity,far=-Infinity,lo=Infinity,hi=-Infinity
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(matrix)
    const r=v.dot(axis)
    near=Math.min(near,r)
    far=Math.max(far,r)
    lo=Math.min(lo,v.z)
    hi=Math.max(hi,v.z)
  }
  return {near,far,lo,hi}
}

// The nearest point of the leaf can lie in the middle of a triangle
// edge. Intersect those edges with the axial plane through the finger.
function contactPoint(mesh,inverse,axis) {
  const matrix=new Matrix4().multiplyMatrices(inverse,mesh.matrixWorld)
  const p=mesh.geometry.attributes.position,ids=mesh.geometry.index.array
  const vertices=Array.from({length:p.count},(_,i)=>
    new Vector3().fromBufferAttribute(p,i).applyMatrix4(matrix))
  const tangent=new Vector3(-axis.y,axis.x,0)
  let best=null
  for(let i=0;i<ids.length;i++){
    const a=vertices[ids[i]],b=vertices[ids[i%3===2?i-2:i+1]]
    const da=tangent.dot(a),db=tangent.dot(b)
    if(da*db>0||Math.abs(da-db)<1e-12)continue
    const point=a.clone().lerp(b,da/(da-db))
    if(!best||axis.dot(point)<axis.dot(best))best=point
  }
  if(!best)throw Error('No radial section through '+mesh.name)
  return best
}

function measure(phone) {
  const adapter=phone.adapter, jack=adapter.parent
  const socket=jack.getObjectByName('Headset retaining lip').parent
  const shaft=adapter.getObjectByName('AD-50 shaft')
  const rings=adapter.getObjectsByProperty('name','AD-50 insulator')
  phone.slide(0)
  adapter.visible=true
  adapter.userData.seat(0)
  phone.root.updateMatrixWorld(true)
  const inverse=socket.matrixWorld.clone().invert()
  const samples=1901,step=19/(samples-1)
  const contacts=['sleeve','ring','tip'].map(name=>{
    const leaf=socket.getObjectByName('5300 '+name+' spring')
    const axis=new Vector3(1,0,0).transformDirection(leaf.parent.matrixWorld).transformDirection(inverse)
    axis.setZ(0).normalize()
    const point=contactPoint(leaf,inverse,axis)
    const ray=new Raycaster(new Vector3(3*axis.x,3*axis.y,point.z).applyMatrix4(socket.matrixWorld),
      axis.clone().negate().transformDirection(socket.matrixWorld))
    const hit=ray.intersectObject(shaft,false)[0]
    if(!hit)throw Error('Contact missed shaft at '+name)
    const gap=point.distanceTo(hit.point.applyMatrix4(inverse))
    const metal=span(shaft,inverse,axis)
    const separators=rings.map(o=>span(o,inverse,axis)).sort((a,b)=>b.hi-a.hi)
    const region={sleeve:[separators[0].hi,metal.hi],ring:[separators[1].hi,separators[0].lo],
      tip:[metal.lo,separators[1].lo]}[name]
    const margin=Math.min(point.z-region[0],region[1]-point.z)
    if(gap>tolerance||margin<=0)throw Error('Not seated on '+name)
    return {name,leaf,axis,gap,margin,z:point.z,metal,separators,previous:span(leaf,inverse,axis),
      shaftGap:Infinity,ringGap:Infinity}
  })

  // Sweep each interval conservatively. The shaft translates in Z and
  // each finger translates on one fixed axis. At 0.01 mm each interval
  // spans at most one ramp of the smoothstep motion, so the endpoint
  // extrema enclose the intermediate triangle positions.
  for(let i=1;i<samples;i++){
    const distance=i*step
    adapter.userData.seat(distance)
    jack.updateWorldMatrix(true,true)
    for(const state of contacts){
      const now=span(state.leaf,inverse,state.axis), prev=state.previous
      const gap=part=>Math.max(Math.min(now.near,prev.near)-part.far,
        Math.min(now.lo,prev.lo)-part.hi-distance,part.lo+distance-step-Math.max(now.hi,prev.hi))
      state.shaftGap=Math.min(state.shaftGap,gap(state.metal))
      state.ringGap=Math.min(state.ringGap,...state.separators.map(gap))
      if(state.shaftGap < -tolerance || state.ringGap<=0)throw Error(state.name+' interference at '+distance)
      state.previous=now
    }
  }
  return {samples,step,tolerance,contacts:contacts.map(({name,z,gap,margin,shaftGap,ringGap})=>
    ({name,z:rounded(z),seatedRayGap:rounded(gap),bandEndClearance:rounded(margin),
      shaftLowerBound:rounded(shaftGap),insulatorLowerBound:rounded(ringGap)}))}
}

export function checkAD50(){
  const lcd=makeLCD(handset),phone=handset.createPhone(lcd.map)
  try{return measure(phone)}
  finally{disposePhone(phone,lcd)}
}
