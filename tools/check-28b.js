// Run with playwright-cli run-code --filename=tools/check-28b.js on a Vite page.
// All geometry readings refer to the posed model, in millimetres.
async page => page.evaluate(async () => {
  const source = await (await fetch('/src/studio.js')).text()
  const T = await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const { collection } = await import('/src/collection.js')
  const { makeLCD } = await import('/src/lcd.js')
  const { createScene } = await import('/src/studio.js')
  const { disposePhone } = await import('/src/dispose.js')
  const { inspectWindowEdge } = await import('/tools/window-edge-views.js')
  const ray = new T.Raycaster(), results = {}
  const round = n => Number(n.toFixed(5))
  function cast(frame, objects, x, y, sign = 1) {
    ray.ray.origin.set(x,y,4*sign).applyMatrix4(frame.matrixWorld)
    ray.ray.direction.set(0,0,-sign).transformDirection(frame.matrixWorld)
    const hit = ray.intersectObjects(objects,false)[0]
    return hit && { mesh:hit.object, z:(4-hit.distance)*sign }
  }

  // Mirror the crown applied by the vertex shader in src/lens.js.
  // Work on a private geometry so a test never changes a displayed phone.
  function glassSurface(cover) {
    const copy = cover.clone()
    copy.geometry = cover.geometry.clone()
    const pos = copy.geometry.attributes.position
    const { halfSize, thickness } = copy.material.uniforms
    for (let i=0; i<pos.count; i++) {
      const u = pos.getX(i)/halfSize.value.x, v = pos.getY(i)/halfSize.value.y
      const z = pos.getZ(i)
      const t = T.MathUtils.smoothstep(z/thickness.value,-.724,-.431)
      pos.setZ(i,z+t*(.154-.089*u*u-.055*v*v-.031*u**6-.014*v**6))
    }
    copy.geometry.computeBoundingSphere()
    return copy
  }

  function measureGlass(id, panel, cover, opaque) {
    const frame = glassSurface(cover)
    try {
      const intoFrame = frame.matrixWorld.clone().invert()
      const center = panel.getWorldPosition(new T.Vector3()).applyMatrix4(intoFrame)
      const { width, height } = panel.geometry.parameters
      const activeBottom = center.y - height/2
      const { halfSize, thickness } = frame.material.uniforms
      const { x:w, y:h } = halfSize.value
      const near = opaque.filter(mesh => {
        const geometry = mesh.geometry
        if (!geometry.boundingBox) geometry.computeBoundingBox()
        const b = geometry.boundingBox.clone().applyMatrix4(intoFrame.clone().multiply(mesh.matrixWorld))
        return b.max.z >= -thickness.value-1.33 && b.min.y < activeBottom+.1 && b.max.y > -h-1
      })
      let samples=0, overlaps=0, nearest=Infinity
      // Four transverse locations from the centre towards the corner.
      // Ignore points beyond the round outline, where no lens is present.
      for (const x of [0,.7*w,.911*w,w-.35]) {
        const bow = id==='kg90' ? 1.27*(x/w)**2 : 0
        for (let i=0; i<125; i++) {
          const y = -h+bow+.002+i*.005
          const glass = cast(frame,[frame],x,y,-1)
          const support = cast(frame,near,x,y)
          if (!glass || !support) continue
          samples++
          const separation = glass.z-support.z
          if (separation < -.001) overlaps++
          nearest = Math.min(nearest,separation)
        }
      }
      let clipped=0, bright=0
      for (let j=-24; j<=24; j++) {
        const x = center.x + (width/2-.28)*j/24
        if (cast(frame,near,x,activeBottom+.069)?.mesh !== panel) clipped++
        const ink = cast(frame,near,x,activeBottom-.204)
        if (!ink || ink.mesh.material.color?.r>.31) bright++
      }
      if (!samples || overlaps || clipped || bright) throw Error(id+' lower edge '+JSON.stringify({samples,overlaps,clipped,bright}))
      return { samples, overlaps, nearest:round(nearest), activePoints:49, clipped, bright }
    } finally { frame.geometry.dispose() }
  }

  function measureInk(markings, opaque) {
    let tested=0, hidden=0, low=Infinity, high=-Infinity
    for (const mark of markings) {
      const canvas = mark.material.map.image, w = canvas.width, h = canvas.height
      const {width,height} = mark.geometry.parameters
      const rgba = canvas.getContext('2d').getImageData(0,0,w,h).data
      const region = new T.Box3().setFromObject(mark,true).expandByScalar(.3)
      const near = opaque.filter(m=>region.intersectsBox(new T.Box3().setFromObject(m,true)))
      for (let j=0; j<h; j+=Math.ceil(h/85)) for (let i=0; i<w; i+=Math.ceil(w/87)) {
        if (rgba[(j*w+i)*4+3]<128) continue
        const hit = cast(mark,near,((i+.5)/w-.5)*width,(.5-(j+.5)/h)*height)
        tested++
        if (!hit || hit.z>.001) hidden++
        if (hit) {
          low=Math.min(low,-hit.z)
          high=Math.max(high,-hit.z)
        }
      }
    }
    if (!tested || hidden || high>.025) throw Error('Ink coverage '+JSON.stringify({tested,hidden,low,high}))
    return {tested,hidden,min:round(low),max:round(high)}
  }

  // Reproduce the last frame of the N95 edge inspection. Read its alpha
  // before compositing, then identify which part is visible in the joint.
  function n95Edge(root, angles, target) {
    const {renderer,scene} = createScene()
    const width=832,height=912
    try {
      renderer.setSize(width,height)
      scene.add(root)
      root.rotation.set(...angles.map(T.MathUtils.degToRad),'ZXY')
      const center = new T.Vector3(target.x,target.y,target.z).applyQuaternion(root.quaternion)
      root.position.copy(center).negate()
      const camera = new T.PerspectiveCamera(15,width/height,1,400)
      camera.position.z = Math.max(target.width*height/width,target.height)*.531/Math.tan(T.MathUtils.degToRad(7.5))
      renderer.render(scene,camera)
      const canvas=document.createElement('canvas')
      canvas.width=width
      canvas.height=height
      const ctx=canvas.getContext('2d')
      ctx.drawImage(renderer.domElement,0,0)
      const pixels=ctx.getImageData(0,0,width,height).data
      let nonOpaque=0, white=0, trayRays=0
      for(let j=0; j<height; j++)for(let i=0; i<width; i++){
        const k=4*(j*width+i)
        if(pixels[k+3]<255) nonOpaque++
        if(i>=width*.31) continue
        if(Math.min(pixels[k],pixels[k+1],pixels[k+2])>224) white++
      }
      // The white strip in the original capture ran down the left of
      // the image. Its projection moves about 0.096 px per scanline.
      for(let j=0; j<height; j+=89){
        const i=32+j*.096
        ray.setFromCamera(new T.Vector2((i+.5)*2/width-1,1-(j+.5)*2/height),camera)
        const hit=ray.intersectObject(root,true).find(h=>h.object.material.visible&&!h.object.material.transparent)
        if(hit?.object.name==='N95 tray beneath slider')trayRays++
      }
      if(nonOpaque || trayRays!==11)throw Error('N95 side joint '+JSON.stringify({nonOpaque,trayRays}))
      return {width,height,nonOpaque,white,trayRays}
    } finally { scene.remove(root); renderer.dispose() }
  }

  for(const id of ['8800','903sh','n95','kg90','a1200']){
    const s=collection.find(item=>item.id===id)
    const lcd=makeLCD(s), phone=s.createPhone(lcd.map)
    try {
      const angles=[]
      inspectWindowEdge(s,(i,label,open,pose,part)=>angles.push({open,pose,part}))
      const {open,pose,part}=angles[2]
      phone.paint(s.finishes[0])
      phone.slide(open)
      phone.glow?.(s.light??0)
      phone.tick?.(2)
      lcd.draw({state:open})
      phone.root.updateMatrixWorld(true)
      const covers=[],opaque=[],marks=[]
      let panel
      phone.root.traverseVisible(mesh=>{
        if(!mesh.isMesh || !mesh.material.visible || !mesh.material.colorWrite)return
        if(mesh.material.uniforms?.pixels)panel??=mesh
        if(mesh.name==='Clear moulded cover')covers.push(mesh)
        if(!mesh.material.transparent)opaque.push(mesh)
        if(mesh.geometry.type==='PlaneGeometry'&&mesh.material.map?.image){
          const q=mesh.getWorldPosition(new T.Vector3())
          if((id==='a1200'&&Math.abs(q.y+57.4)<1)||(id==='903sh'&&Math.abs(q.y-27.04)<1))marks.push(mesh)
        }
      })
      const cover=cast(panel,covers,0,0).mesh
      const result=results[id]=measureGlass(id,panel,cover,opaque)
      if(id==='a1200'||id==='903sh')result.ink=measureInk(marks,opaque)
      if(id==='n95')result.side=n95Edge(phone.root,pose,part)
    } finally {disposePhone(phone,lcd)}
  }
  return results
})
