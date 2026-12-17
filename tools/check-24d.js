// Run on a project Vite page with playwright-cli run-code --filename=tools/check-24d.js.
// Measure the stroke of independent keys. V3 uses a flexible common sheet.
async page=>page.evaluate(async()=>{
  const source=await(await fetch('/src/studio.js')).text()
  const T=await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const solid=o=>o.isMesh && o.material.visible && o.material.colorWrite && !o.material.transparent
  const box=o=>new T.Box3().setFromObject(o,true)
  const up=new T.Vector3(0,0,1),down=up.clone().negate()
  const rc=new T.Raycaster(),pt=new T.Vector3()
  const results={}
  const {dialCells}=await import('/src/handsets/iphone-screen.js')
  for(const id of ['3310','v70','bold','v3','iphone']){
    const spec=collection.find(s=>s.id===id),lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
    try{
      phone.paint(spec.finishes[0]);phone.slide(1)
      const {root}=phone
      root.updateMatrixWorld(true)
      if(id==='iphone'){
        // Confirm touch pickup at the displayed pixel, including the
        // offset between the LCD and the external glass at an angle.
        phone.slide(0)
        lcd.draw({dial:true,state:0})
        const touch=phone.root.getObjectByName('iPhone touch surface')
        const panel=touch.parent.children.find(o=>o.material?.uniforms?.pixels)
        const pressure=panel.material.uniforms.touchPressure,box=panel.material.uniforms.touchRect
        const ray=new T.Raycaster(),poses=[[0,0,0],[24,-17,0],[16,8,0],[-32,39,7]]
        let error=0,hits=0,feedback=0
        for(const angles of poses){
          phone.root.rotation.set(...angles.map(T.MathUtils.degToRad),'ZXY')
          phone.root.updateMatrixWorld(true)
          for(const {x,y,width,height,id} of dialCells){
            const a=x+width/2,b=y+height/2
            const centre=new T.Vector3((a/320-.5)*49.32,.07+(.5-b/480)*73.98,panel.position.z).applyMatrix4(phone.root.matrixWorld)
            const eye=new T.Vector3(0,0,145)
            ray.set(eye,centre.sub(eye).normalize())
            const hit=ray.intersectObject(phone.root,true).find(h=>h.object.visible)
            if(hit?.object!==touch||touch.userData.action(hit.uv,0)!==id)throw Error(id+' touch missed at '+angles)
            error=Math.max(error,Math.hypot(a-320*hit.uv.x,b-480*(1-hit.uv.y)));hits++
            const button=phone.buttons.get(id);button.key.position.z=-button.depth;phone.tick()
            if(pressure.value!==1||box.value.toArray().some((v,i)=>v!==[x,y,width,height][i]))throw Error(id+' wrong feedback')
            button.key.position.z=0;phone.tick()
            if(pressure.value!==0)throw Error(id+' still highlighted')
            feedback++
          }
        }
        results[id]={poses:poses.length,hits,feedback,errorPixels:+error.toFixed(6)}

        continue
      }
      if(id==='v3'){
        // Raycast the depressed membrane itself. The invisible hit
        // rectangles are not the moving metal surface.
        const foil=root.getObjectByName("Backlit etched foil")
        const under=foil.parent.children.filter(o=>o!==foil&&solid(o)&&Math.abs(o.position.y-foil.position.y)<.001)
        const total={keys:0,samples:0,overlap:0,minClearance:Infinity,worst:""}
        for(const [name,b] of phone.buttons){
          if(!name.startsWith('key:'))continue
          b.key.position.z=-b.depth
          phone.tick()
          const centre=b.key.getWorldPosition(new T.Vector3())
          const {width,height}=b.key.children[0].geometry.parameters
          let tested=0
          for(let i=0;i<25;i++)for(let j=0;j<25;j++){
            pt.set(centre.x+width*(i/24-.5),centre.y+height*(j/24-.5),centre.z+1)
            rc.set(pt,down)
            const arch=rc.intersectObject(foil,false)[0],bed=rc.intersectObjects(under,false)[0]
            if(!arch||!bed)continue
            const gap=arch.point.z-bed.point.z
            if(gap<=0)total.overlap++
            if(gap<total.minClearance){total.minClearance=+gap.toFixed(5);total.worst=name}
            tested++
          }
          b.key.position.z=0;phone.tick()
          if(!tested)throw Error(name+' membrane area has no valid sample')
          total.keys++;total.samples+=tested
        }
        results[id]=total

        continue
      }
      const all=[]
      root.traverseVisible(o=>{if(solid(o))all.push([o,box(o)])})
      const total={keys:0,samples:0,overlap:0,minClearance:Infinity,worst:null}
      for(const [name,b] of phone.buttons){
        if(id==='bold'?b.key.parent?.name!=='QWERTY deck':!name.startsWith('key:'))continue
        const moving=[],bb=new T.Box3()
        b.key.traverseVisible(o=>{if(solid(o)){moving.push(o);bb.union(box(o))}})
        const depth=b.depth??.135
        const search=bb.clone();search.min.z-=depth+1
        const fixed=all.filter(([o,bounds])=>!moving.includes(o)&&search.intersectsBox(bounds)).map(t=>t[0])
        let tested=0
        for(let i=0;i<25;i++)for(let j=0;j<25;j++){
          pt.set(T.MathUtils.lerp(bb.min.x,bb.max.x,(i+.5)/25),
            T.MathUtils.lerp(bb.min.y,bb.max.y,(j+.5)/25),search.min.z)
          rc.set(pt,up)
          const key=rc.intersectObjects(moving,false)[0]
          if(!key)continue
          pt.z=bb.max.z+1;rc.set(pt,down)
          const support=rc.intersectObjects(fixed,false)[0]
          if(!support)continue
          const gap=key.point.z-support.point.z-depth
          if(gap<=0)total.overlap++
          if(gap<total.minClearance){
            total.minClearance=gap
            total.worst=[name,support.object.name||support.object.material.color?.getHexString(),...pt.toArray().map(v=>+v.toFixed(4))]
          }
          tested++
        }
        if(!tested)throw Error(id+': no support sampled for '+name)
        total.samples+=tested
        total.keys++
      }
      total.minClearance=+total.minClearance.toFixed(5)
      results[id]=total
    }finally{disposePhone(phone,lcd)}
  }
  for(const [name,r] of Object.entries(results)){
    if(r.overlap || r.minClearance<=0)throw Error(name+' key intersection '+JSON.stringify(r))
  }
  return results
})
