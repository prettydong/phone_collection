import {Vector3} from 'three'

// Use only referenced triangles. A cutOpening mesh retains old vertices
// inside the hole that are no longer part of the rendered surface.
function triangles(part, frame, visit, ignore) {
  const worldToFrame=frame.matrixWorld.clone().invert()
  part.traverseVisible(mesh=>{
    if(mesh===ignore || !mesh.isMesh || !mesh.material.visible) return
    const toFrame=worldToFrame.clone().multiply(mesh.matrixWorld)
    const {index,attributes:{position}}=mesh.geometry
    const v=Array.from({length:position.count},(_,i)=>
      new Vector3().fromBufferAttribute(position,i).applyMatrix4(toFrame))
    const at=i=>v[index?index.getX(i):i]
    for(let i=0;i<(index?.count??v.length);i+=3) visit(at(i),at(i+1),at(i+2))
  })
}

// At a common X, subtracting the row's parabola preserves the Y gap.
// Bound y - k*x² on each triangle, including any maximum inside an edge.
export function rowRange(part,frame,k){
  let min=Infinity,max=-Infinity
  function edge(a,b){
    const value=a.y-k*a.x*a.x
    min=Math.min(min,value)
    max=Math.max(max,value)
    const dx=b.x-a.x
    const slope=b.y-a.y-2*k*a.x*dx
    const bend=k*dx*dx
    if(slope>0 && slope<2*bend)max=Math.max(max,value+slope*slope/(4*bend))
  }
  triangles(part,frame,(a,b,c)=>{edge(a,b);edge(b,c);edge(c,a)})
  return {min,max}
}

// Orthographic silhouette of the actual triangles at one x coordinate.
// Keep holes in the projection. A bounding box would fill in the strap slot.
function section(part,frame,x,ignore) {
  const spans=profiles([part],frame,[x],'x',ignore)[0]
    .map(([a,b])=>[Math.min(a.y,b.y),Math.max(a.y,b.y)])
    .filter(([lo,hi])=>hi>lo)
  const result=[]
  for(const span of spans.sort((a,b)=>a[0]-b[0])){
    const end=result.at(-1)
    if(!end||span[0]>end[1]+1e-5) result.push(span)
    else end[1]=Math.max(end[1],span[1])
  }
  return result
}

// Outer half-planes of the projected keycap, in unscaled handset mm.
// For each fixed triangle find a separating cap edge. These distances
// are lower bounds on XY clearance, including the rounded ends.
function keyPlanes(part,frame) {
  const vertices=new Set()
  triangles(part,frame,(a,b,c)=>vertices.add(a).add(b).add(c))
  const points=[...vertices].sort((a,b)=>a.x-b.x||a.y-b.y)
  function chain(points) {
    const path=[]
    for(const p of points){
      while(path.length>=2){
        const a=path.at(-2),b=path.at(-1)
        if((b.x-a.x)*(p.y-a.y)>(b.y-a.y)*(p.x-a.x))break
        path.pop()
      }
      path.push(p)
    }
    path.pop()
    return path
  }
  const hull=chain(points).concat(chain(points.reverse()))
  if(hull.length<3)throw Error('Empty key outline')
  return hull.map((a,i)=>{
    const b=hull[(i+1)%hull.length],length=Math.hypot(b.x-a.x,b.y-a.y)
    const x=(b.y-a.y)/length,y=(a.x-b.x)/length
    return p=>(p.x-a.x)*x+(p.y-a.y)*y
  })
}

function clearanceXY(cap,fixed,frame,minZ=-Infinity) {
  const planes=keyPlanes(cap,frame)
  let gap=Infinity
  for(const part of fixed) triangles(part,frame,(a,b,c)=>{
    if(Math.max(a.z,b.z,c.z)<minZ)return
    let separation=-Infinity
    for(const side of planes){
      separation=Math.max(separation,Math.min(side(a),side(b),side(c)))
      if(separation>=gap)return
    }
    gap=separation
  })
  return gap
}

