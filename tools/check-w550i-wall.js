async page=>page.evaluate(async()=>{
  const {wallReading}=await import('/tools/w550i-wall.js')
  const result={}
  for(const id of ['side','light','back'])result[id]=await wallReading(id)
  return result
})
