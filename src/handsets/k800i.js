import * as T from 'three'
import { finish, canvasMap, print, group, slab, form, disc, torus } from '../parts.js'
import { circle, cutOpening, outline, plate } from '../openings.js'
import { text, ramp, box } from '../screens.js'
import { PI, finishes, screen, shellHalf, fastPort, optic, symbol, glowMark, dial, figures, plating, title } from './se-kit.js'
import { squareWordmark, foilWordmark, rearEmblem } from './se-badges.js'
import { rollHighlights } from './coat-highlights.js'
import { selfieMirror } from './camera-mirror.js'
import { locator } from './key-locator.js'

const paints=[
  {name:'绒黑',color:'#252628',edge:'#151619',keys:'#393941',ink:'#dededc',brand:'#ededed'},
  {name:'魅棕',color:'#543f35',edge:'#342923',keys:'#49372e',ink:'#f0e1d0',brand:'#efe7d5'},
  {name:'月光银',color:'#d2d3d7',edge:'#90929a',keys:'#bec1c6',ink:'#171e29',brand:'#292a2d',keyLight:'#103171'},
]

function standby(c,reference=false) {
  box(c,ramp(c,0,0,212,320,'#110e24','#20132d','#0a0b1f','#141331'),0,0,240,320)
  c.save()
  c.globalCompositeOperation='screen'
  // Three interrupted arcs with a bright core on the purple standby theme.
  for(const [d,x,y,u,v,tint] of [
    ['M96 -6Q155 55 145 129',96,0,145,129,'#ff4eaf'],
    ['M191 -17Q252 68 204 169',191,0,204,169,'#9746f4'],
    ['M-6 276Q81 286 142 204',0,276,142,204,'#ef4de5'],
  ]) {
    const glow=ramp(c,x,y,u,v,tint+'00',tint,'#ffc4ee',tint,tint+'00')
    c.strokeStyle=glow
    for(const [width,alpha] of [[20,.07],[10,.14],[5,.21],[2,.5],[.85,1]]) {
      c.lineWidth=width;c.globalAlpha=alpha;c.stroke(new Path2D(d))
    }
  }
  c.restore()
  box(c,ramp(c,0,6,0,24,'#43cdf8','#01579f'),5,6,26,18,1)
  for(let i=0;i<5;i++)box(c,'#cbedff',7+5*i,20-i*3,3,3+i*3)
  c.strokeStyle='#f6f3fc'; c.lineWidth=1.55
  c.stroke(new Path2D('M37 9H41L46 5V20L41 16H37Z M36 5L52 20M52 5L36 20'))
  box(c,'#dad9de',207,6,28,14,1)
  box(c,'#dad9de',205,10,3,6)
  box(c,'#47405a',208,7,26,12)
  const fill=reference?['#fcfaff','#ddd8df','#aaa7be']:['#eeffbe','#81b54e','#628932']
  box(c,ramp(c,0,8,0,18,...fill),210,8,23,10)
  if(reference){
    text(c,'T-Mobile.pl',120,47,22,'#9c97b3')
    text(c,'13:37',232,246,19,'#e8dfef','right')
    text(c,'18-paź-2025',232,275,19,'#e8dfef','right')
    text(c,'Połączen.',8,308,21,'#e4e1ee','left')
    text(c,'Menu',232,308,21,'#e4e1ee','right')
    return
  }
  text(c,'中国移动',120,48,18,'#c8bdd7')
  text(c,'10:08',233,244,18,'#fff','right')
  text(c,'2006-06-26',233,273,17,'#fff','right')
  text(c,'通话',8,311,19,'#fff','left')
  text(c,'菜单',232,311,19,'#fff','right')
}

function texture() {
  return canvasMap(1024,32,c=>{
    for(let i=0;i<1024;i++) {
      const g=220+Math.round(21*Math.cos(i*931.41)+13*Math.sin(i*25.77))
      c.fillStyle='rgb('+g+','+g+','+g+')'
      c.fillRect(i,0,1,32)
    }
  })
}

// Align the numeral, condensed alphabet and service pictograms on one line.
function keyMaterial(i,{keys:base,ink,keyLight}) {
  function stencil(lit) {
    return canvasMap(504,210,c=>{
      c.fillStyle=lit?'#000':base;c.fillRect(0,0,504,210)
      // Deep blue transmission through the silver variant's dark ink
      // keeps the digits darker than their caps as the LEDs fade in.
      c.fillStyle=c.strokeStyle=lit?(keyLight??'#daeaff'):ink
      if(lit){c.shadowBlur=9;c.shadowColor=keyLight??'#c1dfff'}
      c.save()
      c.translate(i===4||i===10?131:i===9?113:104,61)
      c.scale(1.89,1.765)
      c.lineWidth=keyLight?5.9:5.1;c.lineJoin='round';c.lineCap='square'
      c.stroke(new Path2D(figures[[1,2,3,4,5,6,7,8,9,10,0,11][i]]))
      c.restore()
      c.lineWidth=6
      if(i===0) {
        c.strokeRect(244,79,75,51)
        c.stroke(new Path2D('M244 79L282 109L319 79 M344 120H390'))
        for(const x of [344,390]){c.beginPath();c.arc(x,107,13,0,7);c.stroke()}
      } else if(i===9) {
        c.font='600 67px Arial';c.fillText('a/A',242,129,103)
        c.stroke(new Path2D('M372 103H427M372 103V118M388 103V116M427 88H448V118H427Z'))
      } else if(i===10) {
        c.lineWidth=9;c.stroke(new Path2D('M298 106H352M325 79V133'))
      } else if(i===11) {
        c.lineWidth=8
        c.stroke(new Path2D('M248 98V117H309V98 M373 118V77L420 87V126 M357 95L441 109'))
        for(const [x,y] of [[362,126],[409,134]]){c.beginPath();c.ellipse(x,y,15,9,-.31,0,7);c.fill()}
      } else {
        const letters=['','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ'][i]
        c.font=keyLight?'700 78px Arial':'500 79px Arial'
        c.fillText(letters,i===4?259:242,134,letters.length*43)
      }
    })
  }
  const painted=new T.MeshPhysicalMaterial({roughness:.248,metalness:.18,clearcoat:.794,clearcoatRoughness:.116,
    map:stencil(false),emissiveMap:stencil(true),emissive:0xffffff,emissiveIntensity:0})
  painted.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r=reflect(-normalize(vViewPosition),normal);
      float bevel=smoothstep(.07,.29,normal.y);
      float upper=1.-smoothstep(.016,.152,abs(r.y-.426));
      float fleck=fract(sin(dot(floor(vMapUv*vec2(198.,89.)),vec2(58.91,27.39)))*47892.);
      outgoingLight+=(outgoingLight-totalEmissiveRadiance)*(.209*(fleck-.5));
      outgoingLight+=vec3(.95,.98,1.)*(.063*upper+.052*bevel);
      #include <opaque_fragment>`)
  }
  return painted
}

