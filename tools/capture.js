// playwright-cli run-code --filename=tools/capture.js
// Pass ?baseline=1 to the archived, pre-audit build only.
async page => {
  const baseline=page.url().includes('baseline=1')
  const output='docs/review/'
  const snap=(selector,filename)=>page.locator(selector).screenshot({
    path:output+filename+'.jpg', type:'jpeg', quality:95, scale:'css', timeout:6500
  })
  const errors=[]
  const onError=e=>errors.push(String(e))
  page.on('pageerror',onError)
  const frames=()=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true)))))
  const captured=[]
  await page.setViewportSize({width:1270,height:928})
  await page.emulateMedia({reducedMotion:'reduce'})
  for(const entry of await page.locator('#rail button').all()){
    const id=await entry.getAttribute('data-id')
    await entry.click()
    await page.locator('#photo-compare').click()
    const first=page.locator('#photo-tabs button').first()
    if(await first.isVisible())await first.click()
    await page.locator('#photo-original').evaluate(img=>img.decode())
    await frames()
    if(baseline) await snap('#model-pane','before-'+id)
    else {
      await snap('#photo-pane','photo-'+id)
      const power=page.locator('#compare-power')
      if (await power.isVisible() && await power.getAttribute('aria-pressed')==='false') {
        await snap('#model-pane','dark-'+id)
        await power.click()
        await frames()
      }
      await snap('#model-pane','after-'+id)
    }
    await page.locator('#close-compare').click()
    await frames()
    captured.push(id)
  }
  page.off('pageerror',onError)
  await page.emulateMedia({reducedMotion:null})
  if (errors.length || captured.length!==20) throw new Error(captured.length+' views '+errors.join('\n'))
  return captured
}
