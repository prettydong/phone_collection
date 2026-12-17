// From the Vite app: playwright-cli run-code --filename=tools/check-30b.js
// Check both power states with the same camera and backing image. A second
// pass with a magenta framebuffer must be indistinguishable while off.
async page => page.evaluate(async () => {
  const source = await (await fetch('/src/studio.js')).text()
  const T = await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const { collection } = await import('/src/collection.js')
  const { makeLCD } = await import('/src/lcd.js')
  const { createScene } = await import('/src/studio.js')
  const { disposePhone } = await import('/src/dispose.js')
  const { setPanelPower } = await import('/src/polarizer.js')
  const { references } = await import('/src/references.js')
  const { scene,renderer } = createScene()
  const width=416, height=456, results={}
  const camera=new T.PerspectiveCamera(15,width/height,1,2500)
  renderer.setSize(2*width,2*height)
  const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
  ctx.canvas.width=width
  ctx.canvas.height=height
  function capture(){
    renderer.render(scene,camera)
    ctx.fillStyle='#f7f8fa'
    ctx.fillRect(0,0,width,height)
    ctx.drawImage(renderer.domElement,0,26,width-1,height-27)
    return ctx.getImageData(0,0,width,height)
  }
  function differences(a,b){
    let count=0
    for(let i=0;i<a.data.length;i+=4) {
      if(a.data[i]!==b.data[i]||a.data[i+1]!==b.data[i+1]||a.data[i+2]!==b.data[i+2])count++
    }
    return count
  }
  // LCD power must not change the surrounding case or the reflections
  // on its acrylic. Allow one pixel around the anti-aliased boundary.
  function outsidePanel(a,b,panel){
    const {width:w,height:h}=panel.geometry.parameters
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{
      const p=new T.Vector3(x*w/2,y*h/2,0).applyMatrix4(panel.matrixWorld).project(camera)
      return new T.Vector2((1+p.x)*(width-1)/2,26+(1-p.y)*(height-27)/2)
    })
    const edges=corners.map((p,i)=>{
      const d=corners[(i+1)%4].clone().sub(p).normalize()
      return (x,y)=>d.x*(y-p.y)-d.y*(x-p.x)
    })
    let count=0
    for(let i=0;i<a.data.length;i+=4){
      if(a.data[i]===b.data[i]&&a.data[i+1]===b.data[i+1]&&a.data[i+2]===b.data[i+2])continue
      const x=i/4%width+.5,y=Math.floor(i/(4*width))+.5
      if(edges.some(side=>side(x,y)>1))count++
    }
    return count
  }
  // Compare the same physical screen area to the centre phone in the
  // original three-view LG photograph. Bins average out JPEG noise.
  function readMask(image,x,y,w,h){
    const data=image.data, cells=[],values=[]
    let spread=0
    const partition=(n,i,count)=>Math.floor(n/count)*i+Math.min(i,n%count)
    for(let j=0;j<10;j++)for(let i=0;i<8;i++){
      let sum=0, n=0
      for(let v=partition(h,j,10);v<partition(h,j+1,10);v++){
        for(let u=partition(w,i,8);u<partition(w,i+1,8);u++){
          const k=4*((y+v)*image.width+x+u)
          const r=data[k],g=data[k+1],b=data[k+2]
          const luma=.2126*r+.7152*g+.0722*b
          spread+=Math.max(r,g,b)-Math.min(r,g,b)
          values.push(luma)
          sum+=luma
          n++
        }
      }
      cells.push(sum/n)
    }
    values.sort((a,b)=>a-b)
    return {cells,median:+values[values.length>>1].toFixed(2),spread:+(spread/values.length).toFixed(2)}
  }
  async function lgComparison(frame){
    const im=new Image()
    im.src=references.kg90[0].url
    await im.decode()
    const source=document.createElement('canvas').getContext('2d')
    source.canvas.width=im.naturalWidth
    source.canvas.height=im.naturalHeight
    source.drawImage(im,0,0)
    const photo=readMask(source.getImageData(342,141,67,82),0,0,67,82)
    const render=readMask(frame,85,96,245,289)
    const sum=photo.cells.reduce((a,m,i)=>a+(m-render.cells[i])**2,0)
    return {
      rmse:+Math.sqrt(sum/photo.cells.length).toFixed(2),
      median:[photo.median,render.median],spread:[photo.spread,render.spread]
    }
  }
  try{
    for(const id of ['8800','903sh','n95','kg90','a1200']){
      const spec=collection.find(s=>s.id===id), lcd=makeLCD(spec), phone=spec.createPhone(lcd.map)
      const frame=spec.views.lcd
      const root=phone.root
      scene.add(root)
      phone.paint(spec.finishes[0])
      const states=[frame.open??spec.states[0].value]
      if(id==='a1200')states.push(0)
      const result=results[id]={poses:0,idleLeak:0,restoreError:0,outside:0,changed:[]}
      let display
      root.traverse(mesh=>{if(mesh.material?.uniforms?.pixels)display??=mesh})
      try{
        for(const state of states)for(const pose of [[0,0,0],[-13,37,-4],[25,-31,0]]){
          phone.slide(state)
          phone.tick?.(2)
          phone.glow?.(0)
          root.position.set(0,0,0)
          root.rotation.set(frame.pitch??0,frame.yaw??0,frame.roll??0,'ZXY')
          const e=new T.Euler(...pose.map(T.MathUtils.degToRad),'ZXY')
          root.quaternion.premultiply(new T.Quaternion().setFromEuler(e))
          root.updateMatrixWorld(true)
          const closed=id==='a1200'&&state===0
          const center=new T.Vector3(frame.x??0,closed?5.85:frame.y,closed?6.6:frame.z)
          root.position.copy(center.applyQuaternion(root.quaternion)).negate()
          camera.position.z=Math.max(frame.width*height/width,frame.height)*.531/Math.tan(T.MathUtils.degToRad(7.5))
          camera.updateProjectionMatrix()
          lcd.draw({state})
          if(!setPanelPower(root,id,true))throw Error(id+' missing power uniform')
          const on=capture()
          setPanelPower(root,id,false)
          const off=capture()
          result.outside+=outsidePanel(on,off,display)
          if(id==='kg90'&&pose[1]===0)result.sourceMask=await lgComparison(off)
          const panel=lcd.map.image, c=panel.getContext('2d')
          c.save()
          c.resetTransform()
          c.fillStyle='#ff00fe'
          c.fillRect(0,0,panel.width,panel.height)
          c.restore()
          lcd.map.needsUpdate=true
          result.idleLeak+=differences(off,capture())
          lcd.draw({state})
          setPanelPower(root,id,true)
          result.restoreError+=differences(on,capture())
          result.changed.push(differences(on,off))
          result.poses++
        }
        if(result.idleLeak||result.restoreError||result.outside||Math.min(...result.changed)===0)throw Error(id+' '+JSON.stringify(result))
      }finally{scene.remove(root);disposePhone(phone,lcd)}
    }
    return results
  }finally{renderer.dispose()}
})
