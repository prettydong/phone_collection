import * as T from 'three'
import { canvasMap, disc, finish, form, group, nokiaMark, print, slab, torus } from '../parts.js'
import { plate, outline, cutOpening, circle } from '../openings.js'
import { panel,lens } from '../handset.js'
import { bore } from '../ports.js'
import { keyboard } from './ngage-keys.js'
import { shellVent } from './shell-vents.js'
import { box, ramp, text, dialClock } from '../screens.js'

const finishes=[
  {name:'钛灰橙',color:'#68675d',inset:'#e4e1d7',rim:'#252523'},
  {name:'银灰色',color:'#c3c6cd',inset:'#272933',rim:'#3f4149'},
  {name:'活力橙',color:'#ff7017',inset:'#eaebeb',rim:'#b63e0b'},
]

function word(c,x,y,s,ink='#ebe9e2') {
  c.save()
  c.translate(x,y); c.scale(s,s)
  c.fillStyle='#ff482f'
  c.fill(new Path2D('M0 0H5L23 11V0H28V18H23L5 7V18H0Z M32 6H38V12H32Z'))
  c.fillStyle=ink
  c.fill(new Path2D('M66 0V4H45V14H61V11H51V7H66V18H40V0Z M70 18V0H96V18H91V11H75V18ZM75 4V7H91V4ZM126 0V4H105V14H121V11H111V7H126V18H100V0Z M130 0H156V4H135V7H152V11H135V14H156V18H130Z'),'evenodd')
  c.restore()
}

function standby(c) {
  box(c,'#d0d3d7',0,0,240,320)
  box(c,ramp(c,0,74,196,260,'#140d15','#542837','#14121e','#75321e'),0,63,240,227)
  for(let i=0;i<560;i++){
    const x=i%28,y=Math.floor(i/28)
    const t=.24*Math.pow((Math.sin(x*.28+y*.736)+1)*.5,3)
    box(c,'rgba(229,52,23,'+t+')',x*9,63+y*11,7,9)
  }
  text(c,'13.10.2004',149,44,19,'#2e3641')
  dialClock(c,44,31,26,'#323846')
  for (let i=0;i<6;i++) {
    box(c,'#222b33',4,43-i*6,4+i,5)
    box(c,'#922319',233-i,43-i*6,4+i,5)
  }
  c.strokeStyle='#27303c';c.lineWidth=1.65
  c.stroke(new Path2D('M8 61V51H4L8 56L12 51H8 M230 60V52H236V60Z M232 50H234'))
  word(c,14,165,.974)
  text(c,'QD',195,183,23,'#fa8047')
  text(c,'Contacts',3,313,21,'#171c23','left')
  text(c,'Music',236,313,21,'#171c23','right')
}

function display(root,map,m) {
  // The oval fascia is the only mask. The TFT and its gasket sit inside
  // the cutout. Even the crest of the window stays below the printed face.
  const unit=group(root,0,0,9.8)
  unit.userData.action='slide'
  const w=36.1, h=w*208/176
  slab(unit,m.dark,0,0,37.53,44.05,.29,-.805,-.708,.036)
  plate(unit,m.dark,outline(0,0,37.5,44.04,.41),[outline(0,0,w+.148,h+.137,.173)],-.727,-.549,.035)
  panel(unit,map,0,0,-.672,w,h,{bits:4,idleGradient:.19})
  print(unit,nokiaMark('#f4f3ee'),0,23.72,.015,12.71,2.23).renderOrder=1
  print(unit,canvasMap(500,68,c=>word(c,1,3,3.19)),0,-23.67,.015,20.46,2.68).renderOrder=1
  lens(unit,0,0,-.187,36.91,43.49,.253,.346,{reflection:1.24})
}

