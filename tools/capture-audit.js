// Capture the real photo comparison at the currently built revision.
// Pass 4 selects an alternate photograph when possible. Later passes
// revisit the main angle or a third reference at the native aspect ratio.
async page=>{
  const args=new URL(page.url()).searchParams
  const pass=Number(args.get('audit'))||4
  const label=Number(args.get('record'))||pass
  const dpi=Number(args.get('scale'))===2?2:1
  const ids=args.get('ids')?.split(',')
  let context
  if(dpi===2){
    const url=page.url()
    context=await page.context().browser().newContext({deviceScaleFactor:2,viewport:{width:1250,height:957},reducedMotion:'reduce'})
    page=await context.newPage()
    await page.goto(url)
  }
  const captured=[],errors=[]
  const log=e=>errors.push(String(e))
  const checkGL=msg=>{if(msg.type()==='error')log(msg.text())}
  page.on('pageerror',log)
  page.on('console',checkGL)
  await page.setViewportSize({width:1250,height:957})
  await page.emulateMedia({reducedMotion:'reduce'})
  try{
    for(const entry of await page.locator('#rail button').all()) {
      const id=await entry.getAttribute('data-id')
      if(ids&&!ids.includes(id))continue
      await entry.click()
      await page.locator('#photo-compare').click()
      const tabs=await page.locator('#photo-tabs button').all()
      const alt={'7280':4,aura:2,'903sh':2,n95:2,w550i:2}
      const supplement={5300:2,ngage:1,w550i:3,'7610':1,k800i:2,w800i:2,3310:2,
        bold:1,v3:2,n95:3,a1200:1,'7280':2,aura:1,'903sh':2}
      const edges={...supplement,aura:2,v3:3,w550i:4,k800i:3,7280:3,w800i:1,'903sh':1}
      const n=pass===35?(id==='w550i'?5:0):pass===34?edges[id]??Math.min(1,tabs.length-1):
        pass===33?supplement[id]??Math.min(1,tabs.length-1):
        pass===4?alt[id]??Math.min(1,tabs.length-1):pass===5||pass===7?0:Math.min(pass-5,tabs.length-1)
      const tab=tabs[n]
      if(tabs.length>1)await tab.click()
      const ref=await tab.getAttribute('data-key')
      await page.locator('#photo-original').evaluate(i=>i.decode())
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
      if(errors.length)throw Error(id+' '+errors.join(' / '))
      await page.locator('.compare-layout').screenshot({path:'output/playwright/audit/p'+label+'-'+id+'.jpg',type:'jpeg',quality:96,scale:dpi===2?'device':'css',timeout:8500})
      await page.locator('#close-compare').click()
      captured.push([id,ref,n])
    }
    if(errors.length||captured.length!==(ids?.length??20))throw Error(errors.join(' / ')||'incomplete audit')
    return captured
  }finally{
    page.off('pageerror',log)
    page.off('console',checkGL)
    if(context)await context.close()
    else await page.emulateMedia({reducedMotion:null})
  }
}
