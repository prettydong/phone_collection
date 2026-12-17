import {Box3, PlaneGeometry, Raycaster, Vector3} from 'three'
import {buttonTravel,reveal,opened,portTravel,assertSwivel,fasciaClearance,lockTravel,rowRange} from './w550i-fit.js'

// Project actual vertices back into the relevant assembly, not into the
// viewer's camera frame. A positive axial gap bounds surface separation;
// it does not imply that the entire handset has been collision-tested.
function bounds(part, frame) {
  const toLocal=frame.matrixWorld.clone().invert()
  const box=new Box3(), v=new Vector3()
  part.traverseVisible(node=>{
    if(!node.isMesh || !node.material.visible) return
    const matrix=toLocal.clone().multiply(node.matrixWorld)
    const p=node.geometry.attributes.position
    for(let i=0;i<p.count;i++) box.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(matrix))
  })
  if(box.isEmpty()) throw Error('Missing probe geometry in '+part.name)
  return box
}
function named(root,name,n=1) {
  const matches=root.getObjectsByProperty('name',name)
  if(matches.length!==n) throw Error(name+' count '+matches.length+' expected '+n)
  return n===1?matches[0]:matches
}
const mm=n=>Number(n.toFixed(4))

function screenGap(root) {
  const parts=[]
  root.traverseVisible(n=>{
    if(n.material?.uniforms?.pixels) parts.push(n)
  })
  if(parts.length!==1)throw Error('Expected one display')
  const pixelPlane=parts[0]
  // The 7610 also has a clear rear inlay. Select by normal, not by
  // sign of the gap, so a misplaced front window can report a collision.
  const normal=new Vector3(0,0,1).transformDirection(pixelPlane.matrixWorld)
  const covers=root.getObjectsByProperty('name','Clear moulded cover')
    .filter(c=>new Vector3(0,0,1).transformDirection(c.matrixWorld).dot(normal)>.99)
  if(covers.length!==1) throw Error('Expected one window facing the LCD')
  return mm(bounds(covers[0],pixelPlane).min.z)
}

function keySpacing({root,buttons}) {
  const caps=[...'123456789*0#'].map(k=>bounds(buttons.get('key:'+k).key,root))
  let horizontal=Infinity,vertical=Infinity
  for(const [i,box] of caps.entries()){
    if(i%3) horizontal=Math.min(horizontal,box.min.x-caps[i-1].max.x)
    if(i>=3) vertical=Math.min(vertical,caps[i-3].min.y-box.max.y)
  }
  return {adjacentKeysX:mm(horizontal),adjacentKeysY:mm(vertical)}
}

// Raycast through the visible artwork only. Sample the centre of every
// triangle on each curved print and compare to the actual moving key.
function transfers(root,id) {
  const marks=root.getObjectsByProperty('name',id+' legend')
  if(!marks.length) throw Error('Missing key artwork')
  const ray=new Raycaster()
  let min=Infinity,max=-Infinity,samples=0,misses=0
  const position=new Vector3(), v=new Vector3(), hit=[]
  const direction=new Vector3(0,0,-1).transformDirection(root.matrixWorld)
  for(const mark of marks){
    const cap=named(mark.parent,id+' cap')
    // A flat print is only two triangles. Subdivide it in the probe,
    // without adding vertices to the production geometry.
    const {width:w0,height:h0}=mark.geometry.parameters
    const surface=mark.geometry.index.count===6?new PlaneGeometry(w0,h0,24,14):mark.geometry
    const {index,attributes:{position:p,uv}}=surface
    const canvas=mark.material.map.image
    const {width,height}=canvas
    const alpha=canvas.getContext('2d').getImageData(0,0,width,height).data
    for(let i=0;i<index.count;i+=3) {
      let u=0,w=0
      position.set(0,0,0)
      for(let j=i;j<i+3;j++){
        const k=index.getX(j)
        position.add(v.fromBufferAttribute(p,k))
        u+=uv.getX(k);w+=uv.getY(k)
      }
      const x=Math.floor(width*u/3),y=Math.floor(height*(1-w/3))
      if(alpha[(x+y*width)*4+3]<128) continue
      position.multiplyScalar(1/3).applyMatrix4(mark.matrixWorld)
      ray.set(position.addScaledVector(direction,-1),direction)
      hit.length=0
      ray.intersectObject(cap,false,hit)
      if(!hit.length){misses++;continue}
      const d=hit[0].distance-1
      min=Math.min(min,d);max=Math.max(max,d)
      samples++
    }
    if(surface!==mark.geometry)surface.dispose()
  }
  if(!samples) throw Error('No opaque transfer samples')
  return {printSamples:samples,printMisses:misses,printMinZ:mm(min),printMaxZ:mm(max)}
}

