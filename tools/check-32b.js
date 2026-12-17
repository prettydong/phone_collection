// On a Vite page: playwright-cli run-code --filename=tools/check-32b.js
// The grille estimate uses unscaled reference pixels. The LCD width in
// each photograph is a manual reading, so the scale is approximate.
async page=>page.evaluate(async()=>{
  const source=await (await fetch('/src/studio.js')).text()
  const T=await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {makeLCD}=await import('/src/lcd.js')
  const {disposePhone}=await import('/src/dispose.js')
  const result={},ray=new T.Raycaster()
  const round=x=>+x.toFixed(4)

  async function grille(file,x,y,w,h,screen){
    const photo=new Image()
    photo.src='/src/references/'+file+'.jpg'
    await photo.decode()
    const crop=document.createElement('canvas')
    crop.width=w
    crop.height=h
    const ctx=crop.getContext('2d')
    ctx.drawImage(photo,x,y,w,h,0,0,w,h)
    const rgb=ctx.getImageData(0,0,w,h).data
    // Horizontal autocorrelation of the grille. Subtract each row's
    // mean to reject the gradient from the rim and top edge.
    const rows=Array.from({length:h},(_,i)=>{
      const row=Array.from({length:w},(_,j)=>rgb[(i*w+j)*4+1])
      const mean=row.reduce((a,b)=>a+b,0)/w
      return row.map(v=>v-mean)
    })
    function score(d){
      let aa=0,ab=0,bb=0
      for(const row of rows)for(let j=d;j<w;j++){
        const a=row[j-d],b=row[j]
        aa+=a*a
        ab+=a*b
        bb+=b*b
      }
      return ab/Math.sqrt(aa*bb)
    }
    const peak=[4,5,6,7,8].sort((a,b)=>score(b)-score(a))[0]
    const lo=score(peak-1),hi=score(peak+1),mid=score(peak)
    const period=peak+.5*(lo-hi)/(lo+hi-2*mid)
    return {file,periodPx:round(period),pitchMm:round(period*39.62/screen)}
  }

  for(const id of ['8800','903sh','n95','kg90','a1200']){
    const spec=collection.find(v=>v.id===id)
    const lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
    try {
      phone.paint(spec.finishes[0])
      phone.slide(1)
      phone.root.updateMatrixWorld(true)
      const opaque=[],ink=[],badges=[],wires=[]
      phone.root.traverseVisible(node=>{
        if(node.name==='A1200 receiver badge')badges.push(node)
        if(node.name==='N95 receiver wire')wires.push(node)
        if(!node.isMesh||!node.material.visible||!node.material.colorWrite)return
        if(!node.material.transparent)opaque.push(node)
        if(node.geometry.type!=='PlaneGeometry'||!node.material.map?.image)return
        const {width:w,height:h}=node.material.map.image
        if((id==='8800'&&w===800&&h===140&&node.position.y>20)||
           (id==='903sh'&&w===512&&h===104)||
           (id==='n95'&&node.parent.name==='N95-1 • two-way slide'&&[130,140].includes(h))||
           (id==='kg90'&&w===540&&h===240&&node.position.y>0))ink.push(node)
      })
      let n=0,low=Infinity,high=-Infinity
      function sample(frame,x,y,z,objects){
        ray.ray.origin.set(x,y,z+.25).applyMatrix4(frame.matrixWorld)
        ray.ray.direction.set(0,0,-1).transformDirection(frame.matrixWorld)
        const hit=ray.intersectObjects(objects,false)[0]
        if(!hit)throw Error('Unsupported '+id)
        n++
        const d=hit.distance-.25
        low=Math.min(low,d)
        high=Math.max(high,d)
      }
      for(const label of ink){
        const image=label.material.map.image,{width:w,height:h}=image
        const {width,height}=label.geometry.parameters
        const pixels=image.getContext('2d').getImageData(0,0,w,h).data
        const box=new T.Box3().setFromObject(label).expandByScalar(.1)
        const near=opaque.filter(m=>box.intersectsBox(new T.Box3().setFromObject(m)))
        for(let i=1;i<h;i+=3)for(let j=1;j<w;j+=5)
          if(pixels[(i*w+j)*4+3]>128)sample(label,((j+.5)/w-.5)*width,(.5-(i+.5)/h)*height,0,near)
      }
      for(const badge of badges){
        const seat=badge.parent.getObjectByName('A1200 receiver badge seat')
        const plate=badge.children[0],{height,radiusTop}=plate.geometry.parameters
        for(let i=0;i<=12;i++)for(let j=0;j<48;j++){
          const r=radiusTop*i/12,a=j*Math.PI/24
          sample(plate,r*Math.sin(a),r*Math.cos(a),-height/2,[seat])
        }
      }
      const expected=id==='n95'||id==='a1200'?2:1
      if(ink.length+badges.length!==expected||!n||low<-.001||high>.025)
        throw Error(id+' '+JSON.stringify({n,low,high,ink:ink.length,badges:badges.length}))
      result[id]={samples:n,minMm:round(low),maxMm:round(high)}
      if(id==='n95'){
        const row=wires.filter(w=>w.rotation.z>0&&Math.abs(w.position.y)<.01)
          .sort((a,b)=>a.position.x-b.position.x)
        const distance=row.at(-1).getWorldPosition(new T.Vector3())
          .distanceTo(row[0].getWorldPosition(new T.Vector3()))
        result[id].pitchMm=round(distance/(row.length-1))
        result[id].photos=[await grille('n95_17',425,190,52,14,409),
          await grille('n95_0',475,179,66,16,487)]
      }
    } finally {disposePhone(phone,lcd)}
  }
  return result
})
