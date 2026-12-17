import * as T from 'three'
import { group, mesh, form, slab, finish, disc, torus, canvasMap } from '../parts.js'
import { panel, lens } from '../handset.js'
import { outline, plate, circle, cutOpening } from '../openings.js'
import { usb, miniB, bore } from '../ports.js'
import { box, text, ramp, mode as music } from '../screens.js'
import { metals, PI, collar, mark, screw, ink, action, legend, digits, polished } from './moto-kit.js'
import { cameraLens } from './compact-optics.js'
import { selfieMirror } from './camera-mirror.js'

const finishes=[
  {name:'墨黑',color:'#16191b',trim:'#191d1e'},
  {name:'朱砂红',color:'#a40d21',shell:'#b51327',trim:'#c9c7c1'},
  {name:'珍珠白',color:'#edf1ef',trim:'#1b1d21'},
]
const hingeY=42.46, hingeZ=7.69
const displayY=5.85, navY=-26.82, travel=35.47

// Four persistent touch tabs above the status row, on the native 240 px grid.
function toolbar(c) {
  const ink='#34474a'
  box(c,ramp(c,0,0,0,65,'#566266','#c3cbcc','#728388','#eef3f1','#b5c0c2'),0,0,240,65)
  for(let i=0;i<4;i++){
    const x=6+57*i
    box(c,'#45555b',x,3,55,36,4)
    box(c,ramp(c,0,4,0,38,'#ffffff','#bec8ca','#f0f5f4'),x+1,4,53,33,3)
    c.save()
    c.translate(x+27.5,20)
    c.strokeStyle=ink
    c.lineWidth=1.8
    c.lineJoin='round'
    if(i===0){
      for(let j=0;j<9;j++){
        const a=j%3*7-10,b=Math.floor(j/3)*7-10
        box(c,ink,a,b,6,6,2)
        box(c,'#ccdad9',a+1,b+1,4,3,1)
      }
    }else if(i===1){
      c.stroke(new Path2D('M-11 -7H9V9H-11ZM-13 -4H-9M-13 1H-9M-13 6H-9M-4 6Q0 -2 5 6ZM5 -9H8'))
      box(c,ink,-2,-5,5,5,2.5)
    }else if(i===2){
      c.stroke(new Path2D('M-12 -7H12V8H-12ZM-12 -7L0 2L12 -7M-12 8L-4 0M12 8L4 0'))
    }else{
      c.fillStyle=ramp(c,-9,0,5,0,'#17744a','#55c077','#008049')
      c.fill(new Path2D('M0 -12C-13 -11 -13 10 0 12L2 6L-3 4Q-5 0 -3 -4L2 -6ZM5 -4L11 0L5 4Z'))
    }
    c.restore()
  }
  box(c,'#5d737a',0,40,240,1)
  box(c,'#5d737a',0,64,240,1)
  for(let i=0;i<5;i++)box(c,ink,6+i*4,58-2*i,3,2+i*2)
  text(c,'G',35,59,14,ink,'center',700)
  box(c,ink,46,47,18,12,1)
  box(c,ink,64,50,2,6)
  for(let i=0;i<4;i++)box(c,'#dbe8de',48+4*i,49,2.5,8)
  text(c,'18:15',233,59,17,ink,'right')
}

function standby(c) {
  box(c,ramp(c,10,0,50,320,'#d2d8d5','#fffff8','#fffffb','#d5e0e1'),0,0,240,320)
  // Translucent overlapping leaves, redrawn as translucent paper on ivory.
  c.save()
  c.translate(14,52)
  c.scale(.875,.84)
  const leaf=(path,stops,w)=>{
    c.fillStyle=ramp(c,53,120,192,134,...stops)
    c.strokeStyle='#063c39b9'
    c.lineWidth=w
    c.shadowColor='#03211e61'
    c.shadowBlur=3
    const p=new Path2D(path)
    c.fill(p)
    c.stroke(p)
  }
  leaf('M143 260C125 233 27 197 62 84Q66 69 117 52Q185 45 182 100C186 158 167 241 143 260Z',
    ['#104139','#56cbcbaa','#f4e2a244','#3bb9acb0','#006063'],2.61)
  leaf('M143 261C156 176 59 112 86 62Q106 54 112 47Q137 45 168 67C193 92 167 127 151 170Q139 211 143 261Z',
    ['#fef8d100','#836e477a','#eeddab46','#006e7483','#093f40c2'],1.26)
  leaf('M141 254C119 160 188 120 163 59L128 45C160 94 112 168 141 254Z',
    ['#d4c09e00','#68855325','#81cec9ae','#137d8973'],.897)
  c.restore()
  toolbar(c)
  box(c,'#d2dfdd',0,65,240,22)
  text(c,'中国移动',7,81,15,'#334343','left')
  box(c,'#607674',0,87,240,1)
  box(c,ramp(c,0,281,0,320,'#677779','#f8faf9','#9eafb3'),0,281,240,39)
  for(const x of [43,196])box(c,'#677779',x,282,1,38)
  for(let j=0;j<3;j++)box(c,'#253537',13+2*j,293+j*5,18-4*j,3)
  text(c,'拨号',120,308,19,'#24373b')
  text(c,'×',218,310,28,'#24373b')
}