function keypad(root,m,buttons) {
  const pad=group(root,0,-37.555)
  slab(pad,m.trim,0,0,38.464,23.41,1.768,8.739,8.984,.106)
  slab(pad,finish(0x08080b,.79,.02),0,0,38.244,23.242,1.66,8.94,9.08,.062)
  for(let i=0;i<12;i++) {
    const x=(i%3-1)*12.626, row=Math.floor(i/3)
    const key=dial(pad,buttons,i,x,(1.5-row)*5.734)
    const radii=[2,0,9,11].map(index=>index===i ? 1.393:.217)
    const mat=keyMaterial(i,paints[0])
    key.material=mat
    key.depth=.154
    const cap=form(key.key,mat,0,0,12.319,5.379,radii,[
      [9.276,.127],[9.303,.015],[9.337,.027],[9.392,.096],[9.459,.182],[9.506,.309],[9.542,.527],[9.557,.896],
    ],{steps:10,sideSteps:8})
    if(i===4) for(const s of [-1,1]) locator(cap,m.trim,s*5.165,0,.312,.152)
  }
}

function navigation(root,m,buttons,navLights) {
  const pad=group(root,0,-18.188)
  // The upper row is deeper than the lower. Keep the joystick and
  // the gap above the number keys fixed as the upper edge moves up.
  slab(pad,m.gap,0,.468,38.955,12.427,[.352,1.968],8.857,9.136,.089)
  const face=plating(0x514e5e,.587,.196)
  const shortcutFinish=plating(0x514e5b,.417,.172)
  // The centre bezel and the two end buttons each have a stationary
  // opening in the four independently travelling soft-key caps.
  const waist=new T.Path()
  for(const side of [1,-1])for(let i=0;i<=28;i++){
    const y=side*(i/28-.5)*12.78
    const x=side*(9.114-9.03*.186*(2*y/12.334)**2)
    waist[side===1&&i===0?'moveTo':'lineTo'](x,y)
  }
  waist.closePath()
  for(const s of [-1,1]) {
    for(const v of [-1,1]) {
      const key=group(pad,11.389*s,v>0?3.518:-2.692)
      const action=v===1?s<0?'prev':'next':s<0?'exit':'clear'
      key.userData.action=action
      const corners=[.12,.12,v<0&&s<0?1.55:.12,v<0&&s>0?1.55:.12]
      const cap=form(key,face,0,0,15.884,v>0?6.036:5.76,corners,[
        [9.351,.067],[9.382,.014],[9.423,.021],[9.563,.155],[9.609,.263],[9.629,.534],
      ],{steps:10})
      cap.name='K800i cap'
      cutOpening(cap,group(key,-key.position.x,.468-key.position.y,9.75),waist,.406,m.black)
      cutOpening(cap,group(key,17.981*s-key.position.x,-key.position.y,9.75),
        outline(0,0,3.41,6.949,.588),.406,m.black)
      glowMark(key,navLights,v>0?'soft':s<0?'back':'C',s*1.135,v>0?1.32:0,9.649,v>0?5.641:s<0?3.694:5.11,v<0&&s>0?3.394:2.898,v>0?0xeeeef3:0xd6d4dd,0xcbdfff).name='K800i legend'
      buttons.set(action,{key,depth:.173})
    }
    const shortcut=group(pad,17.981*s,0)
    shortcut.userData.action=s>0?'play':'slide'
    shortcut.userData.pressKey=s>0?'activity-key':'web-key'
    buttons.set(shortcut.userData.pressKey,{key:shortcut,depth:.117})
    slab(shortcut,m.black,0,0,3.205,6.724,.54,9.414,9.762,.102)
    slab(shortcut,shortcutFinish,0,0,2.822,6.378,.35,9.693,10.018,.13).name='K800i cap'
    glowMark(shortcut,navLights,s>0?'activity':'globe',0,.234,10.035,s>0?2.76:2.974,s>0?2.263:2.071,0xe4e4e8,0x9ec3ef).name='K800i legend'
    if(s>0){
      const mark=navLights.at(-1)
      mark.map.dispose()
      mark.map=canvasMap(240,160,c=>{
        // Two offset windows with an arrow between them. Both outlines
        // stay inside the flat part of the moving shortcut key.
        c.strokeStyle=c.fillStyle='#fff';c.lineWidth=11;c.lineJoin='round'
        c.stroke(new Path2D('M126 57H30V142H147V91 M87 42V17H205V103H172'))
        c.fill(new Path2D('M107 88L154 48H134V36H179V77H166V59L119 101Z'))
      })
    }
  }
  const stick=group(pad)
  stick.userData.action='play'
  // Curved shoulders around the navigation ring are widest at the waist.
  const bow=(parent,mat,w,h,back,front,inset=0)=>{
    // Turn the contour before bending it so the long, sampled edges
    // describe both sides of the rocker instead of cutting across the arc.
    const edge=slab(parent,mat,0,.468,h,w,.627,back,front,.115,{steps:15})
    edge.geometry.rotateZ(PI/2)
    const pos=edge.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i)
      pos.setX(i,x*(1-.186*(2*y/h)**2))
      pos.setZ(i,pos.getZ(i)+inset*(1-(2*y/h)**2))
    }
    edge.geometry.computeVertexNormals()
  }
  // Carry the stationary bezel down to its support between the moving caps.
  bow(stick,m.black,18.06,12.334,9.103,9.761)
  bow(stick,plating(0x5d5a6c,.849,.129),17.665,12.089,9.685,9.96,.143)
  // The original has four short, separate ticks around the silver
  // recess. Embed their lower edges in the bowed metal shoulder.
  for(const s of [-1,1]) {
    const stem=slab(stick,m.silver,0,s>0?5.274:-4.884,.217,s>0?2.06:1.284,.086,-.065,.024,.019)
    const u=(stem.position.y-.468)/6.0445
    stem.position.z=9.96+.143*(1-u*u)
    stem.rotation.x=-.286*u/6.0445
    slab(stick,m.silver,5.966*s,0,3.494,.201,.079,10.047,10.126,.019)
  }
  disc(stick,m.black,0,0,10.048,4.246,.166)
  const bowl=[[4.223,10.053],[4.213,10.193],[4.11,10.295],[3.994,10.327],
    [3.912,10.285],[3.819,10.214],[3.58,10.174],[3.202,10.147],
    [2.832,10.151],[2.533,10.192],[2.433,10.217],[2.369,10.122]]
  const turned=new T.LatheGeometry(bowl.map(([r,z])=>new T.Vector2(r,z)),112).rotateX(PI/2)
  stick.add(new T.Mesh(turned,plating(0x85818b,.633,.061)))
  torus(stick,m.steel,0,0,10.295,4.10,.081)
  const plunger=group(stick)
  const lever=group(plunger,0,0,.259)
  lever.scale.set(.676,.676,1)
  // The side photograph shows a low metal crown over the annular
  // seat. Keep the original underside and the full spring travel.
  disc(lever,m.trim,0,0,10.284,2.77,.236)
  form(lever,m.chrome,0,0,6.481,6.481,3.24,[
    [10.277,.317],[10.339,.084],[10.404,.022],[10.482,.134],[10.53,.331],[10.57,.54],[10.584,.809],
  ],{steps:17,exponent:2})
  const crown=plating(0xa7a4ac,1.317,.048)
  form(lever,crown,0,0,4.968,4.968,2.483,[
    [10.547,.116],[10.595,.004],[10.639,.192],[10.667,.518],[10.694,1.318],[10.701,2.27]
  ],{steps:18,exponent:2})
  torus(lever,m.pearl,0,0,10.611,2.397,.047)
  buttons.set('play',{key:plunger,depth:.206})
}

