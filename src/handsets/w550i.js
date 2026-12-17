import * as T from 'three'
import { pearlReturn } from './w550i-return.js'
import { sideKeys, speakerEdge } from './w550i-sides.js'
import { controls,receiver,rockerGeometry } from './w550i-front.js'
import { rearAssembly, drawWordmark, batteryReturn } from './w550i-rear.js'
import { keycaps } from './w550i-keycaps.js'
import { finish, group, mesh, slab, form, print, disc, torus, canvasMap } from '../parts.js'
import { cutOpening, outline, plate } from '../openings.js'
import { text, box, ramp } from '../screens.js'
import { PI, plating, finishes, screen, fastPort } from './se-kit.js'
import { walkman } from './w800i-keys.js'

// Opening moves the two halves apart by twice this offset. At 23.35
// the three top numerals clear the chin in the oblique keypad view.
const axis=23.35
const paints=[
  { name:'活力橙', color:'#ff6003', edge:'#ac3d03' },
  { name:'兰花白', color:'#f4f2ed', edge:'#b5b4b0' },
  { name:'宇宙蓝', color:'#205488', edge:'#0d3558' },
]

function standby(c, sample=false) {
  box(c,ramp(c,0,18,220,264,'#883315','#c54b18','#dd6b1f','#a43315'),0,0,240,320)
  // The brightest streak crosses the descending arm of the W.
  for(const [x,y,r,tint] of [[35,295,126,'#ffc44e9e'],[212,44,93,'#ffdc7d66']]){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,tint);g.addColorStop(1,'#ffbb3800')
    box(c,g,0,0,240,320)
  }
  const mark=walkman(sample?'#c4d1e4':'#fff7e8')
  c.drawImage(mark.image,20,97,199,105)
  mark.dispose()
  for(let i=0;i<4;i++){
    c.beginPath()
    c.moveTo(-16+i*21,323)
    c.bezierCurveTo(112+i*7,264+i*17,193+i*16,142+i*21,214+i*19,-5)
    for(const [width,alpha] of [[19,'0a'],[8,'1a'],[i===0?3.6:1.5,i===0?'8d':'52']]){
      c.lineWidth=width
      c.strokeStyle='#fff4d8'+alpha
      c.stroke()
    }
  }
  for(let i=0;i<5;i++){
    box(c,'#f9f8f4',4+i*6,16-i*3,6,6+i*3)
    box(c,'#137bd1',5+i*6,17-i*3,4,4+i*3)
  }
  c.strokeStyle='#fff';c.lineWidth=1.6
  c.stroke(new Path2D('M47 11H51L57 5V20L51 15H47Z M45 4L62 21 M60 9Q65 12 60 16'))
  box(c,'#0e1925',200,8,6,11,1)
  box(c,'#0e1925',203,4,34,19,1)
  box(c,'#dce3dd',204,5,32,17,1)
  box(c,'#15202b',205,6,30,15)
  box(c,ramp(c,0,6,0,21,'#79947c','#367c49','#13331e'),207,7,27,13)
  // Pale handset glyphs have a dark keyline around every stroke.
  // In the closed photograph the network notice spans 4/5 of the LCD.
  function label(value,x,y,width,size,align,weight){
    c.save()
    c.font=weight+' '+size+'px Arial, "PingFang SC", sans-serif'
    c.textAlign=align
    c.translate(x,y)
    c.scale(width/c.measureText(value).width,1)
    c.strokeStyle='#160e17'
    c.lineWidth=2.42
    c.lineJoin='round'
    c.strokeText(value,0,0)
    c.fillStyle='#f8fafa'
    c.fillText(value,0,0)
    c.restore()
  }
  label(sample?'Karta SIM nieakt.':'中国移动',120,56,sample?193:91,24,'center',700)
  label('14:33',5,274,51,21,'left',500)
  label(sample?'13-wrz-25':'05-11-07',235,274,sample?97:81,21,'right',500)
  text(c,sample?'Połącz.':'通话',6,310,sample?26:22,'#090502','left',700)
  text(c,sample?'Menu':'菜单',234,310,sample?24:22,'#090502','right',700)
  // In the reference the unlit pixels still reflect ambient daylight.
  // Keep the interactive phone bright and use the reference exposure
  // only in the independent comparison scene.
  if(sample){
    box(c,ramp(c,0,0,110,290,'#10142799','#111329a1','#09081899'),0,0,240,320)
    box(c,ramp(c,0,50,218,217,'#160f1c28','#cbc1d50a','#282b372c'),0,0,240,320)
  }
}

function sample(c,{photoKey}={}){
  if(photoKey==='w550i_side'){
    // Dim standby clock, visible through the unlit orange-brown panel.
    box(c,ramp(c,0,0,226,271,'#332820','#4b3628','#3e302b'),0,0,240,320)
    text(c,'16:20',89,164,41,'#241a17','center',400)
    return
  }
  if(photoKey==='w550i_light'){
    box(c,ramp(c,20,0,220,316,'#082378','#1b50bf','#16378d'),0,0,240,320)
    for(const [x,y,r] of [[122,84,33],[148,174,51]]){
      const glow=c.createRadialGradient(x,y,0,x,y,r*1.47)
      glow.addColorStop(0,'#8eacbf00');glow.addColorStop(.43,'#8eacbf0b')
      glow.addColorStop(.66,'#c2bc8887');glow.addColorStop(1,'#8eacbf00')
      box(c,glow,0,0,240,320)
    }
    for(let i=0;i<5;i++)box(c,'#7b94ad',6+i*5,18-3*i,3,4+i*3)
    box(c,'#54765f',201,6,33,13)
    for(const [value,x,y,size,align] of [
      ['Orange',120,48,20,'center'],['11:21',6,272,17,'left'],['20.01.06',234,272,17,'right'],
      ['Anrufe',5,312,20,'left'],['Menü',235,312,20,'right'],
    ])text(c,value,x,y,size,'#8194ab',align,500)
    return
  }
  standby(c,true)
}

