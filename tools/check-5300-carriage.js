import {Box3} from 'three'

// All translations follow Y. The limiting depths and widths do not
// change during the stroke; overlap along the rails is smallest at a stop.
export function carriage5300(phone){
  const {root,slide,buttons}=phone
  const all=name=>root.getObjectsByProperty('name','5300 '+name)
  const box=n=>new Box3().setFromObject(n,true)
  const one=name=>box(all(name)[0])
  const min={railSeatZ:Infinity,railWallX:Infinity,trackPlateZ:Infinity,guideToTopZ:Infinity,
    railToKeysY:Infinity,railEngagementY:Infinity}
  const rails=all('slider rail')
  const seats=all('guide floor')
  const sides=all('guide side')
  if(rails.length!==2||seats.length!==2||sides.length!==4)throw Error('Incomplete 5300 runners')
  try{
    for(const t of [0,1]){
      slide(t)
      root.updateMatrixWorld(true)
      const top=one('slider underside')
      min.trackPlateZ=Math.min(min.trackPlateZ,one('track plate').min.z-one('carriage').max.z)
      for(const part of rails){
        const rail=box(part)
        const match=b=>Math.sign(b.min.x)===Math.sign(rail.min.x)
        const seat=seats.map(box).find(match)
        min.railSeatZ=Math.min(min.railSeatZ,rail.min.z-seat.max.z)
        min.railEngagementY=Math.min(min.railEngagementY,
          Math.min(seat.max.y,rail.max.y)-Math.max(seat.min.y,rail.min.y))
        const key=buttons.get(rail.min.x<0?'key:1':'key:3')
        min.railToKeysY=Math.min(min.railToKeysY,rail.min.y-box(key.key).max.y)
        for(const side of sides.map(box).filter(match)){
          min.railWallX=Math.min(min.railWallX,Math.max(rail.min.x-side.max.x,side.min.x-rail.max.x))
          min.guideToTopZ=Math.min(min.guideToTopZ,top.min.z-side.max.z)
        }
      }
    }
    for(const k in min){
      if(!Number.isFinite(min[k])||min[k]<=0)throw Error('5300 carriage interferes at '+k)
      min[k]=+min[k].toFixed(4)
    }
    return min
  }finally{slide(1);root.updateMatrixWorld(true)}
}
