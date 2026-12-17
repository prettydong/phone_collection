// Playwright CLI run-code on a localhost Vite tab with the 5320 files installed.
async page => {
  const check = (condition, message) => { if (!condition) throw Error(message) }
  const errors = []
  const error = e => errors.push(String(e))
  page.on('pageerror',error)
  const origin = new URL(page.url()).origin
  const oldSize = page.viewportSize()
  const click = selector => page.locator(selector).click({ timeout: 20000 })
  try {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.goto(origin + '/?phone=n95&symbian=1')
    await page.waitForTimeout(600)
    check(await page.locator('iframe, body[data-emulating], #symbian-setup[open]').count()===0, 'Auto-started')
    await click('#symbian')
    await page.locator('body[data-emulating="5320"]').waitFor({timeout:40000})
    await page.waitForTimeout(9000)
    const read = () => page.evaluate(() => document.querySelector('iframe').contentDocument.querySelector('#canvas').toDataURL())
    const initial = await read()
    check(initial.length > 5000, 'No guest image')
    await page.screenshot({path:'output/playwright/symbian-menu.png'})
    await page.keyboard.press('ArrowDown')
    await page.waitForTimeout(1450)
    const after = await read()
    check(after !== initial, 'Menu did not move')
    await page.keyboard.press('ArrowUp')
    await page.waitForTimeout(1450)
    check(await read() !== after, 'ArrowUp did not move menu')
    check(await page.locator('#emulator, #emu-pad, #symbian-setup[open]').count()===0, 'Unexpected overlay')
    await click('#lcd-view')
    await page.waitForTimeout(350)
    await page.screenshot({path:'output/playwright/symbian-lcd.png'})
    await click('#inspect')
    // Observe the guest-to-LCD blit without requiring a debug API in the build.
    await page.evaluate(() => {
      window.blit = {}
      const draw = CanvasRenderingContext2D.prototype.drawImage
      window.guest = document.querySelector('iframe').contentDocument.querySelector('#canvas')
      CanvasRenderingContext2D.prototype.drawImage = function (src,...args) {
        if (src === window.guest) window.blit[document.body.dataset.phone] = [this.canvas.height, this.canvas.width]
        return draw.call(this,src,...args)
      }
      window.restoreBlit = () => { CanvasRenderingContext2D.prototype.drawImage = draw }
    })
    const ids = await page.locator('#rail button').evaluateAll(buttons=>buttons.map(b=>b.dataset.id))
    check(ids.length===20,'Missing models')
    for (const id of ids) {
      await click('#rail button[data-id="'+id+'"]')
      await page.waitForFunction(id => !!window.blit[id], id, {timeout:3000})
      await page.keyboard.press('ArrowRight')
      await page.waitForTimeout(220)
    }
    const models = await page.evaluate(()=>{ window.restoreBlit(); return window.blit })
    check(await page.evaluate(()=> window.guest === document.querySelector('iframe')?.contentDocument.querySelector('#canvas')), 'Guest was replaced')
    await page.setViewportSize({width:390,height:844})
    await click('#rail button[data-id="5700"]')
    await page.waitForTimeout(300)
    await page.screenshot({path:'output/playwright/symbian-mobile.png'})
    await click('#symbian')
    check(await page.locator('iframe, body[data-emulating]').count()===0,'Session still active')
    await click('#help')
    await click('#symbian-options')
    check(await page.locator('#symbian-setup').isVisible(), 'Startup options missing')
    await click('#emu-close')
    await page.keyboard.press('1')
    check(!errors.length,errors.join('\n'))
    return models
  } finally {
    page.off('pageerror', error)
    await page.emulateMedia({reducedMotion:null})
    if (oldSize) await page.setViewportSize(oldSize)
  }
}
