// Vite gallery: playwright-cli run-code --filename=tools/check-w550i-mould.js
// Units are handset mm. Check the actual indexed moulding, not a fitted
// outline. For the layered keys the test concerns the visible surfaces:
// the inner paint and clear shell share material volume at the rear.
async page=>page.evaluate(async()=>{
  const {collection}=await import('/src/collection.js')
  const {assembled}=await import('/tools/size-readings.js')
  const three=performance.getEntriesByType('resource').map(e=>e.name)
    .find(u=>/\/three(?:\.module)?\.js(?:\?|$)/.test(u))
  const {Box3,Vector3}=await import(three)
  const spec=collection.find(s=>s.id==='w550i')
  const sample=assembled(spec),{root,buttons}=sample.phone
  const check=(ok,reason)=>{if(!ok)throw Error('W550i '+reason)}
  const round=x=>+x.toFixed(6)
  function named(name){
    const found=root.getObjectsByProperty('name',name)
    check(found.length===1,name+' count '+found.length)
    return found[0]
  }

  // Triangles can share references. In particular, a cutOpening mesh
  // retains unused vertices that must not fill the switch openings.
  function geometry(mesh,frame){
    const transform=frame.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
    const {index,attributes:{position:p}}=mesh.geometry
    const points=Array.from({length:p.count},(_,i)=>
      new Vector3().fromBufferAttribute(p,i).applyMatrix4(transform))
    const ids=index?.array??Array.from(points.keys())
    const vertices=index?Array.from(new Set(ids),i=>points[i]):points
    function visit(fn){
      for(let i=0;i<ids.length;i+=3)fn(points[ids[i]],points[ids[i+1]],points[ids[i+2]],i)
    }
    return {points,ids,vertices,visit}
  }

  // Separating axes for two non-neighbouring faces. Include in-plane
  // normals for coplanar triangles, where edge cross products alone fail.
  function intersect(a,b){
    const separates=axis=>{
      if(axis.lengthSq()<1e-22)return false
      const p=a.vertices.map(v=>axis.dot(v)),q=b.vertices.map(v=>axis.dot(v))
      const gap=Math.max(Math.min(...p)-Math.max(...q),Math.min(...q)-Math.max(...p))
      return gap>1e-8*axis.length()
    }
    if(separates(a.n)||separates(b.n))return false
    const axis=new Vector3()
    if(Math.abs(a.n.dot(b.n))>1-1e-9){
      for(const e of [...a.edges,...b.edges])if(separates(axis.crossVectors(a.n,e)))return false
    }
    for(const p of a.edges)for(const q of b.edges)if(separates(axis.crossVectors(p,q)))return false
    return true
  }

  function topology(mesh){
    const {points,ids,vertices,visit}=geometry(mesh,mesh)
    const normals=mesh.geometry.attributes.normal
    const edges=new Map(),cells=new Map(),normal=new Vector3()
    // Pairing edges alone cannot distinguish two closed components.
    const component=points.map((_,i)=>i)
    function owner(i){
      while(component[i]!==i){
        component[i]=component[component[i]]
        i=component[i]
      }
      return i
    }
    let minArea=Infinity,minNormal=1,volume=0,tested=0
    check(mesh.geometry.index&&points.length===vertices.length,'unreferenced or unindexed return')
    visit((a,b,c,i)=>{
      const ab=b.clone().sub(a),bc=c.clone().sub(b),ca=a.clone().sub(c)
      const n=new Vector3().crossVectors(ab,bc)
      const area=n.length()/2
      check(area>1e-10,'collapsed face '+i/3)
      minArea=Math.min(minArea,area)
      volume+=a.dot(n)/6
      n.normalize()
      const mean=new Vector3()
      for(let j=0;j<3;j++){
        const u=ids[i+j],v=ids[i+(j+1)%3]
        component[owner(u)]=owner(v)
        mean.add(normal.fromBufferAttribute(normals,u))
        const k=Math.min(u,v)*points.length+Math.max(u,v)
        const earlier=edges.get(k)
        if(!earlier)edges.set(k,{u,v,paired:false})
        else{
          check(!earlier.paired&&earlier.u===v&&earlier.v===u,'edge winding or valence at '+k)
          earlier.paired=true
        }
      }
      const alignment=mean.normalize().dot(n)
      check(alignment>0,'inverted local face '+i/3)
      minNormal=Math.min(minNormal,alignment)
      const face={vertices:[a,b,c],n,edges:[ab,bc,ca]}
      const box=face.box=new Box3().setFromPoints(face.vertices)
      // Insert each triangle in all 0.4 mm XY cells that its bounds touch.
      // Exact 3-D triangle tests are needed only for overlapping boxes.
      const seen=new Set()
      for(let x=Math.floor(box.min.x/.4);x<=Math.floor(box.max.x/.4);x++)
        for(let y=Math.floor(box.min.y/.4);y<=Math.floor(box.max.y/.4);y++){
          const key=x+','+y
          if(!cells.has(key))cells.set(key,[])
          const bucket=cells.get(key)
          for(const other of bucket){
            if(!box.intersectsBox(other.box)||seen.has(other))continue
            seen.add(other)
            if(other.vertices.some(v=>v===a||v===b||v===c))continue
            tested++
            check(!intersect(face,other),'non-adjacent faces intersect at '+i/3)
          }
          bucket.push(face)
        }
    })
    const open=[...edges.values()].filter(e=>!e.paired).length
    const faces=ids.length/3,euler=points.length-edges.size+faces
    const components=new Set(component.map(owner)).size
    check(!open&&euler===2&&components===1&&volume>0,'return not closed and outward oriented')
    return {vertices:points.length,faces,edges:edges.size,euler,components,open,
      minArea:round(minArea),minNormalDot:round(minNormal),testedPairs:tested,volume:round(volume)}
  }

  function outline(points){
    const unique=new Map(points.map(p=>[p.x+','+p.y,p]))
    const vertices=[...unique.values()].sort((a,b)=>a.x-b.x||a.y-b.y)
    function chain(list){
      const side=[]
      for(const p of list){
        while(side.length>=2){
          const a=side.at(-2),b=side.at(-1)
          if((b.x-a.x)*(p.y-a.y)>(b.y-a.y)*(p.x-a.x))break
          side.pop()
        }
        side.push(p)
      }
      side.pop()
      return side
    }
    const hull=chain(vertices).concat(chain(vertices.reverse()))
    return hull.map((a,i)=>{
      const b=hull[(i+1)%hull.length]
      const l=Math.hypot(b.x-a.x,b.y-a.y),dx=(b.y-a.y)/l,dy=(a.x-b.x)/l
      return v=>dx*(v.x-a.x)+dy*(v.y-a.y)
    })
  }

  // A positive result separates each stationary triangle from a whole
  // convex footprint. Keep the U concave by testing it triangle by triangle.
  function margin(points,fixed,depth){
    const planes=outline(points),sweep=new Box3().setFromPoints(points)
    sweep.min.z-=depth
    let gap=Infinity
    fixed.visit((a,b,c)=>{
      if(Math.min(a.z,b.z,c.z)>sweep.max.z||Math.max(a.z,b.z,c.z)<sweep.min.z)return
      let sep=-Infinity
      for(const plane of planes){
        sep=Math.max(sep,Math.min(plane(a),plane(b),plane(c)))
        if(sep>=gap)return
      }
      gap=Math.min(gap,sep)
    })
    check(Number.isFinite(gap)&&gap>0,'no positive projected separation '+gap)
    return round(gap)
  }

  // Rasterise Z directly from the source triangles over a local XY grid.
  // Depth uses the highest surface at each point, including the rolled rim.
  const pitch=.04
  function top(geo,box,w,h){
    const z=new Float64Array(w*h).fill(-Infinity)
    const x0=box.min.x+pitch*.5,y0=box.min.y+pitch*.5
    geo.visit((a,b,c)=>{
      const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y
      const det=dx*ey-dy*ex
      if(Math.abs(det)<1e-11)return
      const i0=Math.max(0,Math.floor((Math.min(a.x,b.x,c.x)-x0)/pitch))
      const i1=Math.min(w-1,Math.ceil((Math.max(a.x,b.x,c.x)-x0)/pitch))
      const j0=Math.max(0,Math.floor((Math.min(a.y,b.y,c.y)-y0)/pitch))
      const j1=Math.min(h-1,Math.ceil((Math.max(a.y,b.y,c.y)-y0)/pitch))
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
        const x=x0+i*pitch-a.x,y=y0+j*pitch-a.y
        const u=(x*ey-y*ex)/det,v=(dx*y-dy*x)/det
        if(u< -1e-9||v< -1e-9||u+v>1.000000001)continue
        z[j*w+i]=Math.max(z[j*w+i],a.z+u*(b.z-a.z)+v*(c.z-a.z))
      }
    })
    return z
  }

  function keycap(id){
    const {key,material,depth}=buttons.get('key:'+id),frame=key.parent
    // Exclude the two locating bumps and their ferrules on 5.
    const skin=key.children.find(n=>n.material?.userData?.keySkin)
    const paint=key.children.find(n=>n.material===material)
    check(skin&&paint&&skin!==paint&&depth>0,'missing layers for '+id)
    const start=key.position.z,readings=[]
    for(const t of [0,1,0]){
      key.position.z=start-t*depth
      key.updateWorldMatrix(true,true)
      const outside=geometry(skin,frame),inside=geometry(paint,frame)
      // The depth grid alone could miss a narrow sliver protruding
      // past the clear moulding. Check its projected edge separately.
      const planes=outline(outside.vertices)
      let lateral=Infinity
      for(const v of inside.vertices)for(const distance of planes){
        lateral=Math.min(lateral,-distance(v))
      }
      check(lateral>0,'silver past rim of '+id+' at stroke '+t)
      const box=new Box3().setFromPoints(outside.vertices)
      const w=Math.ceil((box.max.x-box.min.x)/pitch),h=Math.ceil((box.max.y-box.min.y)/pitch)
      const outer=top(outside,box,w,h),inner=top(inside,box,w,h)
      let gap=Infinity,samples=0
      for(let i=0;i<inner.length;i++)if(Number.isFinite(inner[i])){
        gap=Math.min(gap,outer[i]-inner[i])
        samples++
      }
      check(samples&&gap>0,'exposed silver on '+id+' at stroke '+t)
      readings.push({gap,lateral,samples,crest:box.max.z})
    }
    const [rest,held,released]=readings
    check(Math.abs(rest.crest-held.crest-depth)<1e-5&&Math.abs(rest.crest-released.crest)<1e-5,
      'incorrect stroke on '+id)
    check(readings.every(r=>Math.abs(r.gap-rest.gap)<1e-5&&Math.abs(r.lateral-rest.lateral)<1e-5),'layer drift on '+id)
    return {samples:held.samples,clearZ:round(held.gap),insideXY:round(held.lateral),travel:round(depth)}
  }

  try{
    sample.phone.slide(1)
    root.updateMatrixWorld(true)
    const pearl=named('W550i one-piece pearl return'),insert=named('W550i W insert')
    const body=topology(pearl)
    body.insertMinXY=margin(geometry(insert,pearl.parent).vertices,geometry(pearl,pearl.parent),0)
    const keypad={}
    for(const id of '123456789*0#')keypad[id]=keycap(id)
    const sides={}
    const rail=named('W550i upper rail'),enamel=named('W550i enamel shell')
    for(const id of ['camera-key','volume-up','volume-down']){
      const {key,depth}=buttons.get(id),seat=key.parent,points=[]
      key.traverseVisible(n=>{
        if(n.isMesh&&n.geometry.type!=='PlaneGeometry')points.push(...geometry(n,seat).vertices)
      })
      sides[id]={railMinXY:margin(points,geometry(rail,seat),depth),
        enamelMinXY:margin(points,geometry(enamel,seat),depth)}
    }
    return {body,pitch,keypad,sides}
  }finally{sample.dispose()}
})
