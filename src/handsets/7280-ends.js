import * as T from 'three'
import { group, slab, finish, form, disc, mesh, canvasMap } from '../parts.js'
import { circle, cutOpening, outline, plate } from '../openings.js'
import { socket } from './nseries-parts.js'
import { acousticCloth } from './acoustic-cloth.js'

// Shared rounded return at the two ends. It starts clear of the socket
// openings and is tangent to the straight portion of the moulding.
export function endRoll(y){
  const t=T.MathUtils.clamp((Math.abs(y)-13.682)/2.285,0,1)
  return .842*t*t*t
}

function roundCap(part){
  const g=part.geometry,{position:p,normal:n}=g.attributes
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),rise=endRoll(y)
    if(!rise)continue
    p.setZ(i,p.getZ(i)-rise)
    const slope=(endRoll(y+.001)-endRoll(y-.001))/.002
    n.setY(i,n.getY(i)+slope*n.getZ(i))
  }
  g.normalizeNormals()
}

// At the short ends the side moulding turns in. Each trim loop has an
// open centre, so the electrode wells remain visible at grazing angles.
function rim(frame, material, w, h, r, width, z) {
  return form(frame,material,0,0,w,h,r,[
    [z-.088,.032],[z-.041,0],[z,.057],[z+.006,width-.034],[z-.021,width],[z-.091,width]
  ], {hole:true,steps:18,exponent:2})
}

export function lightCap(moving,m) {
  const cap=group(moving,-57.49,0,0)
  cap.rotation.y=-Math.PI/2
  roundCap(slab(cap,m.glossy,0,0,16.12,31.52,4.39,-.38,.18,.145))
  roundCap(rim(cap,m.metal,15.02,30.52,3.65,.26,.184))
  roundCap(rim(cap,m.white,14.38,29.81,3.43,.78,.195))
  const light=finish(0xf6f5e8,.185,.092,{emissive:0xf62911,emissiveIntensity:0})
  const window=group(cap,-.21,0,.188)
  rim(window,light,9.36,24.48,2.47,1.83,.042)
  slab(window,finish(0x101219,.312,.11,{envMapIntensity:.27}),0,0,5.78,20.88,.97,-.08,.031,.047)
  return light
}

export function connectors(body,m,face) {
  const end=group(body,57.49,0,0)
  end.rotation.y=Math.PI/2
  end.userData.action='top'
  // In the end view of the multi-angle photograph the larger opening
  // (with the centre pin) is nearest the fabric tag.
  const sockets=[[-3.609,10.19,1.739],[-3.609,.563,1.407]]
  // Open the front return as well as the end plate. The rear skin
  // terminates at the perimeter of this plate, not across the sockets.
  cutOpening(face,end,outline(-3.609,5.398,5.558,15.14,2.769),5.04)
  cutOpening(face,end,circle(-3.809,-6.762,1.01),3.11)
  const holes=[...sockets.map(([x,y,r])=>circle(x,y,r+.69)),circle(-3.809,-6.762,.911)]
  const shell=outline(0,0,16.18,31.54,4.37)
  // A single masked lacquer surface carries both white lines. Interrupt
  // the hairline where the wider return flows around the strap recess.
  const map=canvasMap(512,1024,(c,w,h)=>{
    c.fillStyle='#0c0b10'
    c.fillRect(0,0,w,h)
    c.setTransform(w/16.18,0,0,-h/31.54,w/2,h/2)
    c.strokeStyle='#f9f9f8'
    c.lineWidth=.604
    c.stroke(new Path2D('M2.415 14.21H-3.845Q-6.508 14.21 -6.508 11.031V-11.11Q-6.508 -14.21 -3.62 -14.21H3.53Q6.527 -14.21 6.527 -11.352V-8.04 M6.527 -2.98V11.24Q6.527 14.21 5.139 14.21'))
    // The inlay runs around the strap well. Neither of these two lines
    // continues under the anchor or across the dark centre groove.
    c.lineWidth=.633
    c.stroke(new Path2D('M8.25 -7.51H6.119Q2.953 -7.51 2.953 -3.628V16 M8.25 -3.61H6.273Q4.566 -3.61 4.566 -1.963V16'))
    c.strokeStyle='#5c6066'
    c.lineWidth=.863
    c.stroke(new Path2D('M8.25 -5.494H6.056Q3.763 -5.494 3.763 -2.618V16'))
  })
  const lacquer=new T.MeshPhysicalMaterial({map,roughness:.196,clearcoat:1,clearcoatRoughness:.083})
  const anchor=outline(6.06,-5.8,2.61,1.286,.448)
  const cap=plate(end,lacquer,shell,[...holes,anchor],-.053,.237,.038)
  roundCap(cap)
  const {position,uv}=cap.geometry.attributes
  for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/16.18+.5,position.getY(i)/31.54+.5)
  const bay=group(end,0,0,.253)
  plate(bay,m.graphite,outline(-3.609,5.398,5.191,14.981,2.572),holes.slice(0,2),-.414,.039,.059)
  for(const [i,[x,y,r]] of sockets.entries()) socket(bay,m,x,y,r,i===0)
  const mic=group(bay,-3.809,-6.762)
  const shadow=finish(0x151618,.691,.089,{envMapIntensity:.19})
  form(mic,shadow,0,0,1.933,1.933,.966,[
    [-2.864,.005],[-.152,.006],[-.068,.019],[-.039,.074],[-.074,.128],
    [-.479,.141],[-2.881,.179],
  ],{hole:true,exponent:2,steps:20})
  disc(mic,acousticCloth(),0,0,-2.893,1,.057).name='7280 microphone cloth'
  slab(bay,m.black,6.06,-5.8,2.76,1.44,.427,-1.24,-.298,.077)
  slab(bay,finish(0x969794,.281,.587),6.06,-5.8,.601,1.965,.244,-.182,.024,.089)
}
