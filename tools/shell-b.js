import {Box3,Vector3} from 'three'

// Closed phones, in handset coordinates. Identify the large mouldings by
// their span relative to the other parts of this phone, not the published
// dimensions. The caller measures the returned meshes with the same vertex
// and transparent-cover rules as the complete assembly.
export function bodyB(id,phone,parts){
  if(!['8800','903sh','n95','kg90','a1200'].includes(id))return []
  phone.root.updateMatrixWorld(true)
  const inverse=phone.root.matrixWorld.clone().invert()
  const local=inverse.clone()
  const box=new Box3(),point=new Vector3()
  const span=new Map()
  let width=0,length=0
  for(const mesh of parts){
    const {position}=mesh.geometry.attributes
    const index=mesh.geometry.index
    local.multiplyMatrices(inverse,mesh.matrixWorld)
    box.makeEmpty()
    for(let i=0;i<(index?.count??position.count);i++){
      point.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(local)
      box.expandByPoint(point)
    }
    const size=box.getSize(new Vector3())
    width=Math.max(width,size.x)
    length=Math.max(length,size.y)
    span.set(mesh,size)
  }
  const frame=parts.filter(mesh=>{
    const size=span.get(mesh)
    const wide=size.x/width,long=size.y/length
    const window=mesh.name==='Clear moulded cover'
    switch(id){
      case '8800':
        // Full-length steel band and back, upper shoulder, sliding
        // front and the shorter stationary chin. Exclude the release
        // ribs, navigation crown, crossbar and small camera window.
        return (wide>.86&&long>.26&&(
          mesh.parent?.parent===phone.root||
          ['slide','shutter'].includes(mesh.parent?.userData.action)
        ))||(window&&long>.45)
      case '903sh':
        // Main tub, full-width camera-end shell, battery door and
        // swivel lid. Omit the raised knuckle, barrel and side buttons.
        return (wide>.90&&long>.28)||(wide>.75&&long>.59)
      case 'n95':
        // Main chassis, its long perimeter strips, battery door,
        // sliding front and main lens. Neither the rear dial nor the
        // navigation cluster spans half the length.
        return (wide>.78&&long>.54)||(window&&long>.5)
      case 'kg90':
        // Full-height slider, steel waist, broad screen cover and
        // rear battery shell. The concealed keypad tray, OK ring
        // and narrow side controls have much shorter spans.
        return wide>.84&&long>.62
      case 'a1200':
        // Lower case and rear door, full smoked flap with its two
        // clear skins and rim. Exclude the hinge end bosses, speaker
        // medallion, camera window, stylus and side keys.
        return wide>.76&&long>.69
    }
  })
  if(!frame.length)throw Error('No closed body for '+id)
  return frame
}
