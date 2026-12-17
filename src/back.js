import { Raycaster, Vector3 } from 'three'
import { group, finish, form, slab, disc, torus, print, canvasMap } from './parts.js'
import { gripInk } from './grip-ink.js'
import { cutOpening, circle, outline, plate } from './openings.js'
import { lens } from './handset.js'
import { cameraLens } from './handsets/compact-optics.js'
import { selfieMirror } from './handsets/camera-mirror.js'

export function buildBack(parent, m, logo, shell) {
  const back = group(parent)
  back.rotation.y = Math.PI
  print(back,logo,0,6.4,10.162,21.18,3.635,Math.PI/2,.962)
  // The eight slots are cut through the white return. A single sheet
  // runs behind the entire row. The mouths share the same rolled lip.
  const speaker=group(back,0,-22.798,10.15)
  const wall=finish(0xeae8e4,.489,.02)
  wall.onBeforeCompile=shader=>{
    shader.vertexShader='varying float throatDepth;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nthroatDepth=-position.z;')
    shader.fragmentShader='varying float throatDepth;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        outgoingLight*=1.-.749*smoothstep(.07,.83,throatDepth);
        #include <opaque_fragment>`)
  }
  const mesh=finish(0xffffff,.83,.011,{map:canvasMap(816,216,(c,w,h)=>{
    c.fillStyle='#17181d'
    c.fillRect(0,0,w,h)
    for(let y=0;y<h;y+=6)for(let x=y%12?3:0;x<w;x+=6){
      c.fillStyle='#38393a';c.fillRect(x,y,3.6,3.8)
      c.fillStyle='#08090b';c.fillRect(x+1.4,y+.96,3.3,3.6)
    }
  })})
  const cloth=slab(speaker,mesh,0,0,17.44,4.86,.62,-1.083,-.876,.042)
  cloth.name='5300 speaker cloth'
  cloth.userData.samples=[]
  for (let i = 0; i < 8; i++) {
    const x=(i-3.5)*2.063
    const slot=group(speaker,x,0)
    cutOpening(shell,slot,outline(0,0,1.075,4.195,.53),1.072,null)
    form(slot,wall,0,0,1.234,4.362,.617,[
      [-.929,.009],[-.108,.008],[-.008,.018],[.014,.063],
      [.009,.104],[-.059,.169],[-.177,.228],[-.909,.262],
    ],{hole:true,steps:13,exponent:2})
    for(let k=-6;k<=6;k++)cloth.userData.samples.push([x,k*.261])
  }
  // Four moulded feet on the coloured wrap. The narrow darker root
  // tucks into the case while the clipped dome catches a moving glint.
  const rubber=finish(0xffffff,.398,.083,{envMapIntensity:1.361})
  rubber.color=m.accent.color
  rubber.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      outgoingLight=outgoingLight*(.416+.484*facing)+vec3(.113*pow(facing,13.));
      #include <opaque_fragment>`)
  }
  for (const s of [-1, 1]) {
    for (const y of [28.68, -16.629]) {
      form(back,rubber,s*17.95,y,1.613,1.613,.805,[
        [9.948,.092],[10.114,0],[10.194,.043],[10.328,.128],
        [10.439,.277],[10.503,.451],[10.536,.639],
      ],{steps:12,exponent:2}).name='5300 grip foot'
    }
  }
  const recess=group(back,0,-10.73,10.18)
  cutOpening(shell,recess,circle(0,0,1.046),.61,m.darkAccent)
  form(recess,m.darkAccent,0,0,2.187,2.187,1.088,[
    [-.609,.07],[-.077,.006],[.012,.052],[.018,.092],
    [-.048,.173],[-.374,.292],[-.468,.438],[-.498,.62],
  ],{exponent:2,steps:18})
  torus(recess,m.graphite,0,0,-.392,.473,.113)
  disc(recess,m.gap,0,0,-.431,.426,.136)
  // A black rounded square is printed under one glossy window. Recess
  // the optical barrel in the shell, clear of the window's inner face.
  const camera = group(back, -12.164, 36.396, 10.386)
  camera.name='5300 camera seat'
  cutOpening(shell,camera,outline(0,0,9.664,9.648,3.073),1.442,m.graphite)
  plate(camera,m.shadow,outline(0,0,10.046,10.016,3.239),[circle(0,0,3.702)],-1.46,-.148,.068)
  plate(camera,m.bezel,outline(0,0,9.796,9.766,3.138),[circle(0,0,3.165)],-.619,-.047,.048)
  disc(camera,m.graphite,0,0,-.791,3.683,.795)
  const barrel=finish(0x181819,.539,.132,{envMapIntensity:.284})
  plate(camera,barrel,circle(0,0,3.255),[circle(0,0,2.72)],-.411,-.214,.043)
  for(const r of [2.965,2.556,2.286,1.97])torus(camera,m.graphite,0,0,-.322,r,.079)
  disc(camera,m.gap,0,0,-.357,2.725,.086)
  cameraLens(camera,0,0,-.314,1.798,.171,{color:0x182529,pupil:.425,reflection:.742})
  lens(camera,0,0,.148,9.797,9.769,3.13,.195,{reflection:1.361,mirrorGain:1.605})
  // Self-portrait mirror.
  disc(back,m.shadow,-2.084,36.34,10.18,3.67,.12)
  torus(back,m.chrome,-2.084,36.34,10.21,3.42,.25)
  selfieMirror(back,-2.084,36.34,10.823,6.64,6.64,.615,.403)
}

