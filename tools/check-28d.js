// Run on the Vite development server.
async page=>page.evaluate(async()=>{
  const {inspectWindowFits}=await import('/tools/window-fit.js')
  return inspectWindowFits(['3310', 'v3', 'v70', 'bold', 'iphone'])
})