function swivel({root,buttons,slide,focus,action,tick}) {
  const back=named(root,'W550i display underside')
  const controls=[...'123456789*0#'].map(k=>buttons.get('key:'+k))
  const keys=controls.map(b=>b.key)
  const rows=keys[0].parent
  const dividers=named(root,'W550i key divider',9)
  const helpers={bounds,named,mm}
  const front=back.parent
  const loop=named(root,'W550i strap loop')
  const rim=named(root,'W550i rotary edge return')
  const shell=named(root,'W550i enamel shell')
  const deck=named(root,'W550i keyboard tray')
  const samples=181
  let headroom=Infinity,trayGap=Infinity,loopGap=Infinity,rimGap=Infinity,closedCenterline
  for(let i=0;i<samples;i++){
    slide(i/(samples-1))
    root.updateMatrixWorld(true)
    const lowerEdge=bounds(back,root).min.z
    trayGap=Math.min(trayGap,lowerEdge-bounds(deck,root).max.z)
    loopGap=Math.min(loopGap,lowerEdge-bounds(loop,root).max.z)
    rimGap=Math.min(rimGap,lowerEdge-bounds(rim,root).max.z)
    if(i===0)closedCenterline=reveal(root,loop,front,shell,deck,helpers)
    for(const cap of keys) headroom=Math.min(headroom,lowerEdge-bounds(cap,root).max.z)
  }
  let spacing=Infinity, pairs=0
  const wells=keys.map(key=>bounds(key,rows))
  const floors=named(root,'W550i well floor',3).map(part=>bounds(part,rows))
  let toFloor=Infinity
  for(const [i,control] of controls.entries()){
    const box=wells[i],middle=(box.min.x+box.max.x)/2
    const floor=floors.find(f=>f.min.x<middle&&f.max.x>middle)
    if(!floor)throw Error('No W550i floor under '+control.key.name)
    const rest=control.key.position.z
    control.key.position.z=rest-control.depth
    control.key.updateWorldMatrix(true,true)
    toFloor=Math.min(toFloor,bounds(control.key,rows).min.z-floor.max.z)
    control.key.position.z=rest
    control.key.updateWorldMatrix(true,true)
  }
  const centerDrop=keys[0].position.y-keys[1].position.y
  const bend=centerDrop/(keys[0].position.x-keys[1].position.x)**2
  const ranges=keys.map(key=>rowRange(key,rows,bend))
  for(const divider of dividers){
    const bar=bounds(divider,rows)
    const band=rowRange(divider,rows,bend)
    const column=ranges.filter((_,i)=>wells[i].min.x<bar.max.x && wells[i].max.x>bar.min.x)
    if(column.length!==4) throw Error('Unexpected keyboard alignment')
    for(const k of column){
      spacing=Math.min(spacing,Math.max(band.min-k.max,k.min-band.max))
      pairs++
    }
  }
  return assertSwivel({samples,coverAboveKeycapsZ:mm(headroom),pairs,capToDividerY:mm(spacing),
    pressedToFloorZ:mm(toFloor),middleColumnDropY:mm(centerDrop),
    coverLowerBoundZ:{tray:mm(trayGap),loop:mm(loopGap),rim:mm(rimGap)},closedCenterline,
    openFirstRowCenterlinesY:opened(keys,front,shell,helpers),
    lockSlider:lockTravel({root,action,tick},helpers),
    fascia:fasciaClearance({root},helpers),controls:buttonTravel({root,buttons},helpers),fastPort:portTravel({root,focus},helpers)})
}

function cameraBlade({root,slide,tick}) {
  const plate=named(root,'W800i camera trim')
  const shutter=named(root,'W800i lens shutter')
  const frame=plate.parent
  const samples=101
  let clearance=Infinity
  const underside=bounds(plate,frame).min.z
  const positions=[]
  for(let i=0;i<samples;i++){
    slide(1-i/(samples-1))
    tick(1)
    root.updateMatrixWorld(true)
    const box=bounds(shutter,frame)
    clearance=Math.min(clearance,underside-box.max.z)
    positions.push(box.getCenter(new Vector3()))
  }
  return {samples,shutterBelowPlateZ:mm(clearance),travel:mm(positions[0].distanceTo(positions.at(-1)))}
}

function slidingCover({root,slide,tick,focus}){
  const tracks=named(root,'K800i track',4)
  const underside=named(root,'K800i hatch underside')
  const frame=underside.parent.parent
  const heads=named(root,'K800i guide head',2).map(part=>bounds(part,frame))
  const seat=named(root,'K800i M2 seat')
  const door=named(root,'K800i M2 door')
  const railTop=bounds(seat,seat.parent).max.z
  const samples=101
  let toEnd=Infinity, toCover=Infinity, toSeat=Infinity
  slide(1)
  tick(1)
  focus('',1)
  const angles=[]
  for(let i=0;i<samples;i++){
    // Exercise the actual camera slider and the damped M2 hinge.
    slide(1-i/(samples-1))
    tick(1)
    if(i)focus('adapter',1/120)
    root.updateMatrixWorld(true)
    const rails=tracks.map(track=>bounds(track,frame))
    const bottom=bounds(underside,frame).min.z
    for(const head of heads){
      toCover=Math.min(toCover,bottom-head.max.z)
      for(const rail of rails) toEnd=Math.min(toEnd,head.min.x-rail.min.x,rail.max.x-head.max.x)
    }
    toSeat=Math.min(toSeat,bounds(door,seat.parent).min.z-railTop)
    angles.push(door.parent.rotation.x)
  }
  return {samples,guideToTrackEndX:mm(toEnd),guideBelowCoverZ:mm(toCover),
    doorAboveSeatZ:mm(toSeat),doorSweepDegrees:mm((angles.at(-1)-angles[0])*180/Math.PI)}
}

export function inspectC(handset, phone) {
  if(!['7610','k800i','w550i','w800i','t610'].includes(handset.id))return null
  phone.slide(handset.states[0].value)
  phone.tick?.(1)
  phone.root.updateMatrixWorld(true)
  const metrics={lcdToWindowZ:screenGap(phone.root)}
  if(handset.id!=='w550i') Object.assign(metrics,transfers(phone.root,handset.model))
  // The 7610 has interlocking keys and the W550i has fixed dividers,
  // so only measure row/column clearances on rectangular key arrays.
  if (['w800i','k800i','t610'].includes(handset.id)) Object.assign(metrics,keySpacing(phone))
  const mechanism={w800i:cameraBlade,w550i:swivel,k800i:slidingCover}[handset.id]
  return mechanism?{...metrics,...mechanism(phone)}:metrics
}
