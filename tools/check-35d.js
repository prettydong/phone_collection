// On the project Vite origin, playwright-cli run-code --filename=tools/check-35d.js
// Trace each cap from below and the fixed bed from above. All four
// key groups translate along the display normal. Their smallest axial
// gap therefore occurs at full travel. The thin trackball shell needs
// a radial check against the capture ring as well (see probe-d.js).
async page=>page.evaluate(async()=>{
  const source=await(await fetch('/src/studio.js')).text()
  const T=await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const {inspectD}=await import('/tools/probe-d.js')
  const solid=o=>o.isMesh&&o.material.visible&&o.material.colorWrite&&!o.material.transparent
  const box=o=>new T.Box3().setFromObject(o,true)
  const up=new T.Vector3(0,0,1),down=up.clone().negate()
  const ray=new T.Raycaster(),point=new T.Vector3()
  const results={}
  const round=x=>+x.toFixed(5)
  function homeMark(key){
    const cap=key.children.find(o=>o.geometry.type==='LatheGeometry')
    const ink=key.getObjectByName('Home square')
    let samples=0,min=Infinity,max=-Infinity
    for(let i=0;i<55;i++)for(let j=0;j<55;j++){
      const x=-2.08+4.16*i/54,y=-2.08+4.16*j/54
      ray.set(key.localToWorld(point.set(x,y,1)),up)
      const stroke=ray.intersectObject(ink,false)[0]
      if(!stroke)continue
      ray.set(key.localToWorld(point.set(x,y,9)),down)
      const dish=ray.intersectObject(cap,false)[0]
      if(!dish)throw Error('Home marking extends beyond cap')
      const gap=stroke.point.z-dish.point.z
      min=Math.min(min,gap);max=Math.max(max,gap);samples++
    }
    return {samples,min:round(min),max:round(max)}
  }
  for(const [id,action] of Object.entries({'3310':'play',v3:'play',v70:'key:5',bold:'trackball',iphone:'home'})){
    const spec=collection.find(s=>s.id===id),lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
    try{
      phone.paint(spec.finishes[0]);phone.slide(1)
      const {root}=phone,{key,depth}=phone.buttons.get(action)
      root.updateMatrixWorld(true)
      if(id==='bold'){
        const d=inspectD(spec,phone)
        results[id]={ring:d['球冠顶点至内圈最小净距'],bed:d['球冠至底座最小轴向间距']}
        continue
      }
      const atRest=key.position.z
      key.position.z=atRest-depth
      phone.tick?.(2);root.updateMatrixWorld(true)
      const moving=[],support=[],bb=new T.Box3()
      key.traverseVisible(o=>{if(solid(o)){moving.push(o);bb.union(box(o))}})
      const search=bb.clone();search.min.z-=1
      root.traverseVisible(o=>{
        if(solid(o)&&!moving.includes(o)&&search.intersectsBox(box(o)))support.push(o)
      })
      let samples=0,min=Infinity,overlaps=0
      for(let i=0;i<25;i++)for(let j=0;j<25;j++){
        point.set(T.MathUtils.lerp(bb.min.x,bb.max.x,(i+.5)/25),
          T.MathUtils.lerp(bb.min.y,bb.max.y,(j+.5)/25),search.min.z)
        ray.set(point,up)
        const cap=ray.intersectObjects(moving,false)[0]
        if(!cap)continue
        point.z=bb.max.z+1;ray.set(point,down)
        const bed=ray.intersectObjects(support,false)[0]
        if(!bed)continue
        const gap=cap.point.z-bed.point.z
        if(gap<=0)overlaps++
        min=Math.min(min,gap)
        samples++
      }
      results[id]={action,depth,samples,overlaps,min:round(min)}
      if(id==='iphone')results[id].mark=homeMark(key)
      key.position.z=atRest;phone.tick?.(2)
    }finally{disposePhone(phone,lcd)}
  }
  for(const [id,s] of Object.entries(results)){
    if(id==='bold'?(s.ring<=0||s.bed<=0):(!s.samples||s.overlaps||s.min<=0))throw Error(JSON.stringify(results))
    if(s.mark&&(!s.mark.samples||s.mark.min<0||s.mark.max>.01))throw Error(JSON.stringify(s.mark))
  }
  return results
})
