// Run on docs/fit/recheck.html with playwright-cli run-code.
async page=>{
  const orig=page.viewportSize()
  const errors=[]
  const onError=e=>errors.push(e.message)
  page.on('pageerror',onError)
  try{
    const result=await page.evaluate(async()=>{
      const pick=s=>document.querySelector(s)
      const image=pick('#frame img')
      const ids=Array.from(pick('#phones').options,o=>o.value)
      const visited=new Set()
      const stages=Array.from(pick('#rounds').children,b=>parseInt(b.textContent)).filter(n=>n>=4)
      if(ids.length!==20||!ids.includes('w550i')||stages.length<5)throw Error('incomplete set')
      const series=async(id,n)=>{
        history.replaceState(null,'','#'+id+'/'+n)
        dispatchEvent(new HashChangeEvent('hashchange'))
        const buttons=pick('#stage').children
        if(buttons.length<2)throw Error('no records for '+id)
        for(let i=0;i<buttons.length;i++){
          buttons[i].click()
          await image.decode()
          const url=image.getAttribute('src')
          if(!url.includes(id)||image.naturalWidth<650||visited.has(url))throw Error('bad image '+url)
          visited.add(url)
          if(!pick('#report').href.endsWith('.txt')||!pick('#credit').href.startsWith('http'))throw Error('missing source '+url)
        }
      }
      for(const id of ids){
        for(const n of stages)await series(id,n)
        const vent=pick('#vent img')
        await vent.decode()
        if(!vent.src.endsWith('/'+id+'.jpg')||vent.naturalWidth!==1248||vent.naturalHeight!==456)throw Error(id+' earpiece')
      }
      const macro=Array.from(document.querySelectorAll('#detail-grid img'))
      await Promise.all(macro.map(img=>img.decode()))
      for(const n of [0,1,2,'back','side','light'])await series('w550i',n)
      return {models:ids.length,stages,images:visited.size,earpieces:ids.length,details:macro.length}
    })
    await page.setViewportSize({width:320,height:740})
    if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('overflow')
    await page.locator('#frame').click()
    if(!await page.locator('dialog').isVisible())throw Error('cannot enlarge')
    await page.keyboard.press('Escape')
    await page.locator('#overlay').click()
    await page.locator('#rendered').evaluate(i=>i.decode())
    const rect=await page.locator('#split-view').boundingBox()
    await page.mouse.move(rect.x+8,rect.y+60)
    await page.mouse.down()
    await page.mouse.move(rect.x+rect.width*.77,rect.y+72,{steps:6})
    await page.mouse.up()
    if(Math.abs(Number(await page.locator('#divider').inputValue())-77)>1)throw Error('split comparison drag')
    if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('overflow in split')
    await page.locator('#phones').selectOption('5300')
    await page.waitForFunction(()=>location.hash.startsWith('#5300'))
    await page.locator('#rendered').evaluate(i=>i.decode())
    await page.waitForFunction(()=>document.getElementById('rendered').src.includes('-5300.jpg'))
    await page.locator('#overlay').click()
    if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('overflow on second handset')
    if(errors.length)throw Error(errors.join(' '))
    return result
  } finally {
    page.off('pageerror',onError)
    await page.setViewportSize(orig)
  }
}
