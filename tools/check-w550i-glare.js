// Check where the fascia contributes light. Compare the same frame with
// and without the lens, before compositing, downsampling or JPEG encoding.
async page=>page.evaluate(async()=>{
  const source=await(await fetch('/src/studio.js')).text()
  const T=await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {createScene}=await import('/src/studio.js')
  const {disposePhone}=await import('/src/dispose.js')
  const {setPanelPower}=await import('/src/polarizer.js')
  const {scene,renderer}=createScene()
  const s=collection.find(s=>s.id==='w550i'),lcd=makeLCD(s),phone=s.createPhone(lcd.map)
  const {root}=phone, p=s.views.lcd
  const W=832,H=912,canvas=document.createElement('canvas'),out=[]
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  canvas.width=W;canvas.height=H;renderer.setSize(W,H)
  const camera=new T.PerspectiveCamera(15,W/H,1,950)
  camera.position.z=Math.max(p.width*H/W,p.height)*.531/Math.tan(Math.PI/24)
  root.updateMatrixWorld(true)
  const panel=root.getObjectByName('W550i silver print carrier').parent
  const window=panel.getObjectByName('Clear moulded cover')
  const shoot=on=>{
    window.visible=on
    renderer.render(scene,camera)
    ctx.clearRect(0,0,W,H)
    ctx.drawImage(renderer.domElement,0,0)
    return ctx.getImageData(0,0,W,H).data
  }
  scene.add(root);phone.paint(s.finishes[0]);phone.slide(0);phone.tick?.(2)
  setPanelPower(root,s.id,false)
  try{
    for(const [pitch,yaw,roll] of [[0,0,0],[-13,37,-4],[13,-29,4],[0,60,0]]){
      root.rotation.set(...[pitch,yaw,roll].map(T.MathUtils.degToRad),'ZXY')
      root.position.copy(new T.Vector3(0,p.y,p.z).applyQuaternion(root.quaternion)).negate()
      const bare=shoot(false),glass=shoot(true)
      let shell=0,glint=0,change=0,max=0,outer=0,span=0
      const rows=[]
      const gap=(x,y)=>{
        for(let d=1;d<=40;d++)for(const dir of [-1,1]){
          const k=4*(y*W+x+d*dir)
          if(bare[k]<132||bare[k]-bare[k+1]<=67||bare[k]-bare[k+2]<=90)return d
        }
        return 41
      }
      for(let j=0;j<H;j++)for(let i=0;i<W;i++){
        const k=4*(j*W+i)
        const delta=Math.max(...[0,1,2].map(c=>glass[k+c]-bare[k+c]))
        if(delta>=5)change++
        if(bare[k+3]>250&&bare[k]>=132&&bare[k]-bare[k+1]>67&&bare[k]-bare[k+2]>90){
          shell++
          if(delta>=5){
            glint++
            if(yaw===0&&j>164&&j<672&&(i<170||i>662)){
              const thickness=gap(i,j)
              if(thickness>span){span=thickness;rows.push([i,j])}
              if(thickness>2)outer++
            }
            max=Math.max(max,delta)
          }
        }
      }
      if(!change||!shell||outer)throw Error('Fascia reflection '+JSON.stringify({pitch,yaw,change,shell,outer,span}))
      out.push({pitch,yaw,change,shell,glint,max,...(yaw===0?{outer,span,guide:rows.slice(0,5)}:{})})
    }
    return out
  }finally{
    scene.remove(root);disposePhone(phone,lcd)
    scene.environment.dispose();renderer.dispose()
  }
})
