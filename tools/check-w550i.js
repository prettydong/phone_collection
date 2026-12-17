// From the running site's main page:
// playwright-cli run-code --filename=tools/check-w550i.js
// Read the key centers in CSS pixels at the desktop and mobile sizes.
// The test uses a disposable tab so the caller's view and motion settings
// remain unchanged, including if a check fails during music playback.
async source=>{
  const base=source.url().split(/[?#]/)[0]+'?phone=w550i'
  const page=await source.context().newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const check=(ok,message)=>{if(!ok)throw Error('W550i '+message)}
  const frames=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
  const click=async selector=>{
    await page.locator(selector).click()
    await frames()
  }
  const tap=async (x,y)=>{
    check(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='stage',[x,y]),
      'model obscured at '+x+', '+y)
    await page.mouse.click(x,y)
  }
  const lcd=async (y=201,height=30)=>{
    await frames()
    return page.screenshot({clip:{x:538,y,width:100,height}})
  }
  const keys='123456789*0#'
  const centers=[
    [563,486],[620,486],[673,471],
    [567,513],[623,511],[677,497],
    [571,541],[628,539],[681,523],
    [575,568],[631,564],[685,550]
  ]
  const closeup=[
    [411,159],[600,176],[788,159],
    [411,255],[600,272],[788,255],
    [411,344],[600,360],[788,344],
    [411,427],[600,444],[788,427]
  ]
  async function touchTest(){
    const context=await source.context().browser().newContext({
      viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'
    })
    try{
      const mobile=await context.newPage()
      mobile.on('pageerror',e=>errors.push(String(e)))
      mobile.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      const display=async()=>{
        await mobile.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
        return mobile.screenshot({clip:{x:140,y:276,width:87,height:31}})
      }
      const keypad=mobile.locator('#key-view'),whole=mobile.locator('#inspect')
      await mobile.goto(base)
      await mobile.locator('body[data-phone=w550i] #stage').focus()
      const home=await display()
      for(const digit of keys)await mobile.keyboard.press(digit)
      const full=await display()
      await mobile.keyboard.press('Backspace')
      const shorter=await display()
      check(!home.equals(full)&&!shorter.equals(full),'mobile LCD reference')
      await mobile.keyboard.press('Escape')
      await keypad.tap()
      // In portrait the two lower soft keys are also visible in keypad view.
      for(const y of [364,407,452,499]){
        for(const x of [100,195,290])await mobile.touchscreen.tap(x,y+(x===195?9:0))
      }
      await whole.tap()
      check((await display()).equals(full),'mobile 12-key touch sequence')
      for(const [x,expected] of [[305,shorter],[84,home]]){
        await keypad.tap()
        await mobile.touchscreen.tap(x,189)
        await whole.tap()
        check((await display()).equals(expected),'mobile soft key at '+x)
      }
      check(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile overflow')
    }finally{
      await context.close()
    }
  }
  try{
    await page.setViewportSize({width:1200,height:800})
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.goto(base)
    await page.locator('body[data-phone=w550i] #stage').focus()
    await page.evaluate(()=>document.fonts.ready.then(()=>true))
    // Generate reference pixels from the actual LCD. A prefix check at
    // every step catches shifted hit areas and missing/repeated digits.
    const reference=[await lcd()]
    for(const digit of keys){
      await page.keyboard.press(digit)
      const current=await lcd()
      check(!reference.some(prior=>prior.equals(current)),'LCD did not show a distinct prefix at '+digit)
      reference.push(current)
    }
    await page.keyboard.press('Escape')
    const expectLCD=async (n,step)=>check((await lcd()).equals(reference[n]),step+' LCD mismatch')
    await expectLCD(0,'reset dial')
    for(const [i,point] of centers.entries()){
      await tap(...point)
      await expectLCD(i+1,'key '+keys[i])
    }
    await tap(677,362)
    await expectLCD(11,'C deletes one character')
    await tap(548,379)
    await expectLCD(0,'back clears dial')

    const slide=page.locator('#slide span')
    await tap(581,215)
    await frames()
    check(await slide.textContent()==='旋开键盘','close by tapping display')
    await tap(603,285)
    await expectLCD(0,'reopen by tapping display')
    check(await slide.textContent()==='旋回键盘','open by tapping display')
    await click('#key-view')
    const light=page.locator('#key-light')
    if(await light.getAttribute('aria-pressed')==='true')await click('#key-light')
    for(const point of closeup)await tap(...point)
    check(await light.getAttribute('aria-pressed')==='true','key backlight')
    await click('#inspect')
    await expectLCD(12,'all 12 keys in close-up')
    const navigation=async()=>{
      await click('#key-view')
      await click('[data-view=navigation]')
    }
    await navigation()
    await tap(859,359)
    await click('#inspect')
    await expectLCD(11,'C in close-up')
    await navigation()
    await tap(341,358)
    await click('#inspect')
    await expectLCD(0,'back in close-up')

    // Compare only the track title. The progress bar keeps advancing.
    const player=page.locator('#play')
    await tap(614,377)
    const first=await lcd(235,18)
    check(await player.getAttribute('aria-label')==='暂停音乐','OK starts music')
    await tap(671,334)
    check(!(await lcd(235,18)).equals(first),'right soft key changes track')
    await tap(545,348)
    check((await lcd(235,18)).equals(first),'left soft key returns to track')
    await tap(614,377)
    check(await player.getAttribute('aria-label')==='播放音乐','OK pauses music')
    await tap(548,379)
    await expectLCD(0,'exit player')

    await click('#inspect')
    for(const detail of ['top','jack','adapter']){
      const selector='[data-view='+detail+']'
      if(detail!=='top')await click(selector)
      check(page.url().endsWith('#'+detail)&&await page.locator(selector).getAttribute('aria-pressed')==='true',detail)
    }
    await click('#inspect')
    await click('#lcd-view')
    for(const [angle,value] of [['side','60°'],['above','56°'],['below','51°'],['front','0°']]){
      await click('[data-angle='+angle+']')
      check(await page.locator('#lcd-angle').textContent()===value,'screen angle '+angle)
    }
    await click('#inspect')
    await click('#photo-compare')
    const photos=page.locator('#photo-tabs button')
    check(await photos.count()===6,'reference views')
    const images=new Set()
    for(const tab of await photos.all()){
      await tab.click()
      const original=page.locator('#photo-original')
      images.add(await original.evaluate(async img=>{await img.decode();return img.currentSrc}))
      check(await tab.getAttribute('aria-pressed')==='true','reference selection')
    }
    check(images.size===6,'identical reference images')
    await click('#close-compare')
    // The W shortcut and central OK button both play music. Hold one
    // and compare the two physical crowns before dispatching its command.
    await page.goto(base+'#navigation')
    await page.locator('body[data-detail]').waitFor()
    if((await page.locator('#key-light').getAttribute('aria-pressed'))!=='true')
      await click('#key-light')
    await page.waitForTimeout(570)
    const shortcut=()=>page.screenshot({clip:{x:800,y:447,width:115,height:114}})
    const hub=()=>page.screenshot({clip:{x:511,y:302,width:178,height:176}})
    await page.mouse.move(857,502)
    const oldShortcut=await shortcut(),oldHub=await hub()
    await page.mouse.down()
    await page.waitForTimeout(300)
    const newShortcut=await shortcut(),newHub=await hub()
    await page.mouse.up()
    check(!oldShortcut.equals(newShortcut),'Walkman shortcut did not travel')
    check(oldHub.equals(newHub),'Walkman shortcut moved OK button')
    await touchTest()
    check(!errors.length,errors.join(' / '))
    return {model:'W550i',dial:keys,matchingLCDPrefixes:keys.length,closeupTaps:closeup.length,
      backAndClear:'whole phone and close-up',swivel:'close and open',backlight:true,independentWalkmanKey:true,
      music:'play, next, previous, pause',details:3,lcdAngles:4,references:images.size,portraitTouches:14}
  }finally{
    await page.close()
  }
}
