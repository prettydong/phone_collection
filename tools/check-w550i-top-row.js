// Run with playwright-cli run-code --filename=tools/check-w550i-top-row.js
// on the Vite gallery. Test the same 24 degree camera as the 5 key view.
async p=>await p.evaluate(async()=>{
 const T=await import(performance.getEntriesByType("resource").map(e=>e.name).find(u=>u.includes("/three.js?"))),{collection}=await import("/src/collection.js"),{makeLCD}=await import("/src/lcd.js"),{references}=await import("/src/references.js")
 const spec=collection.find(s=>s.id==="w550i"),lcd=makeLCD(spec),model=spec.createPhone(lcd.map),root=model.root
 model.paint(spec.finishes[0]); model.slide(1); model.tick(2); root.updateMatrixWorld(true)
 const {disposePhone}=await import("/src/dispose.js")
 try{
 const shell=root.getObjectByName("W550i enamel shell"),front=shell.parent
 const V=T.Vector3,D=T.MathUtils.degToRad
 // Sample dark texels at their actual world position on the curved upper face.
 function keyInfo(n) {
   const {key,material,depth}=model.buttons.get("key:"+n)
   const core=key.children.find(o=>o.material===material),skin=key.children.find(o=>o.material.transparent)
   const canvas=material.emissiveMap.image,W=canvas.width,H=canvas.height
   const pixels=canvas.getContext("2d").getImageData(0,0,W,H).data
   const pos=core.geometry.attributes.position,uv=core.geometry.attributes.uv
   const opaque=[...Array(W*H)].map(()=>null)
   const P=i=>new V(uv.getX(i)*W,(1-uv.getY(i))*H,0)
   const A=new V(),B=new V(),C=new V(),q=new V(),r=new V()
   for(let i=0;i<pos.count;i+=3){
    const a=P(i),b=P(i+1),c=P(i+2)
    const lo=Math.floor(Math.min(a.x,b.x,c.x)),hi=Math.ceil(Math.max(a.x,b.x,c.x))
    const top=Math.floor(Math.min(a.y,b.y,c.y)),bot=Math.ceil(Math.max(a.y,b.y,c.y))
    A.fromBufferAttribute(pos,i);B.fromBufferAttribute(pos,i+1);C.fromBufferAttribute(pos,i+2)
    if(A.z<-.5||B.z<-.5||C.z<-.5)continue
    for(let y=top;y<bot;y++)for(let x=lo;x<hi;x++){
     const slot=x+y*W
     if(pixels[4*slot]>100)continue
     if(!T.Triangle.getBarycoord(q.set(x+.5,y+.5,0),a,b,c,r)||Math.min(r.x,r.y,r.z)<-.00001)continue
     const point=A.clone().multiplyScalar(r.x).addScaledVector(B,r.y).addScaledVector(C,r.z).applyMatrix4(core.matrixWorld)
     opaque[slot]={point,x,y}
    }
   }
   const ink=opaque.filter(o=>o&&o.y<161),letters=opaque.filter(o=>o&&o.y>=161)
   const edge=[],p=skin.geometry.attributes.position
   for(let i=0;i<p.count;i++){
    if(p.getY(i)>1.35)edge.push(new V().fromBufferAttribute(p,i).applyMatrix4(skin.matrixWorld))
   }
   return {ink,letters,edge,depth,center:core.localToWorld(new V(0,0,-.263))}
 }
 const keys=[1,2,3].map(keyInfo)
 // Use the complete cover outline as a section in the image plane, independent of the clear lens.
 const contours=[]
 front.traverseVisible(n=>{
  if(!n.isMesh||!n.material.visible||n.material.transparent)return
  const pos=n.geometry.attributes.position,idx=n.geometry.index
  const pts=Array.from({length:pos.count},(_,i)=>new V().fromBufferAttribute(pos,i).applyMatrix4(n.matrixWorld))
  if(!pts.some(q=>q.y< -18))return
  const edges=[]
  for(let i=0;i<(idx?idx.count:pos.count);i+=3){
   const ids=idx?[idx.getX(i),idx.getX(i+1),idx.getX(i+2)]:[i,i+1,i+2]
   if(!ids.some(j=>pts[j].y < -18))continue
   for(let j=0;j<3;j++)edges.push([ids[j],ids[(j+1)%3]])
  }
  contours.push({pts,edges,name:n.name||n.material.color?.getHexString()})
 })
 function analyze(pitch,yaw,options={}){
  const {field=21,focus=-34.465,which=1,ref=false,press=false,shift=0,anglesOnly=false}=options
  const vertical=field*456/416
  let z=vertical*.531/Math.tan(D(7.5)),center=new V(0,focus,-.14),factor=429/(2*Math.tan(D(7.5)))
  const rot=new T.Quaternion().setFromEuler(new T.Euler(D(pitch),D(yaw),0,"ZXY"))
  if(ref){
   const shot=references.w550i[0]
   const b=new T.Box3(),vec=new V(),r=new T.Quaternion().setFromEuler(new T.Euler(...shot.rotation.map(D),"ZXY"))
   root.traverseVisible(n=>{
    if(!n.isMesh||!n.material.visible)return
    const pos=n.geometry.attributes.position
    for(let i=0;i<pos.count;i++)b.expandByPoint(vec.fromBufferAttribute(pos,i).applyMatrix4(n.matrixWorld).applyQuaternion(r))
   })
   const size=b.getSize(new V()),mh=599,fit=Math.min(507/(960*shot.rect[2]),mh/(1279*shot.rect[3]))*.91
   const density=Math.min(960*fit*shot.rect[2]/size.x,1279*fit*shot.rect[3]/size.y)*shot.subject.scale
   z=mh/(2*density*Math.tan(D(shot.fov/2)))+size.z*.27
   center=b.getCenter(new V()).applyQuaternion(r.invert());factor=mh/(2*Math.tan(D(shot.fov/2)))/fit
  }
  const vec=new V()
  function xy(p,dy=0,dz=0){
   vec.copy(p);vec.y+=dy;vec.z+=dz
   vec.sub(center).applyQuaternion(rot)
   return [vec.x*factor/(z-vec.z),-vec.y*factor/(z-vec.z)]
  }
  const step=20,offset=1600,N=2*offset*step+1
  const boundary=new Float32Array(N).fill(-99999),obj=new Uint8Array(N)
  for(const [n,{pts,edges}] of contours.entries()){
   const a=pts.map(p=>xy(p))
   for(const [i,j]of edges){
    let [x,y]=a[i],[x2,y2]=a[j]
    if(x2<x){[x,x2]=[x2,x];[y,y2]=[y2,y]}
    if(x2-x<1e-6)continue
    const mx=Math.min(N-1,Math.floor((x2+offset)*step))
    for(let u=Math.max(0,Math.ceil((x+offset)*step));u<=mx;u++){
      const m=y+(y2-y)*Math.min(1,Math.max(0,(u/step-offset-x)/(x2-x)))
      if(m>boundary[u]){boundary[u]=m;obj[u]=n}
    }
   }
  }
  const stats=[]
  for(const [index,key] of keys.entries()){
   if(which>=0&&index!==which)continue
   const {ink,letters,edge,depth}=key,zDelta=press?-depth:0
   function measure(points,dy=0){
     let min=99999,blocked=0,active=0,high=9999,topRef
     for(const point of points){
      const v=point.point||point
      const [x,y]=xy(v,-dy,zDelta),u=Math.round((x+offset)*step)
      const gap=y-boundary[u]
      if(gap<0)blocked++
      if(gap<min){min=gap;active=obj[u];topRef=[x,y,boundary[u]]}
      high=Math.min(high,y)
     }
     return {gap:+min.toFixed(3),blocked,all:points.length,part:contours[active]?.name,pct:+(blocked*100/points.length).toFixed(2)}
   }
   const numeral=measure(ink,shift)
   if(anglesOnly)return numeral.gap
   const length=Math.abs(xy(key.center,1)[1]-xy(key.center)[1])
   stats.push({key:index+1,numeral,letters:measure(letters),edge:measure(edge),center:xy(key.center),localPxPerMm:+length.toFixed(3)})
  }
  return stats
 }
 const out={numerals:keys.map(k=>k.ink.length),angles:{},straight:analyze(0,0,{field:47,focus:-36.95,which:-1}),live:analyze(24,-17,{which:-1}),ref:analyze(-8.7,1.9,{ref:true,which:-1}),pressed:analyze(24,-17,{press:true})}
 for(const [yaw,width,focus] of [[-17,21,-34.465],[0,21,-34.465],[0,47,-36.95]]){
  for(const which of [0,1,2]){
   let lo=-5,hi=42
   for(let j=0;j<10;j++){
    const mid=(lo+hi)/2
    if(analyze(mid,yaw,{field:width,focus,which,anglesOnly:true})>0)lo=mid;else hi=mid
   }
   out.angles[width+"/"+yaw+"/"+(which+1)]=+lo.toFixed(2)
  }
 }
 for(const readings of [out.straight,out.live,out.pressed]){
   for(const key of readings)if(key.numeral.blocked||key.letters.blocked)
     throw Error('W550i key '+key.key+' covered by the lip')
 }
 return {angles:out.angles,lettersVisible:true,
   tilted:out.live.map(k=>k.numeral),pressed:out.pressed[0].numeral}
 }finally{disposePhone(model,lcd)}
})
