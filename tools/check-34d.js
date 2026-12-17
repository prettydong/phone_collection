// On a Vite page: playwright-cli run-code --filename=tools/check-34d.js
// Physical section checks. check-33d.js covers clearances while moving.
async page=>page.evaluate(async()=>{
  const source=await(await fetch('/src/studio.js')).text()
  const T=await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const ray=new T.Raycaster(),result={}
  const round=v=>+v.toFixed(3)
  for(const id of ['v3','3310','bold']){
    const spec=collection.find(o=>o.id===id),lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
    const {root}=phone
    try{
      phone.paint(spec.finishes[0]);phone.slide(1);root.updateMatrixWorld(true)
      if(id==='v3'){
        const lid=root.getObjectByName('Flip'),rows=[]
        for(const side of [-1,1]){
          const back=lid.getObjectByName('V3 lid slot '+side)
          const slot=back.parent
          const cast=(u,v)=>{
            const p=slot.localToWorld(new T.Vector3(u,v,3))
            const d=new T.Vector3(0,0,-1).transformDirection(slot.matrixWorld)
            ray.set(p,d)
            return ray.intersectObject(lid,true).find(h=>h.object.material.visible)
          }
          const datum=cast(0,6.13)
          if(!datum||datum.object.parent!==lid)throw Error('Missing lid at receiver end')
          const centre=lid.worldToLocal(slot.getWorldPosition(new T.Vector3()))
          const depths=[]
          for(const y of [-5,-2.5,0,2.5,5]){
            const hit=cast(0,y)
            if(!hit||hit.object.parent!==slot)throw Error('V3 blocked side slot at '+y)
            depths.push(round(hit.distance-datum.distance))
          }
          rows.push({side,pivotDistance:round(centre.y),depths})
        }
        result.v3=rows
      }else if(id==='3310'){
        const shell=root.getObjectByName('3310 rear shell')
        const cover=shell.parent
        const heights={}
        for(const y of [-24,-39,-45,-50.55]){
          const s=[]
          for(const x of [0,5,10,15]){
            ray.set(new T.Vector3(x,y,-25),new T.Vector3(0,0,1))
            const hit=ray.intersectObject(cover,true).find(h=>h.object.material.visible)
            if(!hit)throw Error('Missing rear contour at '+[x,y])
            s.push(round(-hit.point.z))
          }
          heights[y]=s
        }
        result[id]=heights
      }else{
        const carrier=root.getObjectByName('Bold Vodafone print')
        result[id]=['bold_5','bold_hand','bold_5'].map(key=>{
          phone.samplePose(key)
          if(carrier.visible!==(key==='bold_5'))throw Error('Mismatched carrier')
          return carrier.visible
        })
      }
    }finally{disposePhone(phone,lcd)}
  }
  return result
})