// The reference is the in-call page, not a dial screen. Use a neutral
// caller label and keep this static illustration out of the dial handler.
function sample(c) {
  const ink='#30424a',line='#728588'
  box(c,ramp(c,0,0,0,320,'#c9dad9','#e1ecec','#e7e8e1'),0,0,240,320)
  toolbar(c)
  box(c,'#d4e5e3',0,65,240,21)
  text(c,'Connected',8,82,15,ink,'left')
  text(c,'08:43',232,82,16,ink,'right')
  box(c,line,0,86,240,1)
  box(c,line,38,145,54,53)
  box(c,'#d6e5e8',39,146,52,51)
  const portrait=c.createRadialGradient(53,155,3,61,173,27)
  portrait.addColorStop(0,'#c5ced2')
  portrait.addColorStop(1,'#82909e')
  box(c,portrait,42,149,46,45,3)
  c.strokeStyle='#e6efef'
  c.lineWidth=2.25
  c.beginPath();c.arc(65,171,16,0,Math.PI*2);c.stroke()
  c.beginPath();c.arc(65,170,9,.31,Math.PI-.31);c.stroke()
  for(const x of [58,70])box(c,'#e6efef',x-2,162,4,5,2)
  c.fillStyle='#7b9398'
  c.fill(new Path2D('M3 139Q2 155 24 156L28 152L19 150L16 153L7 145L10 141L6 137Z'))
  box(c,'#94abbb',98,143,13,15,2)
  box(c,'#457485',99,145,11,7)
  box(c,'#f6ae62',100,152,6,5)
  text(c,'Mobile / Home',117,156,15,ink,'left')
  box(c,line,-3,183,32,95,6)
  box(c,ramp(c,0,184,26,184,'#81949e','#d7e2e3'),-4,185,31,92,5)
  box(c,'#f7f4e6',3,217,21,21,2)
  for(let i=0;i<9;i++)box(c,'#8f673c',5+6*(i%3),219+6*Math.floor(i/3),4,4)
  for(const [i,label] of ['Hold','Mute','Spkr'].entries()){
    const x=41+66*i
    box(c,line,x,245,56,28)
    box(c,ramp(c,0,246,0,272,'#f3f4f0','#c1cdcd'),x+1,246,54,26)
    text(c,label,x+28,265,17,ink)
  }
  box(c,ramp(c,0,281,0,320,'#747f85','#f6f9f8','#b7c5c9','#85969b'),0,281,240,39)
  for(const x of [43,196])box(c,line,x,282,1,38)
  for(let j=0;j<3;j++)box(c,ink,13+2*j,293+j*5,18-4*j,3)
  text(c,'End',120,309,20,ink)
  text(c,'×',218,309,28,ink)
}

// Native 240 by 320 dial pad. The 80 by 44 touch cells include a
// little space outside each 57 by 35 bevel, as on the stylus UI.
const padTop=107, padPitch=44, dialBar=284
function mode(c,data) {
  if(data.song)return music(c,handset,data)
  const dark='#28465a'
  box(c,ramp(c,0,0,0,320,'#99b1c4','#f9fcf8','#a9b7c7'),0,0,240,320)
  toolbar(c)
  const face=y=>ramp(c,0,y,0,y+35,'#fcffff','#e5edef','#becacf')
  box(c,'#637880',5,73,194,32,2)
  box(c,'#f7fcfc',6,74,192,30,2)
  text(c,data.number||'输入号码',13,96,18,dark,'left',600)
  box(c,'#52656b',204,73,31,32,2)
  box(c,face(74),205,74,29,30,2)
  c.fillStyle=dark
  c.fill(new Path2D('M211 89L219 81V86H229V92H219V97Z'))
  for(let i=0;i<12;i++){
    const x=11+i%3*80,y=padTop+5+Math.floor(i/3)*padPitch
    box(c,'#53636b',x,y,57,35,4)
    box(c,'#ffffff',x+1,y+1,55,32,3)
    box(c,face(y),x+2,y+2,53,30,2)
    text(c,digits[i],x+19,y+(i===9?34:26),i===9?34:26,'#1c2930','center',i>8&&i!==10?700:500)
    if(i<9)text(c,['@!','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ'][i],x+39,y+23,8,dark,'center',600)
    else {
      c.save()
      c.translate(x+38,y+21)
      c.strokeStyle=dark
      c.lineWidth=1.35
      c.stroke(new Path2D(i===9?'M-4 -1V1H5V-1':i===10?
        'M-10 -1H-3M-6.5 -4V2M1 -1L5 -5L9 -1H7V3H3V-1Z':
        'M-1 -4H4V1H-1ZM-1 -2H-4V4H1V1'))
      c.restore()
    }
  }
  box(c,'#627883',0,dialBar,240,36)
  for(const x of [2,121])box(c,ramp(c,0,286,0,318,'#728690','#425965','#293f4c'),x,286,117,32,4)
  text(c,'清空',61,309,17)
  text(c,'清除',179,309,17)
}

