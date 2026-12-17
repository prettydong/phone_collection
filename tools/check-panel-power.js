// Use the actual Vite renderer. Bright and dark solid patterns should
// be distinguishable when driven, and identical with panel drive off.
async page=>page.evaluate(async()=>{
  const source=await(await fetch('/src/studio.js')).text()
  const T=await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {createScene}=await import('/src/studio.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const {setPanelPower}=await import('/src/polarizer.js')
  const {scene,renderer}=createScene()
  const size=288,canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  const camera=new T.PerspectiveCamera(15,1,1,980)
  renderer.setSize(size,size)
  const report={},failed=[]
  try{
    for(const spec of collection){
      const {id}=spec, p=spec.views.lcd, lcd=makeLCD(spec)
      const phone=spec.createPhone(lcd.map),{root}=phone
      const state=p.open??spec.states[0].value
      const image=lcd.map.image,paint=image.getContext('2d')
      scene.add(root)
      try{
        phone.paint(spec.finishes[0])
        phone.slide(state)
        phone.focus?.('lcd',1)
        phone.tick?.(1)
        lcd.draw({state})
        camera.position.z=Math.max(p.width,p.height)*.535/Math.tan(Math.PI/24)
        const show=(on,color)=>{
          if(!setPanelPower(root,id,on))throw Error(id+' missing panel')
          paint.save()
          paint.resetTransform()
          paint.fillStyle=color
          paint.fillRect(0,0,image.width,image.height)
          if(color==='#ccc'){
            // The shadow layer on reflective panels samples the next
            // dot. Two uniform fields alone cannot expose that leak.
            paint.fillStyle='#000'
            for(let x=0;x<image.width;x+=4)paint.fillRect(x,0,2,image.height)
            for(let y=0;y<image.height;y+=6)paint.fillRect(0,y,image.width,2)
          }
          paint.restore()
          lcd.map.needsUpdate=true
          renderer.render(scene,camera)
          ctx.clearRect(0,0,size,size)
          ctx.drawImage(renderer.domElement,0,0)
          return ctx.getImageData(0,0,size,size).data
        }
        const changed=(a,b)=>{
          let n=0
          for(let i=0;i<a.length;i+=4){
            if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++
          }
          return n
        }
        const rows=report[id]=[]
        for(const [pitch,yaw] of [[0,0],[-13,37]]){
          root.rotation.set(p.pitch||0,p.yaw||0,p.roll||0,'ZXY')
          root.quaternion.premultiply(new T.Quaternion().setFromEuler(
            new T.Euler(pitch*Math.PI/180,yaw*Math.PI/180,0,'ZXY')))
          root.position.copy(new T.Vector3(p.x||0,p.y||0,p.z||0).applyQuaternion(root.quaternion)).negate()
          const black=show(true,'#000'),off=show(false,'#000')
          const ghost=Math.max(changed(off,show(false,'#fff')),changed(off,show(false,'#ccc')))
          const signal=changed(black,show(true,'#fff'))
          const resume=changed(black,show(true,'#000'))
          if(ghost||resume||signal<250)failed.push({id,pitch,yaw,ghost,signal,resume})
          rows.push(signal)
        }
      }finally{scene.remove(root);disposePhone(phone,lcd)}
    }
  }finally{scene.environment.dispose();renderer.dispose()}
  if(failed.length)throw Error(JSON.stringify(failed))
  return {models:collection.length,poses:collection.length*2,ghost:0,resume:0,litChanges:report}
})