// The paired soft keys straddle two shells. Evaluate their occlusion in
// the same physical space on either side of the paint break, including
// the shallow shadows just outside the chrome rims.
const frontOcclusion=/* glsl */`
  float controlShade(vec2 p) {
    p.x=abs(p.x);
    vec2 ring=abs((p-vec2(0.,${rockerGeometry.y}))/vec2(${rockerGeometry.xScale},${rockerGeometry.yScale}))/vec2(9.798,9.61);
    float bezel=(pow(pow(ring.x,3.54)+pow(ring.y,3.54),1./3.54)-1.)*9.54;
    vec2 bar=p-vec2(14.626,-22.918);
    bar.x+=.019*bar.y;
    float twin=length(vec2(bar.x,max(0.,abs(bar.y)-3.451)))-3.293;
    float discEdge=length(p-vec2(14.814,-34.538))-2.86;
    float gap=max(0.,min(bezel,min(twin,discEdge)));
    return 1.-.397*exp(-gap*3.46)-.133*exp(-gap*.78);
  }
`

function gameKeys(front,m,layers,buttons,glass) {
  const chrome=plating(0x494844,.517,.011)
  // The upper part of each pillowed cap sits in shade under its rim.
  const inset=finish(0xffffff,.224,.41,{envMapIntensity:1.264,
    map:canvasMap(160,160,(c,w,h)=>{
      box(c,ramp(c,0,0,0,h,'#181819','#55565a','#a1a1a4','#d5d6d7','#babcbf','#71737b'),0,0,w,h)
      const rim=c.createLinearGradient(0,0,w,0)
      for(const [t,stop] of [[0,'#151720ae'],[.16,'#4246530b'],[.78,'#eff4fd0f'],[1,'#24283998']])rim.addColorStop(t,stop)
      box(c,rim,0,0,w,h)
    }),
  })
  const smoked=new T.MeshPhysicalMaterial({color:0x686966,roughness:.098,metalness:.114,
    ior:1.48,clearcoat:1,clearcoatRoughness:.051,transparent:true,opacity:.132,depthWrite:false})
  smoked.userData.keySkin=true
  smoked.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 v=normalize(vViewPosition),r=reflect(-v,normal);
      float gleam=1.-smoothstep(.014,.164,abs(r.x-.25*r.y-.235));
      float slope=1.-abs(dot(v,normal));
      float edge=1.-smoothstep(.008,.124,abs(abs(r.x+.09*r.y)-.624));
      float shine=1.-smoothstep(.023,.12,abs(r.y-.305*r.x+.371));
      diffuseColor.a+=.26*gleam+.31*slope+.19*edge+.13*shine;
      outgoingLight+=vec3(.389+.435*slope)*gleam+vec3(.641*edge+.377*shine);
      #include <opaque_fragment>`)
  }
  for(const s of [-1,1]){
    // Keep a continuous strip of the lens between the tip of each
    // control and the orange return, including at the sloping corners.
    const wing=group(front,s*13.884,32.955,9.652)
    wing.scale.set(.951,.987,.772)
    wing.rotation.z=-s*.075
    wing.userData.action=s<0?'prev':'next'
    wing.userData.pressKey=s<0?'game-left':'game-right'
    const recess=outline(0,0,5.934,5.919,.331,2.933)
    for(const layer of layers)cutOpening(layer,wing,recess,1.23)
    cutOpening(glass,wing,outline(0,-.091,6.47,6.375,.407,3.164),.015,m.graphite)
    slab(wing,m.gap,0,0,6.024,5.978,[.339,2.951],-1.32,-.614,.087).name='W550i switch bed'
    // Roll the chrome lip inwards around the U, with a dark clearance
    // both outside the rim and between the rim and the recessed centre.
    form(wing,m.graphite,0,-.11,6.342,6.187,[.403,3.12],[
      [-.263,.112],[-.064,.005],[.016,.066],[.048,.211],[.032,.303],[-.45,.437],
    ],{hole:true,steps:15,exponent:2})
    form(wing,chrome,0,0,5.664,5.668,[.287,2.831],[
      [-.475,.034],[.154,.023],[.313,.062],[.379,.14],
      [.398,.224],[.363,.283],[.283,.314],[-.175,.341],[-.475,.359],
    ],{hole:true,steps:18,exponent:2})
    const plunger=group(wing)
    buttons.set(wing.userData.pressKey,{key:plunger,depth:.095})
    form(plunger,inset,0,0,4.787,4.777,[.657,2.365],[
      [-.461,.123],[-.371,.038],[-.051,.021],[.068,.046],
      [.115,.142],[.173,.331],[.229,.725],[.258,1.337],
    ],{steps:17,exponent:2})
    form(plunger,smoked,0,0,4.741,4.791,[.56,2.368],[
      [.045,.047],[.143,.061],[.211,.197],[.267,.404],[.308,.822],[.326,1.5],
    ],{steps:17,exponent:2}).renderOrder=2
  }
}

function innerCover(front,carrier,m){
  // A pressed sheet sits on the keyboard side of the rotating display.
  // The exposed end is the one behind the receiver, above the pivot.
  const seat=group(front,0,14.102,.182)
  seat.rotation.y=PI
  const w=42.589,h=41.542,ends=[4.24,1.19]
  cutOpening(carrier,seat,outline(0,0,w,h,...ends),.458,m.trim)
  const W=walkman('#fff')
  const relief=canvasMap(1024,998,(c,width,height)=>{
    c.fillStyle='#393939'
    c.fillRect(0,0,width,height)
    const size=width*18.146/w
    c.shadowBlur=4
    c.shadowColor='#ddd'
    c.drawImage(W.image,(width-size)*.5,height*.236-size*.254,size,.508*size)
  })
  W.dispose()
  relief.colorSpace=T.NoColorSpace
  const satin=finish(0xb6b7b2,.449,.438,{bumpMap:relief,bumpScale:.472,envMapIntensity:1.158})
  satin.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=vBumpMapUv*vec2(427.,416.);
      float grain=fract(52.982*fract(dot(floor(p),vec2(.0671,.005837))))-.5;
      float fade=1.-smoothstep(.42,2.4,length(fwidth(p)));
      // Grazing highlights on the two opposed edges of the stamp.
      // Use a fixed width on the sheet, widening by one pixel at distance.
      vec2 edge=vec2(.57,.82)*max(vec2(.00259),fwidth(vBumpMapUv)*.83);
      float light=texture2D(bumpMap,vBumpMapUv+edge).r;
      float shade=texture2D(bumpMap,vBumpMapUv-edge).r;
      outgoingLight*=1.+.71*(light-shade);
      float hot=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      outgoingLight=outgoingLight*(1.+.182*fade*grain)/(1.+.657*max(0.,hot-.59));
      #include <opaque_fragment>`)
  }
  slab(seat,m.graphite,0,0,w+.21,h+.17,ends,-.518,-.144,.057)
  const insert=slab(seat,satin,0,0,w-.158,h-.148,[4.17,1.078],-.22,-.016,.079,{steps:20,exponent:2})
  insert.name='W550i embossed inner cover'
  const notch=group(seat,0,20.275,-.019)
  cutOpening(insert,notch,outline(0,0,8.61,.468,.219),.375,m.graphite)
  slab(notch,m.gap,0,0,8.673,.574,.244,-.196,-.102,.021)
}