// Narrow softboxes reflected by the nickel/chrome parts. Keep the dark
// bands between them; on these tiny bevels they read as clearly as the lamps.
function chromeFinish(mat) {
  mat.roughness=.103
  mat.metalness=.985
  mat.color.set(0x92abb2)
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=`
      float strip(float x,float w){
        return 1.-smoothstep(.28*w,w+clamp(.6*fwidth(x),.002,.14),abs(x));
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 r=reflect(-eye,normal);
      float horizon=r.y-.105*r.x;
      float grazing=1.-clamp(dot(eye,normal),0.,1.);
      float light=.36*strip(horizon+.21,.233)+1.56*strip(horizon+.29,.056)
                + .069*strip(horizon-.43,.086)+.22*strip(horizon-.49,.036);
      light*=.09+.91*smoothstep(-.2,.3,r.x+.28);
      light+=.8*strip(r.x-.065*r.y+.69,.083)+.57*strip(r.x-.59+.144*r.y,.111)
           +1.01*strip(r.z+.37,.093)+.18*grazing*grazing
           +.85*strip(horizon+.42,.099)*strip(r.x-.19,.48);
      vec3 metal=outgoingLight*.78+light*vec3(.81,.966,1.);
      outgoingLight=metal/(1.+.51*metal);
      // Keep a bright rolling highlight while retaining the contour
      // of the barrel when a second strip falls across the first.
      float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      float high=max(peak-.564,0.);
      outgoingLight*=1.-(high-high/(1.+1.99*high))/max(.001,peak);
      #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=>'a1200-chrome'
}

function shell(kit,b,map) {
  const {m}=kit
  // The sides start curving in beside the call keys. Keep the shoulders
  // at the hinge tighter, with just a little extra crown across the chin.
  const hull=form(b,m.paint,0,0,51.7,95.7,[13.41,19.2],[
    [-10.48,8.531],[-10.47,7.13],[-10.21,5.1],[-9.58,3.62],[-8.74,2.52],
    [-7.06,1.29],[-5.01,.5],[-2.41,.083],[-.42,0],[1.61,.183],
    [3.1,.567],[4.29,1.03],[5.26,1.61],[5.88,2.38],[6.04,3.05],[6.06,3.81],
  ],{steps:24,bow:1.42,exponent:2.56,curve:(x,y)=>
    Math.max(0,-y/47.85)*(x/25.85)**2*.64+.76*T.MathUtils.smoothstep(-y,38.9,47.85)})
  const edge=slab(b,m.gasket,0,3.19,46.52,79.91,[9.3,12.95],5.18,6.23,.34,{bow:1,steps:18})
  const face=slab(b,m.trim,0,3.19,45.98,79.36,[9.05,12.68],5.69,6.431,.32,{bow:1,steps:18})
  // The clear flap closes into a shallow recess in the black surround.
  // Leave room for the call keys, the two tall stops and the hinge.
  const ledge=form(b,m.paint,0,3.15,46.81,80.07,[9.62,13.41],[
    [5.51,.27],[5.99,.024],[6.62,.034],[7.362,.162],
    [7.71,.337],[7.814,.529],[7.763,.723],[7.592,.902],
    [7.234,1.021],[6.63,1.102],[6.24,1.284],[5.61,1.328],
  ],{hole:true,steps:22,sideSteps:48,bow:.93})
  ledge.name='A1200 lid surround'
  const lp=ledge.geometry.attributes.position
  for(let i=0;i<lp.count;i++){
    const x=Math.abs(lp.getX(i)),y=lp.getY(i)+ledge.position.y
    const hinge=T.MathUtils.smoothstep(y,30.53,37.16)
    const chin=T.MathUtils.smoothstep(-y,33.15,36.17)*(1-T.MathUtils.smoothstep(x,4.5,11))
    const z=lp.getZ(i)
    lp.setZ(i,z-Math.max(hinge,chin)*Math.max(0,z-5.52)*.796)
  }
  ledge.geometry.computeVertexNormals()
  const active=group(b,0,displayY,6.56)
  cutOpening(hull,active,outline(0,0,38.47,50.29,1.06),2.36)
  cutOpening(face,active,outline(0,0,38.47,50.29,1.06),2.36)
  cutOpening(edge,active,outline(0,0,38.47,50.29,1.06),2.36)
  plate(active,m.gasket,outline(0,0,40.18,52.28,1.68),[outline(0,0,38.44,50.29,1)],-.28,.022,.088)
  slab(active,m.deep,0,0,39,51,1.32,-2.38,-1.234,.237)
  plate(active,m.gasket,outline(0,0,38.68,50.387,.93),[outline(0,0,36.995,49.16,.317)],-1.57,-.319,.049)
  panel(active,map,0,0,-1.037,36.628,48.838)
  lens(active,0,0,.04,38.212,50.07,1.09,.359)
  const touch=mesh(active,new T.PlaneGeometry(36.63,48.84),
    new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}),0,0,.24)
  action(touch,(uv,state)=>{
    if(state!==2)return 'slide'
    const y=(1-uv.y)*320
    if(y>=dialBar)return uv.x<.5?'exit':'clear'
    if(y<padTop)return y>=73&&uv.x>=.85?'clear':''
    const d=digits[Math.floor((y-padTop)/padPitch)*3+Math.min(2,Math.floor(uv.x*3))]
    return d?'dial-'+d:''
  })
  const keyMetal=polished(finish(0xb6c0c7,.24,.803),.217,.045,.53,.014)
  for(const s of [-1,1]) {
    const id=s<0?'clear':'exit'
    const pad=action(group(b,s*12.68,navY),id)
    // The plated shell and its moving insert rest above one fixed
    // rubber seat. Keep the original crest and full key travel.
    slab(b,m.gasket,s*12.68,navY,11.574,6.334,3.04,6.032,6.445,.089,{steps:5})
    slab(pad,m.chrome,0,0,11.38,6.14,3.04,6.625,7.043,.186,{steps:6})
    kit.buttons.set(id,{key:pad,depth:.141})
    slab(pad,m.gasket,0,0,10.43,5.23,2.6,6.98,7.135,.066)
    slab(pad,m.gun,0,0,9.47,4.54,2.23,7.08,7.26,.073)
    form(pad,keyMetal,0,0,8.89,4.016,1.979,[
      [7.09,.19],[7.22,.015],[7.3,.067],[7.46,.28],[7.57,.60],[7.665,.91],[7.728,1.28],[7.776,1.67],
    ],{steps:18})
    // Leave the upper arc of the call symbol clear of the window lip.
    ink(kit,b,s*12.68,navY+4.891,6.443,3.42,3.42,c=>{
      c.rotate(s<0?-PI/2:0)
      c.lineWidth=.42
      c.stroke(new Path2D('M-1.18 .08C-1.18 -1.56 1.18 -1.56 1.18 .08M-.91 .32C-.73 1.31 .73 1.31 .91 .32'))
      c.beginPath()
      c.arc(0,0,.37,0,PI*2)
      c.fill()
    },s<0?'#00975d':'#ce2731',s<0?'#46ff9a':'#ff5545')
    // The turned-up ends of the lid clear the joystick. Two small
    // rubber stops under the call keys carry the closed cover.
    form(b,m.gasket,s*14.35,navY-5.09,2.22,2.22,1.11,[
      [6.26,.057],[6.48,0],[6.618,.114],[7.753,.196],[7.96,.337],[8.014,.469]
    ],{steps:12,exponent:2})
  }
  // The rubber well has a shallow concave shoulder. Only the centre
  // rises into a short dust seal around the metal joystick.
  const boot=[[6.4,6.01],[5.97,6.43],[5.51,6.56],[5.14,6.588],[4.65,6.527],[3.98,6.467],[3.522,6.474],[3.214,6.521],[2.978,6.624],[2.43,6.38]]
  const rubber=new T.LatheGeometry(boot.map(([r,z])=>new T.Vector2(r,z)),80)
  mesh(b,rubber.rotateX(PI/2),finish(0x121417,.618,.037),0,navY,0)
  disc(b,m.deep,-5.77,navY+3.99,6.45,.51,.08)
  disc(b,m.gasket,0,navY,6.535,2.71,.29)
  torus(b,m.gasket,0,navY,6.676,2.373,.298)
  const stick=action(group(b,0,navY),'play')
  // Terminate the stem above the dark floor inside the boot, including
  // its 0.15 mm key stroke. Keep the pole below the closed cover.
  disc(stick,m.gun,0,0,7.074,1.962,.382)
  form(stick,keyMetal,0,0,3.61,3.61,1.805,[
    [7.195,.143],[7.268,.018],[7.413,0],[7.566,.079],
    [7.735,.259],[7.838,.486],[7.89,.765],[7.908,1.135],
  ],{steps:18,exponent:2})
  kit.buttons.set('play',{key:stick,depth:.15})
  const micY=-38.49
  slab(b,m.silver,0,micY,1.944,3.516,.938,5.297,6.283,.329)
  slab(b,m.deep,0,micY,1.197,2.61,.594,6.157,6.313,.062)
  return hull
}

function flip(base,m) {
  const p=action(group(base,0,hingeY,hingeZ),'slide')
  const rotor=group(p)
  rotor.name='A1200 hinge barrel'
  rotor.rotation.y=PI/2
  // The cylindrical hinge reflects mostly the dark housing around it.
  const sleeve=finish(0x667980,.103,.948)
  chromeFinish(sleeve)
  // The stationary hinge cheeks start at |x|=15.85. Keep the ends
  // of the moving bearing below this limit throughout the sweep.
  collar(rotor,sleeve,0,0,-15.615,3.62,1.476,31.23,.049)
  for(const s of [-1,1]){
    collar(rotor,m.dark,0,0,s*15.68-.1205,3.56,1.476,.241,.042)
    const n=group(base,s*18.041,hingeY,hingeZ)
    n.rotation.y=s*PI/2
    // A short journal spans the running clearance. The cheeks
    // support the pin without bearing on the clear cover.
    disc(n,m.gun,0,0,-2.287,1.398,.782).name='A1200 journal '+s
    disc(n,m.paint,0,0,0,3.684,4.08)
    disc(n,m.gun,0,0,2.13,2.58,.467)
    slab(base,m.paint,s*17.91,40.21,4.12,9.61,2.08,2.77,7.856,1.27).name='A1200 hinge cheek '+s
  }
  // The smoked safety flap has polished surfaces on both faces. A thin
  // conductive trace joins the floating receiver to the hinge on each side.
  const surface=group(p,0,40.77,-1.055)
  // The exposed flap sees the bright backdrop. Folded down, the display
  // sits immediately behind the tinted polycarbonate instead.
  const tint=new T.ShaderMaterial({
    uniforms:{open:{value:1}},transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 plane;
      varying vec3 incident;
      varying mat3 basis;
      void main(){
        vec4 point=modelViewMatrix*vec4(position,1.);
        plane=uv*2.-1.;
        incident=point.xyz;
        basis=mat3(normalMatrix[0],normalMatrix[1],normalMatrix*normal);
        gl_Position=projectionMatrix*point;
      }`,
    fragmentShader:`
      varying vec2 plane;
      varying vec3 incident;
      varying mat3 basis;
      uniform float open;
      void main(){
        vec2 t=plane;
        vec3 eye=-normalize(incident);
        // Evaluate the curved shoulder per fragment so a long reflection
        // can cross the face without a kink at the tessellation boundary.
        vec2 slope=t*(vec2(.108,.042)+.082*pow(abs(t),vec2(6.)));
        vec3 n=normalize(basis*vec3(slope,1.));
        vec3 ray=reflect(-eye,n);
        float grazing=1.-clamp(dot(n,eye),0.,1.);
        float edge=smoothstep(.872,.998,max(abs(t.x),abs(t.y)));
        // Softbox, its dark flag, and their return in the second surface.
        float d=ray.x+.114*ray.y+.023*t.y;
        float bank=fract((d-.188)/1.064+.5)-.5;
        float shadow=smoothstep(-.012,.018,bank)*(1.-smoothstep(.265,.5,bank));
        float roll=exp(-20.*abs(bank+.018))+.19*exp(-6.*abs(bank+.073));
        float rim=exp(-113.*abs(bank+.008))+.34*exp(-71.*abs(bank+.024));
        float sky=smoothstep(.46,.934,t.y)*(1.-shadow);
        // The phone in the open photograph casts the earpiece's
        // shadow towards the left on the other face of the clear flap.
        float receiver=length((t-vec2(-.194,.402))*vec2(22.83,40.12));
        float shade=1.-smoothstep(5.7,10.45,receiver);
        // A longer path through the smoked resin absorbs more light
        // off-axis. Keep the face behind it legible when folded.
        float thickness=1./sqrt(max(.01,1.-(1.-(1.-grazing)*(1.-grazing))/2.465))-1.;
        // Attenuate the light transmitted through the resin. Adding the
        // extra path length directly to opacity used to turn the whole
        // centre into an opaque black plate when viewed from the side.
        float oblique=smoothstep(.048,.28,grazing);
        float base=mix(.153,.612,open)+open*(.218*shadow*(1.-.78*oblique)-.099*sky+.185*shade);
        float density=1.-pow(max(.04,1.-base),1.+open*thickness);
        density+=.19*edge+.16*grazing*grazing;
        float glint=exp(-abs(t.y-.927)*52.)*(1.-shadow);
        float reflection=(roll*.039+rim*.081+sky*.073+glint*.286)*(1.-.87*shade)
          +.143*pow(grazing,4.);
        // A soft reflection from the upper card rolls toward the hinge.
        // The second, narrow reflection stays on the polished outer face.
        float card=1.-smoothstep(.04,.34,abs(ray.y-.18*ray.x-.816));
        float edgeRoll=1.-smoothstep(.008,.092,abs(ray.x+.42*ray.z-.455));
        reflection+=open*oblique*card*(.105+.165*edgeRoll)*(1.-.82*shade);
        vec3 smoke=vec3(.003,.008,.007)+vec3(.995,1.,.916)*reflection*mix(.28,1.,open)*(1.-.68*grazing);
        gl_FragColor=vec4(smoke,min(density,.945));
        #include <colorspace_fragment>
      }`,
  })
  p.userData.tint=tint.uniforms.open
  // Terminate the full-width clear flap outside the fixed bearing's
  // swept circle. The narrower metal bridge alone enters the fork.
  function clearPivot(mesh,sign=1){
    const a=mesh.geometry.attributes.position
    for(let i=0;i<a.count;i++){
      const y=a.getY(i)*sign
      a.setY(i,sign*(y+3.225*(1-T.MathUtils.smoothstep(y,-37.9,-24.1))))
    }
    mesh.geometry.computeVertexNormals()
  }
  const shell=slab(surface,tint,0,0,45.67,80.24,[13.15,7.439],-.587,.587,.451,{steps:18,bow:.606})
  clearPivot(shell)
  shell.renderOrder=4
  // The rolled rim is thicker than the clear centre. Its bevel catches
  // light through the wall as well as on the exposed polished shoulder.
  const edge=finish(0x101818,.129,.032,{transparent:true,opacity:.84,depthWrite:false})
  edge.onBeforeCompile=shader=>{
    shader.uniforms.exposed=tint.uniforms.open
    shader.vertexShader='varying vec3 rimAxis;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nrimAxis=normalMatrix[2];')
    shader.fragmentShader='varying vec3 rimAxis; uniform float exposed;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 ray=reflect(-eye,normal);
      vec3 inside=refract(-eye,normal,1./1.57);
      float angle=abs(dot(inside,normalize(rimAxis)));
      float glow=.59*smoothstep(.116,.62,ray.y)+.72*smoothstep(.03,.77,ray.x);
      float band=1.-smoothstep(.021,.089+min(.09,fwidth(angle)),abs(angle-.948));
      float flash=1.-smoothstep(.027,.151,abs(ray.z-.48));
      float rimPath=1.-abs(dot(eye,normalize(rimAxis)));
      outgoingLight*=1.-.385*rimPath;
      outgoingLight+=vec3(.72,.91,.98)*(.025+glow)*(band*.864+.981*flash)*mix(.38,1.,exposed);
      #include <opaque_fragment>`)
  }
  edge.customProgramCacheKey=()=>'a1200-rim'
  const lip=form(surface,edge,0,0,45.78,80.31,[13.21,7.54],[
    [-.71,.58],[-.704,.36],[-.595,.11],[-.303,.01],[.303,.01],[.595,.11],
    [.704,.36],[.71,.58],[.664,.94],[.53,1.33],[-.53,1.33],[-.664,.94],
  ],{hole:true,steps:24,bow:.594})
  clearPivot(lip)
  // The inside edge turns towards the chin below the two stops.
  // Keep the clear centre and the joystick clearance unchanged.
  const rim=lip.geometry.attributes.position
  for(let i=0;i<rim.count;i++){
    const end=T.MathUtils.smoothstep(rim.getY(i),35.924,39.825)
    const turn=T.MathUtils.smoothstep(rim.getZ(i),-.24,.704)
    rim.setZ(i,rim.getZ(i)+.385*end*turn)
  }
  lip.geometry.computeVertexNormals()
  lip.renderOrder=5
  for(const s of [-1,1]) {
    const g=group(surface)
    if(s<0)g.rotation.x=PI
    const clear=lens(g,0,0,.622,45.641,80.19,s>0?[13.13,7.42]:[7.42,13.13],.389,{bow:.574,steps:18,exponent:2.18})
    clearPivot(clear,s)
    // A closed display lens has an opaque mask behind it. Here two
    // lenses face in opposite directions across a clear core. Drop both
    // interior caps so a rear cap does not reflect like an entire bevel.
    const geo=clear.geometry
    const p=geo.attributes.position, index=geo.index.array, kept=[]
    for(let j=0;j<index.length;j+=3) {
      const a=index[j], b=index[j+1], c=index[j+2]
      if(Math.max(p.getZ(a),p.getZ(b),p.getZ(c))>-.388) kept.push(a,b,c)
    }
    geo.setIndex(kept)
    clear.material.uniforms.reflectionGain.value=.522
    clear.renderOrder=6
    // Each face sees its own stamped speaker grille.
    const receiver=group(g,0,16.8*s,.628)
    disc(receiver,m.gasket,0,0,-.174,7.77,1.03)
    torus(receiver,polished(finish(0x242829,.168,.74),.121,.048,.46),0,0,.298,6.96,.58)
    const dome=mesh(receiver,new T.SphereGeometry(6.73,64,32),m.chrome,0,0,.275)
    dome.scale.z=.137
    for(const dir of [-1,1]){
      const slot=group(receiver,dir*4.64,0,1.18)
      cutOpening(dome,slot,outline(0,0,1.756,5.456,.873),.742)
      slot.children[0].material=finish(0x22262b,.401,.323,{side:T.DoubleSide})
      slab(slot,m.gasket,0,0,1.879,5.517,.936,-.764,-.634,.047).name='A1200 receiver well'
      // Form the rim over the pressed dome. A planar rim stands proud
      // at the outer side of each narrow aperture.
      const lip=form(slot,m.gun,0,0,2.075,5.78,1.034,[
        [-.065,.067],[-.033,.009],[-.016,0],[.012,.009],
        [.028,.031],[.028,.166],[.011,.194],[-.047,.203],
      ],{hole:true,steps:16,sideSteps:16,exponent:2})
      lip.name='A1200 receiver lip'
      const verts=lip.geometry.attributes.position
      for(let j=0;j<verts.count;j++){
        const x=verts.getX(j)+slot.position.x,y=verts.getY(j)
        const crown=dome.position.z+dome.scale.z*Math.sqrt(6.73**2-x*x-y*y)
        verts.setZ(j,verts.getZ(j)+crown-slot.position.z)
      }
      lip.geometry.computeVertexNormals()
    }
    // Recess the disc into a flat seat. A flat badge over the spherical
    // grille otherwise cuts into the crown and clears it at the rim.
    const pocket=group(receiver,0,0,1.23)
    const contour=new T.Path()
    contour.moveTo(3.136,0)
    for(let i=1;i<=48;i++)contour.lineTo(3.136*Math.cos(i*PI/24),3.136*Math.sin(i*PI/24))
    cutOpening(dome,pocket,contour,.208,m.gun)
    disc(pocket,m.gun,0,0,-.186,3.136,.044).name='A1200 receiver badge seat'
    // The batwing is faintly visible on the inner face.
    const markInk=s<0?m.gasket:finish(0x949b9c,.396,.413)
    mark(receiver,{...m,chrome:m.silver,gasket:markInk},0,0,1.116,3.07,true)
      .name='A1200 receiver badge'
    const bridge=group(g,0,-35.87*s,.1)
    if(s<0) {
      // The wordmark is stamped into a silver recess in the outer
      // hinge cap. The lettering and satin seat share one surface.
      const plaque=slab(bridge,m.chrome,0,0,30.56,10.42,[1.05,4.1],-.851,1.312,.957)
      const pocket=group(bridge,0,-.094,1.312)
      cutOpening(plaque,pocket,outline(0,0,22.981,4.139,2.063),.434,m.gun)
      const impression=canvasMap(1032,186,c=>{
        c.fillStyle='white'
        c.fillRect(0,0,1032,186)
        c.textAlign='center'
        c.font='italic 900 101px Arial, sans-serif'
        c.translate(516,130)
        c.scale(803/c.measureText('MOTOROLA').width,1)
        c.filter='blur(1.65px)'
        c.fillStyle='#c2c2c2'
        c.fillText('MOTOROLA',0,0)
      })
      const satin=finish(0xd0d5d6,.292,.631,{map:impression,bumpMap:impression,bumpScale:.135})
      slab(pocket,m.gun,0,0,23.03,4.177,2.084,-.476,-.269,.069)
      slab(pocket,satin,0,0,22.782,3.931,1.958,-.299,-.082,.088)
        .name='A1200 nickel nameplate'
    }else {
      // A shallow crown across the roll of the hinge plate breaks the
      // reflection into a dark centre band and a much brighter upper lip.
      const saddle=form(bridge,m.chrome,0,.35,30.56,11.12,[4.12,1.11],[
        [-.84,.44],[-.21,.035],[.68,.01],[1.08,.136],[1.32,.45],
        [1.49,.83],[1.65,1.39],[1.78,2.31],[1.842,3.09],[1.866,4.23],
      ],{steps:14})
      const edgeNormal=saddle.geometry.attributes.normal
      const surface=saddle.geometry.attributes.position
      for(let j=0;j<surface.count;j++){
        if(surface.getZ(j)<1.1)continue
        edgeNormal.setY(j,edgeNormal.getY(j)+.061*surface.getY(j)*edgeNormal.getZ(j))
      }
      saddle.geometry.normalizeNormals()
      for(const side of [-1,1])screw(bridge,m,10.97*side,2.177,1.78,.94)
    }
  }
  const trace=finish(0x48493a,.374,.49,{transparent:true,opacity:.49,depthWrite:false})
  for(const s of [-1,1]) {
    // From the hinge each conductor follows the side edge, crosses
    // the free end of the flap and returns to the receiver at centre.
    const points=[[12,-36],[17.7,-35],[19.28,-29],[19.28,-13],[19.28,10],[19.28,26],[18.3,32],[14.4,35.4],[8.3,35.9],[1.93,35.9],[1.44,35.4],[1.44,24.25]]
    const route=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(s*x,y,0)))
    const line=mesh(surface,new T.TubeGeometry(route,225,.093,6,false),trace,0,0,0)
    line.renderOrder=5
  }
  return p
}