function receiver(ear,m,front) {
  const bore=group(ear,0,0,9.26)
  cutOpening(front,bore,outline(0,0,20.77,4.16,2.06),1.21,m.black)
  slab(ear,m.gap,0,0,20.779,4.168,2.061,8.009,8.536,.056).name='K800i receiver bed'
  plate(ear,m.black,outline(0,0,20.65,4.045,1.999),
    [outline(0,0,19.61,3.501,1.746)],8.527,9.027,.036)
  plate(ear,m.graphite,outline(0,0,19.48,3.404,1.699),
    [outline(0,0,18.774,3.099,1.542)],8.529,8.746,.014)

  // The three staggered rows terminate at the rolled ends and leave a
  // separate circular opening for the video-call camera on the right.
  const cameraX=5.65, openings=[circle(cameraX,0,1.554)]
  for(let row=-1;row<=1;row++)for(let col=-10;col<=10;col++){
    const x=(col+(row?.5:0))*.994,y=row*.814
    if(Math.hypot(Math.max(0,Math.abs(x)-8.02),y)>1.24)continue
    if(Math.hypot(x-cameraX,y)<1.982)continue
    const hole=new T.Path()
    for(let k=0;k<=16;k++){
      const a=2*PI*k/16
      hole[k?'lineTo':'moveTo'](x+.318*Math.cos(a),y+.318*Math.sin(a))
    }
    openings.push(hole)
  }
  const alloy=finish(0xbab9b8,.322,.337)
  const sheet=plate(ear,alloy,outline(0,0,19.37,3.329,1.659),openings,8.746,8.933,.018)
  sheet.material=[alloy,m.graphite]
  sheet.name='K800i receiver grille'
  // The tiny video-call optic sits behind the grille, on a thin
  // shoulder above the bed. Only its retaining rim catches the light.
  disc(ear,m.black,cameraX,0,8.547,1.51,.024)
  const camera=optic(ear,m,cameraX,0,8.626,1.473)
  camera.name='K800i front camera'
  for(const layer of camera.children) {
    if(layer.material.transparent&&layer.material.map)layer.material.opacity=.236
  }
}

const displayY=17.132

function display(root,m,front,map) {
  const trough=slab(root,m.steel,0,15.81,39.155,54.775,[3.072,.216],8.807,9.044,.086)
  const enamel=new T.MeshPhysicalMaterial({color:0x332d2b,roughness:.213,metalness:.259,clearcoat:.934,clearcoatRoughness:.085})
  const fascia=slab(root,enamel,0,15.811,38.931,54.557,[2.874,.167],8.953,9.112,.061)
  const nickel=finish(0xb3aba2,.297,.647,{envMapIntensity:.914})
  const shell=plate(root,nickel,outline(0,displayY,33.132,43.397,.843),[outline(0,displayY,32.2,42.466,.431)],9.041,9.17,.054)
  // The inside edge of the stamped trim turns down below the clear
  // sheet. The outside edge and the thickness of the stamp stay put.
  const edge=shell.geometry.attributes.position
  for(let i=0;i<edge.count;i++){
    const x=Math.abs(edge.getX(i)),y=Math.abs(edge.getY(i)-displayY)
    if(x<16.19&&y<21.32)edge.setZ(i,edge.getZ(i)-.098)
  }
  shell.geometry.computeVertexNormals()
  shell.userData.action='slide'
  const {frame}=screen(root,m,[front,trough,fascia],map,{
    y:displayY,z:9.604,w:30.91,h:41.213,windowW:32.275,windowH:42.683,mask:m.black,r:.378,reflection:1.42,
  })
  print(frame,squareWordmark('#dedfe4'),-.104,23.536,-.467,20.018,2.346)
  const badge=group(frame,0,-8.133-displayY)
  print(badge,title('Cyber-shot','#eeeff2',500),0,.14,-.464,24.24,3.074)
  const ear=group(root,0,46.69)
  receiver(ear,m,front)
  for(const s of [-1,1]) {
    const shortcut=group(ear,15.443*s)
    shortcut.userData.action=s<0?'prev':'next'
    cutOpening(front,group(shortcut,0,0,9.57),outline(0,0,6.56,2.264,1.122),1.363)
    slab(shortcut,m.gap,0,0,6.608,2.312,1.144,8.142,8.908,.179)
    slab(shortcut,m.chrome,0,0,5.521,1.516,.749,8.661,9.285,.139)
    slab(shortcut,plating(0x494757,.083,.134),0,0,5.036,1.063,.562,9.172,9.327,.073)
  }
}

