// Run playwright-cli run-code --filename=tools/check-motion-nokia.js on a Vite page.
// Moving surfaces compared at the same projected points, in model mm.
// Keep the physical (folded) plane on the 7280, not the flat artwork.
async page=>page.evaluate(async()=>{
  const source=await (await fetch('/src/studio.js')).text()
  const T=await import(source.match(/from\s+["']([^"']*three[^"']*)["']/)[1])
  const {collection}=await import('/src/collection.js')
  const {assembled,partExtent}=await import('/tools/size-readings.js')
  const pitch=new URL(location.href).searchParams.get('motionGrid')==='fine' ? .05 : .1
  const round=v=>+v.toFixed(5)
  const matrix=new T.Matrix4(),point=new T.Vector3()
  const output={}
  function grid(x,y,w,h){
    const width=Math.ceil(w/pitch)+1,height=Math.ceil(h/pitch)+1
    return {width,height,x0:x/pitch,y0:y/pitch,z:new Float32Array(width*height),
      owner:new Uint16Array(width*height)}
  }
  const range=(i,g)=>[(i%g.width+g.x0)*pitch,(Math.floor(i/g.width)+g.y0)*pitch]
  function record(stats,key,gap,state,x,y){
    if(!Number.isFinite(gap))return
    const s=stats[key]??={min:Infinity,overlap:0,samples:0}
    s.samples++
    if(gap<-.0001)s.overlap++
    if(gap<s.min-.00001)Object.assign(s,{min:round(gap),state:round(state),at:[round(x),round(y)]})
  }
  function solids(root){
    const parts=[]
    root.traverseVisible(m=>{
      if(!m.isMesh||!m.material.visible||!m.material.colorWrite||m.material.opacity<=0)return
      if(m.geometry.type==='PlaneGeometry'||m.material.uniforms?.pixels)return
      parts.push(m)
    })
    return parts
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

  // Rotate the (X, Z) seam section into the raster plane so the
  // comparison is along the 5700's shaft or the 7280's narrow edge.
  const rotateY=new T.Matrix4().makeRotationX(Math.PI/2)
  function scan5300(phone){
    const {root,buttons}=phone
    const slider=root.getObjectByName('5300 slider underside').parent
    const flat=partExtent(root.getObjectByName('5300 slider underside')).min.z
    const key5=buttons.get('key:5').key,base=key5.parent.parent
    const roster=[]
    const caps=[]
    for(const [id,b] of buttons)if(id.startsWith('key:')){
      roster.push(id)
      for(const m of solids(b.key))caps.push(prepare(m,roster.length-1))
    }
    const inverse=base.matrixWorld.clone().invert()
    const lid=solids(slider).filter(m=>partExtent(m).min.z<4).map(prepare)
    const a=grid(-21,-40,42,34),b=grid(-21,-40,42,34)
    raster(caps,inverse,a,true)
    const stats={},keys=new Set(),p=key5.getWorldPosition(new T.Vector3()).applyMatrix4(inverse)
    const live=[]
    for(let i=0;i<a.z.length;i++)if(Number.isFinite(a.z[i]))live.push(i)
    const poses=97
    for(let j=0;j<poses;j++){
      const t=j/(poses-1)
      phone.slide(t)
      root.updateMatrixWorld(true)
      raster(lid,inverse.copy(base.matrixWorld).invert(),b,false)
      for(const i of live){
        const gap=b.z[i]-a.z[i]
        if(!Number.isFinite(gap))continue
        const [x,y]=range(i,a)
        const id=roster[a.owner[i]]
        keys.add(id)
        record(stats,'keys',gap,t,x,y)
        if(id==='key:5'&&y<p.y&&Math.abs(x-p.x)<4){
          record(stats,'locator',gap,t,x,y)
          if(lid[b.owner[i]].mesh.name==='5300 slider underside'&&b.z[i]>flat+.02)
            record(stats,'roundedEdge',gap,t,x,y)
        }
      }
    }
    return {poses,controls:keys.size,...stats}
  }

  function socket5700(root){
    // Use chord distances from the axis, not the circumradius of
    // the polygon. Include the collar in the radial envelope.
    const part=name=>root.getObjectByName('5700 '+name)
    const pin=part('fixed pin'),collar=part('pin collar')
    const wall=part('socket wall'),floor=part('socket floor')
    const points=mesh=>{
      const p=mesh.geometry.attributes.position
      return Array.from({length:p.count},(_,i)=>{
        point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
        return new T.Vector2(point.x,point.z)
      })
    }
    const radius=Math.max(...[...points(pin),...points(collar)].map(p=>p.length()))
    const bore=points(wall)
    let min=Infinity
    for(let i=0;i<bore.length;i++){
      const a=bore[i],d=bore[i%3===2?i-2:i+1].clone().sub(a)
      const t=T.MathUtils.clamp(-a.dot(d)/(d.lengthSq()||1),0,1)
      min=Math.min(min,a.clone().addScaledVector(d,t).length())
    }
    const bottom=partExtent(pin).min.y-partExtent(floor).max.y
    if(!Number.isFinite(min)||min<=radius||bottom<=0)throw Error('5700 socket contact')
    return {radial:round(min-radius),bottom:round(bottom)}
  }

  function scan5700(phone){
    const {root}=phone
    const rotor=root.getObjectByName('Twist keypad / camera / player')
    const moving=solids(rotor).filter(m=>partExtent(m).max.y>-25.4)
    const fixed=solids(root).filter(m=>!moving.includes(m)&&partExtent(m).min.y< -24.4&&partExtent(m).max.y>-25.4)
    const a=grid(-26,-10,52,20),b=grid(-26,-10,52,20)
    const stats={}
    raster(fixed.map(prepare),rotateY,a,false)
    const parts=moving.map(prepare),poses=181
    for(let j=0;j<poses;j++){
      const t=j/(poses-1)
      phone.slide(t)
      root.updateMatrixWorld(true)
      raster(parts,rotateY,b,true)
      for(let i=0;i<a.z.length;i++){
        const gap=a.z[i]-b.z[i]
        if(!Number.isFinite(gap))continue
        const [x,minusZ]=range(i,a)
        const face=fixed[a.owner[i]]
        const key=['5700 fixed pin','5700 pin collar'].includes(face.name)?'pin':x<0?'left':'right'
        record(stats,key,gap,t,x,-minusZ)
        if(j===90&&key!=='pin')record(stats,key+'At90',gap,t,x,-minusZ)
      }
    }
    return {poses,...stats,socket:socket5700(root)}
  }
  function scan7280(phone){
    const {root}=phone
    const lip=root.getObjectByName('Rear slider lip'),moving=lip.parent,eye=root.getObjectByName('Hidden camera')
    const base=eye.parent.parent
    const core=root.getObjectByName('7280 telescoping sleeve')
    const pad=root.getObjectByName('7280 receiver insert').parent
    const grip=root.getObjectByName('7280 grip backing').parent
    const frontLip=moving.children.find(m=>m.geometry?.type==='PlaneGeometry'&&m!==lip&&partExtent(m).max.z>0)
    const front=grid(-49,-5,50,21),rear=grid(-49,-5,50,21)
    const side=grid(-49,-8,50,16),wall=grid(-49,-8,50,16)
    const under=grid(-49,-8,50,16)
    const window=grid(-13,2,14,11),shade=grid(-13,2,14,11)
    const inv=base.matrixWorld.clone().invert()
    const axis=new T.Matrix4().multiplyMatrices(rotateY,inv)
    raster([prepare(core,0)],inv,front,true)
    raster([prepare(core,0)],axis,side,true)
    raster([prepare(core,0)],axis,under,false)
    const upperGuide=prepare(root.getObjectByName('7280 travelling corner'),0)
    const lowerGuide=prepare(root.getObjectByName('7280 lower travelling corner'),0)
    // The returning lip gives the inner face; the outer shell controls
    // when the camera becomes visible to an observer directly behind it.
    const movingBack=[lip,...moving.children.filter(o=>o.isMesh&&o.material.map&&partExtent(o).max.z<0)]
    raster(solids(eye).map(prepare),inv,window,false)
    const inserts=solids(pad).map(prepare),handles=solids(grip).map(prepare),cover=movingBack.map(prepare)
    const optic=eye.getObjectByName('Convex camera element')
    const center=optic.getWorldPosition(new T.Vector3()).applyMatrix4(inv)
    const radius=partExtent(optic).getSize(new T.Vector3()).x*.5
    const rim=grid(-13,2,14,11),wallLip=[prepare(lip,0)]
    const stats={},visible={},poses=101
    let seated=Infinity
    for(let j=0;j<poses;j++){
      const t=j/(poses-1)
      phone.slide(t);root.updateMatrixWorld(true)
      inv.copy(base.matrixWorld).invert()
      axis.multiplyMatrices(rotateY,inv)
      // X overlap with the ends of both folded returns. This is not
      // a contact-area measurement at the curved corners.
      const end=partExtent(core).min.x
      seated=Math.min(seated,partExtent(frontLip).min.x-end,partExtent(lip).min.x-end)
      raster(inserts,inv,rear,false)
      raster(handles,axis,wall,false)
      raster(cover,inv,shade,false)
      raster(wallLip,inv,rim,true)
      for(let i=0;i<front.z.length;i++){
        const gap=rear.z[i]-front.z[i]
        if(Number.isFinite(gap))record(stats,'earpiece',gap,t,...range(i,front))
      }
      for(let i=0;i<side.z.length;i++){
        const gap=wall.z[i]-side.z[i]
        if(Number.isFinite(gap)){
          const [x,mz]=range(i,side)
          record(stats,'grip',gap,t,x,-mz)
        }
      }
      for(const top of [true,false]){
        raster([top?upperGuide:lowerGuide],axis,wall,!top)
        for(let i=0;i<side.z.length;i++){
          if(!Number.isFinite(wall.z[i]))continue
          const gap=top?wall.z[i]-side.z[i]:under.z[i]-wall.z[i]
          const [x,mz]=range(i,side)
          record(stats,top?'upperGuide':'lowerGuide',gap,t,x,-mz)
        }
      }
      let total=0,clear=0
      for(let i=0;i<window.z.length;i++){
        if(!Number.isFinite(window.z[i]))continue
        const [x,y]=range(i,window)
        record(stats,'camera',window.z[i]-rim.z[i],t,x,y)
        if((x-center.x)**2+(y-center.y)**2>radius*radius)continue
        total++
        if(shade.z[i]>window.z[i])clear++
      }
      if(clear&&!visible.first)visible.first=+t.toFixed(2)
      if(clear===total&&!visible.full)visible.full=+t.toFixed(2)
      if(j%25===0)visible[t]=round(clear/total)
    }
    if(seated<=0||visible[0]!==0||visible[1]!==1)throw Error('7280 travel limit')
    return {poses,...stats,minEngagementX:round(seated),visible}
  }
  for(const [id,scan]of Object.entries({5300:scan5300,5700:scan5700,7280:scan7280})){
    const model=assembled(collection.find(s=>s.id===id))
    try{
      const data=output[id]=scan(model.phone)
      const expected={5300:['keys','locator','roundedEdge'],5700:['left','right','pin','leftAt90','rightAt90'],
        7280:['earpiece','grip','upperGuide','lowerGuide','camera']}
      for(const key of expected[id]){
        const d=data[key]
        if(!d?.samples||d.overlap||!(d.min>0))throw Error(id+' '+key+' '+JSON.stringify(d))
      }
      if(id==='5300'&&data.controls!==12)throw Error('Incomplete 5300 keyboard')
    }finally{model.dispose()}
  }
  return output
})
