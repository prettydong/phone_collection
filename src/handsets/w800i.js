import { box,ramp,text } from '../screens.js'
import { cameraGlass, plating } from './se-kit.js'
import { cameraLens } from './compact-optics.js'
import * as T from 'three'
import { finish, form, slab, group, canvasMap, print, torus, disc } from '../parts.js'
import { cutOpening, outline, plate, circle } from '../openings.js'
import { body } from './w800i-shell.js'
import { keyboard } from './w800i-keys.js'
import { foilWordmark, rearEmblem } from './se-badges.js'
import { rollHighlights } from './coat-highlights.js'

const finishes=[
  {name:'经典橙',color:'#f07421',edge:'#b4490b'},
  {name:'珊瑚红',color:'#cb3727',edge:'#8f2713',sideInk:'#f6eee5'},
  {name:'深海蓝',color:'#206290',edge:'#273b5c',sideInk:'#ebf3f8'},
]

function standby(c,reference=false) {
  // The reference handset has the blue ray theme selected. Preserve the
  // regional shortcut positions, redrawing all elements at 176 by 220.
  box(c,ramp(c,0,0,183,278,'#5c5a88','#9693bc','#272550'),0,0,240,320)
  for(let j=0;j<16;j++)for(let i=0;i<29;i++) {
    const x=i*6+(j%2)*3, y=j*6
    box(c,'#302e60',x,y,4.4,4,1)
    box(c,'#b6b5da',x+1,y+1,3.4,3,1)
  }
  c.save()
  c.beginPath(); c.roundRect(3,92,237,214,13); c.clip()
  box(c,ramp(c,0,85,0,279,'#2f93d1','#049ecd','#005497','#0d305e'),0,85,240,239)
  const sheen=c.createRadialGradient(67,134,1,67,134,177)
  sheen.addColorStop(0,'#fbffff');sheen.addColorStop(.47,'#5be3ff');sheen.addColorStop(1,'#1e2c76')
  c.fillStyle=sheen
  for(let i=0;i<13;i++) {
    c.beginPath();c.moveTo(67,134); c.arc(67,134,217,i*.494+.053,i*.494+.227); c.fill()
  }
  c.restore()
  for(let stripe=0;stripe<9;stripe++){
    const x=(reference?163:158)+stripe*7.1
    c.fillStyle=['#11cbec','#8982ae','#b9add4','#777095','#a1a1c5','#4a4676','#8782a8','#615788','#524584'][stripe]
    c.beginPath(); c.moveTo(x,0); c.lineTo(x,158-stripe*3)
    c.bezierCurveTo(x,184-stripe*3,x+52,198-stripe*3,x+52,232-stripe*3)
    c.lineTo(x+52,320); c.lineTo(240,320); c.lineTo(240,0); c.fill()
  }
  // Draw status icons directly on the 176 x 220 grid so the thin
  // separator, battery outline and envelope survive minification.
  c.save()
  c.scale(240/176,320/220)
  box(c,'#4a477e9c',0,194,176,26)
  box(c,'#cbc5fd8f',0,194,176,1)
  box(c,ramp(c,2,2,2,16,'#1c95d9','#163e89'),2,2,20,15,1)
  for(let i=0;i<5;i++) {
    box(c,'#eff5ff',3+4*i,13-i*2,3,3+i*2)
    if(i>0)box(c,'#20588e',4+4*i,14-i*2,2,2+i*2)
  }
  c.strokeStyle='#f3f3f8';c.lineWidth=1.3
  c.stroke(new Path2D('M30 8H33L36 5V14L33 11H30Z M38 6L43 12M43 6L38 12'))
  box(c,'#493c2c',54,4,16,12,1)
  box(c,'#f7bd38',55,5,14,10)
  c.lineWidth=1;c.strokeStyle='#83531c'
  c.stroke(new Path2D('M55 5L62 11L69 5 M55 14L60 10 M69 14L64 10'))
  box(c,'#fbf8f1',149,4,24,13,1);box(c,'#f4eee8',147,7,2,7)
  box(c,'#454254',150,5,22,11);box(c,'#e3d7cc',151,6,20,9)
  if(reference){
    const label=(word,x,y,size,align,width,invert=false)=>{
      c.font='bold '+size+'px Arial, sans-serif'
      c.textAlign=align
      c.lineJoin='round';c.lineWidth=1.8
      c.strokeStyle=invert?'#eef1ff':'#161832'
      c.fillStyle=invert?'#181529':'#fafbff'
      c.strokeText(word,x,y,width);c.fillText(word,x,y,width)
    }
    label('Orange',87,39,16,'center',59,true)
    label('16:37',4,186,15,'left',39)
    label('25-paź-25',172,186,15,'right',72)
    label('Połącz.',4,213,17,'left',68)
    label('Menu',172,213,17,'right',44)
    c.restore()
    return
  }
  c.restore()
  c.save();c.shadowColor='#121437';c.shadowBlur=1.4;c.shadowOffsetY=1.25
  text(c,'中国移动',120,55,20,'#fff','center',600)
  text(c,'16:37',7,274,18,'#fff','left',600)
  text(c,'05-10-25',232,274,18,'#fff','right',600)
  text(c,'通话',7,312,20,'#fff','left',600)
  text(c,'菜单',233,312,20,'#fff','right',600)
  c.restore()
}