function ports(root,m,body,sideRail) {
  const bottom=group(root,0,-53,.888)
  bottom.rotation.x=PI/2
  fastPort(bottom,m,body)
  cutOpening(body,bottom,outline(16.101,-1.134,4.701,2.504,1.218),3.211)
  slab(bottom,m.gap,16.101,-1.134,4.928,2.609,1.295,-3.333,-1.04,.125)
  plate(bottom,m.graphite,outline(16.101,-1.134,4.672,2.441,1.204),[outline(16.101,-1.134,3.146,1.387,.68)],-2.29,-.287,.1)
  cutOpening(body,bottom,outline(-15.661,.349,5.618,5.618,2.798),3.674)
  disc(bottom,m.gap,-15.661,.349,-3.64,2.838,.116)
  torus(bottom,m.graphite,-15.661,.349,-.283,2.541,.266)
  slab(bottom,m.chrome,-15.661,.345,5.536,.708,.346,-2.143,-1.119,.214)
  const up=group(root,0,53,.315)
  up.rotation.x=-PI/2
  slab(up,m.gap,0,0,6.349,1.64,.791,-.235,.023,.123)
  disc(up,m.gap,-12.821,0,-.143,3.129,.338)
  disc(up,m.graphite,-12.821,0,.057,2.953,.176)
  torus(up,m.black,-12.821,0,.196,1.519,.166)
  slab(up,m.black,-12.821,1.174,.392,1.477,.19,.177,.297,.051)
  const left=group(root,-23.5,0,.726)
  left.rotation.y=-PI/2
  const play=group(left,-.349,37.716)
  play.userData.action='play'
  slab(play,m.gap,0,0,3.935,11.188,1.935,-.201,.169,.173)
  slab(play,finish(0x11131a,.256,.439),0,0,3.642,10.398,1.807,.024,.366,.159)
  print(play,symbol('play'),0,0,.381,3.317,1.874,PI/2).material.color.set(0x505057)
  // Hinged Memory Stick Micro gate on the left edge.
  const slot=group(left,.043,17.153,.089)
  slot.userData.action='adapter'
  const mouth=outline(0,-.531,5.854,24.666,.483)
  cutOpening(body,slot,mouth,5.226)
  // At the front edge a narrow black rail overlaps the main shell.
  // The cover has to clear both layers throughout its sweep.
  cutOpening(sideRail,slot,mouth,1.316,null)
  slab(slot,m.black,0,-.531,5.876,24.698,.427,-5.33,-4.86,.127)
  plate(slot,m.graphite,outline(0,-.531,5.719,24.584,.419),
    [outline(0,.933,3.504,13.642,.387),outline(0,10.67,2.874,1.558,.18)],
    -5.02,-.293,.116).name='K800i M2 seat'
  plate(slot,m.trim,outline(0,.933,3.387,13.49,.246),
    [outline(0,.933,2.794,12.907,.184)],-4.926,-.678,.053)
  slab(slot,m.black,0,.933,2.744,12.899,.17,-4.952,-3.606,.132)
  // The finger recess is at the free end. Keep the tether and its
  // support at the play-key end of the slot.
  slab(slot,m.black,0,-12.164,5.533,1.329,.293,-.377,-.138,.047)
  slab(slot,m.graphite,0,-12.293,5.358,.597,.213,-.177,.09,.089)
  // The tether is next to the play key. Turn the local pivot frame so
  // the attached tongue folds back towards the top of the handset.
  const pivot=group(slot,0,11.326,.035)
  pivot.rotation.z=PI
  const tab=group(pivot)
  slab(slot,m.black,0,11.575,3.71,.297,.099,-.492,-.082,.045)
  disc(slot,m.black,0,11.326,.035,.214,3.416).rotation.y=PI/2
  slab(tab,m.black,0,.375,2.52,.846,.204,-.09,.104,.051).name='K800i M2 tongue'
  const rubber=finish(0x393941,.469,.136,{envMapIntensity:1.11})
  slab(tab,rubber,0,11.582,5.612,22.392,.319,-.283,.257,.143).name='K800i M2 door'
  const mark=canvasMap(284,144,c=>{
    c.textAlign='center';c.font='bold 116px Arial'
    c.fillStyle='#93969bca';c.fillText('M2',144,118)
    c.fillStyle='#08090bbf';c.fillText('M2',141,113)
  })
  // The hinge already turns the local frame half a turn. Printed M2
  // reads left to right with the handset's top pointing right.
  print(tab,mark,0,11.629,.268,5.188,2.81,-PI/2)
  const right=group(root,23.464,0,.731)
  right.rotation.y=PI/2
  slab(right,m.gap,0,30.724,3.851,18.72,1.896,-.164,.116,.106)
  for(const s of [-1,1]){
    const key=group(right,0,30.724+s*4.52)
    key.userData.action=s>0?'next':'prev'
    slab(key,m.graphite,0,0,3.562,8.954,s>0?[1.767,.117]:[.117,1.767],-.037,.409,.203)
    print(key,title(s>0?'+':'−','#8b8b8c',600),0,0,.428,12.432,2.119,PI/2)
  }
  slab(right,m.black,0,-39.34,3.714,10.512,1.804,-.237,.091,.124)
  slab(right,m.glass,0,-39.34,3.412,10.21,1.683,.021,.254,.111)
  const trigger=group(right,0,-20.745)
  trigger.userData.action='slide'
  // The silver spine broadens around the camera key, then returns to
  // the same strip beyond both shoulders of the switch.
  const surround=new T.Path()
  surround.moveTo(3.636,-12.529)
  surround.lineTo(3.636,12.529)
  surround.quadraticCurveTo(2.862,10.002,.143,10.002)
  surround.bezierCurveTo(-1.554,10.002,-2.647,8.596,-2.647,6.932)
  surround.lineTo(-2.647,-6.932)
  surround.bezierCurveTo(-2.647,-8.596,-1.554,-10.002,.143,-10.002)
  surround.quadraticCurveTo(2.862,-10.002,3.636,-12.529)
  surround.closePath()
  plate(trigger,m.silver,surround,[],-.144,.208,.134)
  slab(trigger,m.dark,.09,0,4.785,18.11,2.333,.173,.341,.076)
  slab(trigger,rollHighlights(plating(0xbab9b6,.477,.038),.64,.938),.09,0,4.518,17.562,2.193,.277,.503,.106)
  slab(trigger,m.trim,.09,3.721,4.306,9.652,[2.134,.244],.362,.731,.154)
  slab(trigger,m.chrome,.09,3.721,4.047,9.304,[2.009,.209],.681,.971,.142)
  const modes=canvasMap(320,112,c=>{
    c.fillStyle=c.strokeStyle='#413f42'
    c.lineWidth=9
    c.stroke(new Path2D('M16 24H84V90H16Z M84 46L116 27V86L84 68Z M181 8L139 104 M207 30H237V17H268V30H304V95H207Z'))
    c.beginPath();c.arc(256,61,18,0,PI*2);c.stroke()
  })
  print(trigger,modes,.09,3.534,.987,5.58,2.026,PI/2)
  return function focus(detail,dt) {
    const goal=detail==='adapter'?1.77:0
    tab.rotation.x=T.MathUtils.damp(tab.rotation.x,goal,14,dt)
    if(Math.abs(goal-tab.rotation.x)<.002)tab.rotation.x=goal
    return goal!==tab.rotation.x
  }
}

