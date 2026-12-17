// playwright-cli run-code --filename=tools/check-review.js on docs/visual-review.html
async page=>{
  const choices=page.locator('#models')
  const ids=await choices.locator('option').evaluateAll(list=>list.map(e=>e.value))
  if(ids.length!==20) throw Error('Missing handsets')
  const size=page.viewportSize()
  let dark=0
  try{
    for(const id of ids){
      await choices.selectOption(id)
      await page.waitForFunction(id=>document.querySelector('#live').href.endsWith('phone='+id+'#compare'),id)
      const valid=await page.locator('figure img').evaluateAll(imgs=>Promise.all(imgs.map(async i=>{
        await i.decode()
        return i.naturalHeight>400 && i.naturalWidth>400
      })))
      if(valid.length!==3||!valid.every(Boolean)) throw Error(id+' image failed')
      await page.locator('#history').click()
      await page.locator('#before').evaluate(i=>i.decode())
      if(await page.locator('#baseline').textContent()!=='初版') throw Error(id+' initial')
      await page.locator('#history').click()
      await page.locator('#before').evaluate(i=>i.decode())
      if(await page.locator('#baseline').textContent()!=='首轮') throw Error(id+' first')
      await page.locator('#history').click()
      await page.locator('#before').evaluate(i=>i.decode())
      if(await page.locator('#baseline').textContent()!=='复审') throw Error(id+' neon')
      await page.locator('#history').click()
      if(await page.locator('#fit').getAttribute('href')!=='fit/recheck.html#'+id) throw Error(id+' fit')
      if(await page.locator('#baseline').textContent()!=='上轮') throw Error(id+' previous')
      if((await page.locator('#label-shot').isVisible())!==(id==='7280')) throw Error(id+' woven label link')
      const power=page.locator('#power')
      if(await power.isVisible()){
        await power.click()
        await page.locator('#after').evaluate(i=>i.decode())
        if(await power.textContent()!=='亮屏') throw Error(id+' off')
        await power.click()
        dark++
      }
    }
    await page.setViewportSize({width:320,height:650})
    await choices.selectOption('w800i')
    await page.locator('#after').click()
    if(!(await page.locator('dialog').isVisible())) throw Error('zoom')
    await page.keyboard.press('Escape')
    if(await page.evaluate(()=>document.body.scrollWidth>window.innerWidth)) throw Error('mobile overflow')
    await page.locator('#next').click()
    await page.waitForFunction(()=>location.hash==='#n95')
    return {models:ids.length,images:ids.length*6+dark,dark}
  } finally {await page.setViewportSize(size)}
}
