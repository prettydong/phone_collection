// Geometry in mm. These checks sample only the listed components and
// directions. They do not certify collision-free motion of every part.
import { Box3, Matrix4, Vector3 } from 'three'

function mm(value) {
  if (!Number.isFinite(value)) throw new Error('Invalid mesh measurement')
  return +value.toFixed(4)
}

// Project actual vertices onto a shared basis. For a hinged screen we
// want the panel normal, not the scene's Z axis or a cached world AABB.
function bounds(part, basis) {
  const matrix = new Matrix4().copy(basis.matrixWorld).invert().multiply(part.matrixWorld)
  const point = new Vector3(), box = new Box3()
  const vertices = part.geometry.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    box.expandByPoint(point.fromBufferAttribute(vertices, i).applyMatrix4(matrix))
  }
  if (box.isEmpty()) throw new Error('Empty mesh ' + part.name)
  return box
}

function covers(root) {
  const gaps = []
  root.traverse(panel => {
    if (!panel.isMesh || !panel.material.uniforms?.pixels) return
    const cover = panel.parent.children.find(x => x.name === 'Clear moulded cover')
    if (!cover) throw new Error('No cover for ' + panel.name)
    gaps.push(mm(bounds(cover,panel).min.z - bounds(panel,panel).max.z))
  })
  if (!gaps.length) throw new Error('No display geometry')
  return gaps.length===1?{'显示面到护镜内壁法向间距':gaps[0]}:{'内屏到护镜内壁法向间距':gaps[0],'外屏到护镜内壁法向间距':gaps[1]}
}

function named(root,prefix) {
  const parts=[]
  root.traverse(o => { if(o.isMesh && o.name.startsWith(prefix))parts.push(o) })
  if (!parts.length) throw new Error('Missing ' + prefix)
  return parts
}

// Extract the unchamfered sidewall outline from the vertical triangle
// pairs in each extrusion. The front projection includes maximum key
// travel in Z, so a positive 2D distance also clears the depressed key.
function rim(part, basis) {
  const m=new Matrix4().copy(basis.matrixWorld).invert().multiply(part.matrixWorld)
  const p=part.geometry.attributes.position
  const edges=[]
  for(let i=0;i<p.count;i+=3) {
    const tri=[0,1,2].map(j=>new Vector3().fromBufferAttribute(p,i+j).applyMatrix4(m))
    for(let j=0;j<3;j++) {
      const a=tri[j],b=tri[(j+1)%3],c=tri[(j+2)%3]
      if (Math.hypot(a.x-b.x,a.y-b.y)<1e-6 && a.z-b.z>.001) {
        edges.push([a,c])
      }
    }
  }
  if(edges.length<4)throw Error('Missing extrusion profile: '+part.name)
  return edges
}

const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)

function keyTrim(root) {
  const edge=rim(root.getObjectByName('3310 ivory insert'),root)
  function windingDistance(pt,segments) {
    let inside=false, dist=Infinity
    for(const [a,b] of segments) {
      const x=b.x-a.x,y=b.y-a.y,u=pt.x-a.x,v=pt.y-a.y
      if ((a.y>pt.y)!==(b.y>pt.y) && u<x*v/y)inside=!inside
      const t=Math.max(0,Math.min(1,(u*x+v*y)/(x*x+y*y)))
      dist=Math.min(dist,Math.hypot(u-x*t,v-y*t))
    }
    return inside?-dist:dist
  }
  function gap(id) {
    const cap=rim(root.getObjectByName('3310 key '+id),root)
    // Check both outlines; a shallow intersection might include vertices
    // of the insert without enclosing a vertex of the button itself.
    let min=Infinity
    for(const [a,b] of cap) {
      min=Math.min(min,windingDistance(a,edge),windingDistance(b,edge))
    }
    for(const [a,b] of edge) {
      min=Math.min(min,windingDistance(a,cap),windingDistance(b,cap))
    }
    // Two thin shapes can cross without either containing a vertex.
    if(min>0)for(const [a,b] of edge)for(const [c,d] of cap){
      if(cross(a,b,c)*cross(a,b,d)<0 && cross(c,d,a)*cross(c,d,b)<0)return 0
    }
    return mm(min)
  }
  // The Navi cap is a loft, not an extrusion. Project each sampled
  // point onto the same frame, including the widest shoulder.
  const navi=root.getObjectByName('3310 Navi key')
  const p=navi.geometry.attributes.position, v=new Vector3()
  const toRoot=root.matrixWorld.clone().invert().multiply(navi.matrixWorld)
  let margin=Infinity
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(toRoot)
    margin=Math.min(margin,windingDistance(v,edge))
  }
  return {'C 键与饰圈轮廓最小投影间距':gap('clear'),'翻页键与饰圈轮廓最小投影间距':gap('next'),
    'Navi 键顶点至孔壁最小投影间距':mm(margin)}
}

function battery(root) {
  const pads = named(root,'Battery pad ')
  const align = [], gap = []
  for (const pad of pads) {
    const spring = root.getObjectByName(pad.name.replace('pad','spring'))
    const a=bounds(pad,root), b=bounds(spring,root)
    const delta=a.getCenter(new Vector3()).sub(b.getCenter(new Vector3()))
    align.push(Math.hypot(delta.x,delta.y))
    // Spring tips point towards -Z. Zero indicates touching faces.
    gap.push(mm(b.min.z-a.max.z))
  }
  return {'装回后盖时电池触点对数':pads.length,'最大横向错位':mm(Math.max(...align)),'各对触点法向间距':gap}
}