function hatch(parent,m) {
  const cover=group(parent)
  cover.userData.action='shutter'
  // Both fixed guides stay inside the moving channels over the full stroke.
  for(const s of [-1,1]) {
    // The flanged head is captured between the two channel returns.
    // Both travel stops leave at least .525 mm to the end of the track.
    slab(parent,m.steel,3.74,s*8.414,1.433,.563,.145,-.153,.814,.047)
    slab(parent,m.steel,3.74,s*8.414,1.433,1.042,.153,.71,1.102,.057).name='K800i guide head'
    for(const edge of [-1,1]){
      slab(cover,m.black,0,s*8.414+edge*.797,18.832,.351,.155,.398,1.42,.071).name='K800i track'
      slab(cover,m.graphite,0,s*8.414+edge*.61,18.832,.435,.133,.411,.617,.038)
    }
  }
  slab(cover,m.black,0,0,20.11,43.95,2.699,1.166,1.686,.176).name='K800i hatch underside'
  // A shallow perimeter return surrounds the guide tracks. Its inside
  // width clears their full span, including the two folded flanges.
  plate(cover,m.gap,outline(0,-.58,20.225,44.613,3.14),
    [outline(0,-.58,19.274,43.542,2.75)],.222,1.464,.092)
  // Lengthen the lower return without shifting the guides or the speaker clearance.
  // A soft highlight rolls across the raised edge of the shutter.
  const brushed=finish(0x211f29,.223,.327)
  brushed.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float card=1.-smoothstep(.039,.352,abs(ray.y+.118*ray.x-.469));
      float edge=smoothstep(.1,.55,length(normal.xy));
      outgoingLight+=vec3(.845,.884,1.)*(.013+.201*card)*edge;
      #include <opaque_fragment>`)
  }
  form(cover,brushed,0,-.58,21.019,45.53,3.57,[
    [1.26,.41],[1.397,.119],[1.534,.027],[1.913,.066],
    // The central plateau ends just outside the engraved lettering.
    // Its sloped returns span most of the last few mm at either end.
    [2.228,.273,{height:43.4}],[2.574,.687,{height:40.22}],
    [2.688,1.247,{height:38.93}],[2.734,1.825,{height:38.456}],
  ],{steps:18,exponent:2.28})
  const logo=canvasMap(916,456,c=>{
    c.textAlign='center'
    c.font='500 108px "Trebuchet MS",Arial'
    c.strokeStyle='#09080f';c.lineWidth=4;c.strokeText('Cyber-shot',456,161,534)
    c.fillStyle='#eaeaf0d4';c.fillText('Cyber-shot',460,169,534)
    c.fillStyle='#1f1b22';c.fillText('Cyber-shot',458,164,534)
    c.font='600 36px Arial'
    c.fillStyle='#eeeeed';c.fillText('Auto focus',204,408,130)
    c.fillText('mega pixels',730,408,194)
    // The closed cover carries wide, single-stroke numerals. Their
    // baseline follows the small engraving when the phone turns sideways.
    c.strokeStyle='#c0a5f6';c.lineWidth=8;c.lineCap='round';c.lineJoin='round'
    c.stroke(new Path2D('M443 367H497Q511 367 511 381Q511 394 497 394H453 M497 394Q511 394 511 408Q511 422 497 422H443 M547 367H602Q616 367 616 381Q616 394 602 394H559Q545 394 545 408V422H616'))
    c.fillStyle='#c0a5f6';c.beginPath();c.arc(528,418,5.5,0,2*PI);c.fill()
  })
  print(cover,logo,0,-.58,2.748,40.851,16.74,PI/2)
  return cover
}