function materials() {
  return {
    white:rollHighlights(new T.MeshPhysicalMaterial({
      color:0xf1f3f1,roughness:.243,clearcoat:.964,clearcoatRoughness:.066,envMapIntensity:1.117,
    }),.62,.932),
    pearl:finish(0xe0e5e8,.345,.176),
    chrome:rollHighlights(finish(0xe0e5ea,.177,.837),.747,.991),
    steel:finish(0xbebcba,.316,.634),
    silver:finish(0xe3e1d9,.285,.475),
    groove:finish(0x55504b,.44),
    graphite:finish(0x323336,.403,.35),
    gap:finish(0x080a0d,.46),
    glass:finish(0x120e19,.153,.77),
    shadow:finish(0xb4ada3,.52),
    gold:finish(0xefbd6c,.32,.63),
    lightGold:finish(0xf6d590,.29,.59),
    dark:finish(0x4c2a14,.42),
    accent:new T.MeshPhysicalMaterial({color:0xf07421,roughness:.25,metalness:.196,clearcoat:.642,clearcoatRoughness:.123}),
    deep:finish(0xb4490b,.36,.21),
  }
}

function inscription() {
  return canvasMap(850,850,c=>{
    c.translate(425,425)
    c.font='500 33px Arial'
    c.textAlign='center'
    // Alternating highlights on a circular-brushed face. Clip out the
    // aperture and the portrait mirror, both separate parts.
    c.save()
    c.beginPath()
    c.arc(0,0,411,0,Math.PI*2)
    c.moveTo(-22,0)
    c.arc(-157.4,0,135,0,Math.PI*2)
    c.roundRect(27,-112,229,224,48)
    c.clip('evenodd')
    const brush=c.createConicGradient(.43,0,0)
    for(const [t,color] of [[0,'#f3f4fb92'],[.1,'#c3c5ca15'],[.19,'#39333447'],[.31,'#f3f5ff87'],[.45,'#dfe6ff60'],[.55,'#c2c2c338'],[.68,'#1414164e'],[.79,'#efeee981'],[.87,'#ffffff9c'],[1,'#f3f4fb92']]) brush.addColorStop(t,color)
    c.fillStyle=brush
    c.fillRect(-425,-425,850,850)
    for(let r=18;r<420;r+=4) {
      c.strokeStyle=r%12===2?'#fff2':'#15213418'
      c.lineWidth=.96
      c.beginPath(); c.arc(0,0,r,0,7); c.stroke()
    }
    c.restore()
    c.fillStyle='#41474f'
    function curved(label,span,side) {
      const letters=[...label]
      const widths=letters.map(ch=>c.measureText(ch).width+5.4)
      const total=widths.reduce((a,b)=>a+b,0)
      let start=-span/2
      for (const [i,ch] of letters.entries()) {
        const advance=span*widths[i]/total
        c.save()
        c.rotate(-Math.PI/2-side*(start+advance/2))
        const y=side*362+11
        c.fillStyle='#ffffffcb'; c.fillText(ch,1,y+4)
        c.fillStyle='#383e43'; c.fillText(ch,0,y)
        c.restore()
        start+=advance
      }
    }
    c.font='600 44px Arial'
    curved('2.0 MEGA PIXELS',1.641,-1)
    c.font='600 35px Arial'
    curved('AF 4.8mm 1:2.8 DIGITAL ZOOM',2.185,1)
  })
}

