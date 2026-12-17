async page=>page.evaluate(async()=>{
  const source=await (await fetch('/src/studio.js')).text()
  const T=await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {keySupports}=await import('/tools/key-support.js')
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const out={}
  function membrane(phone,id){
    const panel=phone.root.getObjectByName('5700 flexible media plate')
    const {key,depth,material}=phone.buttons.get(id)
    const mark=key.getObjectByName('5700 media legend')
    const image=material.map.image,ctx=image.getContext('2d')
    const data=ctx.getImageData(0,0,image.width,image.height).data
    const ray=new T.Raycaster(),{width,height}=mark.geometry.parameters
    let tested=0,low=Infinity,high=-Infinity
    for(const press of [0,1,0]){
      key.position.z=-depth*press
      phone.tick(1)
      phone.root.updateMatrixWorld(true)
      const inv=mark.matrixWorld.clone().invert()
      ray.ray.direction.set(0,0,-1).transformDirection(mark.matrixWorld)
      for(let y=1;y<image.height;y+=4)for(let x=1;x<image.width;x+=4){
        if(data[(x+image.width*y)*4+3]<168)continue
        ray.ray.origin.set(((x+.5)/image.width-.5)*width,(.5-(y+.5)/image.height)*height,.5).applyMatrix4(mark.matrixWorld)
        const hit=ray.intersectObject(panel,false)[0]
        if(!hit)throw Error(id+' print extends past the membrane')
        const gap=-hit.point.applyMatrix4(inv).z
        tested++;low=Math.min(low,gap);high=Math.max(high,gap)
      }
    }
    if(!tested||low<=0||high>.027)throw Error(id+' film gap '+[tested,low,high])
    return {tested,min:+low.toFixed(5),max:+high.toFixed(5)}
  }
  for(const id of ['5300','5700','7280','aura','ngage','w550i']){
    const s=collection.find(o=>o.id===id),lcd=makeLCD(s),phone=s.createPhone(lcd.map)
    phone.paint(s.finishes[0])
    phone.slide(['7280','ngage'].includes(id)?0:1)
    phone.tick?.(1)
    const test=keySupports(phone,47)
    const results=Object.fromEntries([...phone.buttons.keys()].map(k=>[k,test(k)]))
    const film={}
    if(id==='5700')for(const key of ['prev','next']){
      if(!results[key].printed)throw Error('Unexpected plunger '+key)
      film[key]=membrane(phone,key)
      delete results[key]
    }
    const faults=Object.entries(results).filter(([,v])=>v.overlap||!v.tested||v.minPressed<=0)
    if(faults.length)throw Error(id+' cap interference '+JSON.stringify(faults))
    out[id]={caps:Object.keys(results).length,samples:Object.values(results).reduce((n,v)=>n+v.tested,0),
      minPressed:Math.min(...Object.values(results).map(v=>v.minPressed)),film}
    disposePhone(phone,lcd)
  }
  return out
})