function upper(front,m,map,buttons,lights) {
  front.userData.action='slide'
  // A gently arched forehead and a deeper, continuous curve under the pad.
  const opts={steps:22,exponent:2.14,sideSteps:12,
    // The bottom radius follows the matching roll on the silver base.
    // Excess bow exposes its flat inner land at a grazing angle.
    curve:(x,y)=>(x/23.18)**2*(y>0?-1.65*y/42:-3.259*y/42)}
  const ends=[5.803,12.94]
  // The undercut skirt clears the key tops throughout the swivel.
  const carrier=slab(front,m.silver,0,-4.18,45.34,83.38,ends,.182,1.91,.383,opts)
  carrier.name='W550i display underside'
  innerCover(front,carrier,m)
  slab(front,m.trim,0,-4.18,45.57,83.66,ends,.518,1.779,.278,opts).name='W550i inner trim'
  slab(front,m.silver,0,-4.18,46.159,84.439,ends,.944,2.555,.216,opts).name='W550i upper rail'
  slab(front,m.edge,0,-4.18,46.073,84.436,ends,2.454,2.714,.095,opts).name='W550i paint return'
  const cover=form(front,m.accent,0,-4.18,46.35,84.93,ends,[
    [2.602,.32],[2.825,.086],[3.079,.02],[5.57,0],[6.67,.114],[7.52,.41],
    [8.18,.76],[8.782,1.17],[9.239,1.71],[9.495,2.12],[9.563,2.55],[9.575,2.93],
  ],opts)
  // The lower lip turns away from the light towards its free edge.
  const {normal,position}=cover.geometry.attributes
  for(let i=0;i<position.count;i++){
    const fall=T.MathUtils.smoothstep(-position.getY(i),19,40)
    // A shallow return hides the silver carrier in the closed position.
    // The centre key of the first row stays clear with the swivel open.
    const chin=T.MathUtils.smoothstep(-position.getY(i),32.4,41.9)
    const bridge=T.MathUtils.smoothstep(position.getY(i),34.4,41.6)
      *(1-T.MathUtils.smoothstep(Math.abs(position.getX(i)),6.36,17.82))
    // Most of the extra roll is on the front-facing shoulder. The
    // return behind the power button does not follow this raised edge.
    const crown=.458+.312*T.MathUtils.smoothstep(position.getZ(i),6.07,8.69)
    position.setY(i,position.getY(i)-.143*chin+crown*bridge)
    normal.setY(i,normal.getY(i)-.12*fall*normal.getZ(i))
    normal.setX(i,normal.getX(i)+.0022*position.getX(i)*normal.getZ(i))
  }
  cover.name='W550i enamel shell'
  cover.geometry.normalizeNormals()
  // The small microphone slot belongs to the rotating half, above
  // the connector when shut. Cut through the rolled orange surface.
  const mouth=group(front,0,-46.794,3.175)
  mouth.rotation.x=PI/2
  mouth.name='W550i microphone slot'
  cutOpening(cover,mouth,outline(0,0,7.296,.887,.366),1.014,finish(0x312522,.644,.02,{side:T.DoubleSide}))
  slab(mouth,m.gap,0,0,7.52,1.013,.437,-1.087,-.888,.064).name='W550i microphone baffle'
  // Extend the smoked area down to the two soft-key dividers. Keep
  // the earpiece end, silver LCD frame and display aperture fixed.
  const fasciaY=6.579
  const feather=slab(front,m.edge,0,fasciaY+.03,41.269,60.18,[5.07,3.11],8.46,9.601,.153,{bow:1.25})
  const graphite=finish(0xffffff,.208,.321,{envMapIntensity:1.45,map:canvasMap(556,788,(c,w,h)=>{
    box(c,ramp(c,0,0,w*.25,h,'#7d7c81','#a5a4a8','#99999e','#858386','#787577'),0,0,w,h)
    c.strokeStyle='#37343aab'
    c.lineWidth=5
    c.beginPath();c.roundRect(0,0,w,h,[68,68,38,38]);c.stroke()
    c.shadowBlur=22;c.shadowColor='#11141b'
    box(c,'#232324',w/2-81,-19,162,59,19)
    for(const x of [87,w-87]){
      box(c,'#29272b',x-38,4,76,84,33)
      box(c,'#29272b',x-39,h-64,78,133,36)
    }
  })})
  graphite.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 fascia;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>\nfascia=position.xy+vec2(0.,${fasciaY});`)
    shader.fragmentShader='varying vec2 fascia;\n'+frontOcclusion+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r=reflect(-normalize(vViewPosition),normal);
      float strip=1.-smoothstep(.016,.247,abs(r.x+.39*r.y+.023-.184*vMapUv.x));
      float side=smoothstep(.325,.46,abs(vMapUv.x-.5));
      float shade=1.-smoothstep(.004,.091,abs(r.x+.38*r.y+.132));
      vec3 cell=fract(floor(vMapUv.xyx*vec3(429.,664.,429.))*vec3(.1031,.11369,.13787));
      cell+=dot(cell,cell.yzx+19.19);
      float grain=fract((cell.x+cell.y)*cell.z)-.5;
      float fade=1.-smoothstep(.305,3.67,length(fwidth(vMapUv*vec2(429.,664.))));
      outgoingLight=outgoingLight*(1.071-.274*side-.225*shade)*(1.+grain*.238*fade)+vec3(.063,.067,.074)*strip;
      outgoingLight*=controlShade(fascia);
      #include <opaque_fragment>`)
  }
  const bezel=slab(front,graphite,0,fasciaY,40.827,59.825,[4.87,2.95],9.02,9.679,.174,{bow:1.215})
  // Measured normal to the printed mask in three poses. The top
  // silver margin is unchanged. The side strips are about 1.3 mm.
  const ledge=slab(front,finish(0xd0d8e1,.292,.159),0,6.792,33.462,43.732,[1.589,2.85],9.541,9.716,.062)
  ledge.name='W550i silver print carrier'
  // Projecting the four black-mask corners into the handset plane in
  // the three reference views put their centre at y=7.92 to 8.51 mm.
  // The active 176 x 220 panel retains its square pixel pitch.
  const lcd=screen(front,{...m,trim:m.black},[cover,feather],map,{
    y:8.229,z:10.217,w:27.84,h:34.8,
    windowW:30.839,windowH:38.308,mask:new T.MeshBasicMaterial({color:0x020204}),
    r:.874,reflection:1.061,fascia:{y:fasciaY,w:40.768,h:59.707,r:[4.87,2.95],bow:1.215},
  })
  const glass=lcd.cover
  lcd.lcd.material.uniforms.liftStart.value=.475
  // The wide black mask sits behind the lens. Open the silver printed
  // surround to its outer edge, leaving the whole black border visible.
  for(const panel of [bezel,ledge])cutOpening(panel,lcd.frame,outline(0,0,30.803,38.251,.867),1.663)
  const badge=canvasMap(900,120,(c,w,h)=>{
    c.translate(w/2,h/2)
    c.scale(w/300,h/40)
    drawWordmark(c,'#64646a')
  })
  print(front,badge,0,30.876,9.695,17.691,2.128)
  // Rectified against the lower edge of the black mask, the full
  // orange print spans about 19.4 mm in all three photographs.
  print(front,walkman('#f05808'),-7.29,-12.959,9.724,5.016,2.864).name='W550i lower print'
  const lettering=canvasMap(600,70,c=>{
    c.strokeStyle='#e44703';c.lineWidth=10.8;c.lineJoin='round';c.lineCap='round'
    c.stroke(new Path2D('M8 9L27 61H48L60 15L76 61H95L111 9 M115 61L145 9H159L189 61H145 M205 9V61H269 M284 9V61 M285 40H327L350 9 M320 40L355 61 M362 61L383 9H402L411 56H423L437 9H448L466 61 M468 61L494 9H508L537 61H497 M546 61V9H557L590 61V9'))
  })
  print(front,lettering,2.42,-13.472,9.724,14.892,1.316).name='W550i lower print'
  receiver(front,m,[cover,feather,bezel],glass)
  gameKeys(front,m,[cover,feather,bezel],buttons,glass)
  controls(front,m,buttons,lights,[cover,feather,bezel],glass)
  sideKeys(front,m,cover,buttons)
}

