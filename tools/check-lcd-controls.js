// Run against a built viewer. Exercise the real dock at narrow widths,
// return to the collection and verify that no idle state is carried over.
async page=>{
  const size=page.viewportSize(),errors=[],results=[]
  const onError=e=>errors.push(String(e))
  page.on('pageerror',onError)
  const pick=selector=>page.locator(selector)
  const power=pick('#lcd-power'),dock=pick('#lcd-details')
  const check=(ok,note)=>{if(!ok)throw Error(note)}
  try{
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.goto(page.url().split(/[?#]/)[0])
    const items=await pick('#rail [data-id]').all()
    check(items.length===20,'incomplete collection')
    for(const [i,b] of items.entries()){
      const id=await b.getAttribute('data-id')
      const w=[320,375,552,720,980,1250][i%6]
      await page.setViewportSize({width:w,height:w<550?760:855})
      await b.evaluate(el=>el.click())
      await pick('#lcd-view').click()
      check(await power.textContent()==='息屏',id+' initial state')
      const bounds=await dock.boundingBox()
      check(bounds&&bounds.x>=0&&bounds.x+bounds.width<=w+.1,id+' dock outside '+w)
      await power.click()
      await pick('[data-angle="side"]').click()
      await page.waitForFunction(()=>document.getElementById('lcd-angle').textContent==='60°',null,{timeout:1500})
      check(await power.textContent()==='亮屏',id+' side')
      await power.click()
      check(await power.textContent()==='息屏',id+' restored')
      await power.click()
      await pick('#inspect').click()
      check(await power.isHidden(),id+' power still visible')
      await pick('#lcd-view').click()
      check(await power.textContent()==='息屏',id+' retained idle')
      await pick('#inspect').click()
      results.push([id,w])
    }
    if(errors.length)throw Error(errors.join(' / '))
    return results
  }finally{
    page.off('pageerror',onError)
    await page.setViewportSize(size)
    await page.emulateMedia({reducedMotion:null})
  }
}
