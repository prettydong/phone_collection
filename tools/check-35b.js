// Run on a development page with playwright-cli run-code --filename=tools/check-35b.js.
// The resting state and end stop bound the full stroke of each rigid
// axial key. Results are projected clearances of the model in mm.
async page=>page.evaluate(async()=>{
  const source=await (await fetch('/src/studio.js')).text()
  const T=await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const {keyClearance}=await import('/tools/key-clearance-b.js')
  const ray=new T.Raycaster(),out={}
  const round=v=>+v.toFixed(5)
  function cast(frame,parts,x,y,z,sign=-1){
    ray.ray.origin.set(x,y,z).applyMatrix4(frame.matrixWorld)
    ray.ray.direction.set(0,0,sign).transformDirection(frame.matrixWorld)
    return ray.intersectObjects(parts,false)[0]
  }
  function checkHit(root,id,b){
    const node=b.key
    // Follow the viewer's action / pressKey lookup. A label can be
    // the first hit, but must still move its own physical plunger.
    ray.ray.origin.set(0,0,32).applyMatrix4(node.matrixWorld)
    ray.ray.direction.set(0,0,-1).transformDirection(node.matrixWorld)
    const hit=ray.intersectObject(root,true).find(h=>{
      for(let m=h.object;m;m=m.parent)if(!m.visible)return false
      return true
    })
    let target=hit?.object
    while(target&&!target.userData.action)target=target.parent
    if((target?.userData.pressKey??target?.userData.action)!==id)throw Error('Wrong actuator '+id)
  }
  function sideGap(root,b){
    const moving=[],fixed=[]
    root.traverseVisible(m=>{
      if(!m.isMesh||m.material.transparent||!m.material.visible||!m.material.colorWrite)return
      let n=m
      while(n&&n!==b.key)n=n.parent
      if(n)moving.push(m)
      else if(m.parent===b.key.parent)fixed.push(m)
    })
    const scale=new T.Vector3().setFromMatrixScale(b.key.matrixWorld).z
    moving[0].geometry.computeBoundingBox()
    const height=moving[0].geometry.boundingBox.getSize(new T.Vector3()).y
    let tested=0,gap=Infinity
    for(let i=-7;i<=7;i++)for(let j=-12;j<=12;j++){
      const x=.235*i,y=height*.039*j
      const back=cast(b.key,moving,x,y,0,1)
      const bed=cast(b.key,fixed,x,y,2)
      if(!back||!bed)continue
      const rest=back.distance+bed.distance-2*scale
      gap=Math.min(gap,rest-b.depth*scale)
      tested++
    }
    if(!tested||gap<=0)throw Error(b.key.name+' side clearance '+gap)
    return {tested,minPressed:round(gap)}
  }
  function labelGap(key){
    const face=[],inks=[]
    key.traverseVisible(m=>{
      if(!m.isMesh)return
      if(!m.material.transparent)face.push(m)
      else if(m.material.emissiveMap||m.material.emissive)inks.push(m)
    })
    const gaps=[]
    for(const label of inks){
      const canvas=label.material.map.image,{width:w,height:h}=canvas
      const alpha=canvas.getContext('2d').getImageData(0,0,w,h).data
      const {width,height}=label.geometry.parameters
      for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=4){
        if(alpha[(x+y*w)*4+3]<160)continue
        const px=((x+.5)/w-.5)*width,py=(.5-(y+.5)/h)*height
        const ink=cast(label,[label],px,py,1),cap=cast(label,face,px,py,1)
        if(!ink||!cap)throw Error('Unbacked transfer')
        gaps.push(cap.distance-ink.distance)
      }
    }
    if(!gaps.length)return
    const min=Math.min(...gaps),max=Math.max(...gaps)
    if(min<-.001||max>.025)throw Error('Transfer offset '+[min,max])
    return {samples:gaps.length,min:round(min),max:round(max)}
  }
  function ribs(key){
    const [face,...posts]=key.children
    const gaps=[]
    for(const post of posts){
      const box=new T.Box3().setFromObject(post,true)
      for(let i=0;i<21;i++)for(let j=0;j<25;j++){
        const x=T.MathUtils.lerp(box.min.x,box.max.x,(i+.5)/21)
        const y=T.MathUtils.lerp(box.min.y,box.max.y,(j+.5)/25)
        ray.set(new T.Vector3(x,y,box.min.z-1),new T.Vector3(0,0,1))
        const underside=ray.intersectObject(post,false)[0]
        if(!underside)continue
        ray.set(new T.Vector3(x,y,box.max.z+1),new T.Vector3(0,0,-1))
        const cap=ray.intersectObject(face,false)[0]
        gaps.push(cap.point.z-underside.point.z)
      }
    }
    const min=Math.min(...gaps)
    if(!gaps.length||min<0)throw Error('Unsupported rib '+min)
    return {tested:gaps.length,minSeating:round(min)}
  }
  const groups={
    8800:['key:5'],n95:['key:5'],kg90:['key:5'],a1200:['clear','exit','play'],
    '903sh':['round-prev','round-clear','round-play','exit','play','prev','clear','next',
      'side-next','side-play','side-shutter','side-clear'],
  }
  for(const [id,keys] of Object.entries(groups)){
    const spec=collection.find(v=>v.id===id),lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
    try{
      phone.paint(spec.finishes[0])
      phone.slide(1)
      const {root}=phone
      root.updateMatrixWorld(true)
      const data=out[id]={}
      for(const command of keys){
        const b=phone.buttons.get(command)
        checkHit(root,command,b)
        const side=command.startsWith('side-')
        const {tested,minPressed}=side?sideGap(root,b):keyClearance(phone,command,30)
        b.key.position.z=-(b.depth??.135)
        root.updateMatrixWorld(true)
        checkHit(root,command,b)
        data[command]={tested,minPressed,ink:side?undefined:labelGap(b.key)}
        if(id==='kg90')data.ribs=ribs(b.key)
        b.key.position.z=0
        root.updateMatrixWorld(true)
      }
    }finally{disposePhone(phone,lcd)}
  }
  return out
})