function optics(root,m) {
  const rear=group(root)
  rear.rotation.y=PI
  const section=[[2.883,.197],[3.315,.039],[4.177,.042],[5.621,.217],[6.76,.541],[7.552,1.184],[8.011,1.904],[8.339,2.806],[8.449,3.982],[8.46,4.61]]
  const cameraShell=shellHalf(rear,m.camera,{w:46.952,top:52.941,bottom:-8.84,r:3.488,profile:section,bow:.15})
  shellHalf(rear,m.edge,{w:46.952,top:-9.055,bottom:-52.941,r:3.488,profile:section,bow:.15,upper:false})
  // The gasket turns inward with both halves of the back. A straight
  // bar would protrude at the shoulders of the battery cover.
  const lip=[[3.14,.11],...section.slice(1,7),[8.185,2.383]]
  form(rear,m.black,0,-8.949,46.952,.622,.19,
    lip.map(([z,inset])=>[z,0,{width:46.952-2*(inset+.146)}]),{steps:6})
  const pod=group(rear,0,15.701,8.45)
  pod.userData.action='shutter'
  // With the camera active the slider overlaps the far side of the
  // silver ring. The centre glass remains clear of the moving lip.
  const seat=outline(-5.069,0,15.802,25.468,2.057)
  cutOpening(cameraShell,pod,seat,2.517)
  slab(pod,m.black,-5.069,0,15.99,25.623,2.176,-2.621,-1.837,.139)
  plate(pod,m.graphite,outline(-5.069,0,15.853,25.518,2.083),[outline(-5.069,0,15.065,24.617,1.728)],-2.041,.14,.133)
  disc(pod,m.steel,-5.167,5.772,-1.465,6.306,.765)
  torus(pod,m.chrome,-5.167,5.772,-1.076,5.843,.283)
  optic(pod,m,-5.167,5.772,-.999,5.273,{rearGlass:0x322d2c})
  const engraving=canvasMap(418,418,c=>{
    c.translate(209,209)
    c.font='500 36px Arial'; c.textAlign='center'
    c.fillStyle='#dedde1'
    // Group the inscription at the exposed lower left. Advance by
    // actual glyph widths so the two m strokes stay separate.
    const letters=[...'f=5.2mm 1:2.8']
    const widths=letters.map(ch=>c.measureText(ch).width+1.9)
    const step=1.257/widths.reduce((sum,w)=>sum+w,0)
    let angle=.987
    for(const [i,ch] of letters.entries()) {
      const advance=widths[i]*step
      c.save()
      c.rotate(angle-advance*.5)
      c.scale(170*step,1)
      c.fillText(ch,0,190)
      c.restore()
      angle-=advance
    }
  })
  print(pod,engraving,-5.167,5.772,-1.82,16.73,16.73)

  disc(pod,m.trim,-7.668,-6.926,-1.588,3.459,.552)
  disc(pod,m.chrome,-7.668,-6.926,-1.25,3.19,.257)
  selfieMirror(pod,-7.668,-6.926,-.861,6.12,6.12,.304,.197)
  disc(pod,m.trim,-2.763,-8.487,-1.654,.911,.518)
  disc(pod,m.glass,-2.763,-8.487,-1.384,.576,.097)
  // The exposed guide plate sits just below the face of the camera housing.
  cutOpening(cameraShell,pod,outline(8.82,0,11.74,24.951,1.914),1.042)
  slab(pod,m.black,8.82,0,11.74,24.951,1.914,-1.061,-.156,.116)
  const grain=canvasMap(192,640,(c,w,h)=>{
    for(let y=0;y<h;y++){
      const tone=Math.round(232+8*Math.cos(13.29*y)+10*Math.sin(y*728.17))
      c.fillStyle='rgb('+tone+','+tone+','+tone+')'
      c.fillRect(0,y,w,1)
    }
  })
  const insert=finish(0x414151,.328,.293,{map:grain,bumpMap:grain,bumpScale:.015})
  slab(pod,insert,8.82,0,11.485,24.747,1.796,-.29,-.061,.102)
  for(const sign of [-1,1]) {
    slab(pod,m.trim,8.78,sign*8.414,11.28,.318,.115,-.118,-.034,.02)
    slab(pod,m.graphite,8.78,sign*8.414,11.27,.143,.07,-.04,-.019,.005)
  }
  const shutter=hatch(pod,m)
  const flash=group(rear,-18.33,18.159,8.287)
  slab(flash,m.gap,0,0,4.192,19.413,2.002,-1.164,.184,.192)
  slab(flash,m.chrome,0,0,3.847,19.071,1.872,.102,.328,.101)
  const diffuser=canvasMap(152,648,c=>{
    c.beginPath(); c.roundRect(0,0,152,648,71); c.clip()
    c.fillStyle=ramp(c,0,0,152,0,'#787778','#d5d4c9','#faf8f2','#b9bab8','#656367')
    c.fillRect(0,0,152,648)
    c.fillStyle='#fff8db'; c.fillRect(9,183,134,69)
    c.fillStyle=ramp(c,24,0,126,0,'#fffbdc','#bcb59e','#dedbcf','#817764')
    c.fillRect(21,259,110,338)
    for(let j=0;j<29;j++) {
      c.fillStyle='#6551373f';c.fillRect(21,265+11*j,110,2)
    }
    c.fillStyle='#c5a682'; c.fillRect(21,146,110,24)
    c.fillStyle='#746f6b36'
    for(let i=0;i<21;i++) c.fillRect(12+i*6.61,0,2.711,648)
  })
  print(flash,diffuser,0,0,.341,3.65,18.52)
  disc(flash,m.trim,0,7.56,.361,1.313,.135)
  disc(flash,finish(0xb99c66,.369,.348),0,7.56,.466,1.104,.104)
  // A continuous clear strip runs over both the focusing lamp and
  // the xenon tube. Its surface starts just above the bulb crown.
  const lens=new T.MeshPhysicalMaterial({color:0xd9d6bf,roughness:.132,
    transparent:true,depthWrite:false,opacity:.163,clearcoat:1,clearcoatRoughness:.047})
  lens.onBeforeCompile=shader=>{
    shader.vertexShader='varying float prism;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nprism=position.x;')
    shader.fragmentShader='varying float prism;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float edge=1.-smoothstep(.034,.273,abs(ray.x-.246*ray.y-.114));
      float rib=pow(.5+.5*cos(42.*prism),3.);
      outgoingLight+=vec3(.96,.98,1.)*(.116*edge+.228*rib);
      diffuseColor.a+=.13*edge+.119*rib;
      #include <opaque_fragment>`)
  }
  slab(flash,lens,0,0,3.583,18.82,1.781,.535,.658,.055).name='K800i flash cover'
  // The lower flange supports the strip and clears the circular lamp.
  plate(flash,m.trim,outline(0,0,3.651,18.874,1.811),
    [outline(0,0,3.212,18.402,1.592)],.274,.537,.013)
  plate(flash,m.trim,outline(0,0,3.804,18.978,1.86),
    [outline(0,0,3.637,18.864,1.81)],.26,.591,.016)
  disc(rear,m.black,-18.069,32.649,8.481,2.846,.139)
  const recess=group(rear,-18.069,32.649,8.46)
  plate(recess,m.trim,circle(0,0,2.641),[circle(0,0,.514)],.039,.167,.044)
  disc(recess,m.gap,0,0,.087,.543,.025)
  // Cut each vent through the moulding. The upper row follows the
  // rolled edge of the rear shell rather than standing proud of it.
  const grille=group(rear,-4.693,43.5275,8.46)
  grille.name='K800i speaker'
  const bore=finish(0x303032,.473,.138,{side:T.DoubleSide})
  for(let col=0;col<9;col++) for(let row=0;row<6-col%2;row++){
    const x=(col-4)*1.748
    const y=(row+col%2*.5-2.5)*1.905
    const shoulder=T.MathUtils.smoothstep(y,3.4425,4.7625)
    const r=.649-.096*shoulder
    const path=new T.Path()
    for(let i=0;i<2;i++)path.absarc(x,y,r,i*PI,(i+1)*PI)
    cutOpening(cameraShell,grille,path,.79,bore)
    // Fold the top of the liner inward. Use the actual intersections
    // with the curved back so no part of the rim sits above the paint.
    const wall=grille.children.at(-1).geometry
    const p=wall.attributes.position, triangles=[]
    function point(i,inside,level){
      const u=p.getX(i),v=p.getY(i)
      const k=inside?1-.043/r:1
      return [x+(u-x)*k,y+(v-y)*k,level??(p.getZ(i)-(inside ? .052 : 0))]
    }
    for(let i=0;i<p.count;i+=6){
      const a=point(i,false),b=point(i+1,false)
      const c=point(i,true),d=point(i+1,true)
      const e=point(i,true,-.79),f=point(i+1,true,-.79)
      triangles.push(...a,...b,...c,...c,...b,...d,...c,...d,...e,...e,...d,...f)
    }
    wall.setAttribute('position',new T.Float32BufferAttribute(triangles,3))
    wall.deleteAttribute('normal')
    wall.computeVertexNormals()
  }
  slab(grille,m.void,0,0,15.81,11.172,.617,-.96,-.743,.059).name='K800i speaker backing'
  rearEmblem(rear,12.076,-43.19,8.46,3.054,{color:0x267e54})
  const logo=foilWordmark(rear,12.076,-26.894,8.478,25.068,2.462,0xffffff)
  let last,goal=0,value=0
  function slide(pose) {
    if(last!==pose)goal=1-pose
    last=pose
  }
  function action(id) {if(id==='shutter')goal=goal>.5?0:1}
  function tick(dt) {
    value=T.MathUtils.damp(value,goal,22,dt)
    if(Math.abs(value-goal)<.001)value=goal
    shutter.position.x=-4.434+14.312*value
    return value!==goal
  }
  return {slide,action,tick,logo}
}

