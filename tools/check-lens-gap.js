import {Box3,Matrix4,Vector3} from 'three'

// Cast parallel lines in the local coordinate frame of the inner lens.
// Find both surfaces by interpolating their visible triangles. A global Z
// bound alone cannot handle domed glass or an off-centre flash window.
export function measureLens(id,phone){
  const lens=phone.root.getObjectByName('Convex camera element')
  if(!lens){
    if(['3310','ngage','v70'].includes(id))return null
    throw Error(id+' has no inner camera element')
  }
  const shutter=id==='n95'
  const holder=id==='aura'?lens.parent.parent:lens.parent
  const screens=shutter?['lower','upper'].map(s=>phone.root.getObjectByName('N95 '+s+' shutter blade')):
    holder.children.filter(n=>n.name==='Clear moulded cover'||
      n.geometry?.type==='SphereGeometry'&&n.material.transparent)
  if(!screens.length)throw Error(id+' optical window not found')
  phone.root.updateMatrixWorld(true)
  const local=lens.matrixWorld.clone().invert()
  const scale=new Vector3().setFromMatrixColumn(lens.matrixWorld,2).length()
  const radius=new Box3().setFromBufferAttribute(lens.geometry.attributes.position).max.x
  const half=12, pitch=.95*radius/half, dim=2*half+1
  function depths(parts,outer){
    const initial=outer?Infinity:-Infinity
    const z=new Float64Array(dim*dim).fill(initial)
    const clamp=v=>Math.min(half,Math.max(-half,v))
    for(const part of parts){
      const basis=new Matrix4().multiplyMatrices(local,part.matrixWorld)
      const {index,attributes:{position}}=part.geometry
      const points=Array.from({length:position.count},(_,i)=>
        new Vector3().fromBufferAttribute(position,i).applyMatrix4(basis))
      const at=i=>points[index?index.getX(i):i]
      for(let i=0;i<(index?.count??position.count);i+=3){
        const a=at(i),b=at(i+1),c=at(i+2)
        const bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y
        const d=bx*cy-by*cx
        if(Math.abs(d)<1e-10)continue
        const x0=clamp(Math.ceil(Math.min(a.x,b.x,c.x)/pitch))
        const x1=clamp(Math.floor(Math.max(a.x,b.x,c.x)/pitch))
        const y0=clamp(Math.ceil(Math.min(a.y,b.y,c.y)/pitch))
        const y1=clamp(Math.floor(Math.max(a.y,b.y,c.y)/pitch))
        for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
          const u=(cy*(x*pitch-a.x)-cx*(y*pitch-a.y))/d
          const v=(bx*(y*pitch-a.y)-by*(x*pitch-a.x))/d
          if(u<-.000001||v<-.000001||u+v>1.000001)continue
          const k=(y+half)*dim+x+half
          const height=a.z*(1-u-v)+b.z*u+c.z*v
          z[k]=outer?Math.min(z[k],height):Math.max(z[k],height)
        }
      }
    }
    return z
  }
  const inner=depths([lens],false),guard=depths(screens,true)
  let nearest=Infinity,count=0
  for(let j=0;j<dim*dim;j++){
    if((j%dim-half)**2+(Math.floor(j/dim)-half)**2>half**2)continue
    if(!Number.isFinite(guard[j]-inner[j]))throw Error(id+' incomplete lens coverage at '+j)
    nearest=Math.min(nearest,guard[j]-inner[j])
    count++
  }
  if(nearest<=0)throw Error(id+' optical surfaces intersect: '+nearest)
  return {opticSamples:count,[shutter?'opticToBlade':'opticToGlass']:+(nearest*scale).toFixed(5)}
}