// The white return clamps the small W insert. The raised U starts flush
// with the wings and rounds over without a second intersecting strip.
const returnArc=x=>1.62*(x/22.7)**2
function keys(base,m,buttons,lights) {
  const bed=group(base,0,14.76)
  bed.rotation.z=PI
  // Fine silver background and stepped white U-shaped lower moulding.
  const deck=finish(0xd7dce0,.289,.29,{envMapIntensity:1.34,map:canvasMap(980,910,(c,w,h)=>{
    const sheen=c.createLinearGradient(0,0,w,h)
    sheen.addColorStop(0,'#dedfe2');sheen.addColorStop(.41,'#fcfdff');sheen.addColorStop(.89,'#e6ebee');sheen.addColorStop(1,'#e5e5e6')
    c.fillStyle=sheen;c.fillRect(0,0,w,h)
    let seed=550
    const sample=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    for(let i=0;i<189000;i++){
      c.fillStyle=(i%2)?'#161a261f':'#ffffff4a'
      c.fillRect(sample()*w,sample()*h,1.06,1.06)
    }
    const edge=c.createLinearGradient(0,0,0,h)
    edge.addColorStop(0,'#161813ac')
    edge.addColorStop(.27,'#272b3365')
    edge.addColorStop(.42,'#30354023')
    edge.addColorStop(.5,'#171d2c00')
    c.fillStyle=edge
    c.fillRect(0,0,w,h)
  })})
  // Directional flecks on the stamped tray remain fixed to the metal.
  // Filter them smoothly at grazing angles or minified sizes.
  deck.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 uv=vMapUv*vec2(632.,688.);
      vec2 cell=floor(uv);
      vec3 hash=fract(cell.xyx*vec3(.1031,.11369,.13787));
      hash+=dot(hash,hash.yzx+19.19);
      float flakes=fract((hash.x+hash.y)*hash.z)-.5;
      float weight=1.-smoothstep(.68,2.57,length(fwidth(uv)));
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float band=1.-smoothstep(.026,.26,abs(ray.x+.44*ray.y+.32*vMapUv.x-.28));
      float sheen=1.-smoothstep(.029,.285,abs(ray.y-.24*ray.x-.116));
      // The rolled return shades the exposed tongue, strongest where
      // the pearl trim sits proud of the uninterrupted metal surface.
      vec2 mm=(vMapUv-.5)*vec2(45.877,42.472)+vec2(0.,7.226);
      // At whole-phone scale the finer aluminium particles merge.
      // A second, filtered spatial band survives at this magnification.
      vec2 coarseCell=floor(mat2(.89,-.456,.456,.89)*mm*6.49);
      vec3 speck=fract(coarseCell.xyx*vec3(.1268,.15937,.29869));
      speck+=dot(speck,speck.yzx+16.19);
      float mottling=fract((speck.x+speck.z)*speck.y)-.5;
      float visible=1.-smoothstep(1.06,3.19,length(fwidth(mm*6.49)));
      vec2 axis=normalize(vec2(dFdx(mm.y),dFdy(mm.y))+vec2(.00001));
      float crossLight=axis.x*axis.x;
      float response=.793+.514*crossLight;
      float shoulder=smoothstep(7.56,14.3,mm.y);
      float inside=1.-smoothstep(9.31,19.15,abs(mm.x));
      response*=1.-.276*inside*(1.-crossLight)*(1.-shoulder);
      outgoingLight=(outgoingLight*(.649+.217*sheen)+vec3(.105*band))*response;
      outgoingLight+=vec3(.093,.095,.106)*shoulder;
      float sky=smoothstep(.41,.866,ray.y-.083*ray.x)*smoothstep(-.312,.089,ray.z);
      outgoingLight+=vec3(.20,.197,.184)*sky;
      outgoingLight*=1.+flakes*weight*.426+.231*mottling*visible;
      float seam=mm.y+14.01-1.62*pow(abs(mm.x)/22.7,2.);
      outgoingLight*=1.-.34*exp(-3.14*max(0.,seam));
      #include <opaque_fragment>`)
  }
  // Retain the upper edge at 28.462 mm. The lower seam runs all the
  // way across the phone between the key ferrules and the logo insert.
  const curve=(x,y)=>returnArc(x)*(1-T.MathUtils.smoothstep(y,-21.,-9.))
    -.39*(x/22.94)**2*T.MathUtils.smoothstep(y,13.,21.)
  slab(bed,deck,0,7.226,45.877,42.472,[3.27,.68],-1.397,-.874,.121,{curve,sideSteps:15}).name='W550i keyboard tray'
  // The broad pearl border returns over the silver keyboard and the
  // darker metal shoulder at the hanging loop.
  // A rolled silver ledge and fine dark joint separate the white cap from the loop.
  const lip={curve:x=>1.86*(x/22.7)**2,steps:22,exponent:2}
  slab(bed,m.steel,0,-18.94,45.96,11.6,[.24,5.79],-3.62,-1.407,.38,lip)
  slab(bed,m.gap,0,-18.96,45.72,9.90,[.22,4.85],-1.407,-1.155,.083,{curve:returnArc})
  const satin=finish(0xe4e7e6,.328,.135,{envMapIntensity:1.183})
  satin.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 pearlPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\npearlPoint=position.xy;')
    shader.fragmentShader='varying vec2 pearlPoint;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float gap=-pearlPoint.y-14.18+1.62*pow(abs(pearlPoint.x)/22.7,2.);
        outgoingLight*=.276+.724*smoothstep(.038,.324,gap);
        #include <opaque_fragment>`)
  }
  const pearl=pearlReturn(45.17,-14.29,-23.534,4.37,11.99,-20.783,3.03,-1.155,-.646,.11,returnArc)
  mesh(bed,pearl,satin,0,0,0).name='W550i one-piece pearl return'
  const badge=finish(0xacb2bb,.345,.464,{envMapIntensity:1.21})
  badge.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=floor(vUv*vec2(361.,100.));
      vec3 hash=fract(p.xyx*vec3(.109,.13819,.13657));
      hash+=dot(hash,hash.yzx+19.16);
      float fade=1.-smoothstep(.77,3.3,length(fwidth(vUv*vec2(361.,100.))));
      float grain=(fract((hash.x+hash.y)*hash.z)-.5)*fade;
      vec2 axis=normalize(vec2(dFdx(vUv.y),dFdy(vUv.y))+vec2(.00001));
      float crossLight=pow(abs(axis.x),3.);
      vec3 reflected=vec3(.386,.416,.434)*crossLight*max(0.,normal.z);
      float seamShade=1.-.714*smoothstep(.957,.998,vUv.y);
      outgoingLight=((outgoingLight*.672+vec3(.056))*(1.+.343*grain)+reflected)*seamShade;
      #include <opaque_fragment>`)
  }
  badge.defines={USE_UV:''}
  slab(bed,badge,0,-17.364,23.462,6.372,[.123,2.864],-1.155,-.837,.068,
    {curve:returnArc,steps:22,exponent:2}).name='W550i W insert'
  print(bed,walkman('#ff5100'),0,-17.297,-.821,7.816,3.907)
  keycaps(bed,m,buttons,lights)
  bed.name="W550i tray assembly"
}

