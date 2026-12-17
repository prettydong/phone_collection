// Use playwright-cli run-code --filename=tools/check.js with the gallery open.
// Only interacts with the public controls and the rendered phone.
async page => {
  const errors = []
  const captureError = e => errors.push(String(e))
  const consoleMessage = msg => { if (msg.type() === 'error') errors.push(msg.text()) }
  const check = (condition, message) => { if (!condition) throw new Error(message) }
  const button = id => page.locator('#' + id)
  const click = async id => button(id).click({timeout: 4000})
  const frame = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))))
  const models = [
    ['5300',2],['aura',2],['7610',2],['v3',2],['8800',2],
    ['w800i',2],['n95',3],['bold',2],['w550i',2],['7280',2],
    ['kg90',2],['903sh',3],['5700',3],['ngage',2],['iphone',2],
    ['t610',2],['v70',2],['3310',2],['k800i',2],['a1200',3],
  ]
  page.on('pageerror',captureError)
  page.on('console',consoleMessage)
  const originalSize = page.viewportSize()
  const result = []
  try {
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.setViewportSize({width:1280,height:800})
    await page.goto(page.url().split(/[?#]/)[0], {waitUntil:'load'})
    check(await page.locator('#rail button').count() === models.length, 'incomplete model list')
    await click('open-gallery')
    const cards = page.locator('#tiles button:visible')
    check(await cards.count() === models.length,'gallery size')
    await page.locator('#filters button').getByText('旋转').click()
    check(await cards.count()===4,'rotation filter')
    await page.locator('#filters button').getByText('全部').click()
    await button('search').fill('诺基亚7610')
    check(await cards.count()===1 && await cards.first().getAttribute('data-id')==='7610','localized model search')
    await button('search').fill('黑莓')
    check(await cards.count()===1 && await cards.first().getAttribute('data-id')==='bold','brand search')
    await button('search').fill('001-no-match')
    check(await button('no-results').isVisible(),'empty state')
    await page.locator('#no-results button').click()
    await button('search').fill('903')
    await button('search').press('Enter')
    check((await page.title()).includes('903SH'),'open by search')
    for (const [id,n] of models) {
      const entry = page.locator('#rail button[data-id="'+id+'"]')
      await entry.click()
      await frame()
      check(await entry.getAttribute('aria-pressed') === 'true', id + ' did not activate')
      check(await entry.locator('img').evaluate(img => img.complete && img.naturalWidth>0), id + ' thumbnail')
      const first = await button('slide').textContent()
      const states = new Set()
      for(let i=0; i<n; i++) {
        await click('slide')
        await frame()
        states.add((await button('slide').textContent()).trim())
      }
      check(states.size === n && first === await button('slide').textContent(), id + ' mechanical states')
      const colors = page.locator('.swatch')
      for (const option of await colors.all()) {
        await option.click()
        check(await option.getAttribute('aria-pressed') === 'true',id + ' paint')
      }
      await colors.first().click()
      await button('stage').focus()
      for(const key of ['1','5','9','Backspace','Escape']) await page.keyboard.press(key)
      await click('lcd-view')
      await page.locator('button[data-angle=side]').click()
      await frame()
      check(await button('lcd-angle').textContent() === '60°',id + ' LCD angle')
      await click('inspect')
      await click('key-view')
      if (await button('key-light').isVisible()) {
        await click('key-light')
        await click('key-light')
      }
      await page.locator('[data-view=navigation]').click()
      check(page.url().endsWith('#navigation'),id + ' navigation')
      await click('inspect')
      await click('inspect')
      for(const detail of ['top','jack','adapter']) {
        await page.locator('[data-view='+detail+']').click()
        check(page.url().endsWith('#'+detail),id+' '+detail)
      }
      await page.keyboard.press('Escape')
      await frame()
      check(await entry.isVisible(),id + ' failed to return')
      await click('play')
      check(await button('play').getAttribute('aria-label') === '暂停音乐',id + ' play')
      await click('next')
      await click('play')
      await click('reset')
      result.push({id,states:[...states],colors:await colors.count(),views:6})
    }
    if (await page.locator('#gallery').isVisible()) await click('close-gallery')
    await page.goBack()
    await frame()
    check((await page.title()).includes('K800i'), 'browser back')
    await page.goForward()
    await frame()
    check((await page.title()).includes('A1200'), 'browser forward')
    for (const [width,height] of [[320,650],[390,844],[768,1024],[1440,900]]) {
      await page.setViewportSize({width,height})
      for (const id of ['5300','ngage','aura','bold','k800i','a1200','903sh','iphone']) {
        const entry = page.locator('#rail button[data-id="'+id+'"]')
        await entry.click()
        const header = await page.locator('#model').boundingBox()
        const tools = await page.locator('.utilities').boundingBox()
        const box = await entry.boundingBox()
        check(header.x + header.width <= tools.x + .1, width + ' header overlap ' + id)
        check(box.x>=0 && box.x+box.width<=width && box.y>header.y+header.height-2, width + ' model list ' + id)
      }
    }
    check(errors.length===0,errors.join('\n'))
    return result
  } finally {
    page.off('console', consoleMessage)
    page.off('pageerror', captureError)
    await page.emulateMedia({reducedMotion:null})
    if(originalSize) await page.setViewportSize(originalSize)
  }
}