function sides(b,m,hull) {
  // Keep the silver side plates bright when seen head on. Their flat
  // surfaces reflect the dark lower half of the room as they turn down.
  function trimMaterial(source){
    const mat=source.clone()
    const prepare=source.onBeforeCompile
    mat.onBeforeCompile=(shader,renderer)=>{
      prepare.call(mat,shader,renderer)
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 trimRay=reflect(-normalize(vViewPosition),normal);
        float shade=smoothstep(.28,.726,-trimRay.y)*(1.-smoothstep(.08,.666,trimRay.z));
        outgoingLight*=1.-.909*shade;
        #include <opaque_fragment>`)
    }
    mat.customProgramCacheKey=()=>source.customProgramCacheKey()+'-a1200-side-trim'
    return mat
  }
  const stripMetal=trimMaterial(m.chrome),padMetal=trimMaterial(m.silver)
  for(const s of [-1,1]) {
    const strip=group(b,s*25.51,0,-1.249)
    strip.rotation.y=s*PI/2
    // Stop the end caps before the shell turns in. Keep both ports fixed.
    const returnWall=slab(strip,m.gasket,0,1.5,7.37,65.57,3.656,-1.164,.293,.088)
    cutOpening(hull,strip,outline(0,1.5,7.33,65.51,3.641),1.128)
    const metal=slab(strip,stripMetal,0,1.5,6.784,64.93,3.33,-.537,.403,.361)
    // The middle smart key is shorter than the volume keys. The
    // horizontal minus sign runs across the phone's thickness.
    const buttons=s<0 ? [[25.61,9.1,'prev'],[15.95,6.157,'play'],[6.297,9.1,'next']] : [[23.116,10.24,''],[8.244,10.243,'jack']]
    const engraving=finish(0x45454a,.437,.218)
    for(const [y,h,id] of buttons) {
      slab(strip,m.gun,0,y,4.415,h+.71,2.154,.207,.727,.236)
      const pad=slab(strip,padMetal,0,y,3.758,h,1.817,.622,1.012,.184)
      pad.name='A1200 side '+id
      if(id)action(pad,id)
      if(s<0){
        if(id==='play')torus(pad,engraving,0,0,1.003,.74,.074)
        else{
          slab(pad,engraving,0,0,1.534,.172,.08,.99,1.032,.018)
          if(id==='prev')slab(pad,engraving,0,0,.172,1.534,.08,.99,1.035,.018)
        }
      }
    }
    if(s<0)legend(strip,'MOTOROLA',0,-8.781,.416,16.414,1.764,'#676c74',-PI/2,'500')
    const port=action(group(strip,0,-21.6,.577),s<0?'adapter':'top')
    port.rotation.z=PI/2
    const hole=s<0 ? circle(0,0,2.277) : outline(0,0,9.361,4.496,.666)
    for(const part of [returnWall,metal])cutOpening(part,port,hole,5.14)
    if(s<0) {
      collar(port,m.gun,0,0,-1.35,2.57,1.679,1.412)
      collar(port,m.chrome,0,0,-1.46,1.769,1.286,1.602)
      bore(port,1.258,5.06,true)
    } else {
      const insert=group(port,1.1,.2,0)
      plate(insert,m.gun,outline(-1.1,-.2,9.68,4.749,.765),[miniB(-.206)],-4.776,.036,.047)
      usb(insert,{graphite:m.gun})
    }
  }
}

