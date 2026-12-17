// playwright-cli run-code --filename=tools/check-fit.js from docs/fit/index.html
async page=>{
  const select=page.locator('#models')
  const ids=await select.locator('option').evaluateAll(list=>list.map(x=>x.value))
  const frame=page.locator('#image img')
  const buttons=await page.locator('nav button').all()
  const size=page.viewportSize()
  let count=0
  if(ids.length!==20||buttons.length!==4)throw Error('incomplete data')
  try{
    for(const id of ids){
      await select.selectOption(id)
      await page.waitForFunction(id=>document.querySelector('#live').href.endsWith('phone='+id),id)
      for(const [i,b] of buttons.entries()){
        await b.click()
        const ok=await frame.evaluate(async (img,fn)=>{
          await img.decode()
          return img.src.endsWith(fn)&&img.naturalWidth===1248&&img.naturalHeight===912
        },'p'+(i+1)+'-'+id+'.jpg')
        if(!ok)throw Error(id+' phase '+i)
        count++
      }
      if((await page.locator('#history').getAttribute('href'))!=='../visual-review.html#'+id)throw Error(id+' history link')
    }
    await page.setViewportSize({width:320,height:690})
    await select.selectOption('w550i')
    await frame.click()
    if(!await page.locator('dialog').isVisible())throw Error('expansion')
    await page.keyboard.press('Escape')
    if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('overflow')
    await page.locator('#next').click()
    await page.waitForFunction(()=>location.hash==='#7280')
    await page.keyboard.press('1')
    if((await buttons[0].getAttribute('aria-pressed'))!=='true')throw Error('key select')
    return {handsets:ids.length,frames:count}
  }finally{await page.setViewportSize(size)}
}
