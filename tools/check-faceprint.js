// From the main site, run with playwright-cli. Compare the W550i print
// against the black mask in the two archived passes, not the live model.
// Use the observed mask edges recorded in w550i-registration.py.
async page=>page.evaluate(async()=>{
  const span=[
    [[[196.06,281.19],[312.38,251.22]],[[717,280],[836,249]]],
    [[[191.67,400.37],[345.55,377.01]],[[712,399],[867,377]]],
    [[[121.3,371.05],[245.51,344.63]],[[641,369],[766,344]]]
  ]
  const measure=(ctx,[[ax,ay],[bx,by]])=>{
    const ux=(bx-ax)/30.84,uy=(by-ay)/30.84
    const d=ux*ux+uy*uy
    const x0=Math.floor(ax-10),y0=Math.floor(Math.min(ay,by)-4)
    const {width:w,data}=ctx.getImageData(x0,y0,Math.ceil(bx-ax+20),Math.ceil(Math.abs(by-ay)+40))
    const pigment=[]
    for(let i=0;i<data.length;i+=4){
      const [red,green,blue]=data.subarray(i,i+3)
      if(red<=138||red-green<=37||red-blue<=49)continue
      const x=x0+i/4%w-(ax+bx)/2,y=y0+Math.floor(i/4/w)-(ay+by)/2
      const u=(ux*x+uy*y)/d,v=(-uy*x+ux*y)/d
      if(Math.abs(u)<14&&v>.25&&v<3.91)pigment.push(u)
    }
    if(pigment.length<100)throw Error('Insufficient marked pixels')
    pigment.sort((a,b)=>a-b)
    const q=f=>{
      const x=f*(pigment.length-1),i=Math.floor(x)
      return pigment[i]+(x-i)*(pigment[i+1]-pigment[i])
    }
    return +(q(.995)-q(.005)).toFixed(2)
  }
  const summary=[]
  const c=document.createElement('canvas')
  c.width=1028;c.height=642
  const ctx=c.getContext('2d',{willReadFrequently:true})
  for(const stage of ['9b','10'])for(const [pose,points] of span.entries()){
    const img=new Image()
    img.src='/docs/fit/w550i/'+stage+'-'+pose+'.png'
    await img.decode()
    if(img.naturalWidth!==1028||img.naturalHeight!==642)throw Error('Check saved screenshot dimensions')
    ctx.drawImage(img,0,0)
    const [photo,model]=points.map(p=>measure(ctx,p))
    summary.push({stage,pose,photo,model})
    if(stage==='10'&&Math.abs(photo-model)>.35)throw Error('Wide mark in pose '+pose)
  }
  return summary
})
