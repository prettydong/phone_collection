// Use a fresh context. Hash the WebGL frame itself, excluding the
// browser's background gradient, alpha compositing and antialiasing.
async source=>{
  const home=source.url().split(/[?#]/)[0],errors=[]
  const page=await source.context().newPage()
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,attributes,...args){
      if(this.id==='compare-stage'&&type==='webgl2')attributes={...attributes,preserveDrawingBuffer:true}
      return get.call(this,type,attributes,...args)
    }
  })
  const notice=e=>errors.push(String(e))
  const wait=()=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true)))))
  const record=async key=>{
    const tab=page.locator('#photo-tabs button[data-key="'+key+'"]')
    await tab.click()
    await page.locator('#photo-original').evaluate(i=>i.decode())
    await wait()
    const ok=await page.locator('#comparison').evaluate(d=>{
      const pane=d.querySelector('#photo-pane'),model=d.querySelector('#compare-stage')
      const img=d.querySelector('#photo-original')
      const key=d.querySelector('#photo-tabs button[aria-pressed=true]').dataset.key
      return {key,visible:!img.hidden && img.naturalWidth>200,aligned:Math.abs(pane.clientWidth-model.clientWidth)<=1&&Math.abs(pane.clientHeight-model.clientHeight)<=1,
        fits:d.scrollWidth<=d.clientWidth+1}
    })
    if(ok.key!==key||!ok.visible||!ok.aligned||!ok.fits)throw Error(key+' '+JSON.stringify(ok))
    return page.locator('#compare-stage').evaluate(async el=>{
      const gl=el.getContext('webgl2')
      if(!gl.getContextAttributes().preserveDrawingBuffer)throw Error('Frame not retained')
      const [left,top,width,height]=gl.getParameter(gl.VIEWPORT)
      if(left||top||width!==el.width||height!==el.height)throw Error('Clipped comparison frame '+[width,height,el.width,el.height])
      const bytes=new Uint8Array(el.width*el.height*4)
      gl.readPixels(0,0,el.width,el.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
      if(!bytes.some(v=>v>0))throw Error('Blank canvas')
      return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join(',')
    })
  }
  const views={
    w550i:['1','light','back','side','2','3','light','1'],
    n95:['17','back','0','back','17'],
    '5300':['0','back','1','0'],
    k800i:['0','left','right','open','0'],
  }
  let captures=0
  page.on('pageerror',notice)
  page.on('console',m=>{if(m.type()==='error')notice(m.text())})
  try{
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.goto(home)
    for(const [width,height] of [[1250,957],[320,691]]){
      await page.setViewportSize({width,height})
      for(const [id,keys] of Object.entries(views)){
        await page.locator('#rail [data-id="'+id+'"]').evaluate(b=>b.click())
        await page.locator('#photo-compare').click()
        const previous=new Map()
        for(const key of keys){
          const data=await record(id+'_'+key)
          if(previous.has(key)&&previous.get(key)!==data)throw Error(id+' leakage at '+key+' '+width)
          previous.set(key,data)
          captures++
        }
        await page.locator('#close-compare').click()
        await wait()
      }
    }
    if(errors.length)throw Error(errors.join(', '))
    return {captures,widths:[1250,320],restored:true}
  }finally{
    page.off('pageerror',notice)
    await page.close()
  }
}