export function buttonTravel({root,buttons},{named,bounds,mm}) {
  const pad=named(root,'W550i four-way rocker'),front=pad.parent
  const nav=bounds(pad,front)
  const shell=named(root,'W550i enamel shell')
  const glass=named(front,'Clear moulded cover')
  const results={}
  for(const action of ['prev','next','exit','clear','play']){
    const {key,depth}=buttons.get(action)
    const center=action==='play',pair=key.parent
    const floor=named(pair,center?'W550i center well':'W550i soft well')
    const separator=center?null:named(pair,'W550i soft divider')
    // Exclude the legend plane from physical travel. Include the central
    // chrome lip, which travels with OK. The caps move only along Z.
    const cap=center?key:key.children[0]
    const bezel=pair.children.filter(n=>n!==key&&n!==floor&&n!==separator&&!n.userData.action)
    const margin=clearanceXY(cap,bezel,front)
    const floorZ=bounds(floor,front).max.z
    const topZ=Math.max(...bezel.filter(n=>n.isMesh).map(n=>bounds(n,front).max.z))
    const read=()=>{
      const box=bounds(cap,front)
      return {floorZ:mm(box.min.z-floorZ),aboveRimZ:mm(box.max.z-topZ)}
    }
    const result={rimLowerBoundXY:mm(margin),shellLowerBoundXY:mm(clearanceXY(cap,[shell],front,floorZ)),
      coverLowerBoundXY:mm(clearanceXY(cap,[glass],front))}
    if(!center){
      const box=bounds(cap,front)
      result.navLowerBoundX=mm(Math.max(box.min.x-nav.max.x,nav.min.x-box.max.x))
      result.dividerLowerBoundXY=mm(clearanceXY(cap,[separator],front))
    }
    const initial=key.position.z
    try{
      for(const [state,z] of [['rest',0],['pressed',-depth],['released',0]]){
        key.position.z=z
        key.updateWorldMatrix(true,true)
        result[state]=read()
      }
    }finally{
      key.position.z=initial
      key.updateWorldMatrix(true,true)
    }
    results[action]=result
  }
  // Two pairs of face keys and four switches on the edges issue some
  // of the same commands, but must travel along their own local axes.
  const switches=['globe-key','walkman-key','game-left','game-right',
    'volume-up','volume-down','camera-key','side-play']
  for(const id of switches){
    const {key,depth}=buttons.get(id)
    const seat=key.parent
    const bed=named(seat,'W550i switch bed')
    const target=key.userData.pressKey?key:seat
    if(target.userData.pressKey!==id)throw Error('Unbound W550i switch '+id)
    const top=bounds(bed,seat).max.z
    const scale=seat.matrixWorld.elements
    const axis=Math.hypot(scale[8],scale[9],scale[10])
    const measure=()=>{
      key.updateWorldMatrix(true,true)
      return {floorZ:mm((bounds(key,seat).min.z-top)*axis)}
    }
    const origin=key.position.z
    const rest=measure()
    key.position.z=origin-depth
    const pressed=measure()
    key.position.z=origin
    const released=measure()
    results[id]={rest,pressed,released}
    if(id.startsWith('game-'))results[id].coverLowerBoundXY=mm(clearanceXY(key,[glass],front))
  }
  return results
}

export function lockTravel({root,action,tick},{named,bounds,mm}){
  const slider=named(root,'W550i lock actuator'),frame=slider.parent
  const bezel=named(frame,'W550i lock bezel')
  const rail=named(frame,'W550i lock rail')
  const origin=slider.position.x
  let gap=Infinity,far=origin
  action('side-lock')
  const steps=73
  for(let i=0;i<=steps;i++){
    if(i)tick(.005)
    slider.updateWorldMatrix(true,true)
    gap=Math.min(gap,clearanceXY(slider.children[0],[bezel],frame))
    far=Math.min(far,slider.position.x)
  }
  if(Math.abs(origin-slider.position.x)>1e-6)throw Error('Lock slider did not return to rest')
  return {lockSteps:steps+1,lockTravelX:mm(origin-far),lockBezelXY:mm(gap),
    lockRailZ:mm(bounds(slider,frame).min.z-bounds(rail,frame).max.z)}
}

