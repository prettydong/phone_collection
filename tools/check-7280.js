// Run with playwright-cli on either build. These coordinates are for the
// initial open pose at 1200 × 800, with reduced motion for repeatability.
async page=>{
  const base=page.url().split(/[?#]/)[0]+'?phone=7280'
  const size=page.viewportSize()
  const modal=page.locator('#comparison')
  const tag=page.locator('#photo-tabs [data-key="7280_tag"]')
  const errors=[]
  const capture=e=>errors.push(String(e))
  const check=(ok,what)=>{if(!ok)throw Error(what)}
  const frame=()=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true)))))
  page.on('pageerror',capture)
  try{
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.setViewportSize({width:1200,height:800})
    await page.goto(base)
    await frame()
    await page.mouse.click(903,282)
    await frame()
    check(page.url().endsWith('#adapter'),'woven tag picking')
    await page.locator('#photo-compare').click()
    await frame()
    check(await tag.getAttribute('aria-pressed')==='true','tag reference selection')
    await page.locator('#photo-original').evaluate(i=>i.decode())
    check(await page.locator('#design-note').isVisible(),'designer link')
    await page.locator('#close-compare').click()
    await page.keyboard.press('Escape')
    await frame()
    for (const x of [790,753,790,753]) {
      await page.mouse.click(x,350)
      await frame()
    }
    await page.screenshot({path:'output/playwright/7280-number.png'})
    for(const [width,height] of [[320,655],[390,844],[1190,799]]) {
      await page.setViewportSize({width,height})
      await page.goto(base+'#compare-tag')
      await page.locator('#photo-original').evaluate(i=>i.decode())
      await frame()
      check(await tag.getAttribute('aria-pressed')==='true','deep link')
      check(await modal.evaluate(d=>d.scrollWidth<=d.clientWidth+1),'horizontal overflow at '+width)
      await page.screenshot({path:'output/playwright/7280-tag-'+width+'.png'})
      await page.locator('#compare-in').click()
      await page.locator('#compare-reset').click()
      await page.locator('#close-compare').click()
    }
    check(!errors.length,errors.join(' / '))
    return '7280 · tag, photo, designer link, zoom, reset, 320 / 390 / 1190 px'
  }finally{
    page.off('pageerror',capture)
    await page.setViewportSize(size)
    await page.emulateMedia({reducedMotion:null})
  }
}
