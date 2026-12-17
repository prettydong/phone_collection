// Move the phones under the same lighting as the live viewer. On the
// third pass inspect the finish of the back, without relighting the set.
export function inspectFinish(s,phone,view) {
  const {id,finishes}=s
  const choose={v3:2,'3310':1,aura:1,'7610':2,w800i:1,t610:1,k800i:2,'7280':1}
  const swatch=finishes[choose[id]??0]
  phone.paint(swatch)
  const open=['5300','7280','ngage'].includes(id)?0:1
  const alt=['v3','3310','v70','bold','iphone','5700','ngage','w550i'].includes(id)
  const poses=[[-27,-48,0],[0,70,0],alt?[-16,id==='v3'?197:id==='3310'?205:213,-12]:[-31,141,0]]
  if(id==='5300'||id==='5700'){
    // A coloured case should not be visible through the joint under
    // the dark lens, even when the side of the handset is in full sun.
    poses[0]=[15,-58,4]
    poses[1]=[-21,41,0]
  }
  for(const [i,pose] of poses.entries()){
    let near
    if(i===0&&(id==='5300'||id==='5700'))near={width:28,height:25,x:9,y:id==='5300'?-16.8:-8.47,z:id==='5300'?10.09:8.58}
    if(id==='w550i'&&i===1){
      near={...s.views.keypad,width:61,height:61}
      pose.splice(0,3,6,-15,-73)
    }
    const label=['斜向反光',id==='w550i'?'键托侧光':'侧边反射','后壳高光'][i]
    view(3+i,swatch.name+'   /   '+label,open,pose,near)
  }
}
