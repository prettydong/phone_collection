// playwright-cli run-code --filename=tools/check-36d.js on a project Vite page.
// The V3 sill curves away at both ends. Compare the two outlines after
// subtracting the common bow, not unrelated corners of their world AABBs.
async page=>page.evaluate(async()=>{
  const source=await(await fetch('/src/studio.js')).text()
  const T=await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {assembled,measureCase}=await import('/tools/size-readings.js')
  const spec=collection.find(s=>s.id==='v3')
  const {phone,dispose}=assembled(spec)
  try{
    const {root}=phone,lid=root.getObjectByName('Flip'),base=lid.parent
    const sill=root.getObjectByName('V3 arched landing')
    const measured=measureCase(spec,phone)
    const k=3.7/(26.5**2),round=x=>+x.toFixed(4)
    const projected=(x,y)=>y-k*x*x
    const inBase=base.matrixWorld.clone().invert().multiply(sill.matrixWorld)
    const {index,attributes:{position:p}}=sill.geometry
    const read=i=>new T.Vector3().fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(inBase)
    let stop=-Infinity
    // A concave quadratic reaches its minimum on a vertex, but the
    // maximum on the fixed seat can occur partway along an edge.
    for(let i=0;i<(index?.count??p.count);i+=3){
      const tri=[read(i),read(i+1),read(i+2)]
      for(let j=0;j<3;j++){
        const a=tri[j],b=tri[(j+1)%3],dx=b.x-a.x,dy=b.y-a.y
        const t=dx?T.MathUtils.clamp((dy-2*k*a.x*dx)/(2*k*dx*dx),0,1):0
        stop=Math.max(stop,projected(a.x,a.y),projected(a.x+t*dx,a.y+t*dy))
      }
    }
    const v=new T.Vector3(),atRest=lid.matrixWorld.clone().invert(),points=[]
    lid.traverseVisible(o=>{
      if(!o.isMesh||!o.material.visible||!o.material.colorWrite)return
      const toLid=atRest.clone().multiply(o.matrixWorld)
      const {index,attributes:{position:p}}=o.geometry
      for(let i=0;i<(index?.count??p.count);i++){
        v.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(toLid)
        if(Math.hypot(v.y,v.z)>64)points.push(v.x,v.y,v.z)
      }
    })
    const gaps=[]
    for(let step=0;step<=36;step++){
      phone.slide(step/36)
      lid.updateMatrix()
      let moving=Infinity
      for(let i=0;i<points.length;i+=3){
        v.fromArray(points,i).applyMatrix4(lid.matrix)
        moving=Math.min(moving,projected(v.x,v.y))
      }
      gaps.push(moving-stop)
    }
    if(!points.length||!Number.isFinite(stop)||Math.min(...gaps)<=0)throw Error('V3 landing '+JSON.stringify(gaps))
    return {full:measured.full.map(round),body:measured.skin.map(round),
      poses:gaps.length,longitudinalMargin:round(Math.min(...gaps)),worst:gaps.indexOf(Math.min(...gaps))}
  }finally{dispose()}
})