function rear(b,m,hull) {
  const p=group(b)
  p.rotation.y=PI
  const seat=slab(p,m.gasket,0,-8.62,41.12,70.39,[8.23,14.5],8.06,10.39,.93,{bow:1.32,steps:18})
  const door=slab(p,m.paint,0,-9.63,40.376,68.151,[8.136,14.13],9.32,10.738,.569,{bow:1.32,steps:18})
  // The five equal slots line up with the screened openings visible
  // when the cover is removed. Cut the whole stack down to the cloth.
  const grille=group(p,0,-38.306,10.738)
  grille.name='A1200 rear speaker'
  const cloth=new T.MeshBasicMaterial({color:0x050609})
  const returnWall=finish(0x202127,.484,.176,{side:T.DoubleSide})
  for(let j=-2;j<=2;j++){
    const x=j*2.806
    const slot=outline(x,0,1.786,6.357,.886)
    for(const part of [hull,seat])cutOpening(part,grille,slot,1.137,null)
    cutOpening(door,grille,slot,1.137,returnWall)
    plate(grille,m.paint,outline(x,0,1.948,6.516,.971),[outline(x,0,1.748,6.305,.867)],-.147,.021,.034)
    slab(grille,cloth,x,0,1.876,6.421,.931,-1.174,-.914,.086).name='A1200 speaker cloth'
  }
  // The stamped badge has a broader reflection than the polished
  // hinge. Keep the wing visible when it faces a dark studio flag.
  mark(p,{...m,chrome:m.silver},0,-7.4,10.749,4.019)
  const island=action(group(p,0,32.96,0),'jack')
  const trim=slab(island,m.silver,0,0,33.694,22.808,[6.238,5.004],7.23,10.697,.986,{bow:.9})
  const barrel=group(island,0,2.199,10.697)
  disc(barrel,m.gasket,0,0,.039,6.681,.152)
  collar(barrel,m.chrome,0,0,.097,6.681,5.878,.494)
  collar(barrel,m.gun,0,0,.101,5.885,4.846,.337)
  disc(barrel,m.deep,0,0,.132,4.868,.046)
  torus(barrel,m.gun,0,0,.155,4.027,.046)
  cameraLens(barrel,0,0,.155,3.35,.238,{color:0x101b32,pupil:.46,reflection:.87})
  lens(barrel,0,0,.62,11.72,11.72,5.86,.182,{reflection:1.54})
  // The mirror fits between the barrel and the door. Only its dark
  // gasket reaches the silver faceplate.
  disc(island,m.gun,0,-6.421,10.657,1.795,.242)
  selfieMirror(island,0,-6.421,10.963,3.298,3.298,.185,.087)
  const rebate=group(island,-17.281,3.081,10.996)
  cutOpening(trim,rebate,outline(0,0,5.19,10.093,2.434),4.021)
  rebate.children[0].material=m.gasket
  slab(rebate,m.gasket,0,0,5.187,10.088,2.43,-3.986,-.477,.104)
  const wheel=group(island,-17.281,3.081,.521)
  slab(wheel,m.dark,0,0,4.61,9.374,2.18,7.34,10.327,.62)
  for(let j=-2;j<=2;j++)slab(wheel,m.gun,0,j*1.36,3.328,.384,.164,10.194,10.73,.131)
  legend(island,'2.0 MEGA',10.393,1.886,10.709,8.61,1.53,'#494955',PI/2)
}

