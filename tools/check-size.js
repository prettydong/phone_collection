async page=>page.evaluate(async()=>{
  const {collection}=await import('/src/collection.js')
  const {assembled,measureCase,mm,sections}=await import('/tools/size-readings.js')
  const {dimensions}=await import('/tools/size-specs.js')
  const out={}
  for(const s of collection){
    const sample=assembled(s)
    try{
      const measurements=measureCase(s,sample.phone)
      const {skin,full,parts}=measurements,local=sections(measurements)
      if(!dimensions[s.id]?.[2]?.startsWith('https://'))throw Error('Missing source '+s.id)
      out[s.id]=[skin.map(mm).join('×'),full.map(mm).join('×'),local.count,mm(local.max.depth),mm(local.median)]
    }finally{sample.dispose()}
  }
  if(Object.keys(out).length!==20)throw Error('Missing device')
  return out
})
