// On a Vite page, run playwright-cli run-code --filename=tools/check-29b.js
// These are screen-space exposure samples, not measurements of reflectance.
// Assign each pixel of the lit render to the first opaque material below
// glass and print. The LCD, empty pixels and mixed boundary IDs are omitted.
async page => page.evaluate(async () => {
  const source = await (await fetch('/src/studio.js')).text()
  const T = await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const { collection } = await import('/src/collection.js')
  const { makeLCD } = await import('/src/lcd.js')
  const { createScene } = await import('/src/studio.js')
  const { disposePhone } = await import('/src/dispose.js')
  const { inspectFinish } = await import('/tools/finish-views.js')
  const { scene,renderer } = createScene()
  const camera = new T.PerspectiveCamera(15,832/912,1,3000)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d',{willReadFrequently:true})
  const result = {}, rad = T.MathUtils.degToRad

  function capture() {
    renderer.render(scene,camera)
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(renderer.domElement,0,0)
    return ctx.getImageData(0,0,canvas.width,canvas.height).data
  }

  function mask(root) {
    const excluded = new T.MeshBasicMaterial({color:0,toneMapped:false})
    const transparent = new T.MeshBasicMaterial({visible:false})
    const encoded = new Map(), changes = []
    root.traverse(node=>{
      if (!node.isMesh || !node.material.visible || !node.material.colorWrite) return
      const m = node.material
      if (m.uniforms?.pixels || m.transparent) {
        changes.push([node,m,m.uniforms?.pixels ? excluded : transparent])
        return
      }
      if (!encoded.has(m)) {
        const id = encoded.size+1
        if (id>255) throw Error('Too many materials for this mask')
        const code = ((id&15)*16+8)*65536 + ((id>>4)*16+8)*256 + 8
        encoded.set(m,new T.MeshBasicMaterial({color:code,toneMapped:false}))
      }
      changes.push([node,m,encoded.get(m)])
    })
    try {
      for (const [node,,flat] of changes) node.material=flat
      const pixels=capture()
      return {pixels,codes:new Map([...encoded].map(([mat,flat])=>[flat.color.getHex(),mat]))}
    } finally {
      for (const [node,mat] of changes) node.material=mat
      for (const flat of encoded.values()) flat.dispose()
      transparent.dispose()
      excluded.dispose()
    }
  }

  function inspect(id,phone,state,pose,width=832,height=912) {
    const root=phone.root
    phone.slide(state)
    phone.tick?.(2)
    phone.glow?.(0)
    root.position.set(0,0,0)
    root.rotation.set(...pose.map(rad),'ZXY')
    root.updateMatrixWorld(true)
    const point=new T.Vector3(), bounds=new T.Box3()
    root.traverseVisible(node=>{
      if(!node.isMesh || !node.material.visible)return
      const p=node.geometry.attributes.position
      for(let i=0;i<p.count;i++)bounds.expandByPoint(point.fromBufferAttribute(p,i).applyMatrix4(node.matrixWorld))
    })
    const size=bounds.getSize(new T.Vector3())
    root.position.copy(bounds.getCenter(point)).negate()
    canvas.width=width
    canvas.height=height
    renderer.setSize(width,height)
    // The additional straight-on exposure is framed independently.
    const front=width===508
    camera.fov=front?16:15
    camera.aspect=width/height
    camera.position.z=Math.max(size.y,size.x/camera.aspect)*(front ? .547 : .531)/
      Math.tan(rad(camera.fov/2))+size.z*(front ? .42 : .34)
    camera.updateProjectionMatrix()
    const rgb=capture(), {pixels,codes}=mask(root)
    const tracked = {8800:'e2e5e7',kg90:'dedee1',n95:'e3e6e9'}[id]
    const target=front?'282930':tracked
    const counts=new Uint32Array(256), targetCodes=new Set()
    const panelCodes=new Set(), capCodes=new Set(), hingeCodes=new Set()
    const keyMaterials=new Set([...phone.buttons].filter(([key])=>key.startsWith('key:')).map(([,b])=>b.material))
    const hinge=root.getObjectByName('A1200 hinge barrel')?.children[0].material
    for(const [code,m] of codes) {
      const color=m.color?.getHexString()
      if(target && color===target && (!front || m.roughness===.286))targetCodes.add(code)
      if(id==='kg90'&&color==='07070a')panelCodes.add(code)
      if(keyMaterials.has(m))capCodes.add(code)
      if(hinge && m===hinge)hingeCodes.add(code)
    }
    const maskLuma=new Uint32Array(256),capLuma=new Uint32Array(256)
    let hingeArea=0,hingeWhite=0
    let area=0,white=0,black=0,red=0,metal=0,metalWhite=0,metalBlack=0
    for(let i=0;i<pixels.length;i+=4){
      if(pixels[i+3]!==255 || rgb[i+3]!==255) continue
      const code=pixels[i]*65536+pixels[i+1]*256+pixels[i+2]
      if(!codes.has(code))continue
      const r=rgb[i],g=rgb[i+1],b=rgb[i+2]
      const bright=Math.min(r,g,b)>=248, dark=Math.max(r,g,b)<=8
      area++
      if(bright)white++
      if(dark)black++
      if(r>=252&&Math.max(g,b)<=132)red++
      const luma=Math.round(.213*r+.715*g+.072*b)
      if(panelCodes.has(code))maskLuma[luma]++
      if(capCodes.has(code))capLuma[luma]++
      if(hingeCodes.has(code)){hingeArea++;if(bright)hingeWhite++}
      if(!targetCodes.has(code))continue
      metal++
      if(bright)metalWhite++
      if(dark)metalBlack++
      counts[luma]++
    }
    if(!area || (target&&!metal))throw Error('Missing material mask on '+id)
    const sample={pose,state,area,white,black,red}
    function levels(histogram){
      const area=histogram.reduce((n,x)=>n+x,0)
      if(!area)return []
      const percentiles=[]
      let sum=0
      for(const [i,count] of histogram.entries()){
        sum+=count
        while(percentiles.length<3&&sum>=[.1,.5,.9][percentiles.length]*area)percentiles.push(i)
      }
      return percentiles
    }
    if(target)sample.finish={color:target,area:metal,white:metalWhite,black:metalBlack,percentiles:levels(counts)}
    if(id==='kg90'&&pose[1]===70)sample.gloss={blackPanel:levels(maskLuma),keycaps:levels(capLuma)}
    if(hingeArea)sample.hinge={area:hingeArea,white:hingeWhite}
    return sample
  }

  try {
    for (const id of ['8800','903sh','n95','kg90','a1200']) {
      const spec=collection.find(item=>item.id===id)
      const lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
      scene.add(phone.root)
      const row=result[id]=[]
      try {
        inspectFinish(spec,phone,(_index,_label,state,pose)=>{
          lcd.draw({state})
          row.push(inspect(id,phone,state,pose))
        })
        if(id==='8800')row.push(inspect(id,phone,0,[0,180,0],508,714))
      } finally {
        scene.remove(phone.root)
        disposePhone(phone,lcd)
      }
    }
    return result
  } finally {renderer.dispose()}
})
