// Run on any development page with playwright-cli run-code --filename=tools/check-34b.js.
// Cast into the actual assemblies, omitting invisible hit targets and transparent print.
async page=>page.evaluate(async()=>{
  const src=await (await fetch('/src/studio.js')).text()
  const T=await import(src.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const result={},point=new T.Vector3(),ray=new T.Raycaster()
  const round=x=>+x.toFixed(5)
  function cast(root,frame,x,y){
    ray.ray.origin.set(x,y,2).applyMatrix4(frame.matrixWorld)
    ray.ray.direction.set(0,0,-1).transformDirection(frame.matrixWorld)
    return ray.intersectObject(root,true).find(h=>h.object.material.visible&&!h.object.material.transparent)
  }
  function ports(spec,phone){
    const {root}=phone,face=root.getObjectByName('Arte bottom connector')
    const contacts=root.getObjectsByProperty('name','Arte Micro-USB contact')
    const depths=[]
    let mic=0,blank=0
    for(const finish of spec.finishes)for(const t of [0,.5,1]){
      phone.paint(finish);phone.slide(t);root.updateMatrixWorld(true)
      for(const c of contacts){
        const hit=cast(root,face,c.position.x,c.position.y)
        if(hit?.object!==c)throw Error('Obscured contact')
        depths.push(hit.distance-2)
      }
      for(const [x,y] of [[0,0],[.29,0],[-.29,0],[0,.57],[0,-.57]]){
        const hit=cast(root,face,8.04+x,.812+y)
        if(hit?.object.name==='Arte microphone cloth')mic++
        const left=cast(root,face,-8.04-x,.812+y)
        if(left?.object.material.color?.getHex()===0xe2e5e7)blank++
      }
    }
    if(contacts.length!==5||mic!==45||blank!==45)throw Error('Bottom face '+JSON.stringify({mic,blank}))
    return {contacts:depths.length,mic,blank,minDepth:round(Math.min(...depths))}
  }
  function speaker(spec,phone){
    const {root}=phone,rocker=root.getObjectByName('N95 volume rocker')
    const outlet=root.getObjectByName('N95 stereo outlet 1')
    const series=root.getObjectByName('N95 series mark'),word=root.getObjectByName('N95 battery mark')
    let open=0
    const marks=[]
    for(const finish of [...spec.finishes,spec.finishes[0]]){
      phone.paint(finish);phone.slide(-1);root.updateMatrixWorld(true)
      marks.push([finish.name,series.visible,word.position.y])
      if(series.visible===!!finish.singleMark||!word.visible)throw Error('Battery label')
      for(const s of [-1,1]){
        const side=root.getObjectByName('N95 stereo outlet '+s)
        for(let col=-1;col<=1;col++)for(let j=0;j<4;j++){
          const hit=cast(root,side,col*1.78,(j-1.5)*1.85)
          if(hit?.object.name==='N95 speaker cloth')open++
        }
      }
    }
    if(open!==96)throw Error('N95 outlet rays '+open)
    return {open,offset:round(outlet.position.x-rocker.position.x),marks}
  }
  function hinge(spec,phone){
    const {root}=phone,arm=root.getObjectByName('903SH folding bridge')
    const pos=arm.geometry.attributes.position
    const fixed=root.getObjectByName('903SH horizontal cheek 1').parent.parent
    const local=new T.Matrix4()
    let inside=0,checked=0
    // The vertices affected by the revised taper are on the outward
    // face of the bridge. Compare them with the two fixed cheek envelopes.
    for(let i=0;i<=180;i++){
      phone.slide(i/180);root.updateMatrixWorld(true)
      local.copy(fixed.matrixWorld).invert().multiply(arm.matrixWorld)
      for(let k=0;k<pos.count;k++){
        if(pos.getX(k)<-.4 || Math.abs(pos.getZ(k))<23.509)continue
        point.fromBufferAttribute(pos,k).applyMatrix4(local)
        checked++
        if(Math.abs(point.x)<24.255&&point.y<4.55&&point.y>-9.76&&point.z>-14.93&&point.z<-3.28)inside++
      }
    }
    if(!checked||inside)throw Error('Bridge clearance '+JSON.stringify({checked,inside}))
    return {poses:181,checked,inside}
  }
  for(const [id,check] of [['8800',ports],['n95',speaker],['903sh',hinge]]){
    const spec=collection.find(s=>s.id===id),lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
    try{result[id]=check(spec,phone)}finally{disposePhone(phone,lcd)}
  }
  return result
})
