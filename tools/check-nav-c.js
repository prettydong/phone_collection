// From the gallery page, run playwright-cli run-code --filename=tools/check-nav-c.js.
// The real controls toggle the demo player. A disposable tab keeps the
// caller's selected handset, viewport and player state untouched.
async source => {
  const base = source.url().split(/[?#]/)[0]
  const page = await source.context().newPage()
  const errors = [], checks = []
  page.on('pageerror', e => errors.push(String(e)))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  // CSS pixels in the navigation close-up. The second point identifies
  // the neighbouring shortcut, or the stationary left soft key on T610.
  const pairs = [
    ['w800i', [610,486], [610,284]],
    ['k800i', [610,415], [1020,415]],
    ['t610', [610,415], [340,359]],
    ['7610', [618,405,98], [212,426]],
  ]
  const capture = ([x,y,r=41]) => page.screenshot({clip:{x:x-r,y:y-34,width:r*2,height:68}})
  const state = () => page.locator('#play').getAttribute('aria-label')
  try {
    await page.setViewportSize({width:1220,height:906})
    await page.emulateMedia({reducedMotion:'reduce'})
    for (const [id,centre,other] of pairs) {
      await page.goto(base+'?phone='+id+'#navigation')
      await page.locator('body[data-detail] #stage').waitFor()
      await page.evaluate(() => document.fonts.ready.then(() => true))
      const light = page.locator('#key-light')
      if (await light.getAttribute('aria-pressed') !== 'true') await light.click()
      await page.waitForTimeout(1450)
      for (const target of id==='t610' ? [centre] : [centre,other]) {
        const sibling = target === centre ? other : centre
        const step = id + (target === centre ? ' centre' : ' shortcut')
        await page.mouse.move(target[0],target[1])
        const old = await capture(target), still = await capture(sibling), before = await state()
        await page.mouse.down()
        await page.waitForTimeout(370)
        const down = await capture(target), fixed = await capture(sibling), held = await state()
        await page.mouse.up()
        await page.waitForTimeout(430)
        const up = await capture(target), after = await state()
        if (old.equals(down)) errors.push(step+' did not travel')
        if (!still.equals(fixed)) errors.push(step+' moved neighbouring key')
        if (!old.equals(up)) errors.push(step+' did not return')
        if (before !== held || after !== (before==='播放音乐' ? '暂停音乐' : '播放音乐')) {
          errors.push(step+' did not toggle playback on release')
        }
        checks.push(step)
      }
    }
    if (errors.length) throw Error(errors.join(' / '))
    return {checks}
  } finally {
    await page.close()
  }
}
