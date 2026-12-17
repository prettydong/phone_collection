import * as T from 'three'
import {references} from '../src/references.js'
import {createScene} from '../src/studio.js'
import {makeLCD} from '../src/lcd.js'
import {disposePhone} from '../src/dispose.js'
import {partExtent} from './size-readings.js'

// N-Gage QD: both photographs are isolated on white. Measure the area of
// disagreement and contacts along the outline at a common camera position.
// These coordinates are for the doubled comparison viewport, not for a
// recentered or independently resized copy of the IRL phone.
export async function compareContour(id){
  const w=1014,h=1242
  const {scene,renderer}=createScene()
  renderer.setPixelRatio(1)
  renderer.setSize(w,h)
  const camera=new T.PerspectiveCamera(15,w/h,1,4200)
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  const photos=[]
  for(const shot of references[id]){
    const img=new Image();img.src=shot.url;await img.decode()
    const [cx,cy,a,b]=shot.rect,iw=img.naturalWidth,ih=img.naturalHeight
    const fit=.91*Math.min(w/(iw*a),h/(ih*b))
    ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h)
    ctx.drawImage(img,w/2-cx*iw*fit,h/2-cy*ih*fit,iw*fit,ih*fit)
    const image=ctx.getImageData(0,0,w,h).data
    const mask=new Uint8Array(w*h)
    for(let i=0;i<mask.length;i++){
      const k=i*4
      mask[i]=Math.min(image[k],image[k+1],image[k+2])<214?1:0
    }
    // Only compare the silhouette, not silver graphic elements on the lid.
    // Fill each row between the opposite edges of the outer case.
    fillRows(mask)
    const focal=shot.focalPx?shot.focalPx*fit:h/(2*Math.tan(shot.fov*Math.PI/360))
    photos.push({shot,mask,focal,fit,cx:iw*cx,cy:ih*cy,spanX:iw*a*fit,spanY:ih*b*fit})
  }
  function fillRows(mask){
    for(let y=0;y<h;y++){
      const offset=y*w
      let left=0,right=w-1
      while(left<w&&!mask[offset+left])left++
      while(right>left&&!mask[offset+right])right--
      if(right>left)mask.fill(1,offset+left,offset+right+1)
    }
  }
  function inspect(spec,calibration={},landmarks={}){
    const lcd=makeLCD(spec),phone=spec.createPhone(lcd.map),{root}=phone
    phone.paint(spec.finishes[0]);scene.add(root)
    const readings=[]
    try{
      for(const {shot:original,mask,focal:initial,fit,cx,cy,spanX,spanY} of photos){
        const shot=calibration[original.key]??original
        const focal=shot.focalPx?shot.focalPx*fit:initial
        if(calibration.only&&calibration.only!==shot.key)continue
        root.position.setScalar(0)
        root.rotation.set(...shot.rotation.map(T.MathUtils.degToRad),'ZXY')
        phone.slide(shot.open);phone.tick?.(1)
        root.updateMatrixWorld(true)
        const box=new T.Box3()
        root.traverseVisible(m=>{
          if(m.isMesh&&m.material.visible)box.union(partExtent(m))
        })
        root.position.copy(box.getCenter(new T.Vector3())).negate()
        const span=box.getSize(new T.Vector3())
        const {scale,x,y}=shot.subject
        const density=Math.min(spanX/span.x,spanY/span.y)*scale
        camera.fov=360/Math.PI*Math.atan(h/(2*focal))
        camera.position.z=focal/density+span.z*.27
        camera.setViewOffset(w,h,-x*span.x*density,-y*span.y*density,w,h)
        camera.updateProjectionMatrix()
        renderer.render(scene,camera)
        ctx.clearRect(0,0,w,h);ctx.drawImage(renderer.domElement,0,0)
        const raw=ctx.getImageData(0,0,w,h).data,outline=new Uint8Array(mask.length)
        for(let i=0;i<mask.length;i++)outline[i]=raw[4*i+3]>=127?1:0
        fillRows(outline)
        let outside=0,missing=0,common=0
        for(let i=0;i<mask.length;i++){
          if(outline[i]&&mask[i])common++
          else if(outline[i])outside++
          else if(mask[i])missing++
        }
        const marks=landmarks[shot.key]
        const received=marks?.map(([x,y,z,px,py])=>{
          const ndc=root.localToWorld(new T.Vector3(x,y,z)).project(camera)
          return [cx+ndc.x*w*.5/fit-px,cy-ndc.y*h*.5/fit-py]
        })
        const rms=received?.length?Math.sqrt(received.reduce((sum,[dx,dy])=>sum+dx*dx+dy*dy,0)/received.length):undefined
        readings.push({outside,missing,common,overlap:+(100*common/(common+outside+missing)).toFixed(3),rms,received})
      }
    }finally{disposePhone(phone,lcd)}
    return readings
  }
  return {inspect,dispose:()=>{scene.environment.dispose();renderer.dispose()}}
}
