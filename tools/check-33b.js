// playwright-cli run-code --filename=tools/check-33b.js on a Vite page.
// Actual part envelopes in mm. Alpha samples describe the model, not
// laboratory measurements of the handset's optical transmission.
async page=>page.evaluate(async()=>{
  const src=await (await fetch('/src/studio.js')).text()
  const T=await import(src.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {references}=await import('/src/references.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {createScene}=await import('/src/studio.js')
  const {inspectB}=await import('/tools/probe-b.js')
  const {disposePhone}=await import('/src/dispose.js')
  const ray=new T.Raycaster(),point=new T.Vector3()
  const result={},round=x=>+x.toFixed(5)

  function cheekCover(root,find) {
    let cap,samples=0,exposed=0
    root.traverseVisible(n=>{
      if(n.parent?.position.y===-9.801&&n.position.y===.262)cap=n
    })
    // Cast from the camera side through the tips of the two fixed
    // cheeks and their inserts, above the horizontal pivot.
    for(const s of [-1,1])for(const tag of ['horizontal cheek','cheek insert']){
      const part=find('903SH '+tag+' '+s)
      const p=part.geometry.attributes.position
      for(let i=0;i<p.count;i++){
        point.fromBufferAttribute(p,i).applyMatrix4(part.matrixWorld)
        if(point.y<part.parent.parent.position.y)continue
        ray.ray.origin.set(point.x,point.y,-40)
        ray.ray.direction.set(0,0,1)
        const first=ray.intersectObject(cap,false)[0]
        samples++
        if(!first||first.point.z>point.z+.001)exposed++
      }
    }
    if(!samples||exposed)throw Error('Cheek outside cover '+JSON.stringify({samples,exposed}))
    return {samples,exposed}
  }

  function coverRelease(find) {
    const rises=[]
    for(const s of [-1,1]){
      const rib=find('Arte release rib '+s),base=find('Arte cover release '+s)
      for(let j=-16;j<=16;j++){
        ray.ray.origin.set(.261*j,0,1).applyMatrix4(rib.matrixWorld)
        ray.ray.direction.set(0,0,-1).transformDirection(rib.matrixWorld)
        const a=ray.intersectObject(rib,false)[0],b=ray.intersectObject(base,false)[0]
        if(!a||!b||a.distance>=b.distance)throw Error('Missing rib or support')
        rises.push(b.distance-a.distance)
      }
    }
    return {samples:rises.length,minRise:round(Math.min(...rises)),maxRise:round(Math.max(...rises))}
  }

  function transmission(root) {
    const {scene,renderer}=createScene()
    const w=960,h=720
    const cam=new T.PerspectiveCamera(30,w/h,1,3000)
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    const trans={}
    let flap
    root.traverse(n=>{if(n.material?.uniforms?.open)flap=n})
    try {
      renderer.setSize(w,h)
      scene.add(root)
      for(const shot of references.a1200){
        root.position.set(0,0,0)
        root.rotation.set(...shot.rotation.map(T.MathUtils.degToRad),'ZXY')
        root.updateMatrixWorld(true)
        const bounds=new T.Box3()
        root.traverseVisible(n=>{
          if(!n.isMesh||!n.material.visible)return
          const p=n.geometry.attributes.position
          for(let i=0;i<p.count;i++)bounds.expandByPoint(point.fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld))
        })
        const size=bounds.getSize(new T.Vector3())
        root.position.copy(bounds.getCenter(point)).negate()
        cam.position.z=.54*Math.max(size.x*h/w,size.y)/Math.tan(Math.PI/12)+size.z*.25
        renderer.render(scene,cam)
        ctx.clearRect(0,0,w,h)
        ctx.drawImage(renderer.domElement,0,0)
        const levels=[]
        for(let x=-9;x<=9;x+=3)for(let y=-15;y<=0;y+=3){
          point.set(x,y,0).applyMatrix4(flap.matrixWorld).project(cam)
          const data=ctx.getImageData((1+point.x)*w/2,(1-point.y)*h/2,1,1).data
          levels.push((255-data[3])/255)
        }
        levels.sort((a,b)=>a-b)
        trans[shot.key]={samples:levels.length,median:round(levels[levels.length>>1])}
      }
    }finally{scene.remove(root);renderer.dispose()}
    return trans
  }

  for(const id of ['8800','903sh','n95','kg90','a1200']){
    const s=collection.find(v=>v.id===id),lcd=makeLCD(s),phone=s.createPhone(lcd.map)
    const {root}=phone,find=name=>root.getObjectByName(name)
    try{
      phone.paint(s.finishes[0])
      const row=result[id]={motion:inspectB(s,phone)}
      phone.slide(id==='903sh'?0:id==='n95'?-1:1)
      root.updateMatrixWorld(true)
      if(id==='8800')row.ribs=coverRelease(find)
      if(id==='903sh')row.cheeks=cheekCover(root,find)
      if(id==='a1200')row.transmitted=transmission(root)
      if(id==='n95'){
        row.shutter=['n95_back','n95_back','n95_17','n95_back'].map(key=>{
          phone.samplePose(key)
          if(phone.tick(1))throw Error('Pending shutter motion')
          return round(find('N95 upper shutter blade').position.y)
        })
        const [a,b,c,d]=row.shutter
        if(a!==b||a!==d||a===c)throw Error('Shutter failed to reset')
      }
    }finally{disposePhone(phone,lcd)}
  }
  return result
})
