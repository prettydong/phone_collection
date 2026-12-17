// Probe the lower edge of the main window in its own coordinate system.
// This measures mesh surfaces, before the lens shader adds optical curvature.
export async function inspectWindowFits(ids) {
  const T=await import('three')
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const results={}

  // Each vertical section starts on the actual projected silhouette.
  // This also handles the round V70 lens and the curved V3 corner.
  function lowerEdge(geometry,x){
    const p=geometry.attributes.position,index=geometry.index
    let bottom=Infinity
    for(let i=0;i<(index?.count??p.count);i+=3){
      for(let j=0;j<3;j++){
        const a=index?index.getX(i+j):i+j,b=index?index.getX(i+(j+1)%3):i+(j+1)%3
        const left=p.getX(a),right=p.getX(b)
        if(left===right||x<Math.min(left,right)||x>Math.max(left,right))continue
        bottom=Math.min(bottom,T.MathUtils.lerp(p.getY(a),p.getY(b),(x-left)/(right-left)))
      }
    }
    if(!Number.isFinite(bottom))throw Error('Missing cover section at '+x)
    return bottom
  }

  for(const id of ids){
    const spec=collection.find(s=>s.id===id),lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
    try{
      const all=[]
      phone.paint(spec.finishes[0])
      phone.slide(['5300','w550i','ngage','7280'].includes(id)?0:1)
      phone.root.updateMatrixWorld(true)
      phone.root.traverseVisible(o=>{if(o.isMesh&&o.material.visible)all.push(o)})
      const panel=all.find(o=>o.material.uniforms?.pixels?.value===lcd.map)
      const axis=o=>new T.Vector3(0,0,1).transformDirection(o.matrixWorld)
      const cover=all.find(o=>(o.name==='Clear moulded cover'||o.name==='Clear plastic display lens')&&axis(o).dot(axis(panel))>.986)
      const frame=cover.matrixWorld,inv=frame.clone().invert()
      const bounds=new T.Box3().setFromBufferAttribute(cover.geometry.attributes.position)
      const v=new T.Vector3(),support=[]
      // A dark mask or a rigid backing must be present under the seam.
      // Transparent ink and interaction-only meshes cannot fill a void.
      const threshold=bounds.min.z-1.45
      const region=new T.Box3(new T.Vector3(bounds.min.x,bounds.min.y-.4,threshold),
        new T.Vector3(bounds.max.x,1,3))
      for(const part of all){
        if(!part.material.colorWrite||part.material.transparent)continue
        const m=inv.clone().multiply(part.matrixWorld)
        const p=part.geometry.attributes.position,b=new T.Box3()
        for(let i=0;i<p.count;i++)b.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(m))
        if(b.intersectsBox(region))support.push(part)
      }
      const ray=new T.Raycaster()
      const up=new T.Vector3(0,0,1).transformDirection(frame),down=up.clone().negate()
      ray.far=6
      function start(x,y,direction){
        ray.set(v.set(x,y,direction===up?-3:3).applyMatrix4(frame),direction)
      }
      const stats={coverSamples:0,overlaps:0,supportSamples:0,voids:0}
      for(let i=0;i<105;i++){
        const x=T.MathUtils.lerp(bounds.min.x,bounds.max.x,(i+.5)/105)
        const edge=lowerEdge(cover.geometry,x)
        for(const offset of [-.35,-.15,-.08,-.026,.042,.187,.435]){
          start(x,edge+offset,down)
          const hit=ray.intersectObjects(support,false)[0]
          stats.supportSamples++
          if(!hit||hit.point.applyMatrix4(inv).z<threshold){stats.voids++;stats.missing=[x,edge+offset,hit?.point.z]}
        }
        for(const offset of [.025,.05,.08,.14,.24,.45,.95]){
          const y=edge+offset
          start(x,y,up)
          const back=ray.intersectObject(cover,false)[0]
          start(x,y,down)
          const face=ray.intersectObject(cover,false)[0]
          if(!back||!face)continue
          stats.coverSamples++
          const lower=back.point.applyMatrix4(inv).z,upper=face.point.applyMatrix4(inv).z
          // Test both faces of each neighbouring solid. Count only
          // positive common thickness, allowing 1 µm of round-off.
          for(const hit of ray.intersectObjects(support,false)){
            // This black insert is overmoulded within the 5300 grip.
            if(hit.object.name==='Black grip backing')continue
            const high=hit.point.applyMatrix4(inv).z
            if(high<=lower+.001)continue
            start(x,y,up)
            const base=ray.intersectObject(hit.object,false)[0]
            if(!base)continue
            const low=base.point.applyMatrix4(inv).z
            if(Math.min(upper,high)-Math.max(lower,low)>.001){
              stats.overlaps++;stats.example=[x,y,hit.object.name||all.indexOf(hit.object),upper,lower,high,low]
              break
            }
          }
        }
      }
      results[id]=stats
      if(!stats.coverSamples||stats.overlaps||stats.voids)throw Error(id+' '+JSON.stringify(stats))
    }finally{disposePhone(phone,lcd)}
  }
  return results
}
