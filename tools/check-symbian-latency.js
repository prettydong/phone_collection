// Run with playwright-cli run-code --filename=tools/check-symbian-latency.js
// on a localhost collection tab with the 5320 available. Times are ms from
// pointerdown/keydown to the first 3D draw using a new guest frame, not vsync.
async page => {
  const origin = new URL(page.url()).origin
  const tab = await page.context().newPage()
  try {
    await tab.setViewportSize({width:1440,height:900})
    await tab.addInitScript(() => {
      if (window !== top) return
      window.samples = []
      for (const event of ['pointerdown','keydown']) {
        addEventListener(event, e => {
          if (!window.measuring) return
          samples.push({
            type:e.key ? 'keyboard' : 'handset',
            start:performance.now(), downs:0, ups:0
          })
        }, true)
      }
    })
    await tab.goto(origin + '/?phone=5700')
    await tab.locator('#symbian').click()
    await tab.locator('body[data-emulating], #emu-status[data-error]').first().waitFor({timeout:60000})
    if (!await tab.locator('body[data-emulating]').count()) throw Error(await tab.locator('#emu-status').innerText())
    await tab.waitForTimeout(9500)
    await tab.evaluate(() => {
      const guest = document.querySelector('.symbian-runtime').contentWindow
      const api = guest.EKA2L1, canvas = guest.document.querySelector('#canvas')
      const gl = document.querySelector('#stage').getContext('webgl2')
      const ctx = CanvasRenderingContext2D.prototype
      const send = api.sendKey, copy = ctx.drawImage, draw = gl.drawElements
      const elapsed = r => Math.round(performance.now()-r.start)
      api.sendKey = (key,down) => {
        const r = samples.at(-1)
        if (r) {
          if (down) { r.downs++; r.sent = elapsed(r); r.key=key }
          else r.ups++
        }
        return send(key,down)
      }
      ctx.drawImage = function(src,...rest) {
        const r = samples.at(-1)
        if (src===canvas && r?.downs && r.blit == null) r.blit = elapsed(r)
        return copy.call(this,src,...rest)
      }
      gl.drawElements = function(...args) {
        const r = samples.at(-1)
        if (r?.blit != null && r.draw == null) r.draw = elapsed(r)
        return draw.apply(this,args)
      }
      window.measuring = true
    })
    for (let i=0;i<3;i++) {
      // Right and left edges of the 5700 joystick at this camera and viewport.
      for (const [x,y] of [[750,514],[700,502]]) {
        await tab.mouse.click(x,y,{delay:85})
        await tab.waitForTimeout(700)
      }
      for (const key of ['ArrowRight','ArrowLeft']) {
        await tab.keyboard.press(key,{delay:85})
        await tab.waitForTimeout(700)
      }
    }
    const rows = await tab.evaluate(()=>samples)
    const groups={}
    for (const type of ['handset','keyboard']) {
      const items = rows.filter(r=>r.type===type)
      const median = key => {
        const values = items.map(r=>r[key]).sort((a,b)=>a-b)
        return (values[2]+values[3])/2
      }
      groups[type] = {sent:median('sent'),blit:median('blit'),draw:median('draw'),all:items.map(r=>r.draw)}
    }
    const errors = rows.filter(r=>r.downs!==1 || r.ups!==1 || r.draw==null || ![14,15,16,17].includes(r.key))
    if (rows.length!==12 || errors.length) throw Error(JSON.stringify({groups,errors}))
    return groups
  } finally { await tab.close() }
}
