// From a Vite page: playwright-cli run-code --filename=tools/check-35b-lights.js
// Test an isolated lamp at full stroke and compare its projected image
// with the physical support, rendered using the same camera and depth.
async page=>page.evaluate(async()=>{
  const src=await (await fetch('/src/studio.js')).text()
  const T=await import(src.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {createScene}=await import('/src/studio.js')
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const {dimReflections}=await import('/src/key-lighting.js')
  const {scene,renderer}=createScene()
  const W=416,H=456,cam=new T.PerspectiveCamera(15,W/H,1,500)
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  renderer.setSize(W,H)
  canvas.width=W
  canvas.height=H
  function snap(){
    renderer.render(scene,cam)
    ctx.clearRect(0,0,W,H)
    ctx.drawImage(renderer.domElement,0,0)
    return ctx.getImageData(0,0,W,H).data
  }
  const key=new T.MeshBasicMaterial({color:0xff0000,toneMapped:false})
  const other=new T.MeshBasicMaterial({color:0x000000,toneMapped:false})
  const skip=new T.MeshBasicMaterial({visible:false})
  const result={}
  const controls={'8800':['key:5',23],n95:['key:5',27],kg90:['key:5',25],
    '903sh':['exit',22],a1200:['clear',21]}
  try{
    for(const [id,[action,field]] of Object.entries(controls)){
      const spec=collection.find(s=>s.id===id),lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
      const {root}=phone,actuator=phone.buttons.get(action)
      let restore
      const changed=[]
      try{
        phone.paint(spec.finishes[0])
        phone.slide(1)
        phone.glow?.(0)
        scene.add(root)
        root.updateMatrixWorld(true)
        const lamps=[],support=new Set()
        const solid=m=>m.isMesh&&m.material.visible&&m.material.colorWrite&&!m.material.transparent
        actuator.key.traverseVisible(m=>{
          if(solid(m))support.add(m)
          if(m.isMesh&&m.material.emissive?.getHex())lamps.push(m.material)
        })
        // Motorola lights the green symbol printed on the fixed fascia.
        if(id==='a1200'){
          const ray=new T.Raycaster()
          root.traverseVisible(m=>{
            if(m.material?.emissive?.getHex()!==0x46ff9a)return
            lamps.push(m.material)
            m.getWorldPosition(ray.ray.origin)
            ray.ray.direction.set(0,0,-1)
            support.clear()
            support.add(ray.intersectObject(root,true).find(h=>solid(h.object)).object)
          })
        }
        restore=dimReflections(root)
        root.rotation.set(...[26,-48,-6].map(T.MathUtils.degToRad),'ZXY')
        root.updateMatrixWorld(true)
        const bounds=new T.Box3().setFromObject(actuator.key,true)
        root.position.copy(bounds.getCenter(new T.Vector3())).negate()
        const size=new T.Box3().setFromObject(root,true).getSize(new T.Vector3())
        cam.position.z=field*.531/Math.tan(Math.PI/24)+size.z*.34
        actuator.key.position.z=-(actuator.depth??.135)
        for(const m of lamps)m.emissiveIntensity=0
        const off=snap()
        for(const m of lamps)m.emissiveIntensity=m===actuator.material?1.15:.88
        const on=snap()
        restore()
        restore=null
        root.traverseVisible(m=>{
          if(!m.isMesh)return
          changed.push([m,m.material])
          m.material=solid(m)?support.has(m)?key:other:skip
        })
        const mask=snap()
        let active=0,outside=0
        // Reject shifts of 12 codes or less. Allow one pixel for MSAA,
        // and never wrap a neighbour across the side of the viewport.
        for(let i=0;i<mask.length;i+=4){
          if(Math.max(Math.abs(off[i]-on[i]),Math.abs(off[i+1]-on[i+1]),Math.abs(off[i+2]-on[i+2]))<=12)continue
          active++
          let near=false
          const row=Math.floor(i/4/W),col=i/4%W
          for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
            if(row+y<0||row+y>=H||col+x<0||col+x>=W)continue
            if(mask[i+4*(y*W+x)]>32)near=true
          }
          if(!near)outside++
        }
        if(!active||outside)throw Error(id+' lamp pixels '+JSON.stringify({active,outside}))
        result[id]={active,outside}
      }finally{
        for(const [mesh,material] of changed)mesh.material=material
        restore?.()
        scene.remove(root)
        disposePhone(phone,lcd)
      }
    }
  }finally{
    for(const m of [key,other,skip])m.dispose()
    renderer.dispose()
  }
  return result
})
