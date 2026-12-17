// Run with playwright-cli run-code --filename=tools/check-33d.js on the Vite origin.
// Test the stationary returns against the moving shells, in millimetres.
// A missed ray means there was no pair of faces along that line.
async page=>page.evaluate(async()=>{
  const source=await(await fetch('/src/studio.js')).text()
  const T=await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const ray=new T.Raycaster(),v=new T.Vector3()
  const readings={}
  function test(id,measure){
    const spec=collection.find(o=>o.id===id),lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
    try{
      phone.paint(spec.finishes[0])
      readings[id]=measure(phone)
    }finally{disposePhone(phone,lcd)}
  }
  function record(s,gap,location){
    s.rays++
    if(gap<-.001)s.interferences++
    if(gap<s.gap){s.gap=+gap.toFixed(4);s.worst=location}
  }
  test('v3',phone=>{
    const base=phone.root.getObjectByName('Motorola RAZR V3')
    const lid=base.getObjectByName('Flip')
    const all=[]
    lid.traverseVisible(o=>{if(o.isMesh&&o.material.colorWrite)all.push(o)})
    const stats={rays:0,interferences:0,gap:Infinity}
    const samples=[]
    phone.slide(0)
    phone.root.updateMatrixWorld(true)
    // Pick the inner faces of both rails, including their steep turns.
    for(const s of [-1,1]){
      const name='V3 '+(s<0?'left':'right')+' side '
      const parts=['rail','shoulder'].map(part=>base.getObjectByName(name+part))
      for(let d=65.5;d<77;d+=.39)for(let z=-.08;z<=5.2;z+=.32){
        ray.set(base.localToWorld(v.set(0,-d,z)),new T.Vector3(s,0,0))
        const h=ray.intersectObjects(parts,false)[0]
        if(h)samples.push([s,d,z,h.distance])
      }
    }
    // The overhang sweeps past the nose during the first few degrees.
    const stops=[...Array.from({length:37},(_,i)=>i/36),...Array.from({length:15},(_,i)=>(i+1)/510)]
    for(const t of stops){
      phone.slide(t);phone.root.updateMatrixWorld(true)
      const bounds=all.map(o=>new T.Box3().setFromObject(o))
      for(const [s,d,z,width] of samples){
        ray.set(base.localToWorld(v.set(32*s,-d,z)),new T.Vector3(-s,0,0))
        const parts=all.filter((o,i)=>ray.ray.intersectsBox(bounds[i]))
        const h=ray.intersectObjects(parts,false)[0]
        if(h&&h.distance<13)record(stats,width+h.distance-32,[s,d,z,t,h.object.name])
      }
    }
    return {...stats,positions:stops.length,sections:samples.length}
  })
  test('3310',phone=>{
    const root=phone.root,foot=root.getObjectByName('3310 connector assembly')
    const lid=root.getObjectByName('3310 rear shell')
    const fixed=foot.children.filter(o=>/^3310 (lower catch|connector return)/.test(o.name))
    const stats={rays:0,interferences:0,gap:Infinity}
    phone.slide(1);root.updateMatrixWorld(true)
    const inverse=foot.matrixWorld.clone().invert()
    const samples=[]
    for(let x=-20.64;x<20.7;x+=.645)for(let z=-1.35;z>=-6.8;z-=.8){
      ray.set(foot.localToWorld(v.set(x,-12,z)),new T.Vector3(0,0,1))
      const h=ray.intersectObjects(fixed,false)[0]
      if(h)samples.push([x,z,h.point.applyMatrix4(inverse).y])
    }
    for(let i=0;i<=36;i++){
      phone.slide(1-i/36);root.updateMatrixWorld(true)
      const box=new T.Box3().setFromObject(lid,true)
      const inverse=foot.matrixWorld.clone().invert()
      for(const [x,z,base] of samples){
        ray.set(foot.localToWorld(v.set(x,10,z)),new T.Vector3(0,0,-1))
        if(!ray.ray.intersectsBox(box))continue
        const hit=ray.intersectObject(lid,false)[0]
        if(hit)record(stats,base-hit.point.applyMatrix4(inverse).y,[i,x,z])
      }
    }
    return {...stats,positions:37,sections:samples.length}
  })
  test('bold',phone=>{
    const light=phone.root.getObjectByName('Bold trackball crown').material
    const levels=['bold_5','bold_hand','bold_5'].map(k=>{phone.samplePose(k);return light.emissiveIntensity})
    if(levels[1]<=levels[0]||levels[0]!==levels[2])throw Error('Trackball light did not follow the reference')
    return {levels}
  })
  for(const s of [readings.v3,readings['3310']])
    if(!s.rays||s.interferences)throw Error(JSON.stringify(readings))
  return readings
})
