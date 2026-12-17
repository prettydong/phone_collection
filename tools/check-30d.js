// Run from the project Vite origin with playwright-cli run-code --filename=tools/check-30d.js.
// Exercise the comparison dialog, including the V3's separate outer
// display. check-panel-power.js independently tests hidden framebuffers.
async page=>{
  const base=new URL(page.url()).origin
  const tab=await page.context().newPage()
  const results={}
  try{
    await tab.setViewportSize({width:1536,height:1080})
    for(const [id,key] of [['3310','3310_6'],['v70','v70_1'],['v3','v3_3'],
      ['v3','v3_0'],['bold','bold_5'],['iphone','iphone_4']]){
      await tab.goto(base+'/?phone='+id+'#compare')
      await tab.waitForSelector('#comparison[open]')
      if(key==='v3_0')await tab.locator('#photo-tabs [data-key="v3_0"]').click()
      await tab.waitForFunction(name=>{
        const image=document.querySelector('#photo-original')
        return image.src.includes(name)&&image.naturalWidth&&image.style.visibility!=='hidden'
      },key)
      const power=tab.locator('#compare-power')
      const active=async()=>await power.getAttribute('aria-pressed')==='true'
      if(id==='3310'){
        if(!await active())throw Error('Reflective standby should be visible in the reference view')
        results[key]='standby'
        continue
      }
      if(!await power.isVisible()||await active())throw Error('Wrong reference state '+key)
      const stage=tab.locator('#compare-stage')
      const old=await stage.screenshot()
      await power.click()
      const lit=await stage.screenshot()
      if(!await active()||old.equals(lit))throw Error('No visible panel change '+key)
      await power.click()
      const restored=await stage.screenshot()
      if(await active()||!old.equals(restored))throw Error('Panel did not reset '+key)
      results[key]='off / on / off'
    }
    return results
  }finally{
    await tab.close()
  }
}
