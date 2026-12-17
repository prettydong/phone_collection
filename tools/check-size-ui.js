// Exercise the selected pair, point sampling, history and the 20-row
// listing at both ends of the supported viewport range.
async source=>{
  const original=source.url().split('?')[0]
  const page=await source.context().newPage()
  const failures=[]
  page.on('pageerror',e=>failures.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')failures.push(msg.text())})
  await page.routeWebSocket('**',()=>{})
  try{
    await page.setViewportSize({width:1180,height:910})
    await page.goto(original+'?id=w550i&other=5300')
    await page.waitForSelector('body[data-ready=yes]')
    const left=page.locator('article').first(),right=page.locator('article').last()
    const expect=(ok,why)=>{if(!ok)throw Error(why)}
    const click=(node,x,y)=>node.evaluate((el,[x,y])=>{
      const b=el.getBoundingClientRect()
      el.dispatchEvent(new PointerEvent('pointerdown',{clientX:b.x+b.width*x/520,clientY:b.y+b.height*y/473}))
    },[x,y])
    const max=await left.locator('output').textContent()
    await click(left.locator('canvas'),174,181)
    const read=await left.locator('output').textContent()
    expect(read!==max&&parseFloat(read)>1,'probe W550i')
    await left.locator('.peak').click()
    expect(await left.locator('output').textContent()===max,'reset')
    await page.locator('[data-face=back]').click()
    await left.locator('select').selectOption('ngage')
    await right.locator('select').selectOption('7280')
    await click(right.locator('canvas'),157,228)
    expect(await right.locator('.reading span').textContent()==='选定截面','rear probe on landscape phone')
    expect(page.url().includes('id=ngage')&&page.url().includes('other=7280')&&page.url().includes('face=back'),'deep links')
    const canvas=right.locator('canvas')
    const point=()=>canvas.evaluate(el=>el.dataset.position.split(',').map(Number))
    const start=await point()
    await canvas.press('ArrowRight')
    const after=await point()
    expect(after[1]===start[1]+.25&&after[0]===start[0],'horizontal phone rear axes')
    await page.locator('[data-face=front]').click()
    expect((await point()).join()===after.join(),'retain sample on opposite face')
    await canvas.press('Shift+ArrowRight')
    expect((await point())[1]===after[1]-1,'reverse direction on front')
    await canvas.press('Home')
    expect(await right.locator('.reading span').textContent()==='最厚截面','keyboard reset')
    await page.locator('summary').click()
    await page.waitForSelector('body[data-table=yes]',{timeout:32000})
    const rows=page.locator('tbody tr')
    expect(await rows.count()===20,'missing measurements')
    const table=await rows.evaluateAll(list=>list.map(tr=>Array.from(tr.cells,t=>t.textContent)))
    expect(table.every(row=>row.length===6&&!row.join('').match(/NaN|Infinity|undefined/)&&parseFloat(row[4])>0),'invalid values')
    await page.locator('tr[data-id=aura] button').first().click()
    expect(await left.locator('select').inputValue()==='aura','selection in table')
    const widths=[320,375,552,690,812,1250]
    for(const width of widths){
      await page.setViewportSize({width,height:810})
      const ok=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
        [...document.querySelectorAll('article')].every(a=>a.scrollWidth<=a.clientWidth+1)&&
        [...document.querySelectorAll('article .source a')].every(a=>a.href.startsWith('https://')))
      expect(ok,'width '+width)
    }
    if(failures.length)throw Error(failures.join(' / '))
    return {rows:table.length,max,read,widths,swapped:true}
  }finally{await page.close()}
}
