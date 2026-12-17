import * as T from 'three'
import { inspectTop5300 } from './check-5300-top.js'
import { locator5700 } from './check-5700-locator.js'
import { profilePort } from './check-port-sweep.js'
import { carriage5300 } from './check-5300-carriage.js'
// Model units. A positive separation along a fixed axis is a conservative
// lower bound even where the two footprints only partly overlap.
const asMM=n=>Number(n.toFixed(4))
const size=o=>new T.Box3().setFromObject(o,true)
function clearance(f) {
  let min=Infinity
  for(let i=0;i<=36;i++)min=Math.min(min,f(i/36))
  return asMM(min)
}
// The display hub and leaf rotate on the same Z axis. Measure the
// distance to each projected triangle edge, including chord midpoints.
function innerRadius(obj){
  const g=obj.geometry, p=g.attributes.position
  const point=new T.Vector3()
  const inverse=obj.parent.matrixWorld.clone().invert().multiply(obj.matrixWorld)
  const vertices=Array.from({length:p.count},(_,i)=>{
    point.fromBufferAttribute(p,i).applyMatrix4(inverse)
    return [point.x,point.y]
  })
  const ids=g.index.array
  let rr=Infinity
  for(let j=0;j<ids.length;j++){
    const [ax,ay]=vertices[ids[j]], [bx,by]=vertices[ids[j%3===2?j-2:j+1]]
    const x=bx-ax,y=by-ay
    const t=T.MathUtils.clamp(-(ax*x+ay*y)/(x*x+y*y||1),0,1)
    rr=Math.min(rr,(ax+x*t)**2+(ay+y*t)**2)
  }
  return Math.sqrt(rr)
}

// Slice the vertical walls of the gear blank at the full tooth width.
// Exclude the smaller bevel rings. Sort by angle to recover the perimeter.
function contour(node) {
  const p=node.children[0].geometry.attributes.position
  // The flat side wall belongs to the first full-width extrusion ring.
  const wallZ=0
  const ring=new Map()
  for(let i=0;i<p.count;i++)if(Math.abs(p.getZ(i)-wallZ)<1e-6) {
    const x=p.getX(i), y=p.getY(i)
    ring.set(Math.atan2(y,x),{x,y})
  }
  return [...ring.keys()].sort((a,b)=>a-b).map(k=>ring.get(k))
}
function move(ring,gear) {
  const c=Math.cos(gear.rotation.z),s=Math.sin(gear.rotation.z)
  return ring.map(({x,y})=>new T.Vector2(gear.position.x+c*x-s*y,gear.position.y+s*x+c*y))
}
function intersect(a,b) {
  const cross=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x)
  for(let i=0;i<a.length;i++) {
    const u=a[i],v=a[(i+1)%a.length]
    for(let j=0;j<b.length;j++) {
      const x=b[j],y=b[(j+1)%b.length]
      if(cross(u,v,x)*cross(u,v,y)<0&&cross(x,y,u)*cross(x,y,v)<0)return true
    }
  }
  return false
}

// The 5300 has a recessed locator in the lower edge of the fifth cap.
// A folded corner can have a correct Z bound but still turn back on
// itself in plan. Check the forward steps along each lower edge
// from the projected loft, without hard-coding the number of vertices.
function notch(cap){
  const p=cap.geometry.attributes.position
  const rows=new Map()
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i)
    if(!rows.has(z))rows.set(z,[])
    rows.get(z).push([p.getX(i),p.getY(i)])
  }
  let min=Infinity
  for(const ring of rows.values()){
    const negative=ring.filter(([x,y])=>y<0&&Math.abs(x)<4.16)
    if(negative.length<10)throw Error('Missing 5300 notch')
    for(let i=1;i<negative.length;i++){
      const dx=negative[i][0]-negative[i-1][0]
      if(dx<0)throw Error('5300 notch contour reverses')
      // The short straight walls joining the two arcs are vertical.
      if(dx>0)min=Math.min(min,dx)
      else if(negative[i][1]===negative[i-1][1])throw Error('Coincident locator vertices')
    }
  }
  if(!Number.isFinite(min))throw Error('Missing 5300 lower arc')
  // Check the real printed stencil, including the 'J', against the
  // top of the opening in the base contour. UVs use unbowed key space.
  const picture=cap.material.map.image,w=picture.width,h=picture.height
  const rgba=picture.getContext('2d').getImageData(0,0,w,h).data
  const uv=cap.geometry.attributes.uv
  const edge=Math.max(...[...rows.values()][0].map(([x,y],i)=>
    Math.abs(x)<.002&&y<0?1-uv.getY(i):-1))
  const uvs=Array.from({length:p.count},(_,i)=>uv.getX(i))
  let last=0
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(Math.abs((x+.5)/w-.5)>.239)continue
    if(rgba[(x+y*w)*4]<162)last=Math.max(last,y+1)
  }
  if(!last||edge<=0||edge*h<=last||Math.min(...uvs)<-.001)throw Error('5300 locator obscures legend')
  return {rings:rows.size,forwardStepX:asMM(min),inkAboveNotch:asMM((edge-last/h)*cap.userData.mouldHeight)}
}
// The wrap shares its UVs with the roughness map in every colourway.
// Bracket both lens edges on the front and across the closed slider seam.
function checkGrip5300(base,lid){
  const lens=size(lid.getObjectByName('Clear plastic display lens'))
  const housing=part=>part.children.find(m=>m.material?.roughnessMap)
  const front=housing(lid),rear=housing(base)
  const map=front.material.roughnessMap.image
  const column=map.getContext('2d').getImageData(0,0,1,map.height).data
  const ray=new T.Raycaster()
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      const edge=end>0?lens.max.y:lens.min.y
      for(const step of [-.15,.15]){
        const y=edge+end*step
        for(const [part,x,z,dx,dz] of [
          [front,20.5,14,0,-1],[front,27,5,-side,0],[rear,27,-3,-side,0]
        ]){
          ray.ray.origin.set(side*x,y,z)
          ray.ray.direction.set(dx,0,dz)
          const hit=ray.intersectObject(part,false)[0]
          if(!hit)throw Error('Missing 5300 housing at window edge')
          const row=Math.floor((1-hit.uv.y)*map.height)
          const rubber=column[4*row]>128
          if(rubber!==(step<0))throw Error('5300 grip misaligned at Y='+y+' Z='+z)
        }
      }
    }
  }
}

