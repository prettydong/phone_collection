// Reproduce the 5300/5700 joint on the Vite development site. Check
// the opaque colour behind the clear lens, before JPEG or a white mat.
async page=>page.evaluate(async()=>{
  const source=await(await fetch('/src/studio.js')).text()
  const T=await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {createScene}=await import('/src/studio.js')
  const {disposePhone}=await import('/src/dispose.js')
  const {scene,renderer}=createScene(),out={}
  const w=1020,h=84
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  renderer.setSize(w,h)
  const ray=new T.Raycaster()
  for(const [id,y,z] of [['5300',-16.79,9.98],['5700',-8.50,8.548]]){
    const s=collection.find(o=>o.id===id),lcd=makeLCD(s)
    const phone=s.createPhone(lcd.map),{root}=phone
    scene.add(root)
    phone.slide(id==='5300'?0:1)
    phone.paint(s.finishes[0])
    // Keep the red theme of the 5700 LCD out of the colour mask.
    root.traverse(o=>{
      if(o.material?.uniforms?.pixels?.value===lcd.map)o.material.uniforms.unpowered.value.set(.04,.04,.04,1)
    })
    const readings=[]
    for(const [pitch,yaw] of [[0,0],[15,-58],[15,58],[-26,-31],[37,32]]){
      const dx=17*Math.cos(T.MathUtils.degToRad(yaw))
      const camera=new T.OrthographicCamera(-dx,dx,1.4,-1.4,1,300)
      camera.position.z=145
      root.rotation.set(T.MathUtils.degToRad(pitch),T.MathUtils.degToRad(yaw),0,'YXZ')
      root.position.copy(new T.Vector3(0,y,z).applyQuaternion(root.quaternion)).negate()
      renderer.render(scene,camera)
      ctx.clearRect(0,0,w,h)
      ctx.drawImage(renderer.domElement,0,0)
      const pix=ctx.getImageData(0,0,w,h).data
      let voids=0,red=0,columns=0
      const parts=new Set()
      for(let i=0;i<w;i++){
        let n=0
        for(let j=0;j<h;j++){
          const k=4*(j*w+i)
          if(pix[k+3]<250)voids++
          if(pix[k]>67&&pix[k]-Math.max(pix[k+1],pix[k+2])>31){
            red++;n++
            if(i%102===0&&n===1){
              ray.setFromCamera(new T.Vector2((i+.5)*2/w-1,1-(j+.5)*2/h),camera)
              const hit=ray.intersectObject(root,true).find(i=>i.object.material.visible&&!i.object.material.transparent)
              if(hit)parts.add(hit.object.name||hit.object.material.color?.getHexString()||'other')
            }
          }
        }
        if(n)columns++
      }
      readings.push({pitch,yaw,red,columns,voids,parts:[...parts]})
      if(red||voids)throw Error(id+' window joint '+JSON.stringify(readings.at(-1)))
    }
    scene.remove(root)
    disposePhone(phone,lcd)
    out[id]=readings
  }
  scene.environment.dispose();renderer.dispose()
  return out
})