export function insertClearance({root},{named,bounds,mm}) {
  const frame=named(root,'W550i tray assembly')
  const keys=named(frame,'W550i keyboard tray')
  const insert=named(frame,'W550i W insert')
  const rim=named(frame,'W550i one-piece pearl return')
  const samples=179
  const sweep=(n,a,b)=>Array.from({length:n},(_,i)=>a+(i+.5)*(b-a)/n)
  const x=sweep(samples,-22.36,22.36)
  const slices=part=>profiles([part],frame,x,'x').map(lines=>lines.flat().map(p=>p.y))
  const tray=slices(keys),badge=slices(insert),end=slices(rim)
  let seam=Infinity,heel=Infinity,wall=Infinity
  for(let i=0;i<samples;i++){
    if(!tray[i].length||!end[i].length)throw Error('W550i missing seam at '+x[i])
    seam=Math.min(seam,Math.min(...tray[i])-Math.max(...badge[i],...end[i]))
    if(badge[i].length)heel=Math.min(heel,Math.min(...badge[i])-Math.max(...end[i]))
  }
  const y=sweep(45,-17.42,-14.25)
  const across=part=>profiles([part],frame,y).map(lines=>lines.flat().map(p=>Math.abs(p.x)))
  const inner=across(insert),outer=across(rim)
  for(let i=0;i<y.length;i++)wall=Math.min(wall,Math.min(...outer[i])-Math.max(...inner[i]))
  const arm=named(root,'W550i display underside')
  // The spindle rotates only about Z. This bound holds at every angle.
  const ceiling=bounds(arm,root).min.z
  return {slicesX:samples,slicesY:y.length,seamY:mm(seam),heelY:mm(heel),
    sideX:mm(wall),armAboveReturnZ:mm(ceiling-bounds(rim,root).max.z),
    armAboveInsertZ:mm(ceiling-bounds(insert,root).max.z)}
}

export function fasciaClearance({root},{named,bounds,mm}){
  const frame=named(root,'W550i four-way rocker').parent
  const outer=named(frame,'Clear moulded cover')
  const letters=named(root,'W550i lower print',2)
  const rear=bounds(outer,frame).min.z
  const marks=letters.map(part=>bounds(part,frame).max.z)
  const rim=named(root,'W550i silver print carrier')
  return {maskGapZ:mm(rear-bounds(rim,frame).max.z),printGapZ:mm(rear-Math.max(...marks)),
    rockerClearanceXY:mm(clearanceXY(named(root,'W550i rolled chrome ring'),[outer],frame)),
    lowerInsert:insertClearance({root},{named,bounds,mm})}
}

export function reveal(root,loop,front,shell,deck,{bounds,mm}) {
  const center=bounds(loop,front).getCenter(new Vector3()).x
  const slot=section(loop,front,center)
  if(slot.length!==2) throw Error('W550i strap slot blocked at center')
  const tip=slot[1][1]
  const edge=section(shell,front,center).at(-1)[1]
  const other=section(root,front,center,loop)
  const exposed=(lo,hi)=>hi-lo-other.reduce((t,[a,b])=>t+Math.max(0,Math.min(hi,b)-Math.max(lo,a)),0)
  return {loopBeyondShellY:mm(tip-edge),unobstructedLoopY:mm(exposed(slot[0][0],slot[1][1])),
    slotHeightY:mm(slot[1][0]-slot[0][1]),clearSlotHeightY:mm(exposed(slot[0][1],slot[1][0])),
    trayCoveredY:mm(edge-section(deck,front,center).at(-1)[1])}
}

export function opened(keys,front,shell,{bounds,mm}) {
  return keys.slice(0,3).map(key=>{
    const x=bounds(key,front).getCenter(new Vector3()).x
    return mm(section(shell,front,x)[0][0]-section(key,front,x).at(-1)[1])
  })
}