export function addTrack(parent,m,frame,logo) {
  const back = group(parent)
  back.rotation.y = Math.PI
  const label = canvasMap(960, 620, (ctx,w) => {
    ctx.drawImage(logo.image,3,0,w-6,181)
    ctx.strokeStyle='#fff'
    ctx.lineWidth=58
    ctx.stroke(new Path2D('M219 232H36V301H157Q204 301 204 341Q204 384 157 384H8 M245 232H409Q444 232 444 269Q444 306 401 306H297 M398 306Q447 306 447 344Q447 384 401 384H242'))
    for(const x of [512,755]){
      ctx.beginPath()
      ctx.roundRect(x,232,168,152,46)
      ctx.stroke()
    }
    ctx.fillStyle='#fff'
    ctx.textAlign = 'center'
    ctx.font='600 181px Arial, sans-serif'
    ctx.fillText('XpressMusic',w/2,574,955)
  })
  const plate=finish(0xe4e2db,.414,.273,{envMapIntensity:1.04})
  plate.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 plateXY;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nplateXY=position.xy;')
    shader.fragmentShader='varying vec2 plateXY;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=plateXY*8.4;
      float grain=fract(52.982*fract(dot(floor(p),vec2(.0671,.005837))))-.5;
      float detail=1.-smoothstep(.4,2.8,length(fwidth(p)));
      float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      outgoingLight=outgoingLight*(1.+grain*detail*.231)/(1.+.817*max(0.,peak-.609));
      #include <opaque_fragment>`)
  }
  slab(back,m.chrome,0,21.004,29.963,43.621,4.231,-1.91,-1.687,.095)
  slab(back,plate,0,20.967,29.634,43.373,4.14,-1.74,-1.63,.051).name='5300 track plate'
  const mark=print(back,label,0,29.458,-1.618,17.238,11.029)
  mark.name='5300 track label'
  mark.material.dispose()
  mark.material=finish(0xd1c5a7,.452,.193,{map:label,transparent:true,depthWrite:false})
  for (const s of [-1, 1]) {
    const channel=group(back,s*17.356,14.36,-1.781)
    channel.name='5300 track channel'
    cutOpening(frame,channel,outline(0,0,2.197,40.511,.374),.675,m.gap)
    slab(channel,m.gap,0,0,2.248,40.548,.375,-.722,-.481,.063)
    const rail=disc(channel,finish(0xdad8ce,.187,.814,{envMapIntensity:1.51}),0,0,-.219,.435,40.058)
    rail.rotation.x=Math.PI/2
    rail.name='5300 slider rail'
  }
}

