// Run on a Vite page with playwright-cli run-code --filename=tools/check-motion-d.js
// All distances are in model mm. The pairs below belong to distinct
// assemblies. This is a regression check, not a whole-phone collision proof.
async page=>page.evaluate(async()=>{
  const src=await(await fetch('/src/studio.js')).text()
  const T=await import(src.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const ray=new T.Raycaster(),v=new T.Vector3()
  const mm=x=>+x.toFixed(5)
  const solid=o=>o.isMesh&&o.material.visible&&o.material.colorWrite&&!o.material.transparent
  const named=(root,name)=>{
    const o=root.getObjectByName(name)
    if(!o)throw Error('Missing part '+name)
    return o
  }
  const point=(frame,x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(frame.matrixWorld)
  const vector=(frame,x,y,z)=>new T.Vector3(x,y,z).transformDirection(frame.matrixWorld)
  function vertices(part,frame){
    const matrix=frame.matrixWorld.clone().invert().multiply(part.matrixWorld)
    const {index,attributes:{position:p}}=part.geometry,points=[]
    for(let i=0;i<(index?.count??p.count);i++)
      points.push(new T.Vector3().fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(matrix))
    return points
  }
  function move(phone,fraction){
    phone.slide(fraction)
    phone.root.updateMatrixWorld(true)
  }
  // The following intervals are only used for a single, closed,
  // locally convex component. Both hits must lie on the same solid.
  function section(frame,part,x,y){
    ray.set(point(frame,x,y,16),vector(frame,0,0,-1))
    const top=ray.intersectObject(part,false)[0]
    if(!top)return null
    ray.set(point(frame,x,y,-16),vector(frame,0,0,1))
    const bottom=ray.intersectObject(part,false)[0]
    if(!bottom)return null
    return [bottom.distance-16,16-top.distance]
  }
  const intervalGap=(a,b)=>Math.max(a[0],b[0])-Math.min(a[1],b[1])
  const stats=()=>({pairs:0,intersections:0,minimum:Infinity})
  function record(s,gap,where){
    s.pairs++
    if(gap<-.001)s.intersections++
    if(gap<s.minimum){s.minimum=mm(gap);s.at=where}
  }
  const checked=s=>{
    if(!s.pairs||!Number.isFinite(s.minimum)||s.intersections||s.minimum<=0)
      throw Error('Unverified or intersecting sections '+JSON.stringify(s))
    return s
  }
  // The spindle rotates around the X axis. The maximum projected
  // radius of a moving cylinder bounds its whole swept volume. For a
  // bushing use the shortest distance to an actual polygon edge, not
  // the radius of the vertices at its two ends.
  function shaftFit(frame,fixed){
    const local=name=>vertices(named(frame,name),frame)
    const reach=points=>Math.max(...points.map(p=>Math.abs(p.x)))
    const radius=points=>Math.max(...points.map(p=>Math.hypot(p.y,p.z)))
    const axle=local('V3 axle'),barrel=local('V3 rotating barrel')
    const fixedGaps=fixed.map(part=>{
      const near=Math.min(...vertices(part,frame).map(p=>Math.abs(p.y)))
      return mm(near-radius(barrel))
    })
    const ends=[]
    for(const sign of [-1,1]){
      const liner=local('V3 end bushing '+sign)
      let bore=Infinity
      for(let i=0;i<liner.length;i+=3)for(let k=0;k<3;k++){
        const a=liner[i+k],b=liner[i+(k+1)%3],dy=b.y-a.y,dz=b.z-a.z
        const t=T.MathUtils.clamp(-(a.y*dy+a.z*dz)/(dy*dy+dz*dz||1),0,1)
        bore=Math.min(bore,Math.hypot(a.y+t*dy,a.z+t*dz))
      }
      const inner=points=>Math.min(...points.map(p=>sign*p.x))
      ends.push({sign,radial:mm(bore-radius(axle)),barrel:mm(inner(liner)-reach(barrel)),
        engagement:mm(reach(axle)-inner(liner)),
        foot:mm(inner(local('V3 hinge foot '+sign))-reach(axle)),
        shoulder:mm(inner(local('V3 end shoulder '+sign))-reach(axle))})
    }
    const touching=new T.Box3().setFromPoints(vertices(fixed[1],frame)).min.z-
      new T.Box3().setFromPoints(vertices(fixed[0],frame)).max.z
    const out={fixedGaps,ends,fixedJoint:mm(touching)}
    if(fixedGaps.some(gap=>gap<=0)||Math.abs(touching)>.001||
       ends.some(e=>Math.min(e.radial,e.barrel,e.engagement,e.foot,e.shoulder)<=0))
      throw Error('V3 spindle fit '+JSON.stringify(out))
    return out
  }
  function hinge(phone){
    move(phone,0)
    const lid=named(phone.root,'Flip'),frame=lid.parent
    const moving=named(lid,'V3 moving bridge')
    const fixed=[named(frame,'V3 fixed bridge'),named(frame,'V3 bridge cap')]
    const shaft=shaftFit(frame,fixed)
    const box=new T.Box3().setFromPoints(vertices(moving,frame))
    const positions=[0,.001,.003,.006,.009,.012,.015,.018,.021,.024,.027,.03,.05,.1,.25,.5,.75,.95,.99,1]
    const out=stats(),samples=[]
    for(let i=0;i<17;i++)for(let j=0;j<13;j++){
      const x=T.MathUtils.lerp(box.min.x,box.max.x,(i+.5)/17)
      const y=T.MathUtils.lerp(box.min.y,box.max.y,(j+.5)/13)
      samples.push({x,y,seats:fixed.map(o=>section(frame,o,x,y))})
    }
    const timeline=[]
    for(const t of positions){
      move(phone,t)
      let peak=-Infinity,pairs=0
      for(const {x,y,seats} of samples){
        const active=section(frame,moving,x,y)
        if(!active)continue
        for(const [i,seat] of seats.entries()){
          if(!seat)continue
          const gap=intervalGap(active,seat)
          record(out,gap,{t,x:mm(x),y:mm(y),seatY:fixed[i].position.y})
          peak=Math.max(peak,-gap);pairs++
        }
      }
      timeline.push([t,pairs,pairs?mm(-peak):null])
    }
    return {...checked(out),timeline,shaft}
  }
  function rotary(phone){
    move(phone,0)
    const sleeve=named(phone.root,'Moving sleeve')
    const dial=named(phone.root,'Upper stop').parent
    const band=new T.Box3().setFromPoints(vertices(sleeve,dial))
    const z=(band.min.z+band.max.z)/2
    const core=dial.children.filter(o=>solid(o)&&o.geometry.type==='CylinderGeometry').filter(o=>{
      const b=new T.Box3().setFromPoints(vertices(o,dial))
      return b.min.z<z&&b.max.z>z
    }).sort((a,b)=>b.geometry.parameters.radiusTop-a.geometry.parameters.radiusTop)[0]
    if(!core)throw Error('V70 barrel not found')
    const poses=[0,.001,.003,.007,.01,...Array.from({length:17},(_,i)=>(i+1)/18),.99,.993,.997,.999,1]
    const out=stats(),outer=band.max.x*1.2
    for(const t of poses){
      move(phone,t)
      for(let i=0;i<192;i++){
        const angle=i*Math.PI/96,dx=Math.cos(angle),dy=Math.sin(angle)
        ray.set(point(dial,0,0,z),vector(dial,dx,dy,0))
        const inside=ray.intersectObject(sleeve,false)[0]
        ray.set(point(dial,outer*dx,outer*dy,z),vector(dial,-dx,-dy,0))
        const outside=ray.intersectObject(core,false)[0]
        if(!inside||!outside)continue
        record(out,inside.distance+outside.distance-outer,{t:mm(t),angle:mm(angle*180/Math.PI)})
      }
    }
    return {...checked(out),poses:poses.length,sectionZ:mm(z)}
  }
  function cover(phone){
    const {root}=phone
    const contacts=Array.from({length:4},(_,i)=>[
      named(root,'Battery spring '+i),named(root,'Battery pad '+i)])
    const at=t=>{
      move(phone,1-t)
      return contacts.map(([pin,pad])=>{
        const a=new T.Box3().setFromObject(pin,true),b=new T.Box3().setFromObject(pad,true)
        const offset=a.getCenter(v).sub(b.getCenter(new T.Vector3()))
        return [a.min.z-b.max.z,Math.hypot(offset.x,offset.y)]
      })
    }
    let lift=null,sideways=null,minGap=Infinity,maxSeatedOffset=0
    for(let i=0;i<=300;i++){
      const t=i/1000,pairs=at(t)
      const gap=Math.min(...pairs.map(row=>row[0])),drift=Math.max(...pairs.map(row=>row[1]))
      if(!lift&&gap>.01)lift={t,gap:mm(gap)}
      if(!sideways&&drift>.01)sideways={t,gap:mm(gap),drift:mm(drift)}
      if(gap<=.01)maxSeatedOffset=Math.max(maxSeatedOffset,drift)
      if(drift<=.01)minGap=Math.min(minGap,gap)
    }
    at(1)
    const returned=at(0)
    if(!lift||!sideways||lift.t>=sideways.t||sideways.gap<=0||minGap<-.001||
      maxSeatedOffset>.001||returned.some(([gap,offset])=>Math.abs(gap)>.001||offset>.001))
      throw Error('Check battery contact sequence')
    return {contactPairs:contacts.length,lift,sideways,minAxial:mm(minGap),maxSeatedOffset:mm(maxSeatedOffset),
      closedGap:returned.map(p=>mm(p[0]))}
  }
  function callKeys(phone){
    move(phone,1)
    const row=phone.buttons.get('green-call').key.parent
    const bed=row.children.filter(solid).find(o=>{
      const s=new T.Box3().setFromObject(o,true).getSize(v)
      return s.x>50&&s.y>10&&s.z<1
    })
    if(!bed)throw Error('Missing Bold function-key seat')
    const result={}
    const keys=row.children.filter(o=>o.userData.pressKey)
    if(keys.length!==4)throw Error('Incomplete Bold navigation row')
    for(const key of keys){
      const id=key.userData.pressKey
      const actual=phone.buttons.get(id)
      const bound=actual?.key===key
      if(!bound)throw Error('Wrong physical key for '+id)
      const depth=actual.depth
      const cap=key.children.find(solid)
      const box=new T.Box3().setFromPoints(vertices(cap,row))
      const start=key.position.z,steps=[]
      for(const t of [0,.25,.5,.75,1]){
        key.position.z=start-depth*t
        key.updateMatrixWorld(true)
        const s=stats()
        for(let i=0;i<13;i++)for(let j=0;j<9;j++){
          const x=T.MathUtils.lerp(box.min.x,box.max.x,(i+.5)/13)
          const y=T.MathUtils.lerp(box.min.y,box.max.y,(j+.5)/9)
          if(Math.hypot(x,y)<6)continue
          const underside=section(row,cap,x,y),seat=section(row,bed,x,y)
          if(underside&&seat)record(s,intervalGap(underside,seat),{x:mm(x),y:mm(y)})
        }
        steps.push([t,s.pairs,s.intersections,checked(s).minimum])
      }
      key.position.z=start;key.updateMatrixWorld(true)
      result[id]={command:key.userData.action,steps}
    }
    // Reproduce viewer.hit() for the two shared commands. On pointer
    // down the model selects a key, on release it sends the action.
    const pairs=[['back-key','clear','del'],['red-call','exit','enter']]
    let hits=0
    for(const [id,action,name] of pairs){
      const upper=phone.buttons.get(id).key,lower=named(phone.root,name)
      for(const key of [upper,lower]){
        const symbol=key.children.find(o=>o.isMesh&&o.material.transparent)
        const target=new T.Box3().setFromObject(symbol||key,true).getCenter(new T.Vector3())
        for(const x of [-42,0,42]){
          const eye=new T.Vector3(x,-20,130)
          ray.set(eye,target.clone().sub(eye).normalize())
          let node=ray.intersectObject(phone.root,true).find(h=>h.object.visible)?.object
          while(node&&!node.userData.action)node=node.parent
          if(!node||node.userData.action!==action||
            phone.buttons.get(node.userData.pressKey||action)?.key!==key)
            throw Error('Misdirected Bold key '+id+' / '+name)
          hits++
        }
      }
    }
    return {hits,keys:result}
  }
  // The ringer has no sliding animation. Measure its current silhouette
  // against the convex mouth of the actual opening, not a guessed stroke.
  function ringer(phone){
    move(phone,1)
    const frame=named(phone.root,'iPhone ringer switch')
    const tab=named(frame,'iPhone ringer tab')
    const wall=frame.children.find(o=>o.isMesh&&!o.geometry.index)
    if(!wall)throw Error('Missing ringer aperture wall')
    const points=vertices(wall,frame).sort((a,b)=>a.x-b.x||a.y-b.y)
    const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
    const half=list=>{
      const path=[]
      for(const p of list){
        while(path.length>1&&cross(path.at(-2),path.at(-1),p)<=1e-8)path.pop()
        path.push(p)
      }
      path.pop()
      return path
    }
    const polygon=[...half(points),...half([...points].reverse())]
    const q=vertices(tab,frame)
    const out=stats()
    for(let i=0;i<polygon.length;i++){
      const a=polygon[i],b=polygon[(i+1)%polygon.length]
      const len=Math.hypot(a.x-b.x,a.y-b.y)
      if(len<1e-6)continue
      for(const p of q)record(out,cross(a,b,p)/len,{x:mm(p.x),y:mm(p.y)})
    }
    return {...checked(out),edges:polygon.length,animated:false}
  }
  const out={}
  for(const [id,read] of Object.entries({v3:hinge,v70:rotary,3310:cover,bold:callKeys,iphone:ringer})){
    const spec=collection.find(s=>s.id===id),lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
    try{phone.paint(spec.finishes[0]);out[id]=read(phone)}
    finally{disposePhone(phone,lcd)}
  }
  return out
})
