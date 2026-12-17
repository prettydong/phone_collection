// Compare the lit keys in the matched W550i night photograph with their
// projections. The points below are approximate centres in the 1028 x 642
// comparison. We exclude adjacent rows, and measure the 50th / 90th
// percentile instead of attempting to subtract a photographic flash.
async page=>{
  const base=page.url().split(/[?#]/)[0]
  const original=page.viewportSize()
  const light=page.locator('#photo-tabs [data-key=w550i_light]')
  try{
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.setViewportSize({width:1250,height:932})
    await page.goto(base+'?phone=w550i#compare-light')
    await light.waitFor()
    if(await light.getAttribute('aria-pressed')!=='true')await light.click()
    await page.locator('#photo-original').evaluate(i=>i.decode())
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
    const shot=await page.locator('.compare-layout').screenshot()
    return page.evaluate(async encoded=>{
      const img=new Image()
      img.src='data:image/png;base64,'+encoded
      await img.decode()
      if(img.width!==1028||Math.abs(img.height-642)>2)throw Error('Pose dimensions changed')
      const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true})
      c.width=img.width;c.height=img.height;ctx.drawImage(img,0,0)
      const bytes=ctx.getImageData(0,0,c.width,c.height).data
      function area([x,y],r){
        const list=[]
        for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
          if(i*i+j*j>r*r)continue
          const p=4*((y+j)*img.width+x+i)
          const [red,g,b]=bytes.subarray(p,p+3)
          list.push([red,g,b,Math.round(.2126*red+.7152*g+.0722*b)])
        }
        list.sort((a,b)=>a[3]-b[3])
        return [.5,.9].map(percent=>list[Math.floor(percent*list.length)])
      }
      const photo=[[248,395],[292,376],[332,354],[263,409],[307,389],[346,368],
        [278,424],[321,404],[359,382],[295,440],[338,419],[375,396],[202,325],[294,288]]
      const model=[[766,395],[811,374],[849,351],[781,411],[826,390],[864,366],
        [797,425],[840,404],[879,382],[815,442],[856,419],[895,397],[724,325],[820,279]]
      return photo.map((spot,i)=>{
        const r=i>11?7:10
        const left=area(spot,r),right=area(model[i],r)
        return [Array.from('123456789*0#').concat(['web','music'])[i],left[0][3],right[0][3],left[1],right[1]]
      })
    },shot.toString('base64'))
  }finally{
    await page.setViewportSize(original)
    await page.emulateMedia({reducedMotion:null})
  }
}
