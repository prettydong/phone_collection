// Run on the Vite development server.
async page=>page.evaluate(async()=>{
  const {inspectWindowFits}=await import('/tools/window-fit.js')
  return inspectWindowFits(['5300', '5700', '7280', 'aura', 'ngage', 'w550i'])
})
