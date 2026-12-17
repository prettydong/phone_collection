// Run on a Vite page with playwright-cli run-code --filename=tools/check-29d.js
// Report sRGB clipping under the live studio lights. A specular glint
// or a black screen mask can be intentional, so report areas and poses
// rather than treating individual bright or dark pixels as failures.
async page=>page.evaluate(async()=>{
  const source=await (await fetch('/src/studio.js')).text()
  const T=await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {createScene}=await import('/src/studio.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const width=288,height=390
  const {scene,renderer}=createScene()
  renderer.setPixelRatio(1)
  renderer.setSize(width,height)
  renderer.debug.onShaderError=gl=>{throw Error('Shader compilation failed '+gl.getError())}
  const camera=new T.PerspectiveCamera(15,width/height,1,1600)
  const tile=document.createElement('canvas')
  tile.width=width;tile.height=height
  const ctx=tile.getContext('2d',{willReadFrequently:true})
  function sample(root,angles){
    root.position.set(0,0,0)
    root.rotation.set(...angles.map(T.MathUtils.degToRad),'ZXY')
    root.updateMatrixWorld(true)
    const bounds=new T.Box3().setFromObject(root,true),size=bounds.getSize(new T.Vector3())
    root.position.copy(bounds.getCenter(new T.Vector3())).negate()
    camera.position.z=Math.max(size.x*height/width,size.y)*.53/Math.tan(Math.PI/24)+size.z*.34
    camera.near=Math.max(1,camera.position.z-size.length())
    camera.far=camera.position.z+size.length()
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
    ctx.clearRect(0,0,width,height)
    ctx.drawImage(renderer.domElement,0,0)
    const p=ctx.getImageData(0,0,width,height).data
    let pixels=0,colorClipped=0,nearWhite=0,nearBlack=0
    for(let j=0;j<p.length;j+=4){
      if(p[j+3]<250)continue
      pixels++
      const peak=Math.max(p[j],p[j+1],p[j+2]),floor=Math.min(p[j],p[j+1],p[j+2])
      if(peak===255&&peak-floor>=75)colorClipped++
      if(floor>=251)nearWhite++
      if(peak<=8)nearBlack++
    }
    if(!pixels)throw Error('No opaque handset pixels')
    return {angles,pixels,colorClipped,nearWhite,nearBlack}
  }
  const results={}
  try{
    for(const id of ['3310','v3','v70','bold','iphone']){
      const spec=collection.find(o=>o.id===id),lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
      const {root}=phone
      try{
        scene.add(root)
        phone.slide(1)
        lcd.draw({state:1})
        for(const light of phone.navLights)light.emissiveIntensity=0
        phone.glow?.(0)
        const rows=results[id]={}
        const yaw=id==='v3'?197:id==='3310'?205:213
        for(const [index,finish] of spec.finishes.entries()){
          phone.paint(finish)
          const row=rows[finish.name]={
            front:sample(root,[-27,-48,0]),
            side:sample(root,[0,70,0]),
            rear:sample(root,[-16,yaw,-12]),
          }
          if(id==='3310'&&index===1||id==='v3'&&index===2){
            // Hold pitch and roll constant while crossing the brightest
            // part of the softbox, avoiding a single lucky viewpoint.
            const scan=Array.from({length:12},(_,i)=>sample(root,[-16,193+4*i,-12]))
            row.clippedByYaw=scan.map(s=>[s.angles[1],s.colorClipped])
          }
        }
      }finally{
        scene.remove(root)
        disposePhone(phone,lcd)
      }
    }
  }finally{
    scene.environment?.dispose()
    renderer.dispose()
  }
  return results
})
