import {Box3,Vector3} from 'three'

// Work in the unposed handset frame. Use the actual span of the widest
// panel to separate broad casing pieces from the small fittings. A mark
// drawn in artwork coordinates can have a very large unscaled geometry.
export function bodyD(id,phone,parts) {
  if(!['3310','v3','v70','bold','iphone'].includes(id))return []
  const {root}=phone
  root.updateMatrixWorld(true)
  const inverse=root.matrixWorld.clone().invert()
  const spans=new Map(),p=new Vector3()
  let widest=0
  for(const part of parts){
    const local=inverse.clone().multiply(part.matrixWorld)
    const {index,attributes:{position}}=part.geometry
    const bounds=new Box3()
    for(let i=0;i<(index?.count??position.count);i++){
      p.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(local)
      bounds.expandByPoint(p)
    }
    const size=bounds.getSize(new Vector3())
    spans.set(part,size)
    widest=Math.max(widest,size.x)
  }
  const casing=part=>{
    const {x,y}=spans.get(part)
    return x>widest/2 && y>widest/3
  }
  const window=part=>part.name==='Clear moulded cover'&&casing(part)
  if(id==='3310'){
    // Xpress-on front, ivory insert, display window, removable skirt
    // and raised rear grip. Exclude the top switch and exposed keycaps.
    const frame=root.getObjectByName('3310 ivory insert').parent
    const cover=root.getObjectByName('3310 rear shell').parent
    return parts.filter(o=>window(o)||casing(o)&&(
      o.parent===frame||o.parent===cover||
      o.parent.parent===cover&&!o.parent.name
    ))
  }
  if(id==='v3'){
    // The clamshell has a long rail and seam down either side. Include
    // them and the hinge barrel, but not the rocker or raised VGA pod.
    const lid=root.getObjectByName('Flip'),base=lid.parent
    return parts.filter(o=>window(o)||
      o.parent.name==='RAZR hinge spindle'||
      o.parent===base&&(o.name.startsWith('V3 left side ')||
        o.name.startsWith('V3 right side ')||o.geometry.type==='TubeGeometry')||
      casing(o)&&spans.get(o).x>.91*widest&&
        (o.parent===base||o.parent===lid||o.parent.parent===base)
    )
  }
  if(id==='v70'){
    // The visible blade, chassis, rear cover, bearing stops and circular
    // display rim form the body. Keep the threaded antenna and its base,
    // the projecting jack collar and menu keys out of this measurement.
    const blade=root.getObjectByName('V70 rotating front blade').parent
    const dial=root.getObjectByName('Upper stop').parent
    const base=blade.parent
    return parts.filter(o=>casing(o)&&(
      o.parent===base||o.parent===blade||o.parent===dial&&(
        window(o)||o.geometry.type==='LatheGeometry'
      )||o.parent.parent===base&&!o.parent.name&&!o.parent.userData.action
    ))
  }
  if(id==='bold'){
    // Chrome chassis, front mask and lens, leather back. The rear lens
    // plate and front trackball project at different axial stations.
    const back=root.getObjectByName('Bold brushed camera plate').parent.parent
    return parts.filter(o=>window(o)||casing(o)&&(o.parent===root||o.parent===back))
  }
  if(id==='iphone'){
    // Wraparound aluminium and black end cap, rolled chrome rail and
    // cover glass. Exclude the Home, volume and sleep keys and camera.
    return parts.filter(o=>window(o)||casing(o)&&o.parent===root)
  }
  return []
}
