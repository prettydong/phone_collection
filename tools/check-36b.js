// On a Vite page, run playwright-cli run-code --filename=tools/check-36b.js.
// Project the new stationary surfaces onto a 0.05 mm grid and compare
// the moving vertices to them in the lower housing's coordinate frame.
// This bound covers the sampled vertices and poses, not every point
// between triangles. Values below the guard are interference candidates.
async page=>page.evaluate(async()=>{
  const source=await (await fetch('/src/studio.js')).text()
  const T=await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {assembled,partExtent,sections}=await import('/tools/size-readings.js')
  const out={},point=new T.Vector3(),round=n=>+n.toFixed(4)
  const poses=181,pitch=.05
  function solids(group){
    const list=[]
    group.traverseVisible(m=>{
      if(m.isMesh&&m.material.visible&&m.material.colorWrite&&m.material.opacity>0&&
         m.geometry.type!=='PlaneGeometry')list.push(m)
    })
    return list
  }
  function field(parts,base){
    const outer=new T.Box3()
    const all=parts.map(part=>{
      // Borrow the geometry and material without altering the handset.
      const copy={geometry:part.geometry,material:part.material,
        matrixWorld:base.matrixWorld.clone().invert().multiply(part.matrixWorld)}
      outer.union(partExtent(copy))
      return copy
    })
    return {outer,read:sections({outer,all},pitch).read}
  }
  function sweep(phone,base,moving,stationary,limit=()=>true){
    const surface=field(stationary,base)
    const sets=moving.map(m=>{
      const {attributes:{position:p},index}=m.geometry
      const indices=index?Array.from(new Set(index.array)):Array.from({length:p.count},(_,i)=>i)
      return {m,p,indices}
    })
    let min=Infinity,tests=0
    const inverse=new T.Matrix4(),transform=new T.Matrix4()
    const {min:lo,max:hi}=surface.outer
    for(let i=0;i<poses;i++){
      phone.slide(i/(poses-1))
      phone.root.updateMatrixWorld(true)
      inverse.copy(base.matrixWorld).invert()
      for(const {m,p,indices} of sets){
        transform.copy(inverse).multiply(m.matrixWorld)
        const u=m.material.uniforms
        for(const k of indices){
          point.fromBufferAttribute(p,k)
          if(u?.halfSize&&u.thickness){
            const x=point.x/u.halfSize.value.x,y=point.y/u.halfSize.value.y
            point.z+=T.MathUtils.smoothstep(point.z/u.thickness.value,-.724,-.431)*
              (.154-.089*x*x-.055*y*y-.031*x**6-.014*y**6)
          }
          point.applyMatrix4(transform)
          const {x,y,z}=point
          if(x<lo.x||x>hi.x||y<lo.y||y>hi.y||!limit(x,y))continue
          const hit=surface.read(x,y)
          if(!hit||!isFinite(hit.front)||hit.depth<.0001)continue
          min=Math.min(min,z-hit.front)
          tests++
        }
      }
    }
    if(!tests||min<=0)throw Error('Sampled clearance '+JSON.stringify({tests,min}))
    return {poses,pitch,tests,min:round(min)}
  }
  for(const id of ['903sh','kg90','a1200']){
    const model=assembled(collection.find(s=>s.id===id))
    const {phone}=model
    const find=tag=>phone.root.getObjectByName(tag)
    try{
      if(id==='kg90'){
        const base=find('KG90 fixed return 1').parent
        const slider=find('KG90 sliding return 1').parent
        const fixed=solids(base)
        const rails=[-1,1].map(s=>partExtent(find('KG90 fixed return '+s)))
        const overRail=(x,y)=>rails.some(({min,max})=>x>=min.x&&x<=max.x&&y>=min.y&&y<=max.y)
        const returns=[-1,1].map(s=>find('KG90 sliding return '+s))
        returns.push(find('KG90 sliding toe'))
        out[id]={returns:sweep(phone,base,returns,fixed),
          guides:sweep(phone,base,solids(slider),fixed,overRail)}
      }else{
        const sharp=id==='903sh'
        const guard=find(sharp?'903SH camera shell return':'A1200 lid surround')
        const pivot=sharp?find('903SH folding bridge').parent.parent.parent:find('A1200 hinge barrel').parent
        out[id]=sweep(phone,guard.parent,solids(pivot),[guard])
      }
    }finally{model.dispose()}
  }
  return out
})