function lower(base,m,buttons,lights) {
  const rear=group(base)
  rear.rotation.y=PI
  const inside=m.silver.clone()
  inside.onBeforeCompile=shader=>{
    m.silver.onBeforeCompile(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      // The flat inner land is occluded by the perimeter lip. Keep
      // this falloff off the control caps and the acoustic recess.
      float well=1.-smoothstep(.003,.153,abs(silverPoint.z+1.074));
      outgoingLight*=1.-.87*well;
      #include <opaque_fragment>`)
  }
  inside.customProgramCacheKey=()=>'w550-inner-silver'
  const chassis=form(base,inside,0,-4.166,46.36,84.631,[7.13,12.998],[
    [-7.387,.968],[-7.248,.449],[-6.81,.174],[-6.15,.024],[-2.055,0],
    [-1.472,.114],[-1.178,.325],[-1.086,.533],[-1.074,.802],
  ],{bow:2.34,steps:17,sideSteps:88})
  chassis.name='W550i chassis'
  const wall=chassis.geometry.attributes.position
  for(let i=0;i<wall.count;i++){
    const x=wall.getX(i),y=wall.getY(i)+chassis.position.y,z=wall.getZ(i)
    const lift=batteryReturn(x,y)*T.MathUtils.clamp((-z-1.61)/5.38,0,1)
    wall.setZ(i,z+lift)
  }
  chassis.geometry.computeVertexNormals()
  const rebate=finish(0xdde0e4,.29,.441,{envMapIntensity:1.38})
  // Only the short return beneath the rotary joint falls into shadow.
  // The outside wall carries the silver finish up to that narrow reveal.
  rebate.onBeforeCompile=shader=>{
    shader.vertexShader='varying float landZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nlandZ=position.z;')
    shader.fragmentShader='varying float landZ;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
      `float occlusion=smoothstep(-.679,-.197,landZ);
       outgoingLight*=1.027-.957*occlusion;
       #include <opaque_fragment>`)
  }
  // The narrow return rises behind the silver rim. It is continuous
  // with the chassis and stops below the moving display's underside.
  form(base,rebate,0,-4.166,46.03,84.28,[7.13,12.99],[
    [-1.315,.129],[-1.01,0],[-.484,.061],[-.225,.22],[-.121,.293],
    [.063,.329],[.116,.378],[.134,.424],[.134,.494],[.11,.546],
    [.044,.567],[-.318,.58],[-1.272,.599],
  ],{bow:2.34,steps:17,hole:true}).name='W550i rotary edge return'
  // Roll both faces into the slot, following the same arc as the outer rail.
  // A deep chamfer flares out towards the rear. Its narrowest point
  // still faces the keyboard and determines the unobstructed opening.
  const flare={width:34.87,height:5.986,radius:2.935,y:3.714}
  const slot={width:29.585,height:3.269,radius:1.609,y:3.128}
  const polished=finish(0xd2d6db,.257,.401,{envMapIntensity:1.532})
  polished.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 strapPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nstrapPoint=position;')
    shader.fragmentShader='varying vec3 strapPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      // A broad overhead source reflects in the bright upper land.
      // Use the real rolled normals; neither the tunnel nor the
      // underside sees the same source when the handset turns over.
      vec3 r=reflect(-normalize(vViewPosition),normal);
      float sky=smoothstep(.495,.912,r.y)*(1.-smoothstep(.112,.603,abs(r.z-.208)));
      float panel=1.-smoothstep(.012,.253,abs(r.x-.196*r.z-.211));
      float top=smoothstep(-4.013,-3.226,strapPoint.z)*smoothstep(.179,.882,vColor.r);
      outgoingLight+=vec3(.905,.963,1.)*top*sky*(.93+2.17*panel);
      #include <opaque_fragment>`)
  }
  // The inside of the through-slot receives much less light than the
  // support. Keep the central opening transparent at every angle.
  const loop=form(base,polished,0,37.389,46.072,17.97,[8.92,1.21],[
    [-7.31,1.12],[-7.31,.99],[-7.19,.74],[-6.83,.34],[-6.27,.07],
    [-5.82,0],[-4.93,0],[-4.26,.12],[-3.68,.44],[-3.26,.95],
    [-3.12,1.53],[-3.1,1.87],[-3.1,.07,slot],[-3.14,.31,slot],
    [-3.28,.54,slot],[-3.51,.68,slot],[-3.8,.72,slot],[-6.62,.72,flare],
    [-6.91,.68,flare],[-7.14,.54,flare],[-7.27,.31,flare],[-7.31,.07,flare],
  ],{hole:true,curve:x=>-2.61*(x/23.036)**2,steps:20,sideSteps:6,exponent:2})
  loop.name='W550i strap loop'
  const g=loop.geometry,a=g.attributes.position
  const tint=[]
  const stride=a.count/22
  for(let i=0;i<a.count;i++){
    const step=Math.floor(i/stride)
    const level=[.77,.89,.915,.784,.8,.915,.986,1,.92,.947,.99,1,1,.867,.659,.19,.052,.127,.175,.332,.767,.905][step]
    tint.push(level,level,level)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  polished.vertexColors=true
  const bed=slab(rear,m.silver,0,-3.878,45.596,83.354,[7.093,12.87],
    6.481,9.028,1.186,{bow:2.16,sideSteps:88})
  bed.name='W550i battery bed'
  const stock=bed.geometry.attributes.position
  for(let i=0;i<stock.count;i++){
    const x=stock.getX(i),y=stock.getY(i)
    const inset=T.MathUtils.smoothstep(-y,-12.1,-1.8)
    stock.setX(i,x-.921*inset*x/22.798)
    stock.setY(i,y+.69*T.MathUtils.smoothstep(-y,29.1,41.6))
    stock.setZ(i,stock.getZ(i)-batteryReturn(-x,y+bed.position.y))
  }
  bed.geometry.computeVertexNormals()
  rearAssembly(rear,m)
  keys(base,m,buttons,lights)
  speakerEdge(base,m,chassis)
  // The socket is on the base, directly below the swivel when closed.
  const p=group(base,0,-45.868,-4.158)
  p.rotation.x=PI/2
  // Sink the broad flap into its own counterbore before piercing the
  // narrow connector hole. Otherwise the rolled case hides the cap.
  cutOpening(chassis,p,outline(-.233,0,22.733,5.923,.891),.681)
  plate(p,m.steel,outline(-.233,0,22.719,5.903,.897),
    [outline(0,0,20.209,4.963,.284)],-.705,-.354,.029).name='W550i FastPort seat'
  fastPort(p,m,chassis)
  const hinge=group(p,-10.44,0,.207)
  hinge.name='W550i FastPort flap'
  // A pin supported at the two ends leaves the central arc free. The
  // deep radii at the hinge end keep the moving cover off both lugs.
  for(const s of [-1,1]){
    slab(p,m.graphite,-10.44,s*2.652,.617,.308,.131,-.379,.37,.072).name='W550i FastPort lug'
    disc(p,m.graphite,-10.44,s*2.652,.207,.311,.308).rotation.x=PI/2
  }
  disc(hinge,m.trim,0,0,0,.187,5.412).rotation.x=PI/2
  disc(hinge,m.trim,0,0,0,.381,4.669).rotation.x=PI/2
  const rubber=finish(0x8b8d89,.695,.017)
  rubber.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float facing=clamp(dot(normalize(vViewPosition),normal),0.,1.);
      outgoingLight*=.302+.642*smoothstep(.091,.93,facing);
      #include <opaque_fragment>`)
  }
  const seal=finish(0x878882,.61,.056)
  slab(hinge,seal,10.44,0,21.359,5.613,[2.21,2.08,2.08,2.21],-.134,.381,.184,{exponent:2})
  // Continue the softer inner skin around the sleeve. Leave the two
  // stationary end supports exposed as the flap rotates away.
  slab(hinge,seal,.656,0,1.389,3.97,.553,-.219,.247,.181,{exponent:2})
  form(hinge,seal,10.46,0,18.867,3.998,1.215,[
    [-.117,.345],[-.189,.31],[-.248,.258],[-.268,.161],
    [-.237,.085],[-.181,.035],[-.113,.013],
  ],{exponent:2,steps:15,hole:true})
  // The grey rubber skin is slightly crowned. It runs continuously
  // to the free end, without a separately painted latch.
  const flap=form(hinge,rubber,10.44,0,21.112,5.435,[2.118,1.968,1.968,2.118],[
    [.204,.022],[.359,0],[.443,.043],[.51,.146],[.562,.377],[.614,.891],[.637,1.831],
  ],{exponent:2,steps:16,sideSteps:8})
  flap.name='W550i rubber dust cover'
  return hinge
}