export function addSideControls(parent,m,shell,buttons) {
  const right = group(parent, 23.996, 0, 0)
  right.rotation.y = Math.PI / 2
  // In the closed side photograph the raised portions are nearest
  // the slide rail. The two marks stay on the rounded rear shoulder.
  for (const [i,y] of [22.674,9.403].entries()){
    const seat=group(right,2.372,y,.011)
    cutOpening(shell,seat,outline(0,0,2.37,6.151,1.043),.683,m.darkAccent)
    slab(seat,m.darkAccent,0,0,2.425,6.208,1.068,-.718,-.422,.067)
    const id=i?'volume-down':'volume-up'
    seat.userData.action=id
    const cap=group(seat)
    buttons.set(id,{key:cap,depth:.121})
    form(cap,m.accent,0,0,2.153,5.929,.987,[
      [-.215,.073],[.018,0],[.087,.031],[.151,.144],[.242,.213],
      [.384,.258],[.474,.348],[.521,.466],[.552,.651],
    ],{steps:14,exponent:2.41})
    const stamp=group(right,6.279,y)
    stamp.userData.action=id
    gripInk(stamp,shell,canvasMap(224,224,c=>{
      c.fillStyle='#fff'
      c.fillRect(92,13,40,198)
      if(!i)c.fillRect(15,92,194,40)
    }),2.537,2.765)
  }
  // A rolled opening surrounds the dished shutter release. The lower
  // half of this socket follows the falloff of the white rear cover.
  const seat=group(right,5.036,-6.131,-.241)
  seat.rotation.y=-.174
  seat.name='5300 shutter recess'
  seat.userData.action='shutter'
  cutOpening(shell,seat,outline(0,0,5.318,10.101,1.872),1.312,m.darkAccent)
  slab(seat,m.darkAccent,0,0,5.562,10.461,1.92,-1.37,-.733,.167).name='5300 shutter floor'
  form(seat,m.accent,0,0,6.289,11.109,2.303,[
    [-.692,.014],[-.076,0],[.148,.016],[.248,.071],[.297,.203],[.261,.345],
    [.181,.462],[-.076,.533],[-.273,.578],[-.728,.582],
  ],{hole:true,steps:18,exponent:2.42})
  const release=group(seat)
  buttons.set('shutter',{key:release,depth:.117})
  form(release,m.accent,0,0,4.943,9.718,1.688,[
    [-.431,.118],[-.267,.013],[-.051,0],[.113,.134],[.159,.289],[.166,.443],
  ],{steps:16,exponent:2.44}).name='5300 shutter cap'
  const cameraIcon=canvasMap(240,176,c=>{
    c.fillStyle='#fff'
    c.fill(new Path2D('M12 31H78L98 12H153L173 31H228V163H12Z'))
    c.globalCompositeOperation='destination-out'
    c.beginPath();c.arc(120,97,47,0,Math.PI*2);c.fill()
    c.fillRect(104,116,32,61)
  })
  print(release,cameraIcon,.124,0,.178,3.141,2.341,-Math.PI/2,.897)
  // The smoked IR window lies just below the rounded white shoulder.
  // Project the lens into the shell before cutting away that surface.
  const infrared=group(right,3.648,-25.246,0)
  const glass=finish(0x231f25,.206,.167,{envMapIntensity:.735})
  const shield=slab(infrared,glass,0,0,2.983,9.832,1.487,-.391,-.034,.109,
    {steps:17,exponent:2,sideSteps:11})
  shield.name='5300 infrared window'
  const pos=shield.geometry.attributes.position
  const ray=new Raycaster(),pt=new Vector3()
  shell.updateWorldMatrix(true,false)
  infrared.updateWorldMatrix(true,false)
  ray.ray.direction.set(0,0,-1).transformDirection(infrared.matrixWorld)
  // This part is wholly on the straight flank below the rubber band.
  // The loft is linear in each section and changes slope at z = -3.2.
  const skinAt=x=>{
    pt.set(x-infrared.position.x,0,2)
    ray.ray.origin.copy(infrared.localToWorld(pt))
    const hit=ray.intersectObject(shell,false)[0]
    if(!hit)throw Error('Missing shoulder at infrared window')
    return infrared.worldToLocal(hit.point).z
  }
  const start=skinAt(2.05),knee=skinAt(3.2),end=skinAt(5.32)
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i)+infrared.position.x
    const slope=x<3.2?(knee-start)/1.15:(end-knee)/2.12
    pos.setZ(i,pos.getZ(i)+knee+(x-3.2)*slope)
  }
  shield.geometry.computeVertexNormals()
  cutOpening(shell,infrared,outline(0,0,3.134,9.988,1.566),1.035,m.shadow)
  slab(infrared,m.gap,0,0,3.229,10.12,1.607,-1.087,-.887,.063)
}

