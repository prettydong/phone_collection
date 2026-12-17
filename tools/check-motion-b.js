// On a Vite page: playwright-cli run-code --filename=tools/check-motion-b.js
// Axial clearance over the keys while the cover moves. Coordinates are
// in the keypad frame: no camera angle, projection zoom or animated easing.
async page=>page.evaluate(async()=>{
  const src=await (await fetch('/src/studio.js')).text()
  const T=await import(src.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {assembled}=await import('/tools/size-readings.js')
  const fine=new URL(location.href).searchParams.get('motionGrid')==='fine'
  const pitch=fine ? .1 : .125,round=v=>+v.toFixed(5)
  const matrix=new T.Matrix4(),point=new T.Vector3()
  const output={}

  function solids(root){
    const parts=[]
    root.traverseVisible(m=>{
      if(!m.isMesh||!m.material.visible||!m.material.colorWrite||m.material.opacity<=0)return
      if(m.geometry.type==='PlaneGeometry'||m.material.uniforms?.pixels)return
      parts.push(m)
    })
    return parts
  }

  function layout(id,phone){
    const get=name=>phone.root.getObjectByName(name)
    const keys=Object.fromEntries([...phone.buttons].filter(([name])=>name.startsWith('key:'))
      .map(([name,b])=>[name,b.key]))
    let base,cover
    if(id==='8800'){
      // On the Arte the screen AND the numbers move. The receiving
      // sleeve is fixed to the back of the phone.
      base=get('Arte sliding key tray').parent
      const housing=get('Arte stop 1').parent
      cover=housing.children.find(n=>n.userData.action==='shutter')
    }else if(id==='n95'){
      base=get('N95-1 • main housing')
      cover=get('N95-1 • two-way slide')
      for(const node of get('N95 media strip').children)
        if(node.userData.action)keys['media:'+node.userData.action]=node
    }else if(id==='kg90'){
      base=get('KG90 numeric key tray').parent
      cover=get('KG90 moving plate').parent.parent
    }else if(id==='903sh'){
      cover=get('903SH swivel bearing').parent
      base=cover.parent
      for(const [name,b] of phone.buttons)
        if(!name.startsWith('side-'))keys[name]=b.key
    }else{
      cover=get('A1200 hinge barrel').parent
      base=cover.parent
      for(const [name,b] of phone.buttons)keys[name]=b.key
    }
    return {base,cover,keys}
  }

  // Read the indexed faces, not unreferenced vertices left by cutOpening.
  // Include the same local Z displacement used by the moulded cover shader.
  function prepare(mesh,owner){
    const {attributes:{position:p},index}=mesh.geometry
    const u=mesh.material.uniforms
    const xyz=new Float64Array(3*p.count)
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i)
      if(u?.halfSize&&u.thickness){
        const x=point.x/u.halfSize.value.x,y=point.y/u.halfSize.value.y
        point.z+=T.MathUtils.smoothstep(point.z/u.thickness.value,-.724,-.431)*
          (.154-.089*x*x-.055*y*y-.031*x**6-.014*y**6)
      }
      point.toArray(xyz,3*i)
    }
    return {mesh,owner,xyz,world:new Float64Array(xyz.length),index:index?.array}
  }

  // Rasterize the highest point on a key and the lowest point on the
  // overlying cover at *identical* XY stations, even on sloped faces.
  function raster(parts,inverse,grid,upper){
    const {width,height,x0,y0,z,owner}=grid
    z.fill(upper?-Infinity:Infinity)
    for(const item of parts){
      matrix.multiplyMatrices(inverse,item.mesh.matrixWorld)
      const {xyz,world:p,index}=item
      for(let i=0;i<xyz.length;i+=3){
        point.fromArray(xyz,i).applyMatrix4(matrix)
        p[i]=point.x/pitch-x0
        p[i+1]=point.y/pitch-y0
        p[i+2]=point.z
      }
      for(let i=0;i<(index?.length??p.length/3);i+=3){
        const a=index?3*index[i]:3*i,b=index?3*index[i+1]:a+3,c=index?3*index[i+2]:a+6
        const xMin=Math.max(0,Math.ceil(Math.min(p[a],p[b],p[c])))
        const xMax=Math.min(width-1,Math.floor(Math.max(p[a],p[b],p[c])))
        if(xMin>xMax)continue
        const yMin=Math.max(0,Math.ceil(Math.min(p[a+1],p[b+1],p[c+1])))
        const yMax=Math.min(height-1,Math.floor(Math.max(p[a+1],p[b+1],p[c+1])))
        if(yMin>yMax)continue
        const dx=p[b]-p[a],dy=p[b+1]-p[a+1],ex=p[c]-p[a],ey=p[c+1]-p[a+1]
        const det=dx*ey-dy*ex
        if(Math.abs(det)<1e-10)continue
        for(let y=yMin;y<=yMax;y++)for(let x=xMin;x<=xMax;x++){
          const u=((x-p[a])*ey-(y-p[a+1])*ex)/det
          const v=((y-p[a+1])*dx-(x-p[a])*dy)/det
          if(u< -1e-7||v< -1e-7||u+v>1.0000001)continue
          const h=p[a+2]+u*(p[b+2]-p[a+2])+v*(p[c+2]-p[a+2])
          const k=y*width+x
          if(upper?h>z[k]:h<z[k]){z[k]=h;owner[k]=item.owner}
        }
      }
    }
  }

  // A cross-section can have substantial working clearance without a
  // through-slot at the side. Consider only rows in which cover and key
  // still overlap. Project ALL solids along X (glass counts as a solid)
  // and look for an uninterrupted line of sight above the key crest.
  function opening(all,frame,k,l,live){
    const lo=new Float64Array(k.height).fill(-Infinity)
    const hi=new Float64Array(k.height).fill(Infinity)
    for(const j of live){
      if(!Number.isFinite(l.z[j]))continue
      const y=Math.floor(j/k.width)
      lo[y]=Math.max(lo[y],k.z[j])
      hi[y]=Math.min(hi[y],l.z[j])
    }
    let min=Infinity,max=-Infinity
    for(let j=0;j<lo.length;j++)if(Number.isFinite(lo[j])){
      min=Math.min(min,lo[j])
      max=Math.max(max,hi[j])
    }
    if(!Number.isFinite(min))return null
    const x0=Math.floor(min/pitch),width=Math.max(1,1+Math.ceil(max/pitch)-x0)
    const side={width,height:k.height,x0,y0:k.y0,z:new Float32Array(width*k.height),
      owner:new Uint16Array(width*k.height)}
    const alongX=new T.Matrix4().makeRotationY(Math.PI/2).multiply(frame)
    raster(all,alongX,side,true)
    let longest=0,at=null
    for(let y=0;y<lo.length;y++){
      if(!Number.isFinite(lo[y]))continue
      let count=0
      for(let x=Math.floor(lo[y]/pitch)+1-x0;x+x0<hi[y]/pitch;x++){
        if(Number.isFinite(side.z[y*width+x]))count=0
        else if(++count>longest){
          longest=count
          at=(y+k.y0)*pitch
        }
      }
    }
    return {width:round(longest*pitch),y:at===null?null:round(at)}
  }

  function run(id,phone){
    const {base,cover,keys}=layout(id,phone)
    const ids=Object.keys(keys)
    const caps=ids.flatMap((key,i)=>solids(keys[key]).map(m=>prepare(m,i)))
    const lid=solids(cover).map(prepare)
    const all=solids(phone.root).map(prepare)
    const bounds=new T.Box3(),frame=base.matrixWorld.clone().invert()
    for(const {mesh,xyz} of caps){
      matrix.multiplyMatrices(frame,mesh.matrixWorld)
      for(let i=0;i<xyz.length;i+=3)bounds.expandByPoint(point.fromArray(xyz,i).applyMatrix4(matrix))
    }
    const x0=Math.floor(bounds.min.x/pitch),y0=Math.floor(bounds.min.y/pitch)
    const width=1+Math.ceil(bounds.max.x/pitch)-x0,height=1+Math.ceil(bounds.max.y/pitch)-y0
    const grid=()=>({width,height,x0,y0,z:new Float32Array(width*height),owner:new Uint16Array(width*height)})
    const k=grid(),l=grid()
    raster(caps,frame,k,true)
    const live=[]
    for(let i=0;i<k.z.length;i++)if(Number.isFinite(k.z[i]))live.push(i)
    if(!live.length)throw Error('No key faces on '+id)
    const low=id==='n95'?-1:0,high=id==='903sh'?2:1
    const checkpoints=new Set()
    for(let v=low;v<high;v++)for(const t of [0,.002,.01,.05,.5,.95,.99,.998,1])
      checkpoints.add(+((v+t).toFixed(4)))
    const poses=new Set(checkpoints)
    for(let i=low*64;i<=high*64;i++)poses.add(i/64)
    const samples={},sideGap={},seen=new Set()
    let widest=null
    let count=0,intersections=0,closest=null
    for(const t of [...poses].sort((a,b)=>a-b)){
      phone.slide(t)
      phone.root.updateMatrixWorld(true)
      frame.copy(base.matrixWorld).invert()
      raster(lid,frame,l,false)
      let min=Infinity,index=-1
      for(const i of live){
        if(!Number.isFinite(l.z[i]))continue
        const gap=l.z[i]-k.z[i]
        count++
        seen.add(k.owner[i])
        if(gap<-.0001)intersections++
        if(gap<min){min=gap;index=i}
      }
      if(checkpoints.has(t)){
        samples[t]=index<0?null:round(min)
        const seam=index<0?null:opening(all,frame,k,l,live)
        sideGap[t]=seam?.width??null
        if(seam&&seam.width>(widest?.width??0))widest={state:t,...seam}
      }
      if(index>=0&&(!closest||min<closest.gap-1e-6)){
        const roof=lid[l.owner[index]].mesh
        closest={gap:round(min),state:t,key:ids[k.owner[index]],roof:roof.name||roof.parent.name||roof.geometry.type,
          x:(x0+index%width)*pitch,y:(y0+Math.floor(index/width))*pitch}
      }
    }
    if(!closest||seen.size!==ids.length)throw Error('Missing cover samples for '+id+' '+seen.size+'/'+ids.length)
    if(intersections||closest.gap<=0)throw Error('Key overlap '+id+' '+JSON.stringify({intersections,closest}))
    return {pitch,poses:poses.size,controls:seen.size,count,intersections,closest,samples,sideGap,widest}
  }
  for(const id of ['8800','903sh','n95','kg90','a1200']){
    const model=assembled(collection.find(s=>s.id===id))
    try {output[id]=run(id,model.phone)} finally {model.dispose()}
  }
  return output
})
