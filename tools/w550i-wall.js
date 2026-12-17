import * as T from 'three'
import {collection} from '../src/collection.js'
import {createScene} from '../src/studio.js'
import {makeLCD} from '../src/lcd.js'
import {disposePhone} from '../src/dispose.js'
import {references} from '../src/references.js'
import {dimReflections} from '../src/key-lighting.js'
import {comparisonData} from '../src/compare.js'

// Colour plus an independent part-number buffer. Use the same perspective,
// bounds and yaw as the photograph. Transparent openings stay transparent.
// Only solid casing and trim are tagged, not glass, labels or the screen.
export async function wallReading(label){
  const spec=collection.find(s=>s.id==='w550i')
  const shot=references[spec.id].find(s=>s.key==='w550i_'+label)
  const img=new Image();img.src=shot.url;await img.decode()
  const {scene,renderer}=createScene(),lcd=makeLCD(spec)
  const phone=spec.createPhone(lcd.map),{root}=phone
  scene.add(root);phone.paint(spec.finishes[0])
  lcd.draw(comparisonData(spec,shot));phone.slide(shot.open);phone.samplePose(shot.key)
  if(shot.ambient!==undefined)dimReflections(root,shot.ambient)
  phone.tick(1)
  const w=1014,h=1242,cam=new T.PerspectiveCamera(15,w/h,1,4000)
  root.rotation.set(...shot.rotation.map(T.MathUtils.degToRad),'ZXY')
  root.updateMatrixWorld(true)
  const bounds=new T.Box3(),v=new T.Vector3()
  root.traverseVisible(m=>{
    if(!m.isMesh||!m.material.visible)return
    const p=m.geometry.attributes.position
    for(let i=0;i<p.count;i++)bounds.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld))
  })
  const span=bounds.getSize(v)
  root.position.copy(bounds.getCenter(new T.Vector3())).negate()
  const [,,a,b]=shot.rect,iw=img.naturalWidth*a,ih=img.naturalHeight*b
  const fit=.91*Math.min(w/iw,h/ih),focal=shot.focalPx*fit,{scale,x,y}=shot.subject
  const density=Math.min(fit*iw/span.x,fit*ih/span.y)*scale
  cam.fov=360/Math.PI*Math.atan(h/(2*focal))
  cam.position.z=focal/density+span.z*.27
  const reach=span.length()+root.position.length()
  cam.near=Math.max(1,cam.position.z-reach);cam.far=cam.position.z+reach
  cam.setViewOffset(w,h,-x*span.x*density,-y*span.y*density,w,h)
  cam.updateProjectionMatrix()
  const masks=new T.WebGLRenderTarget(w,h)
  const materials=new Map(),tags=['air'],saved=new Map()
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  canvas.width=w;canvas.height=h
  renderer.setPixelRatio(1);renderer.setSize(w,h)
  try{
    renderer.render(scene,cam)
    ctx.drawImage(renderer.domElement,0,0)
    const pixels=ctx.getImageData(0,0,w,h).data
    const samples=[]
    if(label==='side'){
      const ray=new T.Raycaster(),frame=root.getObjectByName('W550i enamel shell').parent
      for(const [x,ys] of [[340,[868,878,883,886,891,895,900,907,918,937,951]],[690,[682,694,724,751]]]){
        for(const y of ys){
          ray.setFromCamera(new T.Vector2((x+.5)*2/w-1,1-(y+.5)*2/h),cam)
          const hit=ray.intersectObject(root).find(h=>h.object.visible&&
            [h.object.material].flat().some(m=>m.visible&&!m.transparent))
          if(!hit)continue
          samples.push([x,y,hit.object.name,...frame.worldToLocal(hit.point).toArray().map(n=>+n.toFixed(3))])
        }
      }
    }
    root.traverseVisible(m=>{
      if(!m.isMesh)return
      const name=m.name?.startsWith('W550i ')?m.name.slice(6):'other'
      if(!tags.includes(name))tags.push(name)
      const i=tags.indexOf(name)
      if(!materials.has(i))materials.set(i,new T.MeshBasicMaterial({
        color:new T.Color(i/255,0,0),side:T.DoubleSide,toneMapped:false
      }))
      saved.set(m,[m.material,m.visible])
      if(![m.material].flat().some(a=>a.visible&&!a.transparent))m.visible=false
      else m.material=materials.get(i)
    })
    renderer.setRenderTarget(masks);renderer.render(scene,cam)
    const ids=new Uint8Array(w*h*4)
    renderer.readRenderTargetPixels(masks,0,0,w,h,ids)
    const output=label==='side'?{samples}:{}
    if(label==='light'){
      // Sample the centre and both shoulders in the local coordinates
      // of the plated loop, independently of the body colour.
      const loop=root.getObjectByName('W550i strap loop')
      output.incidence=[-13,0,13].map(x=>{
        const v=loop.localToWorld(new T.Vector3(x,6.82,-3.12))
        const eye=cam.position.clone().sub(v).normalize()
        const normal=new T.Vector3(0,0,1).transformDirection(loop.matrixWorld)
        const r=eye.negate().reflect(normal)
        return [...v.project(cam).toArray().slice(0,2),...r.toArray()].map(a=>+a.toFixed(4))
      })
    }
    if(label==='side'){
      // Scan through both the soft corner of the chin and the straight
      // run above the grille. Record where each visible layer ends.
      output.columns={}
      for(const x of [340,565,690]){
        const runs=[]
        for(let y=540;y<1040;y++){
          const name=tags[ids[4*(w*(h-1-y)+x)]]
          const p=(y*w+x)*4
          const grey=Math.round(.2126*pixels[p]+.7152*pixels[p+1]+.0722*pixels[p+2])
          if(name!==runs.at(-1)?.[0])runs.push([name,y,[],0])
          const run=runs.at(-1)
          run[2].push(grey)
          run[3]=Math.max(run[3],grey)
        }
        output.columns[x]=runs.filter(([n])=>n!=='air').map(([n,y,set,max])=>
          [n,y,set.length,Math.round(set.reduce((a,b)=>a+b,0)/set.length),max])
      }
    }
    for(const [i,name]of tags.entries()){
      if(!/chassis|battery bed|removable cover|rail|paint return|edge return|display underside|inner trim|shutter|volume|strap loop|keyboard tray|pearl return|recess/.test(name))continue
      const brightness=[]
      let opaque=0
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        if(ids[4*(w*(h-1-y)+x)]!==i)continue
        const p=4*(w*y+x)
        if(pixels[p+3]>=252)opaque++
        brightness.push(Math.round(.2126*pixels[p]+.7152*pixels[p+1]+.0722*pixels[p+2]))
      }
      if(!brightness.length)continue
      brightness.sort((a,b)=>a-b)
      const percentile=q=>brightness[Math.floor(brightness.length*q)]
      output[name]={n:brightness.length,opaque,levels:[.1,.5,.9,.98].map(percentile)}
    }
    return output
  }finally{
    renderer.setRenderTarget(null);masks.dispose()
    for(const [m,t] of saved)[m.material,m.visible]=t
    for(const mat of materials.values())mat.dispose()
    disposePhone(phone,lcd);scene.environment.dispose();renderer.dispose()
  }
}
