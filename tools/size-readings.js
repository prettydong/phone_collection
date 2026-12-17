import * as T from 'three'
import {makeLCD} from '../src/lcd.js'
import {disposePhone} from '../src/dispose.js'
import {bodyB} from './shell-b.js'
import {bodyC} from './shell-c.js'
import {bodyD} from './shell-d.js'

// Explicit assembled positions. "0" means a closed slide on the 5300,
// an unloaded battery bay on the 3310, and the music face on the 5700.
const closed=new Set(['5300','w550i','aura','7280','ngage','8800','n95','kg90','903sh','v3','v70','a1200'])
export const closedState=id=>closed.has(id)?0:1
export function assembled(s){
  const state=closedState(s.id)
  const lcd=makeLCD(s),phone=s.createPhone(lcd.map)
  phone.paint(s.finishes[0])
  phone.slide(state)
  phone.focus?.('',1)
  phone.tick?.(2)
  phone.glow?.(0)
  for(const lamp of phone.navLights)lamp.emissiveIntensity=0
  lcd.draw({state})
  phone.root.updateMatrixWorld(true)
  return {lcd,phone,state,dispose:()=>disposePhone(phone,lcd)}
}

// Iterate only vertices used in a draw. A cutaway mesh retains unused
// vertices of the previous surface. Include the displacement from lens.js
// on the transparent cover only, without counting the printed aperture.
function positionAt(mesh,v,i){
  v.fromBufferAttribute(mesh.geometry.attributes.position,i)
  const u=mesh.material.uniforms
  const half=u?.halfSize?.value,depth=u?.thickness?.value
  if(half&&depth){
    const x=v.x/half.x,y=v.y/half.y
    v.z+=T.MathUtils.smoothstep(v.z/depth,-.724,-.431)*
      (.154-.089*x*x-.055*y*y-.031*x**6-.014*y**6)
  }
  return v.applyMatrix4(mesh.matrixWorld)
}
export function partExtent(mesh){
  const box=new T.Box3(),v=new T.Vector3()
  const {index,attributes:{position:p}}=mesh.geometry
  const read=index?.array
  for(let i=0;i<(index?.count??p.count);i++){
    box.expandByPoint(positionAt(mesh,v,read?read[i]:i))
  }
  return box
}
const groupB=['8800','903sh','n95','kg90','a1200']
const groupC=['7610','w800i','k800i','t610']
const groupD=['3310','v70','v3','bold','iphone']
function frameParts(id,phone,parts,boxes){
  if(groupB.includes(id))return bodyB(id,phone,parts)
  if(groupC.includes(id))return bodyC(id,phone,parts)
  if(groupD.includes(id))return bodyD(id,phone,parts)
  const span=new Map(parts.map(m=>[m,boxes.get(m).getSize(new T.Vector3())]))
  const across=Math.max(...[...span.values()].map(s=>s.x))
  const length=Math.max(...[...span.values()].map(s=>s.y))
  return parts.filter(m=>{
    const d=span.get(m)
    const x=d.x/across,y=d.y/length
    switch(id){
      // Both upper and lower shells. Include the clear moulding with
      // its integral grip but not the white navigation ring.
      case '5300':return x>.73&&y>.39
      // Three outer mouldings, the silver earpiece and display.
      case '5700':return x>.84||(x>.71&&y>.11)
      // The continuous top and bottom shells and panel sections.
      // The fabric loop, side inserts and rotating thumbwheel are separate.
      case '7280':return (x>.47&&y>.76)||(x>.35&&y>.52&&m.name==='Clear moulded cover')||
        (x<.015&&y>.8&&d.z>12)
      // Bumper, stationary shoulders, battery cover and central plaque.
      case 'ngage':return (x>.48&&y>.63)||(x>.41&&y>.36)||(x>.26&&y>.6)
      // Perimeter, blade, etched metal and main sapphire. The small
      // camera port and the applied badges are counted only in full.
      case 'aura':return x>.73&&y>.396
      // Retain the integral loop and the painted back. Exclude the
      // shutter, speaker grilles, mirror and the individual controls.
      case 'w550i':return x>.77&&(y>.28||m.name==='W550i strap loop')
    }
    return false
  })
}
export function measureCase(spec,phone){
  const {root}=phone
  root.updateMatrixWorld(true)
  const boxes=new Map(),outer=new T.Box3(),body=new T.Box3()
  root.traverseVisible(m=>{
    if(!m.isMesh||m.geometry.type==='PlaneGeometry')return
    if(![m.material].flat().some(mat=>mat.visible&&mat.colorWrite&&mat.opacity>0))return
    const box=partExtent(m)
    if(box.isEmpty())return
    boxes.set(m,box)
    outer.union(box)
  })
  const parts=frameParts(spec.id,phone,[...boxes.keys()],boxes)
  if(!parts?.length)throw Error('No casing for '+spec.id)
  for(const part of parts)body.union(boxes.get(part))
  const horizontal=['ngage','7280'].includes(spec.id)
  function values(box){
    const v=box.getSize(new T.Vector3())
    return horizontal?[v.x,v.y,v.z]:[v.y,v.x,v.z]
  }
  const full=values(outer),skin=values(body)
  if(full.some((v,i)=>v<skin[i]||!isFinite(v)||skin[i]<=0))throw Error('Bad bounds '+spec.id)
  return {body,outer,full,skin,horizontal,parts,all:[...boxes.keys()]}
}
export const mm=n=>n.toFixed(2)

