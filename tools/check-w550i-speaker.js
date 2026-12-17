// Use playwright-cli from the Vite gallery. Cast rays at the front of
// the grille and through the full housing at the same screen angle.
async page=>page.evaluate(async()=>{
  const T=await import(performance.getEntriesByType('resource').find(r=>r.name.includes('three.js')).name)
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const spec=collection.find(s=>s.id==='w550i')
  const lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
  phone.slide(0)
  phone.paint(spec.finishes[0])
  phone.root.updateMatrixWorld(true)
  const bowl=phone.root.getObjectByName('W550i pressed speaker recess')
  const cover=phone.root.getObjectByName('W550i removable cover')
  const bed=phone.root.getObjectByName('W550i battery bed')
  const v=new T.Vector3(),ray=new T.Raycaster()
  const results=[]
  try {
    for(const eye of [[1,0,0],[.77,-.59,.382],[.77,-.63,.52],[.87,.39,.276]]){
      ray.ray.direction.set(...eye).normalize().negate()
      let hit=0,obscured=0
      for(let i=-44;i<=44;i++)for(let j=-11;j<=11;j++){
        v.set(i*.332,j*.248,-.11).applyMatrix4(bowl.parent.matrixWorld)
        ray.ray.origin.copy(v).addScaledVector(ray.ray.direction,-18)
        const surface=ray.intersectObject(bowl,false)[0]
        if(!surface)continue
        hit++
        if(ray.intersectObject(cover,false)[0]?.distance<surface.distance-.001||
          ray.intersectObject(bed,false)[0]?.distance<surface.distance-.001)obscured++
      }
      if(hit<400)throw Error('Insufficient samples '+hit)
      results.push({eye,hit,obscured})
    }
    if(results.some(r=>r.obscured))throw Error('Cover through speaker '+JSON.stringify(results))
    return results
  }finally{
    disposePhone(phone,lcd)
  }
})