// A soft contact shadow travels with the display assembly. Transform
// the receiver into cover space so the falloff still follows the orange
// lip with the arms at 90 degrees. No detached shadow quad is required.
function shadeTray(bed,front){
  const inverse=new T.Matrix4()
  const done=new Set()
  bed.traverse(o=>{
    if(!o.isMesh || o.material.isShaderMaterial||o.material.transparent)return
    if(!o.name.startsWith('W550i keyboard') && !o.parent.name.startsWith('Key '))return
    o.onBeforeRender=()=>inverse.copy(front.matrixWorld).invert()
    const mat=o.material
    if(done.has(mat))return
    done.add(mat)
    const begin=mat.onBeforeCompile.bind(mat), key=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>key+'-swivel'
    mat.onBeforeCompile=shader=>{
      begin(shader)
      shader.uniforms.coverMatrix={value:inverse}
      shader.vertexShader='varying vec3 trayPoint; uniform mat4 coverMatrix;\n'+shader.vertexShader.replace(
        '#include <project_vertex>',`#include <project_vertex>
        trayPoint=(coverMatrix*modelMatrix*vec4(transformed,1.)).xyz;`)
      shader.fragmentShader='varying vec3 trayPoint;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
        {
        vec2 d=trayPoint.xy-vec2(-.17,-4.64);
        float coverRadius=d.y<0.?12.68:5.64;
        d=abs(d)-vec2(22.911,42.49)+vec2(coverRadius);
        float sd=length(max(d,vec2(0.)))+min(max(d.x,d.y),0.)-coverRadius;
        float distanceToLip=max(0.,sd-.18);
        float occlusion=.433*exp(-.56*distanceToLip)+.151*exp(-.142*distanceToLip);
        outgoingLight=mix(outgoingLight,totalEmissiveRadiance,occlusion);
        }
        #include <opaque_fragment>`)
    }
  })
}