function createPhone(map) {
  const root=new T.Group(),buttons=new Map(),navLights=[]
  const m=finishes()
  m.accent=finish(0x222325,.33,.28,{map:texture(),bumpMap:texture(),bumpScale:.024})
  // A narrow return from the overhead light catches the brushing
  // between the grille and the top edge. Keep it off the dark key bed.
  m.accent.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float roll=smoothstep(.894,.976,vMapUv.y)*smoothstep(.4,.91,normal.z);
      float card=1.-smoothstep(.023,.383,abs(ray.y-.17*ray.x-.19));
      float line=texture2D(map,vMapUv).r;
      outgoingLight+=vec3(.94,.963,1.)*roll*line*line*(.033+.136*card);
      #include <opaque_fragment>`)
  }
  rollHighlights(m.accent,.722,.971)
  rollHighlights(m.chrome,.68,.964)
  rollHighlights(m.silver,.713,.983)
  // The same fine mould texture is visible under both finishes. Filter
  // it with the surface UVs so the grain stays on the case as it turns.
  const grain=canvasMap(422,512,(ctx,w,h)=>{
    const map=ctx.createImageData(w,h)
    let seed=800
    for(let i=0;i<map.data.length;i+=4){
      seed=Math.imul(seed,1664525)+1013904223>>>0
      const value=181+(seed>>>26)
      map.data[i]=map.data[i+1]=map.data[i+2]=value
      map.data[i+3]=255
    }
    ctx.putImageData(map,0,0)
  })
  grain.colorSpace=T.NoColorSpace
  m.edge=finish(0x141518,.684,.066,{roughnessMap:grain,bumpMap:grain,bumpScale:.041})
  m.void=finish(0x020203,.8,.96)
  const relief=canvasMap(32,512,c=>{
    c.fillStyle=ramp(c,0,0,0,512,'#aaa','#bebebe','#bbb','#999','#343434','#333','#333','#333','#333','#343434','#999','#bbb','#bebebe','#aaa')
    c.fillRect(0,0,32,512)
  })
  m.camera=new T.MeshPhysicalMaterial({color:0x141518,roughness:.402,roughnessMap:grain,metalness:.32,
    clearcoat:.615,clearcoatRoughness:.177,bumpMap:relief,bumpScale:1.34})
  m.camera.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r=reflect(-normalize(vViewPosition),normal);
      float q=r.y+.104*r.x;
      float band=1.-smoothstep(.012,.078,abs(q+.214));
      float upper=1.-smoothstep(.012,.113,abs(q-.177));
      float cap=smoothstep(.749,.967,vBumpMapUv.y);
      float brush=texture2D(roughnessMap,vRoughnessMapUv).g;
      float card=1.-smoothstep(.03,.391,abs(q-.181));
      outgoingLight+=vec3(.97,.99,1.)*(.059*band+.067*upper
        +cap*(.034+.137*card)*brush*brush);
      #include <opaque_fragment>`)
  }
  // Keep the dark side under the silver edge distinct from the
  // pliable M2 door. Only this moulding gets the narrow satin return.
  const side=finish(0x39363a,.397,.318)
  side.onBeforeCompile=shader=>{
    shader.vertexShader='varying float edgeDepth,edgeHeight;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nedgeDepth=position.z;edgeHeight=position.y;')
    shader.fragmentShader='varying float edgeDepth,edgeHeight;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec3 ray=reflect(-normalize(vViewPosition),normal);
        float sheen=1.-smoothstep(.073,.491,abs(.218*edgeDepth+.37*ray.x-.41));
        float returnLight=1.-smoothstep(.027,.536,abs(ray.y+.17*ray.x-.098));
        float warm=smoothstep(-.41,.816,-edgeHeight/57.+.313*ray.y);
        outgoingLight*=mix(vec3(.689,.745,.939),vec3(1.),warm);
        outgoingLight+=vec3(.004,.004,.006)*sheen
          +vec3(.251,.174,.114)*returnLight*smoothstep(.49,.864,normal.z)*warm;
        #include <opaque_fragment>`)
  }
  const body=slab(root,side,0,0,46.92,106,2.726,-3.179,4.92,.518,{steps:16})
  // One continuous return across the spine. The upper end reflects
  // a darker wall, while the rolled metal edge catches the light.
  const spine=finish(0xd6d7d9,.294,.658)
  spine.onBeforeCompile=shader=>{
    shader.vertexShader='varying float railHeight;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nrailHeight=position.y;')
    shader.fragmentShader='varying float railHeight;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec3 r=reflect(-normalize(vViewPosition),normal);
        float slope=smoothstep(-.745,.276,-railHeight/53.+.331*r.y+.182*r.x);
        outgoingLight*=.419+.712*slope;
        outgoingLight+=vec3(.374,.347,.273)*slope*smoothstep(.41,.857,r.z);
        #include <opaque_fragment>`)
  }
  rollHighlights(spine,.762,.984)
  const rail=form(root,spine,0,0,47.22,105.91,2.674,[
    [-4.249,.224],[-4.158,.099],[-3.963,.027],[-3.472,.004],
    [-2.883,.016],[-2.421,.064],[-2.308,.147],[-2.249,.205],
  ],{steps:21,sideSteps:96})
  // Roll the silver edge forward around the two ends. The metal
  // around the middle of the top and the FastPort remains level.
  const edge=rail.geometry.attributes.position
  for(let i=0;i<edge.count;i++){
    const t=T.MathUtils.clamp((Math.abs(edge.getY(i))-43.682)/9.284,0,1)
    const shoulder=T.MathUtils.smoothstep(Math.abs(edge.getX(i)),18.737,20.857)
    edge.setZ(i,edge.getZ(i)+6.677*shoulder*(1-Math.sqrt(1-t*t)))
  }
  rail.geometry.computeVertexNormals()
  const sideRail=slab(root,m.black,0,0,46.953,105.894,2.63,4.039,4.986,.127)
  const front=form(root,m.accent,0,0,46.96,105.904,2.682,[
    [4.859,.115],[5.004,.017],[5.732,.029],[6.794,.169],
    [7.686,.477],[8.296,.919],[8.665,1.428],[8.851,2.038],[8.935,2.741],[8.941,3.32],
  ],{steps:17,exponent:2.25})
  for(const end of [-1,1]) {
    // Rolled silver edge peeks over the black fascia at both ends.
    slab(root,m.silver,0,end*52.526,43.29,1.094,.543,5.24,7.965,.24,
      {curve:x=>-end*.324*(x/21.65)**8,steps:20})
  }
  display(root,m,front,map)
  navigation(root,m,buttons,navLights)
  keypad(root,m,buttons)
  const focus=ports(root,m,body,sideRail)
  const {slide,action,tick,logo}=optics(root,m)
  let selected=paints[0].keys
  function paint(finish) {
    const {color,edge,keys,brand}=finish
    m.accent.color.set(color)
    m.edge.color.set(edge)
    m.camera.color.set(edge).multiplyScalar(1.3)
    logo.material.color.set(brand)
    if (keys===selected) return
    selected=keys
    for (const [i,ch] of [...'123456789*0#'].entries()) {
      const b=buttons.get('key:'+ch)
      const old=b.material
      const material=keyMaterial(i,finish)
      old.map.dispose();old.emissiveMap.dispose()
      old.map=material.map
      old.emissiveMap=material.emissiveMap
      material.dispose()
    }
  }
  return {root,buttons,navLights,slide,action,tick,focus,paint}
}

