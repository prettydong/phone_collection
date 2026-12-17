// Run on a gallery Vite page with playwright-cli run-code --filename=tools/check-motion-aura.js
// Measure the actual indexed triangles in the associated bearing / bay frame.
// The reported distances are conservative separating bounds, in model mm.
async page=>page.evaluate(async()=>{
  const src=await(await fetch('/src/studio.js')).text()
  const T=await import(src.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {assembled}=await import('/tools/size-readings.js')
  const check=(ok,msg)=>{if(!ok)throw Error(msg)}
  const named=(o,name)=>{
    const list=o.getObjectsByProperty('name',name)
    check(list.length===1,'Missing or repeated '+name)
    return list[0]
  }
  const mm=n=>+n.toFixed(5)
  const solids=node=>{
    const parts=[]
    node.traverseVisible(p=>{if(p.isMesh&&p.material.visible&&p.material.colorWrite&&p.material.opacity>0)parts.push(p)})
    return parts
  }
  function triangles(mesh,frame,visit){
    const relative=frame.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
    const {index,attributes:{position}}=mesh.geometry
    const points=Array.from({length:position.count},(_,i)=>
      new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(relative))
    const at=i=>points[index?index.getX(i):i]
    for(let i=0;i<(index?.count??position.count);i+=3)visit(at(i),at(i+1),at(i+2))
  }
  const radial2=p=>p.x*p.x+p.y*p.y
  const cross=(a,b)=>a.x*b.y-a.y*b.x
  function nearest2(a,b){
    const x=b.x-a.x,y=b.y-a.y
    const t=T.MathUtils.clamp(-(a.x*x+a.y*y)/(x*x+y*y||1),0,1)
    return (a.x+t*x)**2+(a.y+t*y)**2
  }
  // A triangle can straddle the axis, in which case its minimum
  // projected radius is zero even if no vertex touches that axis.
  function envelope(a,b,c){
    const p=cross(a,b),q=cross(b,c),r=cross(c,a)
    const centred=Math.min(p,q,r)>0||Math.max(p,q,r)<0
    const box=new T.Box3().setFromPoints([a,b,c])
    return {box,lo:centred?0:Math.sqrt(Math.min(nearest2(a,b),nearest2(b,c),nearest2(c,a))),
      hi:Math.sqrt(Math.max(radial2(a),radial2(b),radial2(c)))}
  }
  function hull(parts,frame){
    const box=new T.Box3()
    let lo=Infinity,hi=0
    for(const m of parts)triangles(m,frame,(a,b,c)=>{
      const e=envelope(a,b,c)
      lo=Math.min(lo,e.lo);hi=Math.max(hi,e.hi);box.union(e.box)
    })
    check(!box.isEmpty(),'No referenced vertices')
    return {box,lo,hi}
  }
  const min=(s,d,at)=>{
    if(d<s.gap){s.gap=d;s.at=at}
  }
  const read=s=>{
    check(Number.isFinite(s.gap),'Empty contact test')
    return {mm:mm(s.gap),at:s.at}
  }
  const metric=()=>({gap:Infinity})
  function aura(phone){
    const {root}=phone
    const hub=named(root,'Stationary display hub'),frame=hub.parent
    const race=named(root,'AURA revolving race'),rotor=race.parent
    const backing=named(root,'Fixed LCD backing')
    const live=solids(rotor)
    const keys=[...phone.buttons.entries()].flatMap(([id,b])=>
      solids(b.key).map(m=>({id,...hull([m],frame)})))
    check(keys.length>0,'No AURA key meshes')
    const barrel=hull([hub],frame)
    const seat=hull(frame.children.filter(m=>m.isMesh&&m!==hub),frame)
    const display=hull(solids(backing.parent),frame)
    const stats={hub:metric(),race:metric(),seat:metric(),display:metric(),keys:metric(),openKeys:metric()}
    // A rotation about the hub preserves z and radial range. Verify the
    // regular slide and the gear-window demo actually use that axis.
    let poses=0,angle=-Infinity,axisError=0
    const trace=()=>{
      root.updateMatrixWorld(true)
      const axis=frame.matrixWorld.clone().invert().multiply(rotor.matrixWorld)
      const rotation=new T.Matrix4().makeRotationZ(rotor.rotation.z)
      axis.elements.forEach((x,i)=>{axisError=Math.max(axisError,Math.abs(x-rotation.elements[i]))})
      check(rotor.rotation.z+1e-10>=angle,'Unexpected AURA reversal')
      angle=rotor.rotation.z;poses++
    }
    for(let i=0;i<=180;i++){phone.slide(1-i/180);trace()}
    const ordinary=angle
    phone.action('shutter')
    for(let i=0;i<180;i++){
      const pending=phone.focus('jack',1/60)
      trace()
      if(!pending)break
    }
    check(Math.abs(angle-2*Math.PI)<1e-6&&axisError<1e-6,'AURA axis or sweep changed')
    phone.focus('',2);phone.slide(1);root.updateMatrixWorld(true)
    check(Math.abs(rotor.rotation.z)<1e-7,'AURA failed to open')
    const separated=(m,f)=>Math.max(m.lo-f.hi,f.lo-m.hi,m.box.min.z-f.box.max.z,f.box.min.z-m.box.max.z)
    let count=0
    for(const mesh of live)triangles(mesh,frame,(a,b,c)=>{
      const m=envelope(a,b,c),name=mesh.name||mesh.parent.name||mesh.geometry.type
      count++
      if(m.box.min.z<=barrel.box.max.z&&m.box.max.z>=barrel.box.min.z)
        min(mesh===race?stats.race:stats.hub,m.lo-barrel.hi,name)
      min(stats.seat,separated(m,seat),name)
      min(stats.display,separated(m,display),name)
      for(const key of keys){
        // The keys depress towards -Z. Their rest height gives the
        // limiting case; the printed legends travel with their keys.
        const clearance=m.box.min.z-key.box.max.z
        min(stats.keys,Math.max(clearance,key.lo-m.hi,m.lo-key.hi),key.id+' / '+name)
        if(m.box.max.x<key.box.min.x||m.box.min.x>key.box.max.x||
           m.box.max.y<key.box.min.y||m.box.min.y>key.box.max.y)continue
        min(stats.openKeys,clearance,key.id+' / '+name)
      }
    })
    const gaps=Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,read(v)]))
    return {poses,ordinaryDegrees:mm(ordinary*180/Math.PI),totalDegrees:mm(angle*180/Math.PI),
      axisError:mm(axisError),triangles:count,keyMeshes:keys.length,gaps}
  }
  function qd(phone){
    const {root}=phone,bay=named(root,'QD card bay')
    const flap=named(bay,'QD card hatch'),card=named(bay,'MMC cartridge')
    const inside=named(bay,'QD inner card guide'),mouth=named(bay,'MMC guide')
    const at=t=>{phone.slide(t);bay.updateWorldMatrix(true,true)}
    at(0)
    const closed=flap.rotation.x,cardStart=hull(solids(card),bay).box
    const pivot=flap.position.clone(),start=card.position.clone()
    at(1)
    const open=flap.rotation.x,cardEnd=hull(solids(card),bay).box
    const travel=cardEnd.min.z-cardStart.min.z
    const swept=cardStart.clone().union(cardEnd)
    let previous=0,firstSlide=null,firstOpen=null,previousAngle=closed
    for(let i=0;i<=1000;i++){
      const t=i/1000
      at(t)
      const dz=card.position.z-start.z
      check(Math.abs(card.position.x-start.x)+Math.abs(card.position.y-start.y)<1e-8&&
        card.rotation.toArray().slice(0,3).every(a=>a===0)&&dz>=previous-1e-8&&dz<=travel+1e-8,'Changed MMC path')
      check(flap.position.distanceTo(pivot)<1e-8&&flap.rotation.y===0&&flap.rotation.z===0&&
        flap.rotation.x<=previousAngle+1e-8&&flap.rotation.x>=open-1e-8,
        'Changed MMC hinge axis')
      if(firstOpen===null&&Math.abs(flap.rotation.x-open)<1e-8)firstOpen=t
      if(firstSlide===null&&dz>1e-8)firstSlide=t
      if(dz>1e-8)check(Math.abs(flap.rotation.x-open)<1e-8,'Card moves before the flap opens')
      previous=dz;previousAngle=flap.rotation.x
    }
    function boxGap(a,b,axes){
      let distance=-Infinity
      for(const k of axes)distance=Math.max(distance,a.min[k]-b.max[k],b.min[k]-a.max[k])
      return distance
    }
    const xyz=['x','y','z']
    const channel=metric(),extraction=metric(),opening=metric(),otherCard=metric(),otherFlap=metric()
    // Project every guide triangle onto the transverse plane. Positive
    // interval separation from the whole card footprint includes its
    // label, its plated end and every corner through the entire stroke.
    for(const guide of [inside,mouth])triangles(guide,bay,(a,b,c)=>{
      const face=new T.Box3().setFromPoints([a,b,c])
      min(channel,boxGap(face,swept,['x','y']),guide.name)
    })
    // Rotation about X preserves the flap's lateral span. Check it
    // against both cut walls, including the rounded ends of each wall.
    const side=metric(),flapBox=hull(solids(flap),bay).box
    const walls=bay.children.filter(o=>o.isMesh&&!o.name)
    check(walls.length===2,'Check QD slot-wall selection')
    for(const wall of walls)triangles(wall,bay,(a,b,c)=>{
      const face=new T.Box3().setFromPoints([a,b,c])
      if(face.max.y-face.min.y<1e-5)return
      min(side,boxGap(face,flapBox,['x']),face.max.x<0?'left':'right')
    })
    // Existing section sweeps cover the three shells, rear lid, slot
    // and guide. Separately check parts omitted from those selections.
    const skip=new Set([...solids(bay),named(root,'QD wraparound cover'),named(root,'QD cover seat')])
    const shells=solids(root).filter(m=>m.parent===root&&hull([m],bay).box.getSize(new T.Vector3()).x>100)
    check(shells.length===3,'Check QD shell selection')
    const others=solids(root).filter(m=>!skip.has(m)&&!shells.includes(m))
      .map(m=>({box:hull([m],bay).box,name:m.name||m.parent.name||m.geometry.type}))
    for(const f of others)min(otherCard,boxGap(f.box,swept,xyz),f.name)
    // During withdrawal the door is fixed, so one Z sweep suffices.
    for(const m of solids(flap))triangles(m,bay,(a,b,c)=>{
      min(extraction,boxGap(new T.Box3().setFromPoints([a,b,c]),swept,xyz),m.name||m.geometry.type)
    })
    at(0)
    const divisions=16,step=(open-closed)/divisions
    const turns=Array.from({length:divisions+1},(_,i)=>new T.Matrix4().makeRotationX(step*i))
    let n=0
    // For each triangle, enclose both endpoints of each subarc and
    // enlarge by the largest possible chord sagitta R*(1-cos(angle/2)).
    // This also covers intermediate angles never sampled by phone.slide.
    for(const m of solids(flap))triangles(m,bay,(a,b,c)=>{
      const tri=[a,b,c].map(p=>p.clone().sub(pivot))
      const radius=Math.max(...tri.map(p=>Math.hypot(p.y,p.z)))
      const pad=radius*(1-Math.cos(step/2))
      const boxAt=r=>new T.Box3().setFromPoints(tri.map(p=>p.clone().applyMatrix4(r).add(pivot)))
      let before=boxAt(turns[0])
      for(let i=1;i<=divisions;i++){
        const after=boxAt(turns[i]),span=before.union(after)
        span.min.y-=pad;span.min.z-=pad;span.max.y+=pad;span.max.z+=pad
        min(opening,boxGap(span,cardStart,xyz),m.name||m.geometry.type)
        for(const f of others)min(otherFlap,boxGap(span,f.box,xyz),f.name)
        before=after;n++
      }
    })
    at(0)
    check(firstOpen!==null&&firstSlide!==null&&travel>0&&open!==closed,'No MMC motion')
    return {firstOpen,firstSlide,travel:mm(travel),degrees:mm(Math.abs(open-closed)*180/Math.PI),
      subarcs:divisions,triangleIntervals:n,otherMeshes:others.length,
      gaps:{guide:read(channel),hatchSide:read(side),opening:read(opening),extraction:read(extraction),
        otherCard:read(otherCard),otherFlap:read(otherFlap)}}
  }
  const out={}
  for(const [id,test]of [['aura',aura],['ngage',qd]]){
    const sample=assembled(collection.find(s=>s.id===id))
    try{out[id]=test(sample.phone)}finally{sample.dispose()}
  }
  for(const [id,record] of Object.entries(out))for(const [key,gap] of Object.entries(record.gaps)){
    if(gap.mm<=0)throw Error(id+' '+key+' no positive separating bound, inspect '+JSON.stringify(gap))
  }
  return out
})
