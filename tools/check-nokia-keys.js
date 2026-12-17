// Run on the development site. The four Nokia layouts and AURA use
// normal key travel in this orientation. The rotating dial's open ring
// is checked by its outer profile, not by raycasting the gap in the ring.
async page=>page.evaluate(async()=>{
  const {keyClearance}=await import('/tools/key-clearance-b.js')
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const result={}
  for(const id of ['5300','5700','ngage','aura']){
    const spec=collection.find(s=>s.id===id)
    const lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
    try{
      phone.paint(spec.finishes[0])
      phone.slide(id==='ngage'?0:1)
      phone.root.updateMatrixWorld(true)
      const keys=[...phone.buttons.keys()].filter(k=>
        id==='aura'||k.startsWith('key:')||k.startsWith('strip-')||k.startsWith('selector-')||
        k==='confirm'||(id==='ngage'&&(k==='play'||k==='rocker')))
      const items=keys.map(k=>keyClearance(phone,k,24))
      result[id]={keys:keys.length,samples:items.reduce((sum,k)=>sum+k.tested,0),
        minPressed:Math.min(...items.map(k=>k.minPressed))}
    }finally{disposePhone(phone,lcd)}
  }
  return result
})
