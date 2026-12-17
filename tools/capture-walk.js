// On the current gallery. Record an independent set of views so that
// each hand-off can be checked without replacing the original review.
async source=>{
 const home=source.url().split(/[?#]/)[0]+'?phone=w550i'
 const page=await source.context().newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 try{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:1250,height:932})
  const folder='docs/fit/w550i/'
  await page.goto(home+'#compare')
  for(let n=0;n<6;n++){
   await page.locator('#photo-tabs button').nth(n).click()
   await page.locator('#photo-original').evaluate(i=>i.decode())
   await page.waitForTimeout(160)
   if(errors.length)throw Error(errors.join(' / '))
   await page.locator('.compare-layout').screenshot({path:folder+'current-'+n+'.png'})
  }
  await page.locator('#close-compare').click()
  await page.setViewportSize({width:1320,height:894})
  const views=['keypad','night','navigation','top','jack','adapter']
  for(const id of views){
   await page.goto(home+'&night='+(id==='night'?1:0)+'#'+(id==='night'?'keypad':id))
   await page.locator('body[data-detail]').waitFor({timeout:6000})
   if(id==='night')await page.locator('body[data-dim]').waitFor({timeout:5500})
   await page.waitForTimeout(490)
   if(errors.length)throw Error(errors.join(' / '))
   await page.screenshot({path:folder+'views/'+id+'.jpg',type:'jpeg',quality:96,
     clip:{x:202,y:94,width:916,height:684}})
  }
  return views
 }finally{await page.close()}
}
