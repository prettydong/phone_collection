// Playwright CLI run-code on a collection tab.
async page => {
  const size = page.viewportSize()
  const errors = []
  const onError = error => errors.push(error.message)
  page.on('pageerror', onError)
  const click = selector => page.locator(selector).click({ timeout: 20000 })
  const check = (ok,label) => { if (!ok) throw Error(label) }
  try {
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.setViewportSize({width:1006,height:843})
    await page.goto(page.url().split(/[?#]/)[0]+'?symbian=1')
    const ids = await page.locator('#rail button').evaluateAll(bs=>bs.map(b=>b.dataset.id))
    check(ids.length===20,'Incomplete collection')
    const titles = new Set(), sources = new Set()
    for (const id of ids) {
      await click('#rail [data-id="'+id+'"]')
      const story = page.locator('#story-body')
      check(await story.isVisible(),id+' story hidden')
      check(await story.locator('.story-scroll').evaluate(el=>el.scrollWidth===el.clientWidth && el.scrollHeight===el.clientHeight),id+' overflow')
      check((await story.locator('p').innerText()).length>30,id+' missing story')
      titles.add(await story.locator('h2').innerText())
      const price = story.locator('#story-price')
      check(/¥[\d,]+/.test(await price.innerText()),id+' RMB price')
      const url = new URL(await price.getAttribute('href'))
      check(url.protocol==='https:',id+' source')
      sources.add(url.href)
      for (const name of ['market','os','score','sales','sales-note']) {
        check((await story.locator('#story-'+name).innerText()).length>1,id+' '+name)
      }
      check(await story.locator('.story-bars li:visible').count()===3,id+' ratings hidden')
      check(await story.locator('#story-score').isVisible() && await story.locator('#story-sales').isVisible(),id+' missing metrics')
      check(await story.locator('#story-size').isHidden(),id+' hardware not reset')
      await click('.story-hardware summary')
      check(await story.locator('#story-size').isVisible() && await story.locator('#story-pixels').isVisible(),id+' no hardware details')
      if (id==='v3') await page.screenshot({path:'output/playwright/history/v3-expanded.png'})
      await click('#story-detail')
      check(await story.isHidden() && page.url().includes('#'),id+' detail failed')
      await click('#inspect')
      check(await story.isVisible(),id+' return failed')
    }
    check(titles.size===20,'Repeated stories')
    await click('#story-toggle')
    check(await page.locator('#story-body').isHidden(),'Collapse')
    await click('#story-toggle')
    await page.setViewportSize({width:390,height:844})
    await click('#rail [data-id="5300"]')
    check(await page.locator('#story-body').isHidden(),'Mobile collapse')
    await click('#story-toggle')
    check(await page.locator('#story-body').isVisible(),'Mobile open')
    await page.screenshot({path:'output/playwright/story-compact.png'})
    await click('#story-detail')
    check(page.url().endsWith('#adapter'),'Mobile detail')
    await click('#inspect')
    check(await page.locator('#story-body').isHidden(),'Mobile return')
    check(!await page.locator('iframe, [data-emulating]').count(),'Unrequested Symbian startup')
    check(errors.length===0,errors.join('\n'))
    return {stories:titles.size,priceSources:sources.size,errors}
  } finally {
    page.off('pageerror',onError)
    await page.emulateMedia({reducedMotion:null})
    if (size) await page.setViewportSize(size)
  }
}
