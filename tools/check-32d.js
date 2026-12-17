// From a project Vite page, playwright-cli run-code --filename=tools/check-32d.js.
// Reproject both panes into the original photo pixels. Thresholds describe
// the particular lighting of the first reference and its projected model.
async host=>{
  const context=await host.context().browser().newContext({
    viewport:{width:1250,height:957},reducedMotion:'reduce',deviceScaleFactor:2
  })
  const page=await context.newPage(),origin=new URL(host.url()).origin
  const readings={}
  async function measure({id,cx,cy,png}){
    const image=new Image()
    image.src='data:image/png;base64,'+png
    await image.decode()
    const box=selector=>document.querySelector(selector).getBoundingClientRect()
    const area=box('#photo-original'),layout=box('.compare-layout')
    const scale=area.width/document.querySelector('#photo-original').naturalWidth
    const dpi=image.width/layout.width
    const step=box('#compare-stage').x-box('#photo-pane').x
    const result={}
    for(const name of ['photo','model']){
      const canvas=document.createElement('canvas')
      canvas.width=680;canvas.height=620
      const c=canvas.getContext('2d')
      const x=area.x-layout.x+(cx-340)*scale+(name==='model'?step:0)
      const y=area.y-layout.y+(cy-310)*scale
      c.drawImage(image,x*dpi,y*dpi,680*scale*dpi,620*scale*dpi,0,0,680,620)
      const a=c.getImageData(0,0,680,620).data
      const level=(u,v)=>{
        const i=4*(v*680+u)
        return a[i]*.299+a[i+1]*.587+a[i+2]*.114
      }
      function region(left,top,right,bottom,test=()=>true){
        const values=[],rows=new Set(),columns=new Set()
        for(let v=top;v<bottom;v++)for(let u=left;u<right;u++){
          const l=level(u,v)
          if(!test(l))continue
          values.push(l);rows.add(v);columns.add(u)
        }
        if(!values.length)throw Error(id+' missing '+name+' feature at '+left+','+top)
        values.sort((a,b)=>a-b)
        const p=t=>Math.round(values[Math.floor(t*values.length)])
        return {width:columns.size,height:rows.size,median:p(.5),bright:p(.95)}
      }
      const s=result[name]={}
      if(id==='3310'){
        s.holes=[170,198,226,254,282].map(v=>region(309,v-10,351,v+11,l=>l<29).height)
        s.plastic=region(235,200,297,310).median
      }else if(id==='v3'){
        s.frame=[162,185,214,251,286,328,371,402,455,475,496].map(x=>{
          let edge=0,high=-Infinity
          for(let y=94;y<130;y++){
            let slope=0
            for(let dx=-2;dx<=2;dx++)slope+=level(x+dx,y)-level(x+dx,y+1)
            if(slope>high){high=slope;edge=y}
          }
          return edge
        })
        s.label=region(203,130,465,169,l=>l>183)
      }else if(id==='v70'){
        s.wordmark=region(270,325,416,370,l=>l>137)
        s.ring=region(307,258,362,271).median
      }else if(id==='bold'){
        s.receiver=region(233,186,400,238,l=>l<46)
        s.grille=region(251,205,380,226).median
      }else if(id==='iphone'){
        s.receiver=region(287,191,380,226,l=>l<55)
        s.chrome=region(311,152,361,164).bright
      }
    }
    return result
  }
  try{
    for(const [id,cx,cy] of [['3310',480,322],['v3',480,338],['v70',309,263],['bold',480,320],['iphone',334,375]]){
      await page.goto(origin+'/?phone='+id+'#compare')
      await page.locator('#comparison[open]').waitFor()
      await page.locator('#photo-original').evaluate(i=>i.decode())
      await page.waitForFunction(()=>document.querySelector('#photo-original').style.visibility!=='hidden')
      const shot=await page.locator('.compare-layout').screenshot({scale:'device'})
      readings[id]=await page.evaluate(measure,{id,cx,cy,png:shot.toString('base64')})
    }
    return readings
  }finally{await context.close()}
}
