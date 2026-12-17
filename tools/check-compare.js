// playwright-cli run-code --filename=tools/check-compare.js
async page => {
  const check = (ok,msg) => { if (!ok) throw new Error(msg) }
  const errors = []
  const onError = e => errors.push(String(e))
  const onConsole = msg => { if(msg.type()==='error') errors.push(msg.text()) }
  const sz=page.viewportSize()
  const dialog=page.locator('#comparison')
  const photo=dialog.locator('img')
  const compare=page.locator('#photo-compare')
  const split=page.locator('#compare-split')
  const divider=page.locator('#compare-divider')
  const sameViewport=()=>dialog.evaluate(d=>{
    const a=d.querySelector('#photo-pane').getBoundingClientRect(),b=d.querySelector('#model-pane').getBoundingClientRect()
    return ['x','y','width','height'].every(k=>Math.abs(a[k]-b[k])<.1)
  })
  const focus=()=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true)))))
  page.on('console',onConsole)
  page.on('pageerror',onError)
  const checks = []
  try {
    await page.setViewportSize({width:875,height:675})
    await page.emulateMedia({reducedMotion:'reduce'})
    for(const tab of await page.locator('#rail button').all()) {
      const id=await tab.getAttribute('data-id')
      await tab.click()
      const original=await page.locator('#finish-name').textContent()
      await compare.click({timeout:3000})
      check(await dialog.isVisible(), id+' dialog')
      const tabs=await dialog.locator('#photo-tabs button').all()
      check(tabs.length>0,id+' references')
      for(const b of tabs) {
        if (tabs.length>1) await b.click()
        const key=await b.getAttribute('data-key')+'-'+tabs.indexOf(b)
        await photo.evaluate(img=>img.decode())
        await focus()
        check(await photo.evaluate(img=>img.naturalWidth>0 && !!img.clientWidth),key+' image')
        check((await dialog.locator('#credit-page').getAttribute('href')).startsWith('https:'),key+' source')
        const box=await page.locator('#compare-stage').boundingBox()
        check(box && box.width>100 && box.height>150,key+' rendering')
        if(key==='5700_3-1')check(await page.locator('#model-finish').textContent()==='炭黑色',key+' finish')
        if (id==='7280') {
          check(tabs.length===5,'7280 reference count')
          const tag=key.startsWith('7280_tag-')
          check(await dialog.locator('#design-note').isVisible()===tag,'7280 designer credit')
          if(key.startsWith('7280_sides-')){
            const turn=await photo.evaluate(img=>img.style.transform)
            check(/rotate\(-?90deg\)/.test(turn),key+' contact sheet orientation')
            await page.locator('#original-only').click()
            check(await photo.evaluate(img=>img.style.transform.includes('rotate(0deg)')&&!img.style.clipPath),key+' full sheet')
            await page.locator('#original-only').click()
          }
        }
        if(page.url().includes('capture=1')) {
          await dialog.locator('.compare-layout').screenshot({path:'output/playwright/compares/'+key+'.png'})
        }
        const light=page.locator('#compare-power')
        if (await light.isVisible()) {
          check(await light.textContent()==='亮屏',key+' power default')
          await light.click()
          await focus()
          check(await light.textContent()==='息屏',key+' power on')
          await light.click()
        }
        await split.click()
        await focus()
        check(await sameViewport(),key+' split alignment')
        check(await divider.isVisible(),key+' missing divider')
        await divider.focus()
        await page.keyboard.press('ArrowRight')
        check(await divider.getAttribute('aria-valuenow')==='52',key+' keyboard slider')
        await split.click()
        check(!await divider.isVisible(),key+' split exit')
        checks.push(key)
      }
      const choice=page.locator('#model-finish')
      const colours=[await choice.textContent()]
      for(let i=0;i<3;i++){
        await choice.click()
        colours.push(await choice.textContent())
      }
      check(new Set(colours).size===3&&colours[0]===colours[3],id+' comparison colours')
      await page.locator('#compare-in').click()
      check(await page.locator('#compare-zoom').textContent()==='135%',id+' zoom')
      await page.locator('#original-only').click()
      check(!(await page.locator('#model-column').isVisible()),id+' isolate')
      await page.locator('#original-only').click()
      check(await page.locator('#model-column').isVisible(),id+' return')
      await page.keyboard.press('Escape')
      await focus()
      check(!(await dialog.isVisible()) && (await tab.getAttribute('aria-pressed'))==='true',id+' restore')
      check(await page.locator('#finish-name').textContent()===original,id+' comparison changed main finish')
    }
    for(const [width,height] of [[320,650],[390,844],[600,800],[768,1024],[1280,720],[1440,900]]) {
      await page.setViewportSize({width,height})
      const b=await compare.boundingBox()
      check(b.x>=0 && b.y>=0 && b.x+b.width<=width && b.y+b.height<=height,width+' button placement')
      await compare.click({timeout:3000})
      await focus()
      const ok=await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1)
      check(ok,width+' dialog overflow')
      await split.click()
      await focus()
      check(await sameViewport(),width+' split alignment')
      const rect=await page.locator('#photo-pane').boundingBox()
      const y=rect.y+rect.height/2
      await page.mouse.move(rect.x+rect.width/2,y)
      await page.mouse.down()
      await page.mouse.move(rect.x+rect.width*.71,y,{steps:3})
      await page.mouse.up()
      check(Math.abs(+await divider.getAttribute('aria-valuenow')-71)<=1,width+' drag')
      await page.locator('#compare-in').click()
      check(await page.locator('#compare-zoom').textContent()==='135%',width+' split zoom')
      await page.locator('#original-only').click()
      check(!await divider.isVisible()&&!await page.locator('#model-column').isVisible(),width+' split to photo')
      await page.locator('#close-compare').click()
      await focus()
    }
    check(checks.length===57, 'missing photo views')
    check(errors.length===0,errors.join('\n'))
    return checks
  } finally {
    page.off('console',onConsole)
    page.off('pageerror',onError)
    await page.emulateMedia({reducedMotion:null})
    await page.setViewportSize(sz)
  }
}
