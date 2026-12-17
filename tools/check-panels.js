// playwright-cli run-code --filename=tools/check-panels.js on panel-sweep.html
async page=>{
  const base=page.url().split('?')[0]
  const list=await page.locator('#phones option').evaluateAll(es=>es.map(e=>e.value))
  const failures=[],result={}
  const error=e=>failures.push(String(e))
  page.on('pageerror',error)
  const size=page.viewportSize()
  try{
    await page.setViewportSize({width:375,height:820})
    for(const id of list){
      await page.goto(base+'?id='+id)
      const data=await page.evaluate(()=>({
        ready:document.body.dataset.ready,
        size:document.documentElement.scrollWidth,
        samples:[...document.querySelectorAll('#chart output')].map(e=>parseInt(e.textContent)),
        count:document.querySelectorAll('#chart .bar b').length
      }))
      if(!data.ready||data.count!==49||data.size>375||data.samples[0]!==100){
        failures.push([id,data])
        continue
      }
      await page.locator('.row').nth(3).click()
      if((await page.locator('#deg').textContent())!=='60°')failures.push(id+' preset')
      result[id]=data.samples
    }
    if(list.length!==20||failures.length)throw Error(JSON.stringify(failures))
    return result
  }finally{
    page.off('pageerror',error)
    await page.setViewportSize(size)
  }
}