// Measure a local caliper perpendicular to the display. Rasterize the
// triangles twice over the same 0.25 mm XY grid, retaining both extrema.
// This avoids adding a camera at the top to a button at the bottom.
export function sections({outer,all},pitch=.25){
  const x0=Math.floor(outer.min.x/pitch),y0=Math.floor(outer.min.y/pitch)
  const width=Math.ceil(outer.max.x/pitch)-x0+1,height=Math.ceil(outer.max.y/pitch)-y0+1
  const lo=new Float32Array(width*height).fill(Infinity)
  const hi=new Float32Array(width*height).fill(-Infinity)
  const v=new T.Vector3()
  for(const part of all){
    const {index,attributes:{position:p}}=part.geometry
    const X=new Float64Array(p.count),Y=new Float64Array(p.count),Z=new Float64Array(p.count)
    for(let i=0;i<p.count;i++){
      positionAt(part,v,i)
      X[i]=v.x/pitch-x0;Y[i]=v.y/pitch-y0;Z[i]=v.z
    }
    const indices=index?.array
    for(let i=0;i<(indices?.length??p.count);i+=3){
      const a=indices?indices[i]:i,b=indices?indices[i+1]:i+1,c=indices?indices[i+2]:i+2
      const xMin=Math.max(0,Math.ceil(Math.min(X[a],X[b],X[c])))
      const xMax=Math.min(width-1,Math.floor(Math.max(X[a],X[b],X[c])))
      if(xMax<xMin)continue
      const yMin=Math.max(0,Math.ceil(Math.min(Y[a],Y[b],Y[c])))
      const yMax=Math.min(height-1,Math.floor(Math.max(Y[a],Y[b],Y[c])))
      if(yMax<yMin)continue
      const dx=X[b]-X[a],dy=Y[b]-Y[a],ex=X[c]-X[a],ey=Y[c]-Y[a]
      const det=dx*ey-dy*ex
      if(Math.abs(det)<1e-10)continue
      for(let j=yMin;j<=yMax;j++)for(let k=xMin;k<=xMax;k++){
        const u=((k-X[a])*ey-(j-Y[a])*ex)/det
        const t=((j-Y[a])*dx-(k-X[a])*dy)/det
        if(u< -1.e-7||t< -1.e-7||u+t>1.0000001)continue
        const z=Z[a]+u*(Z[b]-Z[a])+t*(Z[c]-Z[a])
        const n=j*width+k
        hi[n]=Math.max(hi[n],z)
        lo[n]=Math.min(lo[n],z)
      }
    }
  }
  let count=0,best=-1,peak=0
  const sorted=new Float32Array(lo.length)
  for(let i=0;i<lo.length;i++){
    const value=hi[i]-lo[i]
    if(value<1)continue
    if(value>peak){peak=value;best=i}
    sorted[count++]=value
  }
  if(!count||peak>outer.max.z-outer.min.z+.001)throw Error('Invalid local thickness readings')
  sorted.subarray(0,count).sort()
  const median=sorted[Math.floor(.5*(count-1))]
  const at=n=>({x:(x0+n%width)*pitch,y:(y0+Math.floor(n/width))*pitch,
    front:hi[n],back:lo[n],depth:hi[n]-lo[n]})
  return {count,pitch,median,max:at(best),read(x,y){
    const i=Math.round(x/pitch)-x0,j=Math.round(y/pitch)-y0,n=i+j*width
    return i<0||i>=width||j<0||j>=height||hi[n]-lo[n]<1?null:at(n)
  }}
}