function back(root,m) {
  const rear=group(root)
  rear.rotation.y=Math.PI
  // The rear moulding and the rolled camera surround share a gloss cut.
  const enamel=m.white.clone()
  enamel.roughness=.224
  enamel.clearcoatRoughness=.052
  enamel.envMapIntensity=1.149
  enamel.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 glint=max(outgoingLight-.769,vec3(0.));
      outgoingLight=min(outgoingLight,vec3(.769))+glint/(1.+4.61*glint);
      #include <opaque_fragment>`)
  }
  const bend={bow:1.927,steps:17}
  slab(rear,m.deep,0,0,45.448,99.46,5.46,5.4,5.832,.192,bend)
  // Keep the outside ends fixed and the seam straight across the two
  // mouldings. The thin shadow is recessed beneath their shared gap.
  const seamY=-20.36, gap=.105
  const upperH=49.745-seamY-gap/2, lowerH=49.85+seamY-gap/2
  const curve=(x,y)=>-1.94*(x/23)**2*(.5+y/upperH)
  const upper=form(rear,enamel,0,49.745-upperH/2,45.49,upperH,[5.46,.47],[
    [5.688,.19],[5.824,.041],[6.353,.043],[7.37,.279],[8.046,.765],[8.476,1.637],[8.659,2.605],[8.701,3.19],
  ].map(([z,inset])=>[z,inset,{height:upperH+inset,y:-inset/2}]),{curve,steps:16})
  form(rear,m.shadow,0,seamY,45.31,.51,.12,[
    [5.75,0],[6.352,0],[7.37,0,{width:44.73}],[8.046,0,{width:43.57}],
    [8.48,0,{width:41.53}],[8.59,0,{width:38.77}],
  ])
  form(rear,enamel,0,-49.85+lowerH/2,45.49,lowerH,[.354,5.46],[
    [5.683,.19],[5.826,.041],[6.35,.041],[7.37,.28],[8.05,.77],[8.485,1.64],[8.662,2.61],[8.701,3.21],
  ].map(([z,inset])=>[z,inset,{height:lowerH+inset,y:inset/2}]),{curve:(x,y)=>1.94*(x/23)**2*(.5-y/lowerH),steps:16})
  const camera=group(rear,-1.018,18.191,8.63)
  camera.scale.set(.966,.966,1)
  camera.userData.action='shutter'
  // The orange flash surround follows the rollover of the white back.
  // Each depth station lists the available half-width of the case.
  // Keep the inner edge buried beneath the circular camera seat.
  const shoulder=[[5.57,22.39],[5.84,22.68],[6.353,22.72],[7.37,22.503],
    [8.046,22.025],[8.476,21.162],[8.659,20.44],[8.779,19.88]]
  const anodized=finish(0xffffff,.126,.642,{envMapIntensity:1.99})
  anodized.color=m.accent.color
  anodized.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float line=1.-smoothstep(.005,.066,abs(ray.x+.19*ray.y-.079));
      outgoingLight+=diffuseColor.rgb*(.156+.398*line)+vec3(.081*line);
      #include <opaque_fragment>`)
  }
  rollHighlights(anodized,.744,.987)
  const flange=anodized.clone()
  flange.color=m.accent.color
  flange.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 flangePoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nflangePoint=position.xy;')
    shader.fragmentShader='varying vec2 flangePoint;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec3 ray=reflect(-normalize(vViewPosition),normal);
        float edge=1.-smoothstep(.017,.134,abs(ray.x+.062*flangePoint.y+.21*flangePoint.x+.639));
        float roll=1.-smoothstep(.035,.241,abs(ray.y+.097*flangePoint.y+.331));
        outgoingLight+=diffuseColor.rgb*(.238+.961*roll+1.209*edge)+vec3(.314,.092,.043)*edge;
        #include <opaque_fragment>`)
  }
  rollHighlights(flange,.791,.979)
  const flashFrame=form(camera,flange,-16.605,0,11.79,18.72,1.45,
    shoulder.map(([z])=>[z-8.63,0]),{steps:16,sideSteps:8})
  const rim=flashFrame.geometry.attributes.position
  const stride=(rim.count-2)/shoulder.length
  for(let i=0;i<rim.count-2;i++){
    const edge=shoulder[Math.floor(i/stride)][1]
    const x=rim.getX(i)
    rim.setX(i,x+(22.753-edge)/.966*(.5-x/11.79))
    rim.setY(i,rim.getY(i)-Math.sign(rim.getY(i))*.37*Math.max(0,x/5.895)**2)
  }
  flashFrame.geometry.computeVertexNormals()
  // Leave the left of the ring open to the twin flash. The opposite
  // shoulder returns into the small round recess above the lens.
  function arc(material,x,y,inner,outer,start,end,z,depth) {
    const path=new T.Path()
    path.absarc(x,y,outer,start,end,false)
    path.absarc(x,y,inner,end,start,true)
    path.closePath()
    plate(camera,material,path,[],z-depth,z,.083)
  }
  arc(enamel,0,0,16.342,17.434,-2.591,.879,.468,.577)
  arc(enamel,0,0,16.342,17.434,1.315,2.591,.468,.577)
  arc(enamel,8.447,16.636,3.68,4.327,-.888,3.093,.468,.577)
  // The right-hand arc is an opening through the orange ring. Its
  // recessed lining stops below the lip of the engraved silver disc.
  const outlet=new T.Path()
  outlet.absarc(0,0,16.413,-.457,.457,false)
  outlet.absarc(0,0,15.067,.457,-.457,true)
  outlet.closePath()
  plate(camera,anodized,circle(0,0,16.551),[outlet],.003,.581,.029)
  const lining=finish(0x101116,.648,.146)
  arc(lining,0,0,15.021,16.459,-.466,.466,.201,.191)
  // A dark return behind the white shoulder prevents the side wall
  // from reflecting as a bright stripe through the speaker slot.
  arc(lining,0,0,16.184,16.393,-.461,.461,.54,.394)
  // The recessed amber line ends at each side of the flash.
  const amber=new T.MeshPhysicalMaterial({
    roughness:.226,metalness:.386,clearcoat:.834,clearcoatRoughness:.106,envMapIntensity:1.49,
  })
  amber.color=m.deep.color
  amber.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 ringPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nringPoint=position.xy;')
    shader.fragmentShader='varying vec2 ringPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      vec2 radial=normalize(ringPoint);
      float shoulder=(length(ringPoint)-15.86)*1.371;
      vec2 reflected=ray.xy+radial*shoulder;
      float streak=1.-smoothstep(.026,.263,abs(reflected.y-.21*reflected.x-.186));
      float strip=1.-smoothstep(.023,.257,abs(ray.x-.37*ray.y+.047*ringPoint.x));
      float lip=1.-smoothstep(.01,.064,abs(ray.y-.11*ray.x-.124));
      outgoingLight*=1.-.397*smoothstep(.159,.63,abs(shoulder));
      outgoingLight+=diffuseColor.rgb*(.197+.516*strip+.614*lip+1.18*streak)
                   +vec3(.082,.043,.011)*strip+vec3(.314,.082,.039)*streak;
      #include <opaque_fragment>`)
  }
  arc(amber,0,0,15.368,16.354,.457,Math.PI-.37,.681,.258)
  arc(amber,0,0,15.368,16.354,Math.PI+.37,2*Math.PI-.457,.681,.258)
  disc(camera,m.gap,0,0,.54,15.298,.204)
  torus(camera,finish(0x38393e,.237,.663),0,0,.818,14.921,.429)
  const hole=circle(-5.68,0,4.73)
  // There is a narrow travelling slot behind the engraved bezel.
  // Keep the blade below the plate and above the optical stack.
  plate(camera,plating(0x9a989e,.847,.124),circle(0,0,14.936),[hole],1.089,1.243,.068).name='W800i camera trim'
  plate(camera,m.silver,circle(0,0,12.267),[hole],1.13,1.355,.087)
  // The inscription is on the lower annulus. Retain the same
  // machining pattern on the raised centre, at its own height.
  const brushed=inscription()
  for(const [inner,outer,z] of [[0,12.183,1.367],[12.183,14.82,1.255]]){
    const ink=print(camera,brushed,0,0,z,30.64,30.64)
    ink.geometry.dispose()
    ink.geometry=new T.RingGeometry(inner,outer,144)
    const {position,uv}=ink.geometry.attributes
    for(let i=0;i<position.count;i++){
      uv.setXY(i,.5+position.getX(i)/30.64,.5+position.getY(i)/30.64)
    }
  }
  torus(camera,m.chrome,0,0,1.357,12.183,.092)
  const eye=group(camera,-5.68,0)
  disc(eye,m.gap,0,0,.67,4.63,.077)
  disc(eye,m.glass,0,0,.717,4.146,.048)
  torus(eye,m.graphite,0,0,.751,3.46,.086)
  disc(eye,finish(0x0b111a,.136,.422),0,0,.763,2.73,.073)
  // The front glass is recessed below the silver rim. Keep the pupil
  // dark while retaining the moving reflection at oblique incidence.
  const lens=cameraLens(eye,0,0,.791,1.983,.064,{color:0x080c14,pupil:.677,reflection:.211})
  lens.material.envMapIntensity=.166
  const opticShader=lens.material.onBeforeCompile
  lens.material.onBeforeCompile=shader=>{
    opticShader(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight*=.447+.239*rim;
      #include <opaque_fragment>`)
  }
  const glass=cameraGlass(eye,2.728,.785,.869,.033)
  glass.material.color.set(0x323d4b)
  glass.material.envMapIntensity=1.13
  torus(eye,m.chrome,0,0,1.349,4.733,.145)
  const leaf=group(eye)
  leaf.name='W800i lens shutter'
  disc(leaf,m.steel,0,0,.952,4.89,.095)
  // The blade sits below the rolled aperture. The aperture casts a
  // crescent over the satin face, which retracts with the real blade.
  const shutter=finish(0xbfcad1,.373,.425)
  const offset={value:new T.Vector2()}
  shutter.onBeforeCompile=shader=>{
    shader.uniforms.bladeShift=offset
    shader.vertexShader='varying vec2 faceXY;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nfaceXY=position.xy;')
    shader.fragmentShader='varying vec2 faceXY; uniform vec2 bladeShift;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec2 xy=faceXY+bladeShift;
        float rim=smoothstep(.65,1.,length(xy)/4.675);
        float shade=smoothstep(.43,1.,length(xy+vec2(.23,.51))/4.675);
        outgoingLight*=max(.225,1.-.255*rim-.419*shade);
        #include <opaque_fragment>`)
  }
  disc(leaf,shutter,0,0,1.019,4.675,.065)
  // Recessed self-portrait mirror and the paired LED illuminators.
  slab(camera,m.graphite,5.13,0,8.18,7.86,1.31,1.31,1.467,.061)
  plate(camera,m.chrome,outline(5.13,0,7.933,7.62,1.18),[outline(5.13,0,7.39,7.086,.976)],1.387,1.623,.074)
  // A slightly bowed reflector makes the light move independently of
  // the brushed circular plate, without moving its recessed metal lip.
  const mirror=slab(camera,plating(0x343942,.758,.014),5.13,0,7.303,7.069,.98,1.415,1.567,.057,{steps:14,sideSteps:12})
  const {position,normal}=mirror.geometry.attributes
  for(let i=0;i<position.count;i++){
    const nz=normal.getZ(i)
    normal.setX(i,normal.getX(i)+.049*nz*position.getX(i))
    normal.setY(i,normal.getY(i)+.056*nz*position.getY(i))
  }
  mirror.geometry.normalizeNormals()
  disc(camera,m.deep,8.447,16.636,.242,3.725,.422)
  torus(camera,m.graphite,8.447,16.636,.394,3.55,.132)
  const vent=group(camera,8.447,16.636)
  plate(vent,anodized,circle(0,0,3.363),[circle(0,0,.618)],.22,.551,.073)
  disc(vent,m.gap,0,0,.459,.613,.026)
  // The tall flash recess is centred on the camera, but both emitters
  // sit low inside it. The inner wall follows the existing circular rim.
  const lampX=-17.80
  function flashSeat(material,width,height,levels,name){
    const seat=form(camera,material,lampX,0,width,height,width/2,
      levels.map(([z,inset])=>[z,inset]),{steps:18,sideSteps:22,exponent:2})
    const p=seat.geometry.attributes.position
    const stride=(p.count-2)/levels.length
    for(let i=0;i<p.count-2;i++){
      const radius=levels[Math.floor(i/stride)][2]
      const edge=-Math.sqrt(radius*radius-p.getY(i)**2)-lampX
      p.setX(i,Math.min(p.getX(i),edge))
    }
    seat.geometry.computeVertexNormals()
    seat.name=name
  }
  flashSeat(m.dark,5.208,15.52,[
    [-.137,.084,16.64],[.129,0,16.64],[.587,0,16.64],
    [.612,.017,16.034],[.653,.072,16.09]
  ],'W800i flash seat')
  // The flash is off. The long return above the upper LED shades
  // the reflector, while its rounded sides pick up narrow highlights.
  const reflector=finish(0xadb3bd,.324,.337,{map:canvasMap(124,432,(c,w,h)=>{
    c.fillStyle=ramp(c,0,0,0,h,'#474858','#8992a2','#c1c1ca','#b2b9c9','#d9e1eb')
    c.fillRect(0,0,w,h)
    c.fillStyle=ramp(c,0,0,w,0,'#f9fdffdb','#d8e9ff52','#10162531','#ffffff1f','#95aece7a')
    c.fillRect(0,0,w,h)
  })})
  flashSeat(reflector,4.931,15.224,[
    [.631,.038,16.13],[.692,0,16.126],[.739,.063,16.155]
  ],'W800i flash reflector')
  const dish=plating(0x93999f,.902,.027)
  const die=finish(0x897b42,.229,.441)
  const core=finish(0x817343,.201,.409)
  for (const y of [1.854,-4.277]) {
    disc(camera,m.steel,lampX,y,.788,1.74,.146)
    torus(camera,dish,lampX,y,.868,1.608,.113)
    disc(camera,die,lampX,y,.879,1.334,.113)
    torus(camera,dish,lampX,y,.919,1.28,.064)
    const bead=new T.Mesh(new T.SphereGeometry(.692,40,18,0,2*Math.PI,0,Math.PI/2),core)
    bead.geometry.rotateX(Math.PI/2)
    bead.scale.z=.0715/.692
    bead.position.set(lampX,y,.918)
    camera.add(bead)
  }
  // The underside clears both emitters. A narrow return rests on the
  // reflector and rolls into the slightly crowned transparent window.
  const diffuser=new T.MeshPhysicalMaterial({
    color:0xc2d5ed,transparent:true,depthWrite:false,opacity:.147,
    clearcoat:1,clearcoatRoughness:.049,roughness:.116,ior:1.49,
  })
  diffuser.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 flashPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nflashPoint=position.xy;')
    shader.fragmentShader='varying vec2 flashPoint;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 viewRay=normalize(vViewPosition);
      vec3 ray=reflect(-viewRay,normal);
      float wall=1.-smoothstep(.016,.142,abs(ray.x+.26*ray.y-.215));
      float strip=1.-smoothstep(.013,.092,abs(ray.y-.31*ray.x-.337));
      float edge=pow(1.-max(0.,dot(viewRay,normal)),3.);
      // The two shallow collector cups cast separate curved highlights
      // through the long clear window as the camera moves.
      vec2 cup=flashPoint-vec2(0.,flashPoint.y>-1.21?1.854:-4.277);
      float bounce=length(cup*.511+ray.xy*1.123-vec2(.037,.226));
      float rim=(1.-smoothstep(.043,.142,abs(bounce-.736)))*smoothstep(-.71,.87,cup.y);
      float band=1.-smoothstep(.021,.133,abs(ray.x+.168*flashPoint.x+.022*flashPoint.y+.276));
      float glare=.262*wall+.2*strip+.323*edge+.31*rim+.194*band;
      diffuseColor.a+=glare;
      outgoingLight+=glare*vec3(1.28,1.36,1.45);
      #include <opaque_fragment>`)
  }
  flashSeat(diffuser,5.014,15.376,[
    [1.019,.271,16.143],[.916,.237,16.131],[.728,.184,16.121],
    [.724,.045,16.075],[.939,.026,16.076],[1.047,.059,16.123],
    [1.127,.159,16.219],[1.18,.408,16.47],[1.223,.886,16.889],
  ],'W800i flash window')
  const slot=group(rear,-17.831,-5.398,8.54)
  slot.userData.action='shutter'
  // The three raised dots move the shutter. Each end of the slider
  // reveals an ivory seat, with the drive pin hidden below the thumb pad.
  cutOpening(upper,slot,outline(0,0,5.683,16.092,2.782),.881,m.groove)
  slab(slot,m.groove,0,0,5.704,16.106,2.794,-.964,-.768,.071)
  plate(slot,m.shadow,outline(0,0,5.58,15.982,2.726),
    [outline(0,0,5.412,15.876,2.618)],-.394,.119,.061)
  const sliderY={value:0}
  const ivory=finish(0xc4c2b8,.456,.116,{envMapIntensity:.864})
  ivory.onBeforeCompile=shader=>{
    shader.uniforms.sliderY=sliderY
    shader.vertexShader='varying vec2 seatPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nseatPoint=position.xy;')
    shader.fragmentShader='varying vec2 seatPoint; uniform float sliderY;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float cap=length(vec2(seatPoint.x,max(0.,abs(seatPoint.y-sliderY)-3.86)))-2.379;
      float edge=2.63-length(vec2(seatPoint.x,max(0.,abs(seatPoint.y)-5.29)));
      outgoingLight*=(1.-.71*exp(-max(0.,cap)*3.8))*(1.-.65*exp(-max(0.,edge)*4.7));
      #include <opaque_fragment>`)
  }
  plate(slot,ivory,outline(0,0,5.531,15.94,2.716),
    [outline(0,0,1.202,4.18,.59)],-.827,-.198,.052).name='W800i shutter switch seat'
  const lever=group(slot)
  disc(lever,m.steel,0,0,-.262,.405,.926).name='W800i shutter drive pin'
  form(lever,plating(0x778393,.483,.123),0,0,4.877,12.595,2.376,[
    [-.109,.147],[.061,.068],[.386,.018],[.562,.052],[.694,.232],[.791,.662],[.845,1.221],[.872,1.946]
  ]).name='W800i shutter switch cap'
  for (let i=-1;i<=1;i++) {
    // These are raised grips on the shutter switch, not sound ports.
    form(lever,plating(0x939fa9,.559,.036),0,i*3.561,1.762,1.762,.881,[
      [.625,.114],[.825,0],[.957,.047],[1.099,.152],[1.142,.268],[1.154,.417],
    ],{steps:15,exponent:2})
  }
  foilWordmark(rear,16.597,-.363,8.716,21.438,2.368,0x908e86)
  rearEmblem(rear,16.594,-15.227,8.701,2.968,{color:0x047969})
  return value=>{
    lever.position.y=1.376-value*2.381
    sliderY.value=lever.position.y
    // Retract toward the centre so the blade clears the outer barrel.
    offset.value.set(3.3*value,9.2*value)
    leaf.position.set(offset.value.x,offset.value.y,0)
  }
}

