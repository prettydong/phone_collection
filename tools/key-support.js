import * as T from 'three'

// Compare the two depth envelopes along each plunger's own axis. Only
// referenced triangles count, so faces removed by cutOpening stay open.
// Transform into the moving key's parent to support side keys and swivels.
export function keySupports(phone,steps=43){
  const solid=m=>m.visible&&m.colorWrite&&(!m.transparent||m.userData.keySkin)
  const world=new Map()
  phone.root.updateMatrixWorld(true)
  phone.root.traverseVisible(part=>{
    if(!part.isMesh||part.geometry.type==='PlaneGeometry')return
    const materials=[part.material].flat()
    if(!materials.some(solid))return
    const {geometry:g}=part
    if(!g.boundingBox)g.computeBoundingBox()
    world.set(part,g.boundingBox.clone().applyMatrix4(part.matrixWorld))
  })
  const size=steps*steps,pt=new T.Vector3()
  const envelope=()=>({lo:new Float64Array(size),hi:new Float64Array(size)})
  const moving=envelope(),fixed=envelope()
  function raster(part,frame,view,field){
    const toKey=frame.clone().multiply(part.matrixWorld)
    const {index,attributes:{position:p}}=part.geometry
    const X=new Float64Array(p.count),Y=new Float64Array(p.count),Z=new Float64Array(p.count)
    for(let i=0;i<p.count;i++){
      pt.fromBufferAttribute(p,i).applyMatrix4(toKey)
      X[i]=(pt.x-view.min.x)/(view.max.x-view.min.x)*steps-.5
      Y[i]=(pt.y-view.min.y)/(view.max.y-view.min.y)*steps-.5
      Z[i]=pt.z
    }
    const {lo,hi}=field
    lo.fill(Infinity);hi.fill(-Infinity)
    const total=index?.count??p.count
    for(let i=0;i<total;i+=3){
      const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2
      const x0=Math.max(0,Math.ceil(Math.min(X[a],X[b],X[c])))
      const x1=Math.min(steps-1,Math.floor(Math.max(X[a],X[b],X[c])))
      if(x1<x0)continue
      const y0=Math.max(0,Math.ceil(Math.min(Y[a],Y[b],Y[c])))
      const y1=Math.min(steps-1,Math.floor(Math.max(Y[a],Y[b],Y[c])))
      if(y1<y0)continue
      const dx=X[b]-X[a],dy=Y[b]-Y[a],ex=X[c]-X[a],ey=Y[c]-Y[a]
      const det=dx*ey-dy*ex
      if(Math.abs(det)<1e-10)continue
      for(let j=y0;j<=y1;j++)for(let k=x0;k<=x1;k++){
        const u=((k-X[a])*ey-(j-Y[a])*ex)/det
        const v=((j-Y[a])*dx-(k-X[a])*dy)/det
        if(u< -1e-7||v< -1e-7||u+v>1.0000001)continue
        const z=Z[a]+u*(Z[b]-Z[a])+v*(Z[c]-Z[a]),slot=j*steps+k
        lo[slot]=Math.min(lo[slot],z)
        hi[slot]=Math.max(hi[slot],z)
      }
    }
  }
  return command=>{
    const {key,depth=.135}=phone.buttons.get(command)
    const inv=key.parent.matrixWorld.clone().invert(),near=new T.Box3(),plunger=new Set()
    key.traverseVisible(o=>{if(world.has(o)){plunger.add(o);near.union(world.get(o).clone().applyMatrix4(inv))}})
    if(!plunger.size) return {printed:true}
    const lo=new Float64Array(size).fill(Infinity),hi=new Float64Array(size).fill(-Infinity)
    for(const part of plunger){
      raster(part,inv,near,moving)
      for(let i=0;i<size;i++){
        lo[i]=Math.min(lo[i],moving.lo[i]);hi[i]=Math.max(hi[i],moving.hi[i])
      }
    }
    const sweep=near.clone()
    sweep.min.z-=depth+1
    const gap=new Float64Array(size).fill(Infinity)
    let closest=Infinity,owner,point
    for(const [part,bounds]of world){
      if(plunger.has(part)||!sweep.intersectsBox(bounds.clone().applyMatrix4(inv)))continue
      raster(part,inv,near,fixed)
      for(let i=0;i<size;i++){
        if(fixed.lo[i]>hi[i]+.001||lo[i]===Infinity)continue
        const clearance=lo[i]-depth-fixed.hi[i]
        gap[i]=Math.min(gap[i],clearance)
        if(clearance<closest){
          closest=clearance
          owner=part.name||part.parent.name||part.material.color?.getHexString()||part.geometry.type
          point=[i%steps,Math.floor(i/steps),lo[i],fixed.lo[i],fixed.hi[i]].map(n=>+n.toFixed(4))
        }
      }
    }
    const scale=new T.Vector3(0,0,1).applyMatrix3(new T.Matrix3().setFromMatrix4(key.parent.matrixWorld)).length()
    return {tested:gap.filter(Number.isFinite).length,overlap:gap.filter(n=>n<-.001).length,
      minPressed:+(closest*scale).toFixed(5),owner,point}
  }
}
