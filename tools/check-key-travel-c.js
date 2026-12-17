// On the Vite gallery: playwright-cli run-code --filename=tools/check-key-travel-c.js
// Sample the load-bearing skirts and seats of each independent front
// key, including the centre plungers. Distances are along Z, in mm.
async page=>page.evaluate(async()=>{
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const {profiles,profileGap}=await import('/tools/w550i-fit.js')
  const url=performance.getEntriesByType('resource').map(e=>e.name)
    .find(u=>/\/three(?:\.module)?\.js(?:\?|$)/.test(u))
  const {Box3,Matrix4}=await import(url)
  const identity=new Matrix4()
  const solid=m=>m.isMesh&&m.material.visible&&!m.material.transparent&&!m.material.alphaTest
  const round=v=>+v.toFixed(5)
  const report={},faults=[]
  for(const id of ['w800i','k800i','t610','7610']){
    const spec=collection.find(s=>s.id===id)
    const lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
    const {root,buttons}=phone
    try{
      phone.paint(spec.finishes[0])
      phone.slide(1)
      phone.tick?.(2)
      root.updateMatrixWorld(true)
      const solids=new Map()
      root.traverseVisible(m=>{if(solid(m))solids.set(m,new Box3().setFromObject(m,true))})
      const results=report[id]={}
      for(const symbol of '123456789*0#'){
        if(!buttons.has('key:'+symbol))throw Error(id+' missing key '+symbol)
      }
      for(const [role,{key,depth}]of buttons){
        if(!Number.isFinite(depth)||depth<=0)throw Error(id+' invalid travel '+role)
        // In these assemblies the button group moves in root -Z. Its
        // XY projection is constant and all relative gaps are linear in
        // stroke, so the minimum along the whole stroke is at full press.
        const z=key.parent.matrixWorld.elements
        if(Math.abs(z[8])+Math.abs(z[9])+Math.abs(z[10]-1)>1e-6)throw Error('Tilted '+id+' '+role)
        const bounds=new Box3(),moving=new Set()
        key.traverseVisible(m=>{
          if(!solids.has(m))return
          moving.add(m)
          bounds.union(solids.get(m))
        })
        const search=bounds.clone()
        search.min.z-=depth+1
        const fixed=[]
        for(const [part,box]of solids)if(!moving.has(part)&&box.intersectsBox(search))fixed.push(part)
        if(!fixed.length||!moving.size)throw Error('Incomplete '+id+' '+role)
        const lo=bounds.min.y,hi=bounds.max.y
        const slices=Array.from({length:47},(_,i)=>lo+(hi-lo)*(i+.5)/47)
        for(const m of moving){
          const b=solids.get(m)
          for(const d of [.003,.021,.064,.142,.256])if(b.max.y-b.min.y>2*d)slices.push(b.min.y+d,b.max.y-d)
        }
        const leaf=profiles([...moving],root,slices)
        const base=profiles(fixed,root,slices)
        const rest=profileGap(base,leaf,identity),full=rest-depth
        if(!Number.isFinite(full))throw Error('No support '+id+' '+role)
        results[role]={sections:slices.length,rest:round(rest),full:round(full)}
        if(full<-.0001)faults.push(id+' '+role+' '+round(full))
      }
    }finally{disposePhone(phone,lcd)}
  }
  if(faults.length)throw Error('Key travel conflicts (mm): '+faults.join(', '))
  return report
})