function createPhone(map) {
  const root=new T.Group(),m=materials(),buttons=new Map(),navLights=[]
  const paintSideMarks=body(root,m,map)
  keyboard(root,m,buttons,navLights)
  const move=back(root,m)
  let pose,desired=0,opening=0
  function slide(value) {
    if (pose !== value) desired=1-value
    pose=value
  }
  function action(id) {
    if(id==='shutter') desired=desired>.5?0:1
  }
  function tick(dt) {
    opening=T.MathUtils.damp(opening,desired,21,dt)
    if(Math.abs(desired-opening)<.001) opening=desired
    move(opening)
    return opening!==desired
  }
  function paint({color,edge,sideInk}) {
    m.accent.color.set(color)
    m.deep.color.set(edge)
    paintSideMarks(sideInk)
  }
  return { root, slide, buttons, navLights, action, tick, paint }
}

export const handset={
  id:'w800i',brand:'Sony Ericsson',model:'W800i',series:'Walkman',
  accent:'#d55306',pixels:[176,220],finishes,createPhone,standby,light:1,
  sample(c,{photoKey}={}){if(!photoKey||photoKey==='w800i_2')standby(c,true)},
  home:{pitch:-.168,yaw:.441,roll:-.187,zoom:1.286},
  states:[{value:1,label:'返回正面',yaw:.441},{value:0,label:'打开镜头',yaw:Math.PI+.268,roll:.152,keypad:false}],
  views:{
    lcd:{y:21.84,z:8.12,width:49,height:57,open:1},
    keypad:{y:-30.03,z:9.66,width:51,height:46,open:1},
    navigation:{y:-8.98,z:10,width:51,height:39,open:1,label:'摇杆与音乐键'},
    top:{pitch:-1.478,y:-49.32,z:-.12,width:49,height:31,open:1,label:'FastPort'},
    jack:{yaw:Math.PI,x:.41,y:11.02,z:-9.21,width:54,height:63,open:0,label:'镜头盖'},
    adapter:{yaw:1.54,roll:Math.PI/2,x:-22.867,y:1.1,z:.02,width:105,height:61,open:1,label:'音乐键'},
  },
}
