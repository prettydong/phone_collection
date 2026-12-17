// Normal incidence at the opening, in each moving component's own frame.
// The first opaque surface must be the seat behind the hole.
import * as T from 'three'
import {collection} from '../src/collection.js'
import {makeLCD} from '../src/lcd.js'
import {disposePhone} from '../src/dispose.js'

export function ventReadings(outlets=false){
  const results={}
  for(const id of ['5300','5700','7280','ngage','aura','w550i']){
    const spec=collection.find(s=>s.id===id)
    const lcd=makeLCD(spec),phone=spec.createPhone(lcd.map),root=phone.root
    phone.paint(spec.finishes[0])
    const angles=outlets?[0,.5,1]:['aura','7280','w550i'].includes(id)?[0,.25,.5,.75,1]:[spec.states[0].value]
    let sampled=0
    const missed=[]
    function probe(part,x,y,frame=part.parent){
      const ray=new T.Raycaster()
      ray.ray.origin.set(x,y,outlets?4:2).applyMatrix4(frame.matrixWorld)
      ray.ray.direction.set(0,0,-1).transformDirection(frame.matrixWorld)
      const first=ray.intersectObject(root,true).find(h=>{
        const m=Array.isArray(h.object.material)?h.object.material[h.face.materialIndex]:h.object.material
        return m.visible&&!m.transparent
      })
      sampled++
      if(first?.object!==part)missed.push({x,y,object:first?.object.name||first?.object.material.type||'none'})
    }
    const get=name=>root.getObjectsByProperty('name',name)
    try{
      for(const position of angles){
        phone.slide(position)
        root.updateMatrixWorld(true)
        if(outlets){
          const names={'5300':'5300 speaker cloth','5700':'5700 speaker cloth',
            '7280':'7280 microphone cloth',w550i:'W550i rear grille backing',
            ngage:'QD speaker cloth',aura:'AURA rear sound mesh'}
          for(const bed of get(names[id])){
            if(id==='aura'){
              for(let i=-20;i<=20;i++){
                const x=i*.247
                for(const dy of [0,-.279,.279])probe(bed,x,.0254*x*x+dy)
              }
            }else if(id==='7280'){
              for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)probe(bed,i*.114,j*.114)
            }else for(const [x,y] of bed.userData.samples)probe(bed,x,y)
          }
          continue
        }
        if(id==='5300')for(const bed of get('5300 receiver well')){
          for(let i=-5;i<5;i++)probe(bed,(i+.5)*.269,0,bed)
        }
        if(id==='5300')for(const bed of get('5300 microphone bed')){
          for(const x of [-.122,0,.122])for(let i=-3;i<=3;i++)probe(bed,x,i*.108)
        }
        if(id==='5700'){
          const [mesh]=get('5700 receiver grille'),[bed]=get('5700 receiver bed')
          for(const [x,y] of mesh.userData.samples)probe(bed,x,y)
        }
        if(id==='7280')for(const bed of get('7280 receiver bore'))probe(bed,0,0)
        if(id==='ngage')for(const bed of get('QD receiver bore'))probe(bed,bed.position.x,bed.position.y)
        if(id==='w550i')for(const baffle of get('W550i microphone baffle')){
          for(let i=-16;i<=16;i++)for(const y of [-.21,0,.21])probe(baffle,i*.21,y)
        }
        if(id==='w550i'){
          const [cavity]=get('W550i receiver cavity')
          // Locate the bores on the independent, staggered receiver plate.
          for(let row=0;row<4;row++){
            for(let i=-6;i<=6;i++){
              const x=(i+(row%2?.25:-.25))*.966
              if(Math.abs(x)<=(row===0?5.03:5.61))probe(cavity,x,(row-1.5)*.827)
            }
          }
        }
        if(id==='aura')for(const bed of get('AURA acoustic bed')){
          const curved=bed.parent.position.y>68
          for(let k=-15;k<=15;k++){
            const x=k*(curved?.51:.16)
            probe(bed,x,curved?-.023*x*x:0)
          }
        }
      }
      results[id]={poses:angles.length,sampled,blocked:missed.length,examples:missed.slice(0,3)}
      if(!sampled)throw Error('No samples collected '+id)
    }finally{disposePhone(phone,lcd)}
  }
  return results
}