export const handset={
  id:'k800i',brand:'Sony Ericsson',model:'K800i',series:'Cyber-shot',
  accent:'#46588a',pixels:[240,320],finishes:paints,createPhone,standby,
  sample(c,{photoKey}={}){if(!photoKey||photoKey==='k800i_0')standby(c,true)},
  hint:'点快门键翻到背面，点镜头滑盖开合。卡槽特写会揭开 M2 防尘盖。',
  controlIcon:'camera',detailIcons:['camera','port'],
  home:{pitch:-.17,yaw:.428,roll:-.176,zoom:1.196},
  states:[{value:1,label:'返回正面',yaw:.428,roll:-.176},{value:0,label:'打开镜头',yaw:PI-.337,roll:.113,keypad:false}],
  views:{
    lcd:{y:displayY,z:8.275,width:54,height:62,open:1},
    keypad:{y:-36.188,z:9.48,width:55,height:42,open:1},
    navigation:{y:-18.188,z:10.18,width:54,height:39,open:1,label:'导航摇杆'},
    top:{pitch:-1.51,y:-52.617,z:.888,width:55,height:33,open:1,label:'FastPort'},
    jack:{yaw:PI,x:0,y:16.52,z:-9.899,width:56,height:65,open:0,label:'镜头滑盖'},
    adapter:{yaw:1.432,pitch:.124,roll:PI/2,x:-24.099,y:13.826,z:1.209,width:67,height:43,open:1,label:'M2 卡槽'},
  }
}
