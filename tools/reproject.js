// Numerical alignment helper. Both columns must be the same pixel size.
// Correspondences are hand-read pairs [photo x,y, render x,y] on one
// .compare-layout screenshot. The target pose is solved from real 3D
// surface intersections rather than a planar image warp.
import * as T from 'three'
import {collection} from '../src/collection.js'
import {references} from '../src/references.js'
import {makeLCD} from '../src/lcd.js'
import {disposePhone} from '../src/dispose.js'

const D=T.MathUtils.degToRad
function solve(A,b){
  const n=b.length
  const a=A.map((r,i)=>r.concat(b[i]))
  for(let i=0;i<n;i++){
    let top=i
    for(let j=i+1;j<n;j++)if(Math.abs(a[j][i])>Math.abs(a[top][i]))top=j
    ;[a[top],a[i]]=[a[i],a[top]]
    const pivot=a[i][i]
    if(!Number.isFinite(pivot)||Math.abs(pivot)<1e-9)throw Error('Insufficient independent points')
    for(let k=i;k<=n;k++)a[i][k]/=pivot
    for(let j=0;j<n;j++){
      if(i===j)continue
      const q=a[j][i]
      for(let k=i;k<=n;k++)a[j][k]-=q*a[i][k]
    }
  }
  return a.map(row=>row[n])
}

export async function calibrate(id,index,coords,baseline={},size=[507,622,43,521]){
  const s=collection.find(x=>x.id===id)
  const shot={...references[id][index],...baseline}
  const [width,height,header,right]=size
  const [,,,rh]=shot.rect,rw=shot.rect[2]
  if(shot.turn||shot.clip)throw Error('Use an independently measured crop for multi-view contact sheets')
  const photo=new Image()
  photo.src=shot.url
  await photo.decode()
  const density=.91*Math.min(width/(photo.naturalWidth*rw),height/(photo.naturalHeight*rh))
  const crop=shot.subject||{scale:1,x:0,y:0}
  const start=[...shot.rotation,shot.fov||15,crop.scale,crop.x,crop.y]
  const lcd=makeLCD(s),phone=s.createPhone(lcd.map),root=phone.root
  try{
    phone.paint(s.finishes[0]);phone.slide(shot.open);phone.tick?.(1)
    root.updateMatrixWorld(true)
    const points=[],v=new T.Vector3()
    // The 5700 reference was photographed between the two stops. The
    // entire lower moulding rotates around Y through the model origin.
    const twist=id==='5700'&&index===0?root.getObjectByName('Twist keypad / camera / player'):null
    if(twist)start.push(shot.open)
    const rotary=new Set()
    twist?.traverse(m=>rotary.add(m))
    const turns=[]
    root.traverseVisible(node=>{
      if(!node.isMesh||!node.material.visible)return
      const q=node.geometry.attributes.position
      for(let i=0;i<q.count;i++){
        v.fromBufferAttribute(q,i).applyMatrix4(node.matrixWorld)
        points.push(v.x,v.y,v.z)
        turns.push(rotary.has(node))
      }
    })
    const camera=new T.PerspectiveCamera(15,width/height,1,4000)
    const R=new T.Matrix4()
    const turn=new T.Matrix4()
    function setup([a,b,c,f,scale,x,y,op]){
      R.makeRotationFromEuler(new T.Euler(D(a),D(b),D(c),'ZXY'))
      turn.copy(R).multiply(new T.Matrix4().makeRotationY(twist?Math.PI*(shot.open-op):0))
      const bb=new T.Box3(),pos=new T.Vector3()
      for(let i=0;i<points.length;i+=3)bb.expandByPoint(pos.fromArray(points,i).applyMatrix4(turns[i/3]?turn:R))
      const ext=bb.getSize(new T.Vector3()),mid=bb.getCenter(new T.Vector3())
      const d=scale*density*Math.min(photo.naturalWidth*rw/ext.x,photo.naturalHeight*rh/ext.y)
      camera.position.set(0,0,height/(2*d*Math.tan(D(f)/2))+ext.z*.27)
      camera.fov=f
      camera.setViewOffset(width,height,-x*ext.x*d,-y*ext.y*d,width,height)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      return mid
    }
    const mid=setup(start),inv=R.clone().invert()
    const ray=new T.Raycaster()
    const picked=coords.map(([u,v,x,y],i)=>{
      const p=new T.Vector2((x-right)/width*2-1,1-(y-header)/height*2)
      ray.setFromCamera(p,camera)
      ray.ray.origin.add(mid).applyMatrix4(inv)
      ray.ray.direction.transformDirection(inv)
      const hit=ray.intersectObject(root,true).find(h=>{
        for(let n=h.object;n;n=n.parent)if(!n.visible)return false
        return h.object.material.visible
      })
      if(!hit)throw Error(id+' missing surface at point '+i+' '+x+','+y)
      return [u,v,hit.point,rotary.has(hit.object)]
    })
    function residual(p){
      const shift=setup(p)
      return picked.flatMap(([u,v,q,rotating])=>{
        const z=q.clone().applyMatrix4(rotating?turn:R).sub(shift).project(camera)
        return [width/2*(1+z.x)-u,height/2*(1-z.y)+header-v]
      })
    }
    const step=[.02,.02,.02,.02,.0001,.0001,.0001],reg=[.39,.39,1.37,.32,26,27,23]
    if(twist){step.push(.0001);reg.push(121)}
    let p=start.slice()
    const RMS=d=>Math.sqrt(d.reduce((t,x)=>t+x*x,0)/picked.length)
    const first=residual(p)
    for(let iteration=0;iteration<13;iteration++){
      const err=residual(p)
      const cols=step.map((delta,k)=>{
        const next=p.slice();next[k]+=delta
        return residual(next).map((x,i)=>(x-err[i])/delta)
      })
      const dot=(a,b)=>a.reduce((t,x,j)=>t+x*b[j]/Math.max(1,Math.abs(err[j])/6),0)
      const H=cols.map((c,i)=>cols.map((b,j)=>dot(c,b)+(i===j?reg[i]**2:0)))
      const update=solve(H,cols.map((c,i)=>dot(c,err)+(p[i]-start[i])*reg[i]**2))
      p=p.map((x,j)=>x-.81*update[j])
      p[3]=T.MathUtils.clamp(p[3],4,35)
      if(twist)p[7]=T.MathUtils.clamp(p[7],.5,.97)
      if(Math.max(...update.map(Math.abs))<.0004)break
    }
    const last=residual(p)
    const rounded=q=>+q.toFixed(4)
    return {id,index,points:picked.length,viewport:size,scaleToOriginal:rounded(1/density),
      originalPixels:[rounded(RMS(first)/density),rounded(RMS(last)/density)],parameters:p.map(rounded),
      delta:coords.map((_,i)=>last.slice(2*i,2*i+2).map(rounded))}
  }finally{disposePhone(phone,lcd)}
}
