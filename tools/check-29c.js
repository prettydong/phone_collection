// On the Vite gallery run playwright-cli run-code --filename=tools/check-29c.js.
// Sample the exact inspection poses at 832 x 912 before image compression.
// Hardware-dependent clipping counts are diagnostics, not physical reflectance.
async page => page.evaluate(async () => {
  const url=performance.getEntriesByType('resource').map(e=>e.name)
    .find(u=>/\/three(?:\.module)?\.js(?:\?|$)/.test(u))
  const T=await import(url)
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {createScene}=await import('/src/studio.js')
  const {disposePhone}=await import('/src/dispose.js')
  const {inspectFinish}=await import('/tools/finish-views.js')
  const {profiles}=await import('/tools/w550i-fit.js')
  const {scene,renderer}=createScene()
  const w=832,h=912,cam=new T.PerspectiveCamera(15,w/h,1,2500)
  const gl=renderer.getContext()
  renderer.setPixelRatio(1)
  renderer.setSize(w,h)
  renderer.debug.onShaderError=()=>{throw Error('Shader compilation failed')}

  function capture(){
    renderer.render(scene,cam)
    const rgba=new Uint8Array(w*h*4)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
    return rgba
  }

  function exposure(phone,open,pose){
    const {root}=phone
    root.position.set(0,0,0)
    root.rotation.set(...pose.map(T.MathUtils.degToRad),'ZXY')
    phone.slide(open)
    phone.focus?.('',1)
    phone.tick?.(2)
    root.updateMatrixWorld(true)
    const point=new T.Vector3(),bounds=new T.Box3(),objects=[]
    root.traverseVisible(n=>{
      if(!n.isMesh||!n.material.visible)return
      const p=n.geometry.attributes.position
      for(let i=0;i<p.count;i++)bounds.expandByPoint(point.fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld))
      objects.push(n)
    })
    const size=bounds.getSize(new T.Vector3()),centre=bounds.getCenter(new T.Vector3())
    root.position.copy(centre).negate()
    const field=Math.max(size.x*h/w,size.y)
    cam.position.z=field*.531/Math.tan(T.MathUtils.degToRad(cam.fov/2))+size.z*.34
    const reach=size.length()+centre.length()
    cam.near=Math.max(1,cam.position.z-reach)
    cam.far=cam.position.z+reach
    cam.updateProjectionMatrix()
    const image=capture(),old=objects.map(n=>n.material)
    // Exclude the background and mixed edges. A second pass marks each
    // opaque piece (including LCD) with a different 12-bit identifier.
    let mask
    try{
      objects.forEach((n,i)=>{
        const code=i+1
        if(code>=4096)throw Error('Too many pieces')
        const r=(code>>8)*16+8,g=((code>>4)&15)*16+8,b=(code&15)*16+8
        n.material=new T.MeshBasicMaterial({
          color:(r<<16)+(g<<8)+b,visible:!old[i].transparent,toneMapped:false,
        })
      })
      mask=capture()
    }finally{
      objects.forEach((n,i)=>{
        if(n.material!==old[i])n.material.dispose()
        n.material=old[i]
      })
    }
    let samples=0,clipped=0,white=0,dark=0
    for(let j=0;j<image.length;j+=4){
      if(image[j+3]!==255||mask[j+3]!==255)continue
      if(mask[j]%16!==8||mask[j+1]%16!==8||mask[j+2]%16!==8)continue
      const code=(mask[j]>>4)*256+(mask[j+1]>>4)*16+(mask[j+2]>>4)
      if(!code||code>objects.length)continue
      const low=Math.min(image[j],image[j+1],image[j+2])
      const peak=Math.max(image[j],image[j+1],image[j+2])
      samples++
      if(peak===255)clipped++
      if(low===255)white++
      if(peak<6)dark++
    }
    if(!samples)throw Error('Empty render')
    return {pose,samples,clipped,white,dark}
  }

  function shoulder(root,id){
    const [y,lo,hi]=id==='k800i'?[-8.949,3.141,8.184]:[-20.36,5.751,8.589]
    const rear=root.children.find(n=>n.isGroup&&Math.abs(n.rotation.y-Math.PI)<.0001)
    const strip=rear.children.find(n=>n.isMesh&&Math.abs(n.position.y-y)<.001)
    if(!strip)throw Error(id+' missing battery gasket')
    const cover=rear.children.filter(n=>n!==strip&&n.isMesh&&n.geometry.type==='BufferGeometry')
    const [above,below]=profiles(cover,rear,[y+.522,y-.522])
    const [gasket]=profiles([strip],rear,[y])
    function halfSpan(lines,z){
      let x=-Infinity
      for(const [a,b] of lines){
        if(z<Math.min(a.z,b.z)||z>Math.max(a.z,b.z)||Math.abs(a.z-b.z)<1e-6)continue
        x=Math.max(x,Math.abs(a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z)))
      }
      return x
    }
    let margin=Infinity
    for(let j=0;j<=256;j++){
      const z=lo+(hi-lo)*j/256
      const edge=Math.min(halfSpan(above,z),halfSpan(below,z))
      const d=edge-halfSpan(gasket,z)
      if(!isFinite(d)||d<0)throw Error(id+' gasket at z='+z+' margin='+d)
      margin=Math.min(margin,d)
    }
    return {sections:257,minInset:+margin.toFixed(5)}
  }

  const result={}
  try{
    for(const id of ['w800i','k800i','t610','7610']){
      const spec=collection.find(s=>s.id===id)
      const lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
      const item=result[id]={views:[]}
      try{
        scene.add(phone.root)
        if(id==='w800i'||id==='k800i'){
          phone.root.updateMatrixWorld(true)
          item.gasket=shoulder(phone.root,id)
        }
        for(const lamp of phone.navLights)lamp.emissiveIntensity=0
        for(const b of phone.buttons.values())if(b.material)b.material.emissiveIntensity=0
        phone.glow?.(0)
        inspectFinish(spec,phone,(_,label,open,pose)=>{
          lcd.draw({state:open})
          item.views.push({label,...exposure(phone,open,pose)})
        })
      }finally{
        scene.remove(phone.root)
        disposePhone(phone,lcd)
      }
    }
  }finally{
    renderer.dispose()
  }
  return result
})