function earpiece(root,m,cover) {
  // The three bores follow the shoulder of the case beyond the number keys.
  // Cut each one through the bevel and recess the grille behind the lip.
  const speaker=group(root,50.29,13.86,9.1)
  speaker.rotation.z=.514
  // The openings sit in one shallow impression on the curved face.
  // Shade its return in the local normal of the shoulder. Keep the
  // actual three openings, their walls and the backing independent.
  cover.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 gripSurface;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\ngripSurface=position;')
    shader.fragmentShader='varying vec3 gripSurface;\n'+shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec2 facePoint=gripSurface.xy-vec2(50.29,13.86);
        vec2 slot=mat2(.87078,-.49166,.49166,.87078)*facePoint;
        slot.x-=.23*max(0.,1.-slot.y*slot.y/16.322);
        float edge=length(vec2(slot.x,max(0.,abs(slot.y)-4.67)));
        float reveal=(1.-smoothstep(.74,1.246,edge))*smoothstep(6.,7.1,gripSurface.z);
        vec3 tx=dFdx(-vViewPosition),ty=dFdy(-vViewPosition);
        vec3 u=cross(ty,normal),v=cross(normal,tx);
        float determinantSurface=dot(tx,u);
        vec3 gradient=u*dFdx(reveal)+v*dFdy(reveal);
        normal=normalize(normal+.131*gradient*sign(determinantSurface)/max(1.e-8,abs(determinantSurface)));
        float scaleGrain=1.-smoothstep(.65,3.5,length(fwidth(gripSurface*6.1)));
        vec3 seed=fract(floor(gripSurface*6.1)*vec3(.1031,.11369,.13787));
        seed+=dot(seed,seed.yzx+19.19);
        float flake=fract((seed.x+seed.y)*seed.z)-.5;
        diffuseColor.rgb*=(1.-.262*reveal)*(1.+.245*scaleGrain*flake);
      `)
  }
  const liner=finish(0x34343a,.66,.09,{side:T.DoubleSide})
  for(const y of [-4.04,0,4.04]) {
    const x=y===0?.23:0
    cutOpening(cover,speaker,outline(x,y,.94,y===0?.94:2.13,.463),2.42,liner)
    slab(speaker,m.dark,x,y,1.17,y===0?1.17:2.35,.58,-2.46,-1.27,.04).name='QD receiver bore'
  }
}

function rear(root,m,housing) {
  const back=group(root,0,0,-10.21)
  back.rotation.y=Math.PI
  back.userData.action='adapter'
  // The same recessed oval runs across the detachable centre cover
  // and both stationary shoulders. All three use rear coordinates.
  const rearFinish=()=>{
    const paint=finish(0xffffff,.462,.116,{envMapIntensity:1.09})
    paint.color=m.accent.color
    paint.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec2 caseXY;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\ncaseXY=position.xy;')
      shader.fragmentShader='varying vec2 caseXY;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
          vec2 p=abs(caseXY)/vec2(40.285,22.153);
          float u=pow(pow(p.x,2.41)+pow(p.y,2.41),1./2.41);
          float dist=(u-1.)*mix(22.15,40.28,smoothstep(.58,.99,p.x));
          float blur=max(.028,.55*fwidth(dist));
          float bevel=1.-smoothstep(.24,.476+blur,abs(dist));
          vec3 ray=reflect(-normalize(vViewPosition),normal);
          float gradient=clamp(.48+.44*ray.x-.016*caseXY.y,.0,1.);
          vec2 cell=floor(caseXY*8.21);
          float dust=fract(52.982*fract(dot(cell,vec2(.0671,.005837))))-.5;
          float faint=1.-smoothstep(.718,3.36,length(fwidth(caseXY*8.21)));
          outgoingLight=(outgoingLight+diffuseColor.rgb*.149)*(1.+.243*dust*faint);
          outgoingLight*=1.-bevel*mix(.454,.069,gradient);
          outgoingLight+=vec3(.087*gradient*bevel*smoothstep(.061,.414,dist));
          float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
          outgoingLight/=1.+.738*max(0.,peak-.49);
          #include <opaque_fragment>`)
    }
    return paint
  }
  housing.material=rearFinish()
  // In the rear photograph the two long edges wrap over the shoulder.
  // Stop the opposite edge short of the MMC flap, leaving a fixed bridge.
  function coverPlate(material,width,low,high,corner,profile){
    const midpoint=(low+high)/2
    const face=profile.at(-1)[0]
    const ledge=form(back,material,0,0,width,high-low,[.973,corner],[
      ...profile,...Array.from({length:20},(_,i)=>[face,1.06+.609*i])
    ],{steps:14,exponent:2.42,sideSteps:31,curve:(x,y)=>{
      const tail=T.MathUtils.smoothstep(y,-18.,16.)
      return midpoint+(2.835-4.891*tail)*(x/32)**2
    }})
    const p=ledge.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const top=Math.max(0,p.getY(i)-20.48+.00201*p.getX(i)**2)
      p.setZ(i,p.getZ(i)-.0365*top*top)
    }
    ledge.geometry.computeVertexNormals()
    return ledge
  }
  coverPlate(m.dark,64.49,-23.968,31.702,5.19,[
    [-1.71,.214],[-.041,0],[.136,.038],[.212,.185],
  ]).name='QD cover seat'
  coverPlate(rearFinish(),63.796,-23.543,31.592,4.91,[
    [.167,.014],[.265,0],[.333,.067],[.443,.173],[.537,.391],[.541,.593],
  ]).name='QD wraparound cover'
  slab(back,m.rubber,0,-1.2,53.56,29.01,14.44,.461,.65,.076,{bow:1.57})
  const foil=finish(0xe5e5dd,.334,.354,{envMapIntensity:1.424})
  foil.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      float hot=max(0.,peak-.619);
      outgoingLight*=(peak-hot+hot/(1.+2.94*hot))/max(.0001,peak);
      #include <opaque_fragment>`)
  }
  form(back,foil,0,-1.2,52.241,27.64,13.79,[
    [.538,.119],[.628,0],[.696,.031],[.778,.167],[.808,.412],[.811,.678],
  ],{bow:1.52,exponent:2,steps:26})
  print(back,canvasMap(488,60,c=>word(c,5,2,3.05,'#949489')),.417,-.565,.823,25.57,3.106)
  print(back,nokiaMark('#96968e'),8.221,-4.407,.823,9.346,1.604)
  slab(back,m.dark,0,17.24,11.881,4.881,1.64,.447,.606,.084)
  slab(back,m.accent,0,17.24,11.32,4.373,1.485,.535,.871,.149)
  // The three apertures sit on the rolled corner, below the lid seam.
  const speaker=group(back,36.334,-24.185,-2.033)
  speaker.rotation.z=.319
  const cloth=finish(0x171619,.872,.026)
  const lip=finish(0x424446,.525,.169)
  for(const [x,y] of [[0,1.16],[-2.242,-1.064],[2.242,-1.064]]){
    shellVent(housing,group(speaker,x,y),3.617,1.602,.6,lip,cloth,.751,'QD speaker cloth')
  }
}

