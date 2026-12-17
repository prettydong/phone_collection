// From the gallery, switch into low-light mode after warming the renderer.
// Closing the detail view must restore the initial exposure and the main UI.
async page=>{
 const base=page.url().split(/[?#]/)[0]
 const errors=[],tested=[]
 const size=page.viewportSize(),dim=page.locator('#dim-studio')
 const frames=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
 const fail=e=>errors.push(String(e)),check=ok=>{if(!ok)throw Error('Studio state: '+tested.join(','))}
 const messages=m=>{if(m.type()==='error')fail(m.text())}
 page.on('console',messages)
 page.on('pageerror',fail)
 try{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:965,height:802})
  await page.goto(base)
  const ids=await page.locator('#rail button').evaluateAll(es=>es.map(e=>e.dataset.id))
  check(ids.length===20)
  for(const id of ids){
   const select=page.locator('#rail button[data-id="'+id+'"]')
   await select.click()
   await page.locator('#key-view').click()
   if(await dim.isVisible()){
    await dim.click()
    await frames()
    check(await page.locator('body[data-dim]').count())
    for(const frame of ['navigation','keypad']){
      await page.locator('[data-view='+frame+']').click()
      await page.locator('#key-light').click()
      await frames()
    }
    await dim.click()
    check(!(await page.locator('body[data-dim]').count()))
    await dim.click()
    await frames()
    tested.push(id)
   }
   await page.locator('#inspect').click()
   check(!(await page.locator('body[data-dim]').count()))
   if(errors.length)throw Error(id+' '+errors.join(' / '))
  }
  check(tested.length>=18)
  await page.goto(base+'?phone=w550i&night=1#keypad')
  await frames()
  for(const [width,height] of [[320,650],[390,844],[768,1024],[844,390],[1024,768],[1440,850]]){
    await page.setViewportSize({width,height})
    await frames()
    const pos=await dim.boundingBox()
    check(pos&&pos.x>=0&&pos.x+pos.width<=width&&pos.y+pos.height<=height)
    check(await dim.evaluate(el=>{
      const p=el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(p.x+p.width*.5,p.y+p.height*.5))
    }))
  }
  if(errors.length)throw Error(errors.join(' / '))
  return {tested,sizes:6}
 } finally{
  await page.setViewportSize(size)
  await page.emulateMedia({reducedMotion:null})
  page.off('console',messages)
  page.off('pageerror',fail)
 }
}
