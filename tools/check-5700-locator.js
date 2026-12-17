import { Box3, Vector3 } from 'three'

// Compare referenced UV triangles with the opaque print, rather than
// measuring the bounding box of a bevel against a photograph.
export function locator5700(phone) {
  const five=phone.buttons.get('key:5').key
  const eight=phone.buttons.get('key:8').key
  const [face,ridge]=five.children
  const frame=five.parent
  phone.root.updateMatrixWorld(true)
  const toPad=mesh=>frame.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
  function bounds(mesh) {
    const toFrame=toPad(mesh),p=mesh.geometry.attributes.position,box=new Box3()
    for(let i=0;i<p.count;i++)box.expandByPoint(new Vector3().fromBufferAttribute(p,i).applyMatrix4(toFrame))
    return box
  }
  const locator=bounds(ridge)
  const eightGap=locator.min.y-bounds(eight.children[0]).max.y
  const {index,attributes:{uv,position}}=face.geometry
  const img=face.material.map.image
  const {width,height}=img
  const pixels=img.getContext('2d').getImageData(0,0,width,height).data
  const matrix=toPad(face)
  let closest=Infinity,samples=0
  const ids=Array.from({length:position.count},(_,i)=>({
    u:uv.getX(i)*width-.5,v:(1-uv.getY(i))*height-.5,
    p:new Vector3().fromBufferAttribute(position,i).applyMatrix4(matrix),
  }))
  const ink=new Vector3()
  for(let i=0;i<index.count;i+=3){
    const [a,b,c]=[0,1,2].map(j=>ids[index.getX(i+j)])
    const du=b.u-a.u,dv=b.v-a.v,eu=c.u-a.u,ev=c.v-a.v
    const det=du*ev-dv*eu
    if(Math.abs(det)<1e-8)continue
    const minY=Math.max(0,Math.ceil(Math.min(a.v,b.v,c.v)))
    const maxY=Math.min(height-1,Math.floor(Math.max(a.v,b.v,c.v)))
    const minX=Math.max(0,Math.ceil(Math.min(a.u,b.u,c.u)))
    const maxX=Math.min(width-1,Math.floor(Math.max(a.u,b.u,c.u)))
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      if(pixels[4*(y*width+x)]>143)continue
      const s=((x-a.u)*ev-(y-a.v)*eu)/det,t=((y-a.v)*du-(x-a.u)*dv)/det
      if(s<0||t<0||s+t>1)continue
      ink.copy(a.p).multiplyScalar(1-s-t).addScaledVector(b.p,s).addScaledVector(c.p,t)
      if(ink.x<locator.min.x||ink.x>locator.max.x)continue
      closest=Math.min(closest,ink.y-locator.max.y)
      samples++
    }
  }
  if(!samples)throw Error('No 5700 key legends measured')
  return {inkSamples:samples,inkToLocatorY:+closest.toFixed(4),locatorToNextY:+eightGap.toFixed(4)}
}