function slots(root,m,shell,housing) {
  const upper=group(root,-4.45,34.09,.13)
  upper.name='N-Gage power and audio'
  upper.rotation.x=-Math.PI/2
  upper.userData.action='top'
  cutOpening(shell,upper,outline(0,0,22.911,8.84,1.88),4.98)
  plate(upper,m.graphite,outline(0,0,23.047,9.11,1.995),[circle(-4.11,0,1.61),circle(4.12,0,1.305)],-5.025,-.964,.073)
  for(const [x,r] of [[-4.11,1.56],[4.12,1.26]]) {
    const mouth=group(upper,x,0,-.974)
    bore(mouth,r,6,x>0)
    torus(mouth,m.steel,0,0,0,r+.049,.125)
    if(x<0) disc(mouth,m.chrome,0,0,-2.485,.212,3.062)
  }
  const rubber=group(upper,-11.17,0,-.143)
  rubber.name='N-Gage rubber cover'
  // The gasket sits inside the rebate. It cannot extend through the
  // rolled lips of either jack while the rubber is closed.
  slab(rubber,m.rubber,11.29,0,22.024,8.369,1.834,-.329,.289,.279)
  slab(rubber,m.dark,11.29,0,19.6,5.812,1.41,-.521,-.271,.111)
  for(const x of [3.75,5.85,7.95]) slab(rubber,m.graphite,x,0,.525,3.946,.238,.272,.414,.066)
  // Small return into two bosses on the wall of the jack recess.
  for(const s of [-1,1]){
    slab(upper,m.dark,-11.28,s*2.232,.504,.452,.178,-1.03,-.014,.116)
    disc(upper,m.graphite,-11.17,s*2.232,-.143,.219,.362).rotation.x=Math.PI/2
  }
  disc(rubber,m.graphite,0,0,0,.127,4.508).rotation.x=Math.PI/2
  disc(rubber,m.rubber,0,0,0,.247,3.91).rotation.x=Math.PI/2
  slab(rubber,m.rubber,.26,0,.564,3.78,.233,-.18,.181,.093)

  const lower=group(root,10.96,-34.104,-.741)
  lower.rotation.x=Math.PI/2
  lower.userData.action='jack'
  lower.name='QD card bay'
  // The stamped arrow is visible from the back. The rubber hatch
  // turns outwards around the lip on the display side of the card.
  const recess=outline(0,-3.455,27.41,15.32,.264)
  for(const part of [shell,housing])cutOpening(part,lower,recess,9.33,m.dark)
  plate(lower,m.graphite,outline(0,.37,27.196,6.943,.284),
    [outline(0,0,24.867,2.76,.405)],-9.28,-3.369,.062).name='MMC guide'
  // Continue the guide past the back of the shell. The end stop must
  // clear the innermost edge of the fully inserted card at -33.187.
  plate(lower,m.graphite,outline(0,0,26.252,4.08,.581),
    [outline(0,0,24.867,2.76,.405)],-33.529,-9.28,.041).name='QD inner card guide'
  slab(lower,m.dark,0,0,26.242,4.08,.497,-34.038,-33.529,.178).name='QD card end stop'
  const pivot=3.53
  const door=group(lower,0,pivot,-.308)
  door.name='QD card hatch'
  const bow=x=>5.95*((x+lower.position.x)/59)**2
  const lip=new T.Shape()
  lip.moveTo(3.518,-.105)
  lip.lineTo(-2.411,-.105)
  lip.bezierCurveTo(-5.62,-.105,-8.18,-2.684,-8.941,-6.54)
  lip.lineTo(-8.173,-6.582)
  lip.bezierCurveTo(-7.393,-3.629,-5.131,-.824,-2.144,-.824)
  lip.lineTo(3.518,-.824)
  lip.closePath()
  const skin=new T.ExtrudeGeometry(lip,{depth:26.431,steps:32,
    curveSegments:18,bevelThickness:.135,bevelSize:.135,bevelSegments:4})
  const v=skin.attributes.position,uv=skin.attributes.uv
  for(let i=0;i<v.count;i++){
    const x=v.getZ(i)-13.2155,y=v.getX(i),z=v.getY(i)
    v.setXYZ(i,x,y-pivot,z-bow(x)-door.position.z)
    uv.setXY(i,.5+x/26.701,(-y-2.28)/6.96)
  }
  skin.computeVertexNormals()
  const emboss=canvasMap(864,226,(c,w,h)=>{
    c.fillStyle='#d5d5d5'
    c.fillRect(0,0,w,h)
    c.translate(w/2,h/2)
    c.strokeStyle='#282828';c.lineWidth=8
    c.beginPath();c.roundRect(-96,-98,192,239,19);c.stroke()
    c.strokeStyle='#e7e7e7';c.lineWidth=6
    c.stroke(new Path2D('M-88 109V-87H88V109'))
    c.strokeStyle='#383838';c.lineWidth=9;c.lineJoin='round'
    c.stroke(new Path2D('M-24 81V16H-54L0 -53L54 16H24V81'))
  })
  const rubberCap=finish(0x414249,.604,.087,{map:emboss,bumpMap:emboss,bumpScale:.194,side:T.DoubleSide})
  const flapFace=new T.Mesh(skin,rubberCap)
  flapFace.name='QD curved rubber lip'
  door.add(flapFace)
  slab(door,m.dark,0,-pivot,23.91,2.149,.6,-1.381,-.214,.111,
    {steps:13,sideSteps:7,exponent:2}).name='QD inner gasket'
  const hinge=disc(door,m.dark,0,0,0,.256,26.62)
  hinge.rotation.y=Math.PI/2
  const card=group(lower)
  card.name='MMC cartridge'
  card.userData.action='slide'
  const deck=group(card)
  deck.rotation.x=-Math.PI/2
  slab(deck,m.dark,0,0,23.72,30.55,1.167,-.783,.764,.171)
  slab(deck,m.silver,0,-7.03,22.39,14.37,.825,.734,.81,.03)
  print(deck,canvasMap(490,294,c=>{
    c.fillStyle='#ef9c27'; c.fillRect(0,0,490,294)
    c.fillStyle='#131b26'; c.fillRect(0,0,490,92)
    word(c,15,24,2.29)
    c.fillStyle='white';c.font='bold 45px Arial';c.fillText('32 MB',302,257)
    c.fillStyle='#bc4822'; c.fill(new Path2D('M0 93H280L161 294H0Z'))
  }),0,-7.03,.841,21.76,13.635)
  let flap=0
  return {
    slide(amount) {
      door.rotation.x=-2.24*T.MathUtils.smoothstep(amount,.006,.45)
      card.position.z=-17.912+17.226*T.MathUtils.smoothstep(amount,.45,1)
    },
    focus(detail,dt) {
      const angle=detail==='top' ? -2.149 : 0
      flap=T.MathUtils.damp(flap,angle,12,dt)
      if(Math.abs(flap-angle)<.001) flap=angle
      rubber.rotation.y=flap
      return angle!==flap
    },
  }
}

