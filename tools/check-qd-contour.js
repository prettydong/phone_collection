async page=>page.evaluate(async()=>{
 const {compareContour}=await import('/tools/contour.js')
 const {collection}=await import('/src/collection.js')
 const spec=collection.find(v=>v.id==='ngage')
 const data=await compareContour('ngage')
 const marks={ngage_back:[[0,17.24,-11.08,506,133],[-.417,-.565,-11.033,448,252],[-8.221,-4.407,-11.033,494,295],
     [-36.33,-24.185,-8.177,646,518],[10.96,-28.74,-9.15,288,426],[13.33,-.565,-11.033,354,229],[-13.3,-.565,-11.033,541,282]]}
 // Use independent limits for the outline and the rear landmarks.
 // A camera change that enlarges the lid can improve one at the
 // expense of the other. The input photos must retain their crop.
 try{
   const result=data.inspect(spec,{},marks)
   const [front,back]=result
   if(!(front.overlap>95.5 && back.overlap>94.6 && back.rms<10.5 && back.received.length===7)){
     throw Error('QD outline or rear alignment changed '+JSON.stringify(result))
   }
   return result.map(({overlap,missing,outside,rms})=>({overlap,missing,outside,rms}))
 }finally{data.dispose()}
})