function stylus(b,m) {
  const p=group(b)
  mesh(p,new T.CylinderGeometry(1.267,1.011,64.22,32),m.silver,0,0,0)
  mesh(p,new T.CylinderGeometry(1.034,.194,7.657,32),m.dark,0,-35.878,0)
  mesh(p,new T.CylinderGeometry(1.679,1.304,7.426,32),m.dark,0,35.584,0)
  slab(p,m.gun,0,39.26,3.85,3.031,1.4,-1.55,1.54,.591)
  for(let j=0;j<3;j++)torus(p,m.gun,0,34.939+1.16*j,0,1.61,.106).rotation.x=PI/2
  return p
}

function createPhone(map) {
  const kit=metals(), {root,m}=kit
  m.paint.metalness=.145
  m.paint.roughness=.428
  m.trim.roughness=.44
  chromeFinish(m.chrome)
  m.silver.roughness=.23
  m.silver.metalness=.734
  polished(m.silver,.355,.051,.61,.043)
  polished(m.gun,.103,.017,.57,.041)
  const b=group(root)
  const hull=shell(kit,b,map)
  const lid=flip(b,m)
  sides(b,m,hull)
  rear(b,m,hull)
  const pen=stylus(b,m)
  function slide(value) {
    const t=Math.min(1,value), u=Math.max(0,value-1)
    lid.userData.tint.value=t
    lid.rotation.x=PI-(PI-.349)*t
    b.position.set(-5*u,-travel*t,-5.44*t-22*Math.sin(PI*t))
    pen.position.set(21.3+12*u,2.19+22*u,-4.35+9.6*u)
    pen.rotation.z=-.148*u
  }
  function input(id){return id.startsWith('dial-')?'key:'+id.slice(5):id}
  slide(0)
  return {...kit,slide,input}
}