function createPhone(map) {
  const root=new T.Group(), buttons=new Map(), navLights=[]
  const m={
    accent:finish(0xffffff,.392,.218),rubber:finish(0x24252b,.762),
    rear:finish(0x4c4e51,.493,.118),dark:finish(0x0b0b11,.554),
    graphite:finish(0x22242b,.295,.171),steel:finish(0x90969c,.279,.597),
    silver:finish(0xe4e1d8,.302,.273),chrome:finish(0xe5e6ea,.203,.777),
    ink:new T.MeshBasicMaterial({color:0x242329}),inset:finish(0xd7d9db,.297,.396),
  }
  // Moulded grain is tied to the part in millimetres. A longitudinal UV
  // texture would stretch along the edge of the bumper and the MMC flap.
  m.rubber.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 rubberPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nrubberPoint=position;')
    shader.fragmentShader='varying vec3 rubberPoint;\n'+shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      vec3 cell=rubberPoint*8.6;
      float detail=1.-smoothstep(.42,2.32,length(fwidth(cell)));
      vec3 texel=fract(floor(cell)*vec3(.1031,.1037,.0973));
      texel+=dot(texel,texel.yxz+21.64);
      float pits=(fract((texel.x+texel.y)*texel.z)-.5)*detail;
      roughnessFactor=.827+.13*pits;
      diffuseColor.rgb*=1.+.21*pits;`)
  }
  // The QD narrows more below the number keys than below the rocker.
  // Carry the same difference through all three mouldings. The side
  // ports and button bed stay fixed in the original handset coordinates.
  const shape={bow:5.95,exponent:2.15,steps:24}
  const backShell=form(root,m.rear,0,0,117.68,67.25,[19.95,19.95,31.79,33.59],[
    [-10.291,14.278],[-10.266,12.47],[-9.795,8.4],[-8.621,5.68],[-7.417,3.43],
    [-5.961,1.825],[-4.523,.991],[-3.381,.39],[-2.87,.168],
  ],shape)
  const shell=slab(root,m.rubber,0,0,118,68,[20.14,20.14,31.88,33.88],-4.626,4.69,1.234,shape)
  const cover=form(root,m.accent,0,0,117.59,67.076,[19.73,19.73,31.17,33.17],[
    [3.76,.44],[4.53,.22],[5.729,.68],[7.177,2.2],[8.67,4.274],[8.972,5.925],[9.025,7.65],
  ],shape)
  // The lower lip of the coloured moulding sits inboard of the rubber
  // bumper, with a slightly wider reveal beneath the numeric keypad.
  const p=cover.geometry.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i)
    const lower=T.MathUtils.smoothstep(-y,0,24)
    const right=T.MathUtils.smoothstep(x,12,52)
    p.setXY(i,x-1.26*right*lower,y+(1.47+.59*right)*lower)
  }
  cover.geometry.computeVertexNormals()
  earpiece(root,m,cover)
  keyboard(root,m,buttons)
  display(root,map,m)
  rear(root,m,backShell)
  const slot=slots(root,m,shell,backShell)
  const paint=({color,inset,rim})=>{
    m.accent.color.set(color)
    m.inset.color.set(inset)
    m.rubber.color.set(rim)
  }
  const power=group(root,58.98,3.41,-.36)
  power.rotation.y=Math.PI/2
  slab(power,m.dark,0,0,3.619,9.25,1.67,-.84,.172,.337)
  slab(power,m.graphite,0,0,3.171,8.84,1.48,.023,.513,.211)
  power.userData.action='exit'
  return {root,buttons,navLights,paint,...slot}
}

export const handset={
  id:'ngage',brand:'Nokia',model:'N-Gage QD',series:'Game Deck',pixels:[176,208],
  accent:'#ce3a21',finishes,standby,createPhone,wide:{width:118,height:68},
  home:{pitch:-.184,yaw:.246,roll:-.083,zoom:1.489},
  states:[
    {value:0,label:'收回卡片',pitch:-.184,yaw:.246,roll:-.083},
    {value:1,label:'取出卡片',pitch:-.85,yaw:-.134,roll:.064,keypad:false},
  ],
  hint:'点击屏幕抽出 MMC，左右方向键切歌，中央按键播放。',
  controlIcon:'rails',detailIcons:['port','screen'],
  views:{
    lcd:{z:9.128,width:56,height:62,open:0},
    keypad:{x:36,y:0,z:10.627,width:47,height:63,open:0},
    navigation:{x:-37.61,y:1.44,z:10.43,width:48,height:65,open:0,label:'方向键'},
    top:{pitch:1.422,roll:Math.PI,x:-4.45,y:34.09,z:.13,width:58,height:42,open:0,label:'顶盖接口'},
    jack:{pitch:-.692,x:10.96,y:-40.061,z:-.71,width:55,height:52,open:1,label:'MMC 卡槽'},
    adapter:{yaw:Math.PI,z:-10.3,width:127,height:88,open:0,label:'电池盖'},
  },
}
