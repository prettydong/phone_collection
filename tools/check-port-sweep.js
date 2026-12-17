import {profiles,profileGap} from './w550i-fit.js'
import {collection} from '../src/collection.js'
import {makeLCD} from '../src/lcd.js'
import {disposePhone} from '../src/dispose.js'

// Both flaps swing around local Y. Compare the stationary cross sections
// with transformed triangles of the moving seal, shell and finger grips.
export function profilePort(id,{root,focus},debug=false){
  const qd=id==='ngage'
  const hinge=root.getObjectByName(qd?'N-Gage rubber cover':'Hinged rubber port cover')
  const port=hinge.parent
  const fixed=port.children.filter(n=>n!==hinge)
  const shell=port.parent.children.filter(n=>n.isMesh)
  const slices=[0,...(qd?[.41,1.33,1.61,1.88,2.51,2.83,3.01,3.25,3.59,3.86,4.01,4.18,4.29]:
    [.31,1.91,3.82,5.04,7.3,9.68,11.51,11.9,12.13,13.48,14.02,15.47,16.14,16.32,16.83,17.93,18.12,18.56,18.72]).flatMap(y=>[y,-y])]
  const mm=n=>+n.toFixed(4)
  const pose=hinge.rotation.y
  try{
    focus('',2);root.updateMatrixWorld(true)
    const skin=hinge.children.filter(n=>n.geometry?.type!=='CylinderGeometry')
    const cases=debug?[['body',shell],...fixed.map((m,i)=>[m.name||'static'+i,[m]])]:[['all',[...fixed,...shell]]]
    const supports=cases.map(([label,parts])=>[label,profiles(parts,port,slices)])
    const faces=debug?skin.map((s,i)=>[s.name||'moving'+i,profiles([s],hinge,slices)]):[['all',profiles(skin,hinge,slices)]]
    focus('top',2)
    const angle=hinge.rotation.y
    const steps=Math.ceil(Math.abs(angle)*180/Math.PI)
    const result={slices:slices.length,poses:steps+1}
    for(const [side,support] of supports)for(const [mobile,leaf] of faces){
      let worst=Infinity,at=0,closed
      for(let i=0;i<=steps;i++){
        hinge.rotation.y=angle*i/steps;hinge.updateMatrix()
        const gap=profileGap(support,leaf,hinge.matrix)
        if(i===0)closed=gap
        if(gap<worst){worst=gap;at=i}
      }
      if(!debug)Object.assign(result,{flapClosedZ:mm(closed),flapSweepZ:mm(worst),tightestDegrees:mm(at/steps*Math.abs(angle)*180/Math.PI)})
      else if(worst<.15)result[side+' '+mobile]=[mm(closed),mm(worst),at]
    }
    return result
  }finally{
    hinge.rotation.y=pose
    root.updateMatrixWorld(true)
  }
}

export function testCovers(debug=false){
  const results={}
  for(const id of ['ngage','5700']){
    const spec=collection.find(p=>p.id===id),lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
    try{
      phone.paint(spec.finishes[0])
      phone.slide(0)
      results[id]=profilePort(id,phone,debug)
    }finally{disposePhone(phone,lcd)}
  }
  return results
}