function createPhone(map) {
  const root=new T.Group(), spindle=group(root), front=group(spindle,0,axis), arm=group(spindle), base=group(arm,0,axis)
  const m=finishes(), buttons=new Map(), navLights=[]
  m.silver.metalness=.359
  m.silver.roughness=.361
  m.silver.envMapIntensity=1.354
  m.silver.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 silverPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nsilverPoint=position;')
    shader.fragmentShader='varying vec3 silverPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float strip=1.-smoothstep(.009,.125,abs(ray.x+.28*ray.y-.19));
      float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      outgoingLight=outgoingLight*(.951+.076*ray.y)/(1.+.44*max(0.,peak-.583))
        +diffuseColor.rgb*(.072*strip+.042);
      // A long, rolled sidewall sees the diffuser only at one end.
      float side=smoothstep(18.4,22.91,abs(silverPoint.x));
      float beam=1.-smoothstep(.017,.259,abs(ray.x-.24*ray.y+.008*silverPoint.y-.39));
      outgoingLight*=mix(1.,.819+.14*beam,side);
      // The thin undercut between the two halves is less exposed
      // than the outside of the keyboard tray and the chrome trim.
      float land=smoothstep(.16,.86,silverPoint.z)*(1.-smoothstep(2.57,2.94,silverPoint.z));
      // On the satin side the lower half of the studio is dark.
      // The rolled strip nearest the cover still returns a slim glint.
      float darkFloor=smoothstep(.142,.814,-ray.y+.133*ray.x);
      float band=1.-smoothstep(.039,.373,abs(silverPoint.z-1.083));
      outgoingLight*=1.-.44*land;
      outgoingLight*=1.-side*darkFloor*mix(.667,.331,land);
      outgoingLight+=vec3(.472,.454,.426)*side*band*darkFloor;
      float high=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      float excess=max(0.,high-.611);
      outgoingLight*=1.-side*(excess-excess/(1.+3.06*excess))/max(.001,high);
      #include <opaque_fragment>`)
  }
  // Smooth painted shell. The granular silver finish belongs to the
  // exposed keyboard tray and should not show through on the orange lip.
  m.accent=new T.MeshPhysicalMaterial({
    color:0xff6500,roughness:.43,metalness:.053,specularIntensity:.311,
    clearcoat:.297,clearcoatRoughness:.319,
  })
  const keyFrame={value:new T.Matrix4()},keyFlux={value:0}
  m.accent.onBeforeCompile=shader=>{
    shader.uniforms.keyFrame=keyFrame
    shader.uniforms.keyFlux=keyFlux
    shader.vertexShader='varying vec3 enamelPoint,keyPoint; uniform mat4 keyFrame;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nenamelPoint=position; keyPoint=(keyFrame*vec4(position,1.)).xyz;')
    shader.fragmentShader='varying vec3 enamelPoint,keyPoint; uniform float keyFlux;\n'+frontOcclusion+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float edge=1.-smoothstep(.019,.128,abs(ray.y-.146*ray.x+.282));
      vec3 view=normalize(vViewPosition);
      float f=1.-abs(dot(normal,view));
      float clear=1.-smoothstep(.018,.154,abs(ray.x+.14*ray.y-.44));
      float flank=1.-smoothstep(.041,.155,abs(abs(ray.x)-.672));
      float shoulder=smoothstep(7.6,9.48,enamelPoint.z);
      float returnFace=smoothstep(.035,.35,length(normal.xy-view.xy));
      float land=mix(1.,.584+.425*shoulder,smoothstep(1.,7.,enamelPoint.z));
      float spec=.031*edge+.017*clear+.038*flank;
      float card=1.-smoothstep(.018,.217,abs(ray.x-.53*ray.y-.318));
      spec+=card*(.016+.028*smoothstep(.0,.075,f));
      vec3 p=floor(vec3(.863*enamelPoint.x+.505*enamelPoint.y,
        .863*enamelPoint.y-.505*enamelPoint.x,enamelPoint.z)*9.641);
      vec3 seed=fract(p*vec3(.1031,.11369,.13787));
      seed+=dot(seed,seed.yzx+19.19);
      float grain=fract((seed.x+seed.y)*seed.z)-.5;
      float fleck=grain*shoulder*(1.-smoothstep(.6,3.3,length(fwidth(enamelPoint*9.641))));
      // Warm pearl in the orange moulding, darker on the rolled underlip.
      float lip=smoothstep(20.,39.,-enamelPoint.y);
      float fall=1.-smoothstep(7.68,9.643,enamelPoint.z);
      vec3 paint=mix(outgoingLight,diffuseColor.rgb,.691);
      paint*=1.+.181*fleck;
      float pigment=max(0.,diffuseColor.r-diffuseColor.b);
      float shade=smoothstep(21.,40.,-enamelPoint.y)*.65+.34*smoothstep(14.,23.,abs(enamelPoint.x));
      paint*=mix(vec3(1.),vec3(.875,.575,.485),pigment*shade);
      paint*=1.-.419*lip*fall;
      paint*=mix(vec3(1.),vec3(1.03,.61,.43),pigment*lip*fall);
      float rimLight=spec*(.644+.201*returnFace)*(1.-.58*lip*shoulder);
      outgoingLight=land*paint+vec3(1.,.89,.76)*(rimLight+.065*f*f+.026*returnFace*edge);
      outgoingLight*=mix(1.,controlShade(enamelPoint.xy-vec2(0.,4.18)),shoulder);
      // Amber bounce from the two guides under the dial pad. Keep this
      // contribution in tray coordinates as the two halves turn apart.
      vec3 fromGuide=vec3(abs(keyPoint.x)-6.47,max(0.,abs(keyPoint.y-1.)-9.16),keyPoint.z+.25);
      float spill=exp(-.014*dot(fromGuide,fromGuide))*smoothstep(38.61,42.21,-enamelPoint.y);
      vec3 bounce=vec3(.305,.119,.008)*(.42+.58*diffuseColor.rgb)*keyFlux*spill;
      totalEmissiveRadiance+=bounce;
      outgoingLight+=bounce;
      #include <opaque_fragment>`)
  }
  upper(front,m,map,buttons,navLights)
  const flap=lower(base,m,buttons,navLights)
  const bed=base.getObjectByName('W550i tray assembly')
  shadeTray(bed,front)
  const shell=front.getObjectByName('W550i enamel shell')
  // The enamel is also used by the lock's raised edge. Three may draw
  // it first and reuse the uploaded material for the shell. Set the
  // guide transform and brightness before either mesh can be drawn.
  m.accent.onBeforeRender=()=>{
    keyFrame.value.copy(bed.matrixWorld).invert().multiply(shell.matrixWorld)
    keyFlux.value=Math.min(1,buttons.get('key:2').material.emissiveIntensity/.72)
  }
  disc(spindle,m.trim,0,0,-.251,11.23,1.657)
  torus(spindle,m.chrome,0,0,-.11,11.025,.218)
  function slide(value) {
    const t=-PI*Math.abs(value)
    // Counter-translate the pivot so that both halves stay in frame while
    // the lower chassis sweeps out a semicircle about the steel spindle.
    arm.rotation.z=t
    spindle.position.set(Math.sin(t)*axis*.5,-axis*(1+Math.cos(t))*.5,0)
  }
  function focus(detail,dt) {
    const desired=detail==='top'?-2.392:0
    flap.rotation.y=T.MathUtils.damp(flap.rotation.y,desired,16,dt)
    if(Math.abs(flap.rotation.y-desired)<.001) flap.rotation.y=desired
    return flap.rotation.y!==desired
  }
  // Demonstrate the spring travel on the physical slider. Keep the
  // collection controls usable while the lock returns to its stop.
  const lock=front.getObjectByName('W550i lock actuator')
  let lockTime=.365
  function action(id){
    if(id==='side-lock'&&lockTime>=.365)lockTime=0
  }
  function tick(dt){
    if(lockTime>=.365)return false
    lockTime=Math.min(.365,lockTime+dt)
    const travel=T.MathUtils.smoothstep(lockTime,0,.116)*(1-T.MathUtils.smoothstep(lockTime,.209,.365))
    lock.position.x=.86-1.72*travel
    return lockTime<.365
  }
  function paint({color,edge}) {m.accent.color.set(color);m.edge.color.set(edge)}
  slide(1)
  function samplePose(photoKey){
    const light=photoKey==='w550i_light'
    for(const lamp of navLights)lamp.emissiveIntensity=light?(lamp.userData.dimKeyLight??.556):0
    for(const b of buttons.values())if(b.material)b.material.emissiveIntensity=light?.372:0
  }
  return {root,slide,paint,buttons,navLights,focus,action,tick,samplePose}
}

export const handset={
  id:'w550i',brand:'Sony Ericsson',model:'W550i',series:'Walkman',
  accent:'#cf5106',pixels:[176,220],finishes:paints,createPhone,standby,sample,
  hint:'点屏幕旋出三列数字键，转到侧面和背面找扬声器与相机。',
  controlIcon:'twist',detailIcons:['camera','turn'],
  home:{pitch:-.139,yaw:.284,roll:.159,zoom:.963},
  states:[{value:1,label:'旋开键盘'},{value:0,label:'旋回键盘',keypad:false,zoom:1.397}],
  views:{
    lcd:{y:8.229,z:8.906,width:53,height:56,open:0},
    keypad:{y:-axis-17.81,z:-.17,width:54,height:56,open:1},
    navigation:{y:-26.414,z:10.28,width:53,height:46,open:0,label:'音乐导航'},
    top:{pitch:-1.524,y:-45.92,z:-4.12,width:67,height:39,open:0,label:'FastPort'},
    jack:{yaw:PI,y:20.162,z:-10.36,width:57,height:50,open:0,label:'相机与音箱'},
    adapter:{yaw:-.25,pitch:-.181,x:0,y:-7.278,z:-.424,width:91,height:95,open:.5,label:'旋转轴'},
  },
}
