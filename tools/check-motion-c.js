// From a Vite gallery page run playwright-cli run-code --filename=tools/check-motion-c.js
// Units: mm in the local mechanical frame. "Visible" is the projected
// area of the protective optical surface that clears the moving cover.
async page => page.evaluate(async () => {
  const {collection} = await import('/src/collection.js')
  const {assembled} = await import('/tools/size-readings.js')
  const {profiles} = await import('/tools/w550i-fit.js')
  const url = performance.getEntriesByType('resource').map(e => e.name)
    .find(u => /\/three(?:\.module)?\.js(?:\?|$)/.test(u))
  const {Box3, Raycaster, Vector3} = await import(url)
  const check = (ok, msg) => { if (!ok) throw Error(msg) }
  const round = v => +v.toFixed(5)
  const byName = (root,name) => {
    const found = root.getObjectsByProperty('name',name)
    check(found.length === 1, name+' count '+found.length)
    return found[0]
  }
  function bounds(node,frame) {
    const inverse = frame.matrixWorld.clone().invert(), box = new Box3(), v = new Vector3()
    node.traverseVisible(mesh => {
      if (!mesh.isMesh || !mesh.material.visible || mesh.geometry.type === 'PlaneGeometry') return
      const matrix = inverse.clone().multiply(mesh.matrixWorld)
      const {index,attributes:{position}} = mesh.geometry
      for (let i=0; i<(index?.count ?? position.count); i++) {
        box.expandByPoint(v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(matrix))
      }
    })
    check(!box.isEmpty(), 'Empty part '+node.name)
    return box
  }
  const rows = (lo,hi,count) => Array.from({length:count},(_,i)=>lo+(hi-lo)*(i+.5)/count)
  function span(lines,axis='x') {
    const points=lines.flat().map(v=>v[axis])
    return [Math.min(...points),Math.max(...points)]
  }
  // The optical dome, round blade and main slider plate are each convex
  // in plan. Integrate the overlap of their actual horizontal sections.
  function optics(phone,id) {
    const {root} = phone
    const eye=byName(root,'Convex camera element').parent
    const glass=eye.children.find(n=>n.isMesh&&n.material.transparent&&n.geometry.type==='SphereGeometry')
    check(glass,id+' optical window not found')
    const w=id==='w800i'
    const door=w?byName(root,'W800i lens shutter'):byName(root,'K800i hatch underside').parent
    // The moving shutter body is the longest solid moulding; the
    // underside and narrow guide strips do not define its silhouette.
    const plate=w?door:door.children.filter(n=>n.geometry?.type==='BufferGeometry')
      .sort((a,b)=>bounds(b,door).getSize(new Vector3()).y-bounds(a,door).getSize(new Vector3()).y)[0]
    const g=bounds(glass,eye), ys=rows(g.min.y,g.max.y,49)
    const aperture=profiles([glass],eye,ys).map(lines=>span(lines))
    const area=aperture.reduce((s,[a,b])=>s+b-a,0)
    const start=door.position.clone(), samples=[]
    let prev=-1, minGap=Infinity
    const open=[0,.002,.005,...rows(0,1,100),.5,.995,.998,1]
    const positions=[...new Set(open)].sort((a,b)=>a-b)
    for(const t of positions){
      phone.slide(1-t)
      phone.tick(1)
      root.updateMatrixWorld(true)
      const shadow=profiles([plate],eye,ys)
      let blocked=0
      aperture.forEach(([left,right],i)=>{
        const [a,b]=span(shadow[i])
        blocked+=Math.max(0,Math.min(right,b)-Math.max(left,a))
      })
      const visible=1-blocked/area
      check(visible>=prev-.0001,id+' aperture closes unexpectedly at '+t)
      minGap=Math.min(minGap,bounds(door,eye).min.z-g.max.z)
      if([0,.005,.245,.5,.755,.995,1].includes(t))samples.push([t,round(visible)])
      prev=visible
    }
    check(samples[0][1]===0&&samples.at(-1)[1]===1&&minGap>0,id+' optical obstruction')
    const travel=door.position.distanceTo(start)
    // Check that an actual shutter command returns to the same seat.
    phone.action('shutter')
    let frames=0
    while(phone.tick(1/120))check(++frames<240,id+' failed to return')
    root.updateMatrixWorld(true)
    const error=door.position.distanceTo(start)
    check(error<.0001,id+' failed to close')
    return {poses:positions.length,travel:round(travel),glassGapZ:round(minGap),visible:samples,returnError:round(error)}
  }

  function switchPin(phone) {
    const {root}=phone, pin=byName(root,'W800i shutter drive pin')
    const cap=byName(root,'W800i shutter switch cap')
    const seat=byName(root,'W800i shutter switch seat'),slot=seat.parent
    const b=bounds(pin,slot), support=bounds(seat,slot)
    const floor=slot.children.find(n=>n.geometry?.type==='BufferGeometry'&&bounds(n,slot).max.z<0)
    const xs=rows(b.min.x,b.max.x,41)
    // The slot is rounded. Compare each chord of the pin with the two
    // sides of the opening, rather than the axis-aligned hole bounds.
    const slotEnds=profiles([seat],slot,xs,'x').map(lines=>{
      const y=lines.flat().map(p=>p.y)
      return [Math.max(...y.filter(v=>v<0)),Math.min(...y.filter(v=>v>0))]
    })
    const start=cap.parent.position.y
    const fork=bounds(floor,slot).max.z
    let endMargin=Infinity, sideMargin=Infinity
    for(let i=0;i<=100;i++){
      phone.slide(1-i/100)
      phone.tick(1)
      root.updateMatrixWorld(true)
      const c=bounds(pin,slot)
      profiles([pin],slot,xs,'x').forEach((lines,j)=>{
        const [lo,hi]=span(lines,'y')
        endMargin=Math.min(endMargin,lo-slotEnds[j][0],slotEnds[j][1]-hi)
      })
      const ys=rows(c.min.y,c.max.y,33)
      const cuts=profiles([seat],slot,ys)
      profiles([pin],slot,ys).forEach((lines,j)=>{
        const xs=cuts[j].flat().map(p=>p.x)
        const [lo,hi]=span(lines)
        sideMargin=Math.min(sideMargin,lo-Math.max(...xs.filter(x=>x<0)),Math.min(...xs.filter(x=>x>0))-hi)
      })
    }
    const result={pinToEndY:endMargin,pinToWallX:sideMargin,
      underPinZ:b.min.z-fork,underThumbZ:bounds(cap,slot).min.z-support.max.z,
      pinIntoThumbZ:b.max.z-bounds(cap,slot).min.z,travel:start-cap.parent.position.y}
    for(const [k,v]of Object.entries(result)){
      check(Number.isFinite(v)&&v>0,'W800i '+k+' '+v)
      result[k]=round(v)
    }
    return result
  }

  // Test the retaining lips as well as the travel stops. The two
  // steel heads must be wider than the slot between those lips, but
  // narrower than the channel itself. All guides move only along X.
  function tracks(phone) {
    const {root}=phone, underside=byName(root,'K800i hatch underside')
    const slider=underside.parent, frame=slider.parent
    const heads=root.getObjectsByProperty('name','K800i guide head')
    const rails=root.getObjectsByProperty('name','K800i track')
    check(heads.length===2&&rails.length===4,'K800i guide count')
    const results=[]
    for(const head of heads){
      const h=bounds(head,frame)
      const pair=rails.filter(r=>r.position.y*head.position.y>0)
        .sort((a,b)=>a.position.y-b.position.y)
      check(pair.length===2,'K800i missing channel')
      const [left,right]=pair.map(n=>bounds(n,frame))
      const lips=slider.children.filter(n=>{
        if(!n.isMesh||n.geometry.type==='PlaneGeometry'||n.name||n.position.y*head.position.y<=0)return false
        const b=bounds(n,frame)
        return b.min.z<h.min.z && b.max.z<h.min.z && b.min.x<h.min.x && b.max.x>h.max.x
      }).map(n=>bounds(n,frame)).sort((a,b)=>a.min.y-b.min.y)
      check(lips.length===2,'K800i missing returns')
      const side=Math.min(h.min.y-left.max.y,right.min.y-h.max.y)
      const engagement=Math.min(lips[0].max.y-h.min.y,h.max.y-lips[1].min.y)
      const free=h.min.z-Math.max(lips[0].max.z,lips[1].max.z)
      const top=bounds(underside,frame).min.z-h.max.z
      const closed=Math.min(...lips.map(b=>b.max.x-h.max.x))
      // The callback changes the target even if slide(0) was the last
      // pose set by the visibility test. Return to the same seat below.
      phone.action('shutter');phone.tick(1);root.updateMatrixWorld(true)
      const opened=Math.min(...pair.map(n=>h.min.x-bounds(n,frame).min.x))
      phone.action('shutter');phone.tick(1);root.updateMatrixWorld(true)
      check(Math.min(side,engagement,free,top,closed,opened)>0,'K800i track fit')
      results.push({sideY:round(side),lipOverlapY:round(engagement),
        belowHeadZ:round(free),aboveHeadZ:round(top),endX:round(Math.min(closed,opened))})
    }
    return results
  }

  function cardGate(phone) {
    const {root}=phone, flap=byName(root,'K800i M2 door'), tongue=byName(root,'K800i M2 tongue')
    const mount=byName(root,'K800i M2 seat'),slot=mount.parent
    const pin=slot.children.find(n=>n.geometry?.type==='CylinderGeometry')
    const pivot=pin.getWorldPosition(new Vector3()), tab=flap.parent
    const local=new Vector3(),ray=new Raycaster()
    const aperture=mount.geometry.parameters.shapes.holes
      .map(h=>new Box3().setFromPoints(h.getPoints().map(v=>new Vector3(v.x,v.y,0))))
      .sort((a,b)=>b.max.y-b.min.y-a.max.y+a.min.y)[0]
    const down=new Vector3(0,0,-1).transformDirection(slot.matrixWorld)
    let maxOffset=0,margin=Infinity,frames=0,prev=0
    const seatTop=bounds(mount,slot).max.z, readings=[]
    phone.focus('',1)
    function read() {
      root.updateMatrixWorld(true)
      maxOffset=Math.max(maxOffset,tab.getWorldPosition(local).distanceTo(pivot))
      // The tongue must continue to surround the hinge axis. Its local
      // centreline must hit the moulding from both sides of the pin.
      const v=pivot.clone().applyMatrix4(tab.matrixWorld.clone().invert())
      for(const sign of [-1,1]){
        const axis=new Vector3(0,0,sign).transformDirection(tab.matrixWorld)
        const pt=tab.localToWorld(v.clone()).addScaledVector(axis,-2)
        ray.set(pt,axis)
        check(ray.intersectObject(tongue,false)[0]?.distance<2,'K800i M2 tongue off axle')
      }
      let lo=Infinity
      for(const part of [flap,tongue])lo=Math.min(lo,bounds(part,slot).min.z)
      margin=Math.min(margin,lo-seatTop)
      const angle=tab.rotation.x
      if(!readings.length||angle-prev>.29||angle>1.76&&prev<1.76){
        // At mid-stroke the free end is well above the hinge. Start
        // outside that end and exclude the aperture's rounded corners.
        const originZ=bounds(flap,slot).max.z+1
        let n=0,clear=0
        for(const x of rows(aperture.min.x,aperture.max.x,7))for(const y of rows(aperture.min.y,aperture.max.y,27)){
          const p=local.set(x,y,originZ).applyMatrix4(slot.matrixWorld)
          ray.set(p,down)
          if(ray.intersectObject(mount,false).length)continue
          n++
          if(!ray.intersectObject(flap,false).length)clear++
        }
        readings.push([round(angle*180/Math.PI),clear,n])
        prev=angle
      }
    }
    read()
    for(const mode of ['adapter','']){
      let more
      do{
        more=phone.focus(mode,1/240)
        check(++frames<500,'K800i M2 hinge stalled')
        read()
      }while(more)
    }
    check(maxOffset<.0001&&margin>0&&tab.rotation.x===0,'K800i M2 attachment')
    check(readings[0][1]===0&&readings.at(-1)[1]===readings.at(-1)[2],'K800i M2 obstructed')
    return {frames,axisDrift:round(maxOffset),fixedSeatGapZ:round(margin),visibleRays:readings}
  }

  // The two remaining handsets have fixed rear releases. Test their
  // mounting faces without inventing an opening motion.
  function staticRelease(phone,id){
    const {root}=phone
    const t=id==='t610'
    const base=t?root.children.find(n=>n.isGroup&&Math.abs(n.rotation.y-Math.PI)<.001):
      byName(root,'7610 battery catch')
    const contact=base.children.filter(n=>n.geometry?.type===(t?'ExtrudeGeometry':'BufferGeometry'))
      .sort((a,b)=>bounds(a,base).min.z-bounds(b,base).min.z)
    check(contact.length===(t?2:3),id+' identify release parts')
    if(t){
      const body=base.children.find(n=>n.isMesh&&bounds(n,base).max.y>46&&bounds(n,base).min.y>0)
      contact.unshift(body)
    }
    const ray=new Raycaster(),axis=new Vector3(0,0,1).transformDirection(base.matrixWorld)
    const region=bounds(contact.at(-1),base)
    const probe=region.getCenter(new Vector3())
    const layers=contact.map(n=>{
      const entry=sign=>{
        const origin=base.localToWorld(probe.clone()).addScaledVector(axis,sign*8)
        ray.set(origin,axis.clone().multiplyScalar(-sign))
        const h=ray.intersectObject(n,false)[0]
        check(h,id+' missing release contact')
        return probe.z+sign*(8-h.distance)
      }
      return [entry(-1),entry(1)]
    })
    const embedded=layers.slice(1).map(([z],i)=>round(layers[i][1]-z))
    check(embedded.every(x=>x>0),id+' floating release '+embedded)
    // Find how much of the real crown footprint is supported. A bevel
    // can be clear at its edge while the middle is seated correctly.
    let samples=0,seated=0
    for(const x of rows(region.min.x,region.max.x,19))for(const y of rows(region.min.y,region.max.y,21)){
      const origin=base.localToWorld(new Vector3(x,y,region.min.z-1))
      ray.set(origin,axis)
      const lower=ray.intersectObject(contact.at(-1),false)[0]
      if(!lower)continue
      samples++
      ray.set(origin.addScaledVector(axis,2),axis.clone().negate())
      const upper=ray.intersectObject(contact.at(-2),false)[0]
      if(upper&&lower.distance+upper.distance<=2.00001)seated++
    }
    check(seated>0,id+' release footprint unsupported')
    return {fixed:true,centreEmbedZ:embedded,seated,samples}
  }

  const report={}
  for(const id of ['w800i','k800i','t610','7610']){
    const sample=assembled(collection.find(s=>s.id===id))
    try{
      const {phone}=sample
      if(id==='t610'||id==='7610')report[id]=staticRelease(phone,id)
      else{
        phone.slide(1);phone.tick(2);phone.root.updateMatrixWorld(true)
        const shutter=optics(phone,id)
        report[id]=id==='w800i'?{shutter,lever:switchPin(phone)}:{shutter,tracks:tracks(phone),cardGate:cardGate(phone)}
      }
    }finally{sample.dispose()}
  }
  return report
})
