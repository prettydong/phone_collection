// Rigid outer panels in handset coordinates. Keep the moulded viewing
// window (and the transparent rear inlay on 7610), but not camera glass,
// badges, grip ribs, control caps, or the sliding Cyber-shot shutter.
export function bodyC(id,phone,parts){
  if(!['w800i','k800i','t610','7610'].includes(id))return []
  // These handsets have an unrotated main frame. The front and rear
  // mouldings share its long axis, including the half-turned rear panels.
  const controls=new Set()
  for(const {key} of phone.buttons.values()){
    for(let n=key.parent;n&&n!==phone.root;n=n.parent)controls.add(n)
  }
  const spans=new Map()
  let across=0,along=0
  for(const part of parts){
    const geo=part.geometry
    if(geo.type!=='BufferGeometry')continue
    if(!geo.boundingBox)geo.computeBoundingBox()
    const {min,max}=geo.boundingBox
    const w=max.x-min.x,h=max.y-min.y
    spans.set(part,{w,h})
    if(part.parent===phone.root){
      across=Math.max(across,w)
      along=Math.max(along,h)
    }
  }
  if(!across||!along)throw Error('No main frame for '+id)
  return parts.filter(part=>{
    if(part.name==='Clear moulded cover')return true
    const span=spans.get(part)
    if(!span)return false
    // Full-width shells, centre belt and fascia. The K800i has separate
    // short silver end returns which are part of the fixed frame.
    if(part.parent===phone.root&&span.w>across*.76)return true
    // The rear lids on the three Sony Ericsson handsets are split. The
    // 7610 has a narrow central rear panel and a separate screen carrier.
    for(let p=part.parent;p&&p!==phone.root;p=p.parent){
      if(controls.has(p)||p.name)return false
      if(p.userData.action&&!(id==='7610'&&p.userData.action==='slide'&&part.parent===p))return false
    }
    return span.w>across*.5&&span.h>along*.2
  })
}