export const handset={
  id:'a1200',brand:'Motorola',model:'A1200',series:'MING 明',pixels:[240,320],accent:'#a10f28',finishes,
  home:{pitch:-.146,yaw:.369,roll:-.15,zoom:.737},
  controlIcon:'flip',detailIcons:['camera','headphones'],keyLabel:'触控特写',
  hint:'点透明盖展开，再点屏幕调出触控数字盘。还可以按空格切换三个姿态。',
  states:[
    {value:0,label:'合上翻盖',keypad:false,zoom:1.763},
    {value:1,label:'打开翻盖'},
    {value:2,label:'触控拨号',display:'dial'},
  ],
  views:{
    lcd:{open:1,y:displayY-travel,z:.32,width:53,height:73.6},
    keypad:{open:2,x:-5,y:displayY-travel,z:1,width:63,height:72,label:'触控拨号'},
    navigation:{open:1,y:navY-travel,z:1.61,width:54.27,height:46,label:'摇杆'},
    top:{open:0,label:'Mini-USB',x:26.1,y:-21.6,z:-1.24,yaw:-PI/2,roll:-PI/2,width:42,height:29},
    jack:{open:0,label:'微距镜头',y:32.96,z:-10.82,yaw:PI,width:49,height:38},
    adapter:{open:0,label:'耳机孔',x:-26.1,y:-21.6,z:-1.24,yaw:PI/2,roll:PI/2,width:37,height:29},
  },createPhone,standby,sample,mode,
}
