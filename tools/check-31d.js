// Run on the project Vite origin with playwright-cli run-code --filename=tools/check-31d.js.
// Use the same DPR and first reference as capture-audit.js. Coordinates
// below are image-space pixels, not measurements of the original hardware.
async host=>{
  const context=await host.context().browser().newContext({
    viewport:{width:1250,height:957},reducedMotion:'reduce',deviceScaleFactor:2
  })
  const page=await context.newPage(),origin=new URL(host.url()).origin
  const readings={}
  const centres={'3310':[480,847],v3:[480,1145],v70:[309,470],bold:[480,943],iphone:[334,656]}
  async function measure({id,centre,png}){
    const bitmap=new Image()
    bitmap.src='data:image/png;base64,'+png
    await bitmap.decode()
    const canvas=document.createElement('canvas')
    canvas.width=680;canvas.height=620
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    const photo=document.querySelector('#photo-original')
    const area=photo.getBoundingClientRect()
    const layout=document.querySelector('.compare-layout').getBoundingClientRect()
    const scale=area.width/photo.naturalWidth,dpi=bitmap.width/layout.width
    const step=document.querySelector('#compare-stage').getBoundingClientRect().x-
      document.querySelector('#photo-pane').getBoundingClientRect().x
    const y=area.y-layout.y+(centre[1]-310)*scale
    const round=n=>Math.round(n*100)/100
    const result={}
    for(const name of ['photo','model']){
      const x=area.x-layout.x+(centre[0]-340)*scale+(name==='model'?step:0)
      ctx.clearRect(0,0,680,620)
      ctx.drawImage(bitmap,x*dpi,y*dpi,680*scale*dpi,620*scale*dpi,0,0,680,620)
      const pixels=ctx.getImageData(0,0,680,620).data
      const level=(x,y)=>{
        const p=4*(y*680+x)
        return pixels[p]*.299+pixels[p+1]*.587+pixels[p+2]*.114
      }
      // Flood-fill each landmark separately to reject isolated noise
      // and reflections from the surrounding seam.
      function mark(x0,y0,x1,y1,match){
        const points=new Set()
        for(let v=y0;v<y1;v++)for(let u=x0;u<x1;u++){
          const q=v*680+u,p=q*4
          if(match(level(u,v),pixels[p],pixels[p+1],pixels[p+2]))points.add(q)
        }
        let best=[]
        for(const q of points){
          const island=[q]
          points.delete(q)
          for(const p of island)for(const d of [-681,-680,-679,-1,1,679,680,681])
            if(points.delete(p+d))island.push(p+d)
          if(island.length>best.length)best=island
        }
        if(!best.length)throw Error(id+' missing '+name+' landmark at '+x0+','+y0)
        const xs=best.map(p=>p%680),ys=best.map(p=>Math.floor(p/680))
        const mean=a=>round(a.reduce((s,n)=>s+n)/a.length)
        const span=a=>1+Math.max(...a)-Math.min(...a)
        return {x:mean(xs),y:mean(ys),width:span(xs),height:span(ys),area:best.length}
      }
      const row=(y,a,b)=>Array.from({length:b-a},(_,i)=>level(i+a,y))
      const dark=l=>l<89
      const s=result[name]={}
      if(id==='3310'){
        const top=mark(274,298,296,323,dark),bottom=mark(256,511,290,539,dark)
        s.pitch=round((bottom.y-top.y)/3)
        s.arrow=mark(342,217,383,250,l=>l<76)
        s.blue=mark(247,136,366,183,(_,r,g,b)=>b-r>68&&g-r>45)
        s.five=mark(269,370,299,398,dark)
        const region=Array.from({length:23},(_,i)=>row(372+i,268,333)).flat().sort((a,b)=>a-b)
        s.highlights=[.68,.95].map(t=>round(region[Math.floor(region.length*t)]))
      }
      if(id==='v3'){
        s.five=mark(298,358,342,422,l=>l>167)
        s.hangup=mark(441,195,506,259,(_,r,g,b)=>r-g>33&&r-b>53)
        s.leftDot=mark(184,29,228,68,l=>l>203)
      }
      if(id==='v70'){
        const cyan=(_,r,g,b)=>b-r>49&&g-r>11
        s.left=mark(230,379,278,417,cyan)
        s.right=mark(403,357,464,407,cyan)
        s.spacing=round(s.right.x-s.left.x)
        s.rocker=[482,514,548].map(y=>{
          const profile=row(y,299,402).map(n=>n<128)
          return profile.lastIndexOf(true)-profile.indexOf(true)+1
        })
      }
      if(id==='bold'){
        s.five=mark(127,287,192,338,(_,r,g,b)=>r-g>65&&r-b>59)
        s.zero=mark(139,448,225,509,(_,r,g,b)=>r-g>58&&r-b>54)
      }
      if(id==='iphone'){
        const peak=(y,x)=>{
          const strip=row(y,x,x+14)
          return x+strip.indexOf(Math.max(...strip))
        }
        const span=Array.from({length:6},(_,i)=>peak(i+406,350)-peak(i+406,329)).sort((a,b)=>a-b)
        s.frameSpan=(span[2]+span[3])/2
        const edge=Array.from({length:28},(_,i)=>level(344,351+i)-level(344,352+i))
        s.screenEdge=351+edge.indexOf(Math.max(...edge))
        const upper=Array.from({length:17},(_,i)=>level(343,i+387))
        s.frameTop=387+upper.indexOf(Math.max(...upper))
      }
    }
    return result
  }
  try{
    for(const [id,centre] of Object.entries(centres)){
      await page.goto(origin+'/?phone='+id+'#compare')
      const pic=page.locator('#photo-original')
      await page.locator('#comparison[open]').waitFor()
      await pic.evaluate(i=>i.decode())
      await page.waitForFunction(()=>document.querySelector('#photo-original').style.visibility!=='hidden')
      const shot=await page.locator('.compare-layout').screenshot({scale:'device'})
      readings[id]=await page.evaluate(measure,{id,centre,png:shot.toString('base64')})
    }
    return readings
  }finally{await context.close()}
}
