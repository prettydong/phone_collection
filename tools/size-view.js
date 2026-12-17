import * as T from 'three'
import {mm} from './size-readings.js'

// Return an orthographic full-colour image. Scales are expressed in
// pixels/mm, unrelated to CSS pixel density or a monitor's physical DPI.
// Three views rotate around the same centre and share a vertical datum.
export function renderCase(scene,renderer,phone,measured,direction='front',ppm=7) {
  const {outer,full,horizontal}=measured
  const side=direction==='side',back=direction==='back'
  const width=side?full[2]:full[1],height=full[0]
  const output=document.createElement('canvas')
  const w=output.width=Math.ceil((width+2)*ppm),h=output.height=Math.ceil((height+2)*ppm)
  const camera=new T.OrthographicCamera(-w/ppm/2,w/ppm/2,h/ppm/2,-h/ppm/2,1,2100)
  camera.position.z=1400
  const root=phone.root,rotation=root.quaternion.clone(),origin=root.position.clone()
  const originalSize=renderer.getSize(new T.Vector2()),ratio=renderer.getPixelRatio()
  try{
    root.rotation.set(0,side?-Math.PI/2:back?Math.PI:0,horizontal?Math.PI/2:0,'YXZ')
    const center=outer.getCenter(new T.Vector3()).sub(origin)
    root.position.copy(center).applyQuaternion(root.quaternion).negate()
    renderer.setPixelRatio(1)
    renderer.setSize(w,h)
    renderer.render(scene,camera)
    output.getContext('2d').drawImage(renderer.domElement,0,0)
    return {canvas:output,w:w/ppm,h:h/ppm,width,height,direction}
  }finally{
    root.quaternion.copy(rotation);root.position.copy(origin)
    root.updateMatrixWorld(true)
    renderer.setPixelRatio(ratio);renderer.setSize(originalSize.x,originalSize.y)
  }
}

export function ruler(ctx,x,y,width,height,ppm){
  ctx.save()
  ctx.fillStyle='#f5f7f8'
  ctx.fillRect(x,y-height,width,height+1)
  for(let i=0;i<=Math.floor(height/ppm);i+=5){
    const base=Math.floor(y-i*ppm)+.5
    ctx.strokeStyle=i===0?'#aeb9c4':i%10?'#edf0f3':'#dce2e7'
    ctx.lineWidth=1
    ctx.beginPath();ctx.moveTo(x+22,base);ctx.lineTo(x+width,base);ctx.stroke()
    ctx.fillStyle='#627080';ctx.textAlign='right';ctx.font='10px ui-monospace,monospace'
    if(i%20===0)ctx.fillText(String(i),x+23,base-3)
  }
  ctx.restore()
}

export function guide(ctx,frame,x,y,ppm,side=false){
  ctx.save()
  const w=frame.w*ppm,h=frame.h*ppm,edge=frame.width*ppm/2
  const foot=y+ppm*(frame.h-frame.height)*.5
  ctx.drawImage(frame.canvas,x-w*.5,foot-h,w,h)
  ctx.strokeStyle='#525f71';ctx.fillStyle='#263342'
  ctx.lineWidth=1
  ctx.beginPath()
  ctx.moveTo(x-edge,y+6);ctx.lineTo(x-edge,y+17)
  ctx.moveTo(x+edge,y+6);ctx.lineTo(x+edge,y+17)
  ctx.moveTo(x-edge,y+12);ctx.lineTo(x+edge,y+12);ctx.stroke()
  ctx.textAlign='center';ctx.font='600 12px system-ui,sans-serif'
  ctx.fillText((side?'厚 ':'宽 ')+mm(frame.width)+' mm',x,y+32)
  ctx.restore()
}

export function inspectSize(spec,phone,scene,renderer,measure,c,top){
  const width=416,bottom=top+411,scale=3.105
  for(const [i,dir] of ['front','side','back'].entries()){
    const raster=renderCase(scene,renderer,phone,measure,dir)
    const x=i*width
    c.fillStyle='#e4eaf1'
    c.fillRect(x,top,width-2,25)
    c.fillStyle='#223044';c.font='600 14px system-ui,sans-serif'
    c.fillText(spec.model+'   /   '+['正面','侧面','背面'][i]+'    ·    整机长 '+mm(measure.full[0])+' mm',x+11,top+18)
    ruler(c,x,bottom,width-2,385,scale)
    guide(c,raster,x+width/2,bottom,scale,dir==='side')
  }
}