function spindle(phone) {
  const {root}=phone, sleeve=root.getObjectByName('Moving sleeve')
  const top=root.getObjectByName('Upper stop'), bottom=root.getObjectByName('Lower stop')
  const lip=root.getObjectByName('V70 keypad return'), deck=root.getObjectByName('V70 keypad')
  // A positive difference between the two extreme Z coordinates
  // guarantees separation even if their XY projections overlap. It
  // underestimates the actual gap when those extrema are far apart.
  function assembly(part){
    const box=new Box3()
    part.traverseVisible(o=>{
      if(o.isMesh&&o.material.colorWrite!==false)box.union(bounds(o,root))
    })
    return box
  }
  const samples=37
  let upper=Infinity, lower=Infinity, rim=Infinity, keys=Infinity
  for(let i=0;i<samples;i++){
    phone.slide(i/(samples-1))
    root.updateMatrixWorld(true)
    const middle=bounds(sleeve,root)
    upper=Math.min(upper,bounds(top,root).min.z-middle.max.z)
    lower=Math.min(lower,middle.min.z-bounds(bottom,root).max.z)
    const under=assembly(sleeve.parent).min.z
    rim=Math.min(rim,under-bounds(lip,root).max.z)
    keys=Math.min(keys,under-assembly(deck).max.z)
  }
  return {'旋盖全程取样数':samples,'转动衬圈到上止挡最小轴向间距':mm(upper),'转动衬圈到下止挡最小轴向间距':mm(lower),
    '旋盖至键盘包边轴向净距下限':mm(rim),'旋盖至键盘及印字轴向净距下限':mm(keys)}
}

function keyboard(root) {
  const deck=root.getObjectByName('QWERTY deck')
  const rows=new Map()
  for (const key of deck.children.filter(k=>k.isGroup && k.userData.action)) {
    if(!rows.has(key.position.y)) rows.set(key.position.y,[])
    rows.get(key.position.y).push(bounds(key.children.find(c=>c.isMesh),deck))
  }
  const gaps=[]
  for (const row of rows.values()){
    row.sort((a,b)=>a.min.x-b.min.x)
    for(let i=1;i<row.length;i++) gaps.push(row[i].min.x-row[i-1].max.x)
  }
  return {'同排相邻键帽对数':gaps.length,'同排键帽最小横向净距':mm(Math.min(...gaps))}
}

function trackball(phone) {
  const ball=phone.root.getObjectByName('Bold trackball crown')
  const {key,depth}=phone.buttons.get('trackball')
  const surround=key.parent.children
  const ring=surround.filter(o=>o.geometry?.type==='TorusGeometry')
    .sort((a,b)=>a.geometry.parameters.radius-b.geometry.parameters.radius)[0]
  const bed=surround.find(o=>o.geometry?.type==='CylinderGeometry')
  const {radius,tube}=ring.geometry.parameters
  const p=ball.geometry.attributes.position, v=new Vector3()
  const initial=key.position.z
  const toRing=ring.matrixWorld.clone().invert()
  const base=bounds(bed,ring).max.z
  let clearance=Infinity, bottom=Infinity
  try {
    for(let s=0;s<=16;s++){
      key.position.z=-depth*s/16
      key.updateMatrixWorld(true)
      const local=toRing.clone().multiply(ball.matrixWorld)
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).applyMatrix4(local)
        // Distance from the measured crown vertex to the generator
        // circle, less the tube radius of the inner retaining ring.
        const d=Math.hypot(Math.hypot(v.x,v.y)-radius,v.z)-tube
        clearance=Math.min(clearance,d)
        bottom=Math.min(bottom,v.z-base)
      }
    }
  } finally {
    key.position.z=initial
    key.updateMatrixWorld(true)
  }
  return {'轨迹球按压取样数':17,'球冠顶点至内圈最小净距':mm(clearance),'球冠至底座最小轴向间距':mm(bottom)}
}

function dock(root) {
  const pins=named(root,'Dock contact ').map(p=>bounds(p,root)).sort((a,b)=>a.min.x-b.min.x)
  const gap=pins.slice(1).map((p,i)=>p.min.x-pins[i].max.x)
  return {'底部插座触点数':pins.length,'相邻引脚端面最小横向净距':mm(Math.min(...gap))}
}

export function inspectD(handset,phone) {
  if(!['3310','v3','v70','bold','iphone'].includes(handset.id))return null
  const {root}=phone
  const initial=handset.states[0].value
  phone.slide(initial)
  root.updateMatrixWorld(true)
  const result=covers(root)
  if(handset.id==='3310') Object.assign(result,battery(root),keyTrim(root))
  if(handset.id==='bold') Object.assign(result,keyboard(root),trackball(phone))
  if(handset.id==='iphone') Object.assign(result,dock(root))
  if(handset.id==='v70') {
    try {Object.assign(result,spindle(phone))}
    finally {phone.slide(initial);root.updateMatrixWorld(true)}
  }
  return result
}