export function inspectA(handset,phone){
  const metrics={}
  if(handset.id==='aura'){
  const root=phone.root, rotor=root.getObjectByName('Engine-turned steel face').parent
  const window=root.getObjectByName('Gear train and 2 MP camera')
  const assembly=window.getObjectByName('AURA moving gears')
  const gears=assembly.children
  const rings=gears.map(contour)
  if (rings[0].length<120||rings[1].length<80)throw Error('Empty gear contour')
  let crossed=0
  for(let step=0;step<=360;step++) {
    phone.slide(step/360)
    const [main,left,right]=gears.map((g,i)=>move(rings[i],g))
    if(intersect(main,left)||intersect(main,right))crossed++
  }
  const keys=rotor.parent.children.find(o=>o.scale.x===.985)
  const gap=clearance(t=>{
    phone.slide(t);root.updateMatrixWorld(true)
    return size(rotor).min.z-size(keys).max.z
  })
  const seat=window.getObjectByName('Gear window seat')
  // The rear assembly is reversed about Y, with outward pointing -Z.
  const retainingClearance=asMM(size(assembly).min.z-size(seat).max.z)
  const leaf=root.getObjectByName('Revolving carrier')
  const trim=root.getObjectByName('Engine-turned steel face')
  const hub=root.getObjectByName('Stationary display hub')
  const screen=root.getObjectByName('Fixed LCD backing')
  const hubToBore=asMM(Math.min(innerRadius(leaf),innerRadius(trim))-size(hub).max.x)
  const screenToTrim=asMM(size(screen).min.z-size(trim).max.z)
  const race=root.getObjectByName('AURA revolving race')
  const rim=root.getObjectByName('AURA key tray return')
  const bearingClearance=asMM(size(race).min.z-size(root.getObjectByName('AURA bearing seat')).max.z)
  const coverAboveReturn=asMM(size(rotor).min.z-size(rim).max.z)
  if(!(bearingClearance>0 && coverAboveReturn>0))throw Error('AURA carrier overlaps stationary rim')
  metrics.aura={gearContourPoints:rings.map(r=>r.length),crossed,samples:361,coverAboveKeys:gap,retainingClearance,hubToBore,screenToTrim,bearingClearance,coverAboveReturn}
  } else if(handset.id==='5300'){
  const [base,lid]=phone.root.children
  const keys=base.children.find(c=>c.children.some(k=>k.name==='Key 5'))
  metrics['5300']={slideAboveKeys:clearance(t=>{
    phone.slide(t);phone.root.updateMatrixWorld(true)
    return size(lid.children[0]).min.z-size(keys).max.z
  })}
  phone.slide(0)
  phone.root.updateMatrixWorld(true)
  checkGrip5300(base,lid)
  const adapter=phone.adapter, jack=adapter.parent
  const lip=jack.getObjectByName('Headset retaining lip')
  const bore=lip.parent.getObjectByName('Socket bore')
  const shaft=adapter.getObjectByName('Headset plug')
  const shoulder=shaft.getObjectByName('Plug shoulder')
  adapter.visible=true
  const bounds=part=>{
    const worldToSocket=lip.parent.matrixWorld.clone().invert().multiply(part.matrixWorld)
    return new T.Box3().setFromBufferAttribute(part.geometry.attributes.position).applyMatrix4(worldToSocket)
  }
  const stop=clearance(t=>{
    adapter.userData.seat(19*(1-t))
    phone.root.updateMatrixWorld(true)
    return bounds(shoulder).min.z-bounds(lip).max.z
  })
  const radius=Math.max(...shaft.children.slice(0,3).map(p=>bounds(p).max.x))
  metrics['5300'].plugRadial=asMM(bounds(bore).max.x-radius)
  metrics['5300'].plugEnd=asMM(bounds(shaft.children[0]).min.z-bounds(bore).min.z)
  metrics['5300'].plugShoulder=stop
  const locator=notch(phone.buttons.get('key:5').key.children[1])
  metrics['5300'].locatorRings=locator.rings
  metrics['5300'].locatorMinStepX=locator.forwardStepX
  metrics['5300'].inkAboveNotch=locator.inkAboveNotch
  const pins=base.getObjectsByProperty('name','5300 Mini-B terminal')
  const spacing=pins.slice(1).map((pin,i)=>pin.position.x-pins[i].position.x)
  if(pins.length!==5||spacing.some(pitch=>pitch<=0))throw Error('5300 missing connector contact')
  metrics['5300'].contacts=pins.length
  metrics['5300'].contactPitch=asMM(Math.min(...spacing))
  const tray=lid.getObjectByName('5300 earpiece tray')
  const vent=lid.getObjectsByProperty('name','5300 receiver well')
  const ray=new T.Raycaster()
  ray.ray.direction.set(0,0,-1)
  let holes=0
  for(const well of vent){
    for(let k=-5;k<5;k++){
      // Test the spaces between the actual metal ribs, including the
      // two holes at each end of the slot. The back must be the first
      // opaque surface hit through the case, bezel and support.
      ray.ray.origin.set(well.parent.position.x+(k+.5)*.269,.23,2).applyMatrix4(tray.matrixWorld)
      const first=ray.intersectObject(lid,true).find(h=>h.object.visible&&h.object.material.visible)
      if(first?.object===well)holes++
    }
  }
  if(holes!==20)throw Error('5300 grille occlusion: '+holes+'/20 free')
  metrics['5300'].ventPaths=holes
  Object.assign(metrics['5300'],inspectTop5300(handset,phone))
  Object.assign(metrics['5300'],carriage5300(phone))
  } else if(handset.id==='5700'){
  const rotor=phone.root.getObjectByName('Twist keypad / camera / player')
  const seat=phone.root.children.find(o=>o.position.y===-24.63)
  const track=rotor.children.find(o=>o.position.y===-24.81)
  metrics['5700']={rimAboveGuide:clearance(t=>{
    phone.slide(t);phone.root.updateMatrixWorld(true)
    // Exclude the central axle and the two inset stops.
    return size(seat.children[0]).min.y-size(track).max.y
  })}
  Object.assign(metrics['5700'],locator5700(phone))
  if(metrics['5700'].inkToLocatorY<=0 || metrics['5700'].locatorToNextY<=0)
    throw Error('5700 locator meets ink or next row')
  } else if(handset.id==='7280'){
    const rim=phone.root.getObjectByName('Rear slider lip')
    const eye=phone.root.getObjectByName('Hidden camera')
    // The lip moves parallel to X. Its inner boundary must clear the
    // whole camera envelope at every overlapping Y row.
    let margin=Infinity
    for(let frame=0;frame<=72;frame++){
      phone.slide(frame/72)
      phone.root.updateMatrixWorld(true)
      const ext=size(eye)
      const pos=rim.geometry.attributes.position, v=new T.Vector3()
      for(let i=0;i<pos.count;i++){
        v.fromBufferAttribute(pos,i).applyMatrix4(rim.matrixWorld)
        if(v.x<ext.min.x||v.x>ext.max.x||v.y<ext.min.y||v.y>ext.max.y)continue
        margin=Math.min(margin,ext.min.z-v.z)
      }
    }
    if(!Number.isFinite(margin))throw Error('No camera crossing samples')
    metrics['7280']={samples:73,cameraToSlidingLip:asMM(margin)}
  } else if(handset.id==='ngage'){
    // The card passes through the rectangular guide. Check each side
    // of the small slot only, not the larger recess for the rubber flap.
    const guide=phone.root.getObjectByName('MMC guide')
    const card=phone.root.getObjectByName('MMC cartridge')
    const hole=guide.geometry.parameters.shapes.holes[0].getPoints(16)
    const clip=new T.Box2().setFromPoints(hole)
    let width=Infinity,height=Infinity
    for(let i=0;i<=72;i++){
      phone.slide(i/72)
      phone.root.updateMatrixWorld(true)
      const inv=guide.matrixWorld.clone().invert()
      card.traverseVisible(o=>{
        if(!o.isMesh)return
        const pos=o.geometry.attributes.position
        const local=inv.clone().multiply(o.matrixWorld)
        const v=new T.Vector3()
        for(let j=0;j<pos.count;j++){
          v.fromBufferAttribute(pos,j).applyMatrix4(local)
          width=Math.min(width,clip.max.x-v.x,v.x-clip.min.x)
          height=Math.min(height,clip.max.y-v.y,v.y-clip.min.y)
        }
      })
    }
    metrics.ngage={samples:73,cardToSlotSide:asMM(width),cardToSlotFace:asMM(height)}
  }
  if(handset.id==='5700'||handset.id==='ngage'){
    const cover=profilePort(handset.id,phone)
    if(!(cover.flapSweepZ>0))throw Error(handset.id+' cover contacts housing')
    metrics[handset.id].portCover=cover
  }
  return metrics[handset.id]??null
}
