// On any project Vite page, playwright-cli run-code --filename=tools/check-31b.js
// Revisit each first reference at a fixed enlargement. The same pan and
// scale apply to both panes. All rectangles below are in the enlarged
// 507 × 621 CSS-pixel pane. Values are display codes, not reflectance.
async host=>{
  const origin=new URL(host.url()).origin
  const context=await host.context().browser().newContext({
    viewport:{width:1250,height:957},reducedMotion:'reduce',deviceScaleFactor:1,
  })
  const page=await context.newPage()
  const readings={}
  // Optical centre in the uncut source image and CSS pixels per source pixel.
  const framing={
    '8800':[237,131,2.208],'903sh':[79,367,2.837],n95:[448,1131,.788],
    kg90:[375,291,3.76],a1200:[494,1334,.972],
  }

  async function measure({id,png}) {
    const image=new Image()
    image.src='data:image/png;base64,'+png
    await image.decode()
    const canvas=document.createElement('canvas')
    canvas.width=image.width
    canvas.height=image.height
    const c=canvas.getContext('2d',{willReadFrequently:true})
    c.drawImage(image,0,0)
    const round=x=>Math.round(x*10)/10
    const median=a=>{
      a.sort((x,y)=>x-y)
      return .5*(a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])
    }
    const result={}
    for(const side of ['photo','model']){
      const model=side==='model'
      const pixels=c.getImageData(model?521:0,0,507,621).data
      const region=(x,y,w,h,test=()=>true)=>{
        const points=[]
        for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++){
          const p=4*(507*v+u),r=pixels[p],g=pixels[p+1],b=pixels[p+2]
          const l=.213*r+.715*g+.072*b
          if(test(r,g,b,l))points.push({x:u,y:v,l})
        }
        return points
      }
      const brightness=points=>points.map(p=>p.l)
      const centre=points=>{
        if(!points.length)throw Error('Missing landmark in '+id+' '+side)
        return ['x','y'].map(k=>points.reduce((n,p)=>n+p[k],0)/points.length)
      }
      const span=(a,b)=>round(Math.hypot(a[0]-b[0],a[1]-b[1]))
      if(id==='8800'){
        // The left selection bar slopes up to the right. Reject the
        // adjoining glass and steel edges with a short horizontal ROI.
        const mark=region(89,258,57,20,(_r,_g,_b,l)=>l>100)
        const body=region(89,258,57,20)
        const l=brightness(body).sort((a,b)=>a-b)
        result[side]={barWidth:new Set(mark.map(p=>p.x)).size,
          contrast97:round(l[Math.floor(.97*l.length)]-median(l))}
      }
      if(id==='903sh'){
        // White strokes project above the dark red lacquer in green.
        const white=(_r,g)=>g>92
        const rows=[325,376,429,482].map(y=>centre(region(196,y-20,35,39,white)))
        const bolt=region(301,501,28,40,white)
        result[side]={rowPitch:round(span(rows[0],rows[3])/3),boltArea:bolt.length}
      }
      if(id==='n95'){
        // Select the two interior row channels along the central field.
        const row=y=>centre(region(213,y-6,81,13,(_r,_g,_b,l)=>l<94))
        const band=brightness(region(380,157,27,64)).sort((a,b)=>a-b)
        result[side]={pitch:span(row(368),row(411)),
          chromeSpread:round(band[Math.floor(.90*band.length)]-band[Math.floor(.10*band.length)])}
      }
      if(id==='kg90'){
        const caps=[[],[]]
        const y=model?[391,445,499,553]:[391,443,494,541]
        for(const [i,cy] of y.entries())for(const [j,cx] of [154,256,358].entries())
          caps[(i+j)%2].push(median(brightness(region(cx-38,cy-16,76,32))))
        const soft=x=>centre(region(x-28,129,56,31,(r,g,b)=>r-(g+b)*.5>55))
        result[side]={levels:caps.map(c=>round(median(c))),softPitch:span(soft(136),soft(375))}
      }
      if(id==='a1200'){
        const call=centre(region(75,286,112,51,(r,g)=>g-r>37))
        const end=centre(region(319,286,96,51,(r,g)=>r-g>41))
        const lcd=region(54,237,397,8,(_r,_g,_b,l)=>l>102)
        const width=new Set(lcd.map(p=>p.x)).size
        result[side]={callPitch:span(call,end),lcdWidth:width,
          percent:round(100*span(call,end)/width),rise:round(call[1]-end[1])}
      }
    }
    return result
  }

  try {
    for(const [id,[cx,cy,scale]] of Object.entries(framing)){
      await page.goto(origin+'/?phone='+id+'#compare')
      const pane=page.locator('#photo-pane'),pic=page.locator('#photo-original')
      await pane.waitFor({state:'visible'})
      const tabs=page.locator('#photo-tabs button')
      if(await tabs.count()>1)await tabs.first().click()
      await pic.evaluate(i=>i.decode())
      const box=await pane.boundingBox()
      if(box.width!==507||box.height!==621)throw Error('Check comparison pane dimensions')
      const read=()=>pic.evaluate(i=>{
        const {x,y,width}=i.getBoundingClientRect()
        return [x,y,width/i.naturalWidth]
      })
      const x=box.x+box.width/2,y=box.y+box.height/2
      await page.mouse.move(x,y)
      await page.mouse.wheel(0,-Math.log(scale/(await read())[2])/.0018)
      await page.waitForFunction(s=>Math.abs(document.querySelector('#photo-original').getBoundingClientRect().width/
        document.querySelector('#photo-original').naturalWidth-s)<.002,scale)
      const [left,top,k]=await read()
      let dx=x-left-cx*k,dy=y-top-cy*k
      while(Math.abs(dx)+Math.abs(dy)>1){
        const mx=Math.max(-330,Math.min(330,dx)),my=Math.max(-482,Math.min(482,dy))
        await page.mouse.move(x-mx/2,y-my/2)
        await page.mouse.down()
        await page.mouse.move(x+mx/2,y+my/2,{steps:3})
        await page.mouse.up()
        dx-=mx
        dy-=my
      }
      const clip={...box,width:1028}
      const png=(await page.screenshot({clip})).toString('base64')
      readings[id]=await page.evaluate(measure,{id,png})
    }
    return readings
  }finally{
    await context.close()
  }
}
