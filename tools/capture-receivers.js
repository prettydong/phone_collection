// Open /tools/fit.html?pass=17 before running this capture.
async page=>{
 const start=page.viewportSize()
 try{
   await page.setViewportSize({width:1280,height:900})
   await page.locator('body[data-ready=yes]').waitFor({timeout:22000})
   const views=await page.locator('canvas').all()
   if(views.length!==20)throw Error('incomplete set of receiver close-ups')
   for(const view of views){
     const id=await view.getAttribute('id')
     if(!await view.evaluate(c=>c.width===1248&&c.height===456))throw Error('incorrect receiver framing '+id)
     await view.screenshot({type:'jpeg',quality:94,path:'docs/fit/receivers/'+id+'.jpg'})
   }
   return views.length
 }finally{await page.setViewportSize(start)}
}