// The flap pivots about socket Y. Intersect each component with the same
// planes and compare the resulting XZ profiles throughout the swing.
// For two segments the vertical separation is affine on the common
// X interval. Its minimum is at one of the ends, including vertical walls.
export function profiles(parts,frame,slices,axis='y',ignore) {
  const result=slices.map(()=>[])
  for(const part of parts) triangles(part,frame,(a,b,c)=>{
    const lo=Math.min(a[axis],b[axis],c[axis]),hi=Math.max(a[axis],b[axis],c[axis])
    slices.forEach((y,i)=>{
      if(y<lo||y>hi)return
      const points=[]
      for(const [v,w] of [[a,b],[b,c],[c,a]]){
        if((v[axis]>y)===(w[axis]>y))continue
        points.push(v.clone().lerp(w,(y-v[axis])/(w[axis]-v[axis])))
      }
      if(points.length===2)result[i].push(points)
    })
  },ignore)
  // Highest segments first for the early exit in profileGap.
  for(const lines of result)lines.sort(([a,b],[c,d])=>Math.max(c.z,d.z)-Math.max(a.z,b.z))
  return result
}
function height(a,b,x,extreme) {
  return Math.abs(b.x-a.x)<1e-8?extreme(a.z,b.z):a.z+(b.z-a.z)*(x-a.x)/(b.x-a.x)
}
export function profileGap(fixed,leaf,matrix) {
  let gap=Infinity
  const a=new Vector3(),b=new Vector3()
  leaf.forEach((lines,i)=>{
    for(const [p,q] of lines){
      a.copy(p).applyMatrix4(matrix)
      b.copy(q).applyMatrix4(matrix)
      const threshold=Math.min(a.z,b.z)
      for(const segment of fixed[i]){
        const c=segment[0],d=segment[1]
        if(Math.max(c.z,d.z)<threshold-gap) break
        const l=Math.max(Math.min(a.x,b.x),Math.min(c.x,d.x))
        const r=Math.min(Math.max(a.x,b.x),Math.max(c.x,d.x))
        if(l>r)continue
        for(const x of [l,r]){
          const g=height(a,b,x,Math.min)-height(c,d,x,Math.max)
          gap=Math.min(gap,g)
        }
      }
    }
  })
  return gap
}

