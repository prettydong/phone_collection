// From the gallery on Vite run playwright-cli run-code --filename=tools/check-ngage-card.js
// Cut the indexed triangles across the hinge, in QD card bay coordinates.
// Distances are sampled in the YZ planes, not global 3-D clearance bounds.
async page => page.evaluate(async () => {
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const {profiles}=await import('/tools/w550i-fit.js')
  const three=performance.getEntriesByType('resource').map(e=>e.name)
    .find(u=>/\/three(?:\.module)?\.js(?:\?|$)/.test(u))
  const {Box3}=await import(three)
  const spec=collection.find(h=>h.id==='ngage')
  const lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
  const {root}=phone
  const named=(part,name)=>{
    const matches=part.getObjectsByProperty('name',name)
    if(matches.length!==1)throw Error('Expected exactly one '+name)
    return matches[0]
  }
  const round=x=>+x.toFixed(5)
  try{
    phone.paint(spec.finishes[0])
    phone.slide(0)
    root.updateMatrixWorld(true)
    const bay=named(root,'QD card bay')
    const hatch=named(bay,'QD card hatch'),card=named(bay,'MMC cartridge')
    const throat=named(bay,'MMC guide'),inner=named(bay,'QD inner card guide')
    const stop=named(bay,'QD card end stop')
    const box=n=>new Box3().setFromObject(n,true)
    // Bounds identify the three large mouldings. Only referenced mesh
    // triangles participate in testing, so the slot remains hollow.
    const shells=root.children.filter(m=>m.isMesh&&box(m).max.x-box(m).min.x>100)
      .sort((a,b)=>box(a).min.z-box(b).min.z)
    if(shells.length!==3)throw Error('Identify the three QD case mouldings')
    const fixed={rear:[shells[0]],bumper:[shells[1]],front:[shells[2]],
      cover:[named(root,'QD wraparound cover'),named(root,'QD cover seat')],
      walls:bay.children.filter(n=>![card,hatch,throat,inner,stop].includes(n))}
    if(!fixed.walls.length)throw Error('Missing QD bay walls')
    const guide={throat:[throat],inner:[inner],stop:[stop]}
    const halfWidth=Math.max(...[hatch,card,throat,inner].map(n=>(box(n).max.x-box(n).min.x)/2))
    // Regular sections plus cuts just inside the rounded ends. A tiny
    // offset avoids slicing exactly along axis-aligned triangle edges.
    const offsets=[.003]
    for(let x=.147;x<halfWidth;x+=.197)offsets.push(x,-x)
    for(const part of [throat,inner,stop,...hatch.children,...card.children[0].children]){
      const b=box(part)
      for(const e of [.002,.036,.103,.207,.341]){
        offsets.push(b.min.x-bay.position.x+e,b.max.x-bay.position.x-e)
      }
    }
    const slices=[...new Set(offsets.map(round))].sort((a,b)=>a-b)
    const cut=parts=>profiles(parts,bay,slices,'x')
    const start=n=>n.matrixWorld.clone().invert().multiply(bay.matrixWorld)
    const toBay=bay.matrixWorld.clone().invert()
    const moving={hatch,card},current={},initial={},sections={}
    for(const [key,part]of Object.entries(moving)){
      initial[key]=start(part)
      sections[key]=cut([part])
    }
    // A gap between parallel side walls cannot be inferred from the
    // YZ slices. Measure X separately along an orthogonal centre cut.
    const lateral=parts=>profiles(parts,bay,[.003])[0].flat().map(v=>v.x)
    const wall=lateral(fixed.walls),guideX=lateral([throat]),cardX=lateral([card])
    const inside=(left,right,xs)=>round(Math.min(Math.min(...xs)-left,right-Math.max(...xs)))
    const centreX={
      throatToWall:inside(Math.min(...wall),Math.max(...wall),guideX),
      cardToThroat:inside(Math.max(...guideX.filter(x=>x<0)),Math.min(...guideX.filter(x=>x>0)),cardX),
    }
    if(Object.values(centreX).some(gap=>!Number.isFinite(gap)||gap<0))
      throw Error('Invalid QD side clearance '+JSON.stringify(centreX))
    const pin=hatch.children.find(n=>n.geometry?.type==='CylinderGeometry')
    if(!pin)throw Error('No QD hatch pivot')
    const axisOffset=round(Math.hypot(pin.position.y,pin.position.z))
    if(axisOffset>1e-4)throw Error('QD pivot offset from rotation axis '+axisOffset+' mm')
    // Treat each rigid assembly as one item. Do not test its pin
    // against its own sleeve, or the contacting ends of the guides.
    function shape(lines,transform){
      const segments=[]
      let lo=Infinity,hi=-Infinity,bottom=Infinity,top=-Infinity
      for(const [p,q] of lines){
        const a=transform?p.clone().applyMatrix4(transform):p
        const b=transform?q.clone().applyMatrix4(transform):q
        const minY=Math.min(a.y,b.y),maxY=Math.max(a.y,b.y)
        const minZ=Math.min(a.z,b.z),maxZ=Math.max(a.z,b.z)
        lo=Math.min(lo,minY);hi=Math.max(hi,maxY)
        bottom=Math.min(bottom,minZ);top=Math.max(top,maxZ)
        segments.push({a,b,lo:minY,hi:maxY,bottom:minZ,top:maxZ})
      }
      return {lo,hi,bottom,top,segments}
    }
    for(const [key,parts]of Object.entries({...fixed,...guide})){
      current[key]=cut(parts).map(lines=>shape(lines))
    }
    function apart(a,b,gap){
      return a.hi+gap<b.lo||b.hi+gap<a.lo||a.top+gap<b.bottom||b.top+gap<a.bottom
    }
    function pointGap(p,a,b){
      const y=b.y-a.y,z=b.z-a.z
      const t=Math.min(1,Math.max(0,((p.y-a.y)*y+(p.z-a.z)*z)/(y*y+z*z||1)))
      return Math.hypot(p.y-a.y-t*y,p.z-a.z-t*z)
    }
    const readings={},faults={}
    function compare(A,B,t){
      const key=A+' / '+B
      const r=readings[key]??={gap:Infinity}
      for(let i=0;i<slices.length;i++){
        const lhs=current[A][i],rhs=current[B][i]
        if(apart(lhs,rhs,r.gap))continue
        for(const ab of lhs.segments){
          if(apart(ab,rhs,r.gap))continue
          for(const cd of rhs.segments){
            if(apart(ab,cd,r.gap))continue
            const {a,b}=ab,{a:c,b:d}=cd
            const y=b.y-a.y,z=b.z-a.z,u=d.y-c.y,v=d.z-c.z
            const det=y*v-z*u
            if(Math.abs(det)>1e-11){
              const s=((c.y-a.y)*v-(c.z-a.z)*u)/det
              const k=((c.y-a.y)*z-(c.z-a.z)*y)/det
              // Endpoint contact on a seating face is not a crossing.
              if(s>1e-6&&s<1-1e-6&&k>1e-6&&k<1-1e-6){
                faults[key]??={t:round(t),xyz:[slices[i],round(a.y+s*y),round(a.z+s*z)]}
                return
              }
            }
            const gap=Math.min(pointGap(a,c,d),pointGap(b,c,d),pointGap(c,a,b),pointGap(d,a,b))
            if(gap<r.gap){r.gap=gap;r.x=slices[i];r.t=t}
          }
        }
      }
    }
    for(const a in guide)for(const b in fixed)compare(a,b,0)
    const prev={},steps=450,angle=hatch.rotation.x,z0=card.position.z
    const stationary=Object.keys({...guide,...fixed})
    for(let i=0;i<=steps;i++){
      const t=i/steps
      phone.slide(t)
      bay.updateWorldMatrix(true,true)
      for(const [key,part]of Object.entries(moving)){
        const matrix=toBay.clone().multiply(part.matrixWorld).multiply(initial[key])
        const m=matrix.elements
        if(Math.max(Math.abs(m[0]-1),Math.abs(m[4]),Math.abs(m[8]),Math.abs(m[12]))>1e-7)
          throw Error('Motion no longer stays in the sampled cross-sections')
        if(prev[key]?.equals(matrix))continue
        prev[key]=matrix
        current[key]=sections[key].map(lines=>shape(lines,matrix))
        for(const other of stationary)compare(key,other,t)
      }
      compare('hatch','card',t)
    }
    if(Object.keys(faults).length)throw Error('QD bay intersections '+JSON.stringify(faults))
    const sweep=round(Math.abs(hatch.rotation.x-angle)*180/Math.PI)
    const travel=round(card.position.z-z0)
    if(sweep<90||travel<1)throw Error('Incomplete card motion')
    const minimumYZ={}
    for(const [key,{gap,x,t}]of Object.entries(readings)){
      if(!Number.isFinite(gap))throw Error('Missing sections for '+key)
      minimumYZ[key]={mm:round(gap),x,t:round(t)}
    }
    return {poses:steps+1,sections:slices.length,sweepDegrees:sweep,travelMm:travel,axisOffsetMm:axisOffset,centreX,minimumYZ}
  }finally{
    disposePhone(phone,lcd)
  }
})