export function portTravel({root,focus},{bounds,named,mm}) {
  const hinge=named(root,'W550i FastPort flap'),socket=hinge.parent
  const seat=named(socket,'W550i FastPort seat')
  const initial=hinge.rotation.y
  const leaf=hinge.children.filter(m=>m.geometry?.type!=='CylinderGeometry')
  const seatBox=bounds(seat,socket)
  // Sample densely through the shoulder, on both sides of each lug.
  const slices=[0,...[.24,.48,.72,.96,1.2,.5*seatBox.max.y,1.65,1.81,1.98,
    2.14,2.22,2.31,2.333,.8*seatBox.max.y,2.402,2.47,2.502,2.565,2.611,
    2.652,2.671,.92*seatBox.max.y,2.742,2.79].flatMap(y=>[y,-y])]
  // The pin seats in both lugs. Test the leaf against both lugs, as
  // well as the socket, its stepped seat and the rolled housing.
  const housing=socket.parent.children.filter(m=>m.isMesh)
  const fixed=[...socket.children.filter(m=>m!==hinge),...housing]
  const supports=profiles(fixed,socket,slices)
  const moving=profiles(leaf,hinge,slices)
  const seatProfile=profiles([seat],socket,slices)
  // The recessed mouth is the common opening of the extruded trim
  // rings, not the bounding rectangle of the wider mounting plate.
  const plates=socket.children.filter(n=>n.geometry?.type==='ExtrudeGeometry')
  const lip=profiles(plates,socket,[0])[0].flat().map(p=>p.x)
  const left=Math.max(...lip.filter(x=>x<0)),right=Math.min(...lip.filter(x=>x>0))
  const lugs=named(socket,'W550i FastPort lug',2)
  const pins=hinge.children.filter(m=>m.geometry?.type==='CylinderGeometry')
  const sleeve=pins.reduce((a,b)=>a.geometry.parameters.radiusTop>b.geometry.parameters.radiusTop?a:b)
  const collar=bounds(sleeve,socket)
  const sleeveProfile=profiles([sleeve],hinge,slices)
  const bearingGap=Math.min(...lugs.map(part=>{
    const box=bounds(part,socket)
    return Math.max(box.min.y-collar.max.y,collar.min.y-box.max.y)
  }))
  try{
    focus('',2)
    hinge.updateWorldMatrix(true,true)
    const closed=profileGap(supports,moving,hinge.matrix)
    // At the middle of the closed flap, measure the exposed height
    // between the actual case lips. Keep the rear of the body out of
    // the cut by restricting it to the region above the seat.
    const sides=profiles(housing,socket,[0],'x')[0].flat()
      .filter(p=>p.z>seatBox.max.z)
    const below=Math.max(...sides.filter(p=>p.y<0).map(p=>p.y))
    const above=Math.min(...sides.filter(p=>p.y>0).map(p=>p.y))
    const flap=section(hinge,socket,0)
    const lipMargin=Math.min(flap[0][0]-below,above-flap.at(-1)[1])
    const exposed=flap.at(-1)[1]-flap[0][0]
    const closedX=moving[0].flat().map(p=>p.clone().applyMatrix4(hinge.matrix).x)
    const overlap=Math.min(left-Math.min(...closedX),Math.max(...closedX)-right)
    const bearing=profileGap(seatProfile,moving,hinge.matrix)
    focus('top',2)
    hinge.updateWorldMatrix(true,true)
    const open=hinge.rotation.y
    const opened=left-bounds(hinge,socket).max.x
    const steps=Math.ceil(Math.abs(open)*360/Math.PI)
    let clearance=closed,at=0
    let hingeGap=profileGap(supports,sleeveProfile,hinge.matrix)
    for(let i=1;i<=steps;i++){
      hinge.rotation.y=open*i/steps
      hinge.updateMatrix()
      const d=profileGap(supports,moving,hinge.matrix)
      hingeGap=Math.min(hingeGap,profileGap(supports,sleeveProfile,hinge.matrix))
      if(d<clearance){clearance=d;at=hinge.rotation.y}
    }
    return {slices:slices.length,poses:steps+1,sweepDegrees:mm(Math.abs(open)*180/Math.PI),
      closedMinZ:mm(closed),closedSeatMinZ:mm(bearing),minSampleZ:mm(clearance),sleeveSweepZ:mm(hingeGap),
      tightestDegrees:mm(Math.abs(at)*180/Math.PI),collarToLugY:mm(bearingGap),
      closedToCaseAtCenterY:mm(lipMargin),closedExposedAtCenterY:mm(exposed),
      closedOverlapAtCenterX:mm(overlap),mouthAtCenterX:mm(right-left),openMouthLowerBoundX:mm(opened)}
  }finally{
    hinge.rotation.y=initial
    hinge.updateWorldMatrix(true,true)
  }
}

// There is no measured factory tolerance here. Require separation of
// the tested model parts and full release after each simulated press.
export function assertSwivel(metrics) {
  const check=(ok,message)=>{if(!ok)throw Error('W550i '+message)}
  function positive(values,path) {
    for(const [name,n] of Object.entries(values)){
      const field=path+'.'+name
      if(typeof n==='object')positive(n,field)
      else check(Number.isFinite(n)&&n>0,field+' must be positive, got '+n)
    }
  }
  const {tightestDegrees,...port}=metrics.fastPort
  check(tightestDegrees>=0&&tightestDegrees<=port.sweepDegrees,'invalid flap angle')
  positive({...metrics,fastPort:port},'fit')
  const {slotHeightY,clearSlotHeightY}=metrics.closedCenterline
  check(Math.abs(slotHeightY-clearSlotHeightY)<.0002,'strap slot partially blocked at center')
  for(const [name,{rest,pressed,released}] of Object.entries(metrics.controls)){
    check(pressed.floorZ<rest.floorZ,name+' has no press travel')
    check(released.floorZ===rest.floorZ&&released.aboveRimZ===rest.aboveRimZ,name+' did not return')
  }
  return metrics
}
