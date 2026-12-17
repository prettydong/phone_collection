import * as T from 'three'
import { group, mesh, slab, form, disc, torus, finish, canvasMap, print } from '../parts.js'
import { panel, lens } from '../handset.js'
import { plate, outline, circle, cutOpening } from '../openings.js'
import { box, text, spot, ramp } from '../screens.js'
import { metals, PI, ink, legend, optic, socket, action, bowSlot, digits, polished, turned, collar } from './moto-kit.js'
import { cameraLens } from './compact-optics.js'

const finishes=[
  {name:'宝石红',color:'#be0712',shell:'#c30004',trim:'#b00005'},
  {name:'曜石黑',color:'#252629',trim:'#151617'},
  {name:'雪白',color:'#f0efec',trim:'#43444b',keyInk:'#242635',keyLight:'#193e64',outerInk:'#414650'},
]
const incline=.215, lcdY=59.7, lidZ=-6.56
const keypadY=-62.7, seam=19.78

function sample(c) {
  box(c,'#120106',0,0,240,320)
  c.save()
  c.translate(99,158)
  c.globalCompositeOperation='screen'
  for(let j=-8;j<=8;j++) {
    for(let i=-8;i<=8;i++){
      c.save()
      const r=Math.hypot(i,j)
      c.rotate(.819)
      c.translate(i*(14.7+2.52*r),j*(14.7+2.52*r))
      c.rotate(Math.atan2(j,i))
      const l=7.8+r*2.84
      c.scale(.949+r*.088,.794)
      const g=c.createRadialGradient(0,0,.7,0,0,l)
      g.addColorStop(0,r<2?'#ffaba3':'#f21b24')
      g.addColorStop(.28,'#db0014')
      g.addColorStop(1,'#34000200')
      c.globalAlpha=Math.max(.05,Math.min(1,1.02-.117*r+.336*Math.sin(i*1.2+j*1.873)))
      spot(c,g,0,0,l)
      c.restore()
    }
  }
  c.restore()
}

// The idle screen in the period handset photos shows a sunflower
// under a blue sky. The press shot uses the red pattern above.
function standby(c){
  box(c,ramp(c,0,0,40,320,'#305caa','#76a7e2','#367dcb','#18377a'),0,0,240,320)
  c.fillStyle='#405d25'
  c.fill(new Path2D('M43 116L54 317H67L55 137ZM55 291Q29 233 -20 243Q-12 287 55 291M57 275Q84 246 147 252Q119 290 57 275'))
  c.save()
  c.translate(46,125)
  for(let layer=0;layer<2;layer++)for(let i=0;i<31;i++){
    c.save()
    c.rotate((i+.375*layer)*Math.PI*2/31+.061*Math.sin(i*15))
    c.scale(1+.21*Math.sin(i*6.73),1+.17*Math.cos(i*4.67)-.112*layer)
    c.fillStyle=ramp(c,0,-105,0,-33,layer?'#fbe65a':'#c18225','#ffdf2e','#e5a12a','#7e571d')
    c.fill(new Path2D('M-5 -31C-24 -69 1 -74 7 -104C16 -77 18 -55 5 -34Z'))
    c.strokeStyle='#9d531848'
    c.stroke(new Path2D('M0 -34Q-2 -66 7 -94'))
    c.restore()
  }
  spot(c,'#4e3620',0,0,45)
  for(let i=0;i<632;i++){
    const a=i*2.39996,r=Math.sqrt(i/632)*44
    spot(c,r<28?(i%2?'#40261c':'#714229'):(i%3?'#916021':'#d08d29'),Math.cos(a)*r,Math.sin(a)*r,1.36)
  }
  c.restore()
  c.save()
  c.shadowColor='#001129b3'
  c.shadowBlur=2
  text(c,'3G',5,17,13,'#fff','left',700)
  for(let i=0;i<4;i++)box(c,'#f6fdff',5+4*i,26-2*i,3,3+2*i)
  text(c,'中国移动',32,20,14,'#f8ffff','left')
  c.strokeStyle='#fff'
  c.lineWidth=1.35
  c.strokeRect(209,6,23,12)
  box(c,'#fff',233,9,2,6)
  for(let i=0;i<3;i++)box(c,'#e8ffdb',211+i*7,8,6,8)
  box(c,'#17498568',92,207,144,65,5)
  text(c,'10:08',142,248,34,'#f3f7fa','center',500)
  text(c,'08/26',229,234,13,'#fff','right')
  box(c,ramp(c,0,278,0,320,'#17355900','#153158ba'),0,278,240,42)
  box(c,'#e7f7ff',10,291,25,16,2)
  c.strokeStyle='#3b6398'
  c.stroke(new Path2D('M10 292L22 300L35 292'))
  for(let j=0;j<9;j++)box(c,'#f5fbff',111+(j%3)*7,290+7*Math.floor(j/3),5,5,1)
  spot(c,'#fff',216,300,12)
  spot(c,'#bd0619',216,300,10)
  spot(c,'#fff',216,302,6)
  c.fillStyle='#fff'
  c.fill(new Path2D('M211 302Q209 293 221 290Q214 294 217 300Z'))
  c.restore()
}

// Native landscape scan order. A 180° swivel followed by folding the lid
// and rolling the phone onto its side presents this unrotated image.
function viewfinder() {
  const scenery=canvasMap(320,240,c=>{
    box(c,ramp(c,0,0,0,156,'#429ce5','#91d3f2','#e5edef'),0,0,320,240)
    spot(c,'#fff4da',233,45,16)
    const fill=(d,color)=>{c.fillStyle=color;c.fill(new Path2D(d))}
    fill('M0 156 Q105 113 142 62L159 62Q191 103 320 158Z',ramp(c,0,62,0,157,'#7388ac','#5176a0','#215b85'))
    fill('M119 91L142 62L159 62L190 93L163 79L167 94L151 77L146 89L142 77L135 88L136 80Z','#eef5f8')
    fill('M0 94Q50 103 130 155L0 162Z','#2e736f')
    fill('M320 92Q262 106 170 155H320Z','#275e62')
    box(c,ramp(c,0,148,0,240,'#a5dee7','#4d8daf','#284869'),0,148,320,92)
    for(let j=0;j<122;j++) {
      const y=148+(j*23.817)%92
      box(c,j%2?'#e8ffff4f':'#132f4b26',(j*141.317)%320,y,7+(j%28),.92)
    }
    fill('M-4 119L21 117L49 137L79 154L98 173L45 175L0 167Z','#19423a')
    fill('M320 137L268 148L242 167L204 181L300 184L320 189Z','#143b3c')
    box(c,'#0a142977',0,0,320,26)
    text(c,'3M  FINE',9,19,15,'#fff','left',600)
    text(c,'0182',309,19,15,'#fff','right',600)
    c.strokeStyle='#d9ffdd'
    c.lineWidth=2
    c.stroke(new Path2D('M132 112V100H144M176 100H188V112M132 126V138H144M176 138H188V126'))
    box(c,'#0e10228e',0,213,320,27)
    text(c,'戻る',10,233,14,'#fff','left')
    text(c,'撮影',160,233,15,'#fff','center',700)
    text(c,'2.0×',303,233,14,'#fff','right')
  })
  scenery.colorSpace=T.NoColorSpace
  return scenery
}

function voda(p,x,y,z,rotation=0) {
  const map=canvasMap(640,137,(c,w,h)=>{
    c.fillStyle='#fff'
    c.beginPath()
    c.arc(64,69,58,0,PI*2)
    c.fill()
    c.globalCompositeOperation='destination-out'
    c.fill(new Path2D('M94 22C54 27 28 45 28 77C28 113 85 129 98 87C104 67 90 53 73 49Q72 32 94 22Z'))
    c.globalCompositeOperation='source-over'
    c.font='bold 104px Arial'
    c.fillText('vodafone',149,103,w-155)
  })
  const q=print(p,map,x,y,z,19.34,4.18,rotation)
  q.renderOrder=2
  return q
}

function stackedLogo(outside) {
  const ink=canvasMap(480,288,c=>{
    c.fillStyle='#fff'
    c.beginPath()
    c.arc(240,91,79,0,2*PI)
    c.fill()
    c.globalCompositeOperation='destination-out'
    c.fill(new Path2D('M288 23C249 28 192 56 192 104C192 155 254 169 282 123Q304 82 254 65Q257 44 288 23Z'))
    c.globalCompositeOperation='source-over'
    c.font='bold 115px Arial'
    c.textAlign='center'
    c.fillText('vodafone',240,267,464)
  })
  return print(outside,ink,0,76.33,6.164,16.92,10.16,PI)
}

function upperDisplay(kit,rotor,map) {
  const {m}=kit
  const opts={steps:15,exponent:2.55}
  // The open and closed views share the same swivel line. Shorten
  // the three mouldings at the joint, retaining their far ends.
  const shell=form(rotor,m.paint,0,60.434,49.63,80.65,[5.78,2.13],[
    [-6.02,4.62],[-6.02,4.46],[-5.91,3.24],[-5.608,2.12],[-5.174,1.136],
    [-4.553,.514],[-3.79,.146],[-2.78,.02],
    [2.43,0],[3.26,.128],[3.62,.349],[3.681,.479]
  ],opts)
  slab(rotor,m.dark,0,60.43,49.54,80.568,[5.8,2.25],3.27,4.18,.19,opts)
  const face=form(rotor,m.trim,0,60.47,49.39,80.21,[5.678,2.01],[
    [3.817,.51],[3.99,.13],[4.354,0],[4.8,.111],[5.208,.413],
    [5.532,.969],[5.7,1.471],[5.792,2.236],[5.799,2.878],
  ],opts)
  const outside=group(rotor)
  outside.rotation.y=PI
  kit.outerMarks.push(stackedLogo(outside))
  // Edge radii continue across the cap of the upper case.
  const bezel=group(rotor,0,61.4)
  form(bezel,m.trim,0,0,44.622,62.533,2.174,[
    [5.725,.35],[5.815,.068],[5.863,.317],[5.818,.53],[5.758,.65],
  ],{hole:true,steps:11})
  const faceplate=group(rotor,0,lcdY,6.023)
  cutOpening(face,faceplate,outline(0,0,39.556,51.809,1.218),2.51)
  slab(faceplate,m.gasket,0,0,39.335,51.737,1.21,-2.27,-1.5,.263)
  plate(faceplate,m.gasket,outline(0,0,39.762,52.19,1.23),[outline(0,0,37.34,49.56,.238)],-1.91,-.332,.105)
  const lcd=panel(faceplate,map,0,0,-1.31,36.815,49.087,{mobileASV:true})
  const live=viewfinder()
  // Retain a material reference for disposal when switching phones.
  lcd.material.uniforms.viewerImage={value:live}
  const glass=lens(faceplate,0,0,.066,39.47,51.782,1.211,.398,{reflection:.81})
  // Only the rounded peripheral return is backed by dark paint.
  glass.material.fragmentShader=glass.material.fragmentShader.replace('edgeLight * mix(','.31 * edgeLight * mix(')
  const factory=canvasMap(512,104,c=>{
    c.fillStyle=c.strokeStyle='#f9f4ec'
    c.font='600 69px Arial'
    c.fillText('by',4,76)
    c.font='bold 85px Arial'
    c.lineWidth=3.1
    c.scale(1.27,1)
    c.strokeText('SHARP',83,76,315)
    c.fillText('SHARP',83,76,315)
  })
  print(rotor,factory,0,88.78,5.811,13.63,2.666)
  voda(rotor,0,27.52,5.811)
  // The shared receiver/camera trim stops above the transverse seam.
  const receiverY=95.725
  kit.receiverTrim=form(rotor,m.paint,0,receiverY,19.04,5.67,2.42,[
    [5.52,.11],[5.79,0],[6.06,.25],[6.26,.76],[6.29,1.24]
  ])
  const insert=slab(rotor,m.gun,0,receiverY,15.48,3.93,1.92,6.15,6.35,.083)
  optic(rotor,{...m,chrome:m.gun},5.094,receiverY,6.29,1.74)
  // The seven apertures share a shallow pocket in the receiver insert.
  // Keep the perforated face flush at its original height and sink the
  // dark cloth below it, so that the openings have a visible inner wall.
  const sound=group(rotor,-2.315,receiverY,6.35)
  const well=outline(0,0,8.56,1.45,.723)
  for(const layer of [insert,kit.receiverTrim]){
    cutOpening(layer,sound,well,.206)
    sound.children.at(-1).material=m.gasket
  }
  slab(sound,m.deep,0,0,8.58,1.47,.73,-.184,-.133,.022).name='903SH receiver backing'
  const holes=Array.from({length:7},(_,i)=>
    new T.Path().absarc((i-3)*1.115,-.009,.452,0,2*PI))
  plate(sound,m.gasket,outline(0,0,9.026,1.886,.917),holes,-.082,.057,.022)
    .name='903SH receiver grille'
  // The two stereo outlets share a perforated silver sheet behind
  // the dark side trim. The side rows sit between centre-row holes.
  const sideMetal=finish(0xd2d3d1,.325,.48)
  const holesStereo=[]
  for(let column=-1;column<=1;column++){
    const end=column===0?3:2.5
    for(let j=-end;j<=end;j++)holesStereo.push(circle(.781*column,1.433*j,.318))
  }
  for(const s of [-1,1]) {
    const grille=group(rotor,s*24.722,39.17,0)
    grille.name='903SH stereo outlet '+s
    grille.rotation.y=s*PI/2
    const trim=slab(grille,m.dark,0,19.65,6.62,76.116,[2.938,.838],-.314,.161,.131)
    const vent=outline(0,0,2.81,10.61,1.397)
    cutOpening(shell,grille,vent,.91,null)
    cutOpening(trim,grille,vent,.91,m.gasket)
    slab(grille,m.deep,0,0,2.934,10.724,1.45,-.962,-.707,.081).name='903SH stereo cloth'
    plate(grille,sideMetal,outline(0,0,2.906,10.76,1.451),holesStereo,-.487,-.288,.028)
      .name='903SH stereo screen'
  }
  return on=>{lcd.material.uniforms.pixels.value=on?live:map}
}

// The central knuckle runs into the key deck in one continuous moulding.
// The section is a circular bearing on top with a broad, almost flat nose.
// The underside rolls back underneath the tray without a second ledge.
function knuckle(parent,lacquer,half) {
  const section=new T.Shape()
  section.moveTo(-4.13,0)
  section.bezierCurveTo(-4.13,2.62,-2.44,4.97,0,4.97)
  section.bezierCurveTo(2.81,4.97,4.65,3.62,4.68,2.13)
  section.lineTo(4.68,-2.57)
  section.bezierCurveTo(4.68,-4.13,3.91,-4.91,2.03,-5.24)
  section.bezierCurveTo(-1.16,-5.78,-1.66,-5.88,-1.93,-8.98)
  section.lineTo(-4.13,-8.98)
  section.closePath()
  const points=section.getPoints(14)
  points.pop()
  const n=points.length, xyz=[], colours=[], faces=[]
  // Roll off the two ends of the transverse bearing at the part lines.
  for(const [i,[x,k]] of [[-half,.958],[-half+.03,.975],[-half+.13,.993],[-half+.28,1],
      [half-.28,1],[half-.13,.993],[half-.03,.975],[half,.958]].entries()) {
    for(const [j,p] of points.entries()){
      xyz.push(x,p.y*k,p.x*k)
      const shade=1-.56*T.MathUtils.smoothstep(-p.y,4.04,6.68)
      colours.push(shade,shade,shade)
      if(i>0){
        const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n
        faces.push(a,b,a+n,b,b+n,a+n)
      }
    }
  }
  const end=xyz.length/3-n
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(points,[])){
    faces.push(a,b,c,c+end,b+end,a+end)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  g.setIndex(faces)
  g.computeVertexNormals()
  const underside=lacquer.clone()
  underside.color=lacquer.color
  underside.vertexColors=true
  mesh(parent,g,polished(underside,.036,.133,.27,.017),0,0,0)
}

function hinge(kit,b) {
  const {m}=kit
  const barrel=action(group(b),'slide')
  // Approximately seven tenths of the 49.63 mm lid in the front view.
  // Preserve the 0.255 mm end clearance on either side of the fixed nose.
  const width=34.5, recess=width+.51
  // The hinge pin, barrel and rotating cheeks all share the flip group's
  // origin. The screen itself sits one half case thickness behind the pin.
  const axle=group(barrel)
  axle.rotation.y=PI/2
  disc(axle,m.gun,0,0,0,2.54,width+4.66).name='903SH horizontal pin'
  const lacquer=m.paint.clone()
  lacquer.color=m.paint.color
  lacquer.roughness=.204
  polished(lacquer,.111,.13,.24,.011)
  knuckle(barrel,lacquer,width/2)
  const flip=action(group(b),'slide')
  const carrier=group(flip,0,7.84,lidZ)
  // Roll the same moulding around the pin on both sides of the recess.
  // The nose tapers back to the front face below the swivel joint.
  const arm=group(carrier,0,(seam-5.1)/2-7.84,2.34)
  arm.rotation.y=PI/2
  const bridge=form(arm,lacquer,0,0,17.12,seam+5.1,[1.82,1.83,5.12,2.25],[
    [-24.815,2.04],[-24.678,1.29],[-24.27,.599],[-23.59,.142],[-22.78,0],[-20.8,0],
    [20.8,0],[22.78,0],[23.59,.142],[24.27,.599],[24.678,1.29],[24.815,2.04]
  ],{steps:16,sideSteps:36})
  const points=bridge.geometry.attributes.position
  for(let i=0;i<points.count;i++) {
    const x=points.getX(i),y=points.getY(i)+(seam-5.1)/2
    const taper=T.MathUtils.smoothstep(y,.55,10.85)
    points.setX(i,x+4.54*taper*T.MathUtils.smoothstep(-x,-7.3,6.4))
    // Carry the rounded corners of the folded lid into the two arms.
    const edge=T.MathUtils.smoothstep(Math.abs(points.getZ(i)),20.8,24.815)
    points.setY(i,points.getY(i)+1.87*edge*(1-T.MathUtils.smoothstep(y,-5.1,3)))
    // The ends tuck inside the stationary side cheeks near the pivot.
    // Let the outside face taper gradually into the pivot. Retain
    // the full step at the inside, where the fixed cheeks pass.
    const outer=T.MathUtils.smoothstep(x,-.4,3.74)
    const step=1-T.MathUtils.smoothstep(y,7.38-3.31*outer,13.647+2.79*outer)
    const lateral=points.getZ(i)
    points.setZ(i,lateral-Math.sign(lateral)*edge*step*1.562)
  }
  bridge.geometry.computeVertexNormals()
  bridge.name='903SH folding bridge'
  const well=group(carrier,0,-6.02,12.1)
  well.name='Hinge recess'
  cutOpening(bridge,well,outline(0,0,recess,14.14,.58),12.55)
  const liner=well.children[0]
  liner.material=m.gasket
  // Cut the two short horizontal journals in the side walls of the
  // central recess. Keep the far ends blind beneath the outer cheeks.
  const count=liner.geometry.attributes.position.count
  liner.geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(count*2),2))
  liner.geometry.setIndex(Array.from({length:count},(_,i)=>i))
  // A single arc sampled by the cutter would make an octagon with
  // an apothem smaller than the pin. Keep at least 24 chords here.
  const journal=new T.Path(circle(0,0,2.649).getPoints(12))
  for(const s of [-1,1]){
    const bore=group(flip,s*17.344,0,0)
    bore.rotation.y=-s*PI/2
    cutOpening(liner,bore,journal,2.596,m.gasket)
    disc(bore,m.dark,0,0,-2.603,2.699,.112)
  }
  slab(well,m.gasket,0,-.06,recess+.11,14.22,.44,-12.88,-12.52,.11)
  slab(well,m.gasket,0,6.87,recess-.09,.56,.24,-12.59,-5.8,.091)
  const back=group(carrier)
  back.rotation.y=PI
  // The centre of the closed cap rolls over the hinge barrel.
  slab(back,m.gun,0,-5.08,36.034,13.49,.84,5.68,6.412,.187)
  const hingeCap=form(back,m.paint,0,-5.11,35.67,13.17,.814,[
    [5.566,.183],[6.177,0],[6.473,.074],[6.801,.289],[6.926,.658],[6.934,.922]
  ],{sideSteps:18})
  const capNormal=hingeCap.geometry.attributes.normal
  const capPoint=hingeCap.geometry.attributes.position
  for(let i=0;i<capPoint.count;i++){
    if(capPoint.getZ(i)<6.46)continue
    const turn=-capPoint.getY(i)/6.98
    capNormal.setY(i,capNormal.getY(i)-.154*turn*capNormal.getZ(i))
  }
  hingeCap.geometry.normalizeNormals()
  // Thin dark joint is carried by the bridge. Leave the rotating housing
  // clear of the joint even with the screen at right angles.
  const swivel=group(flip,0,seam,lidZ)
  swivel.rotation.x=-PI/2
  swivel.name='903SH swivel bearing'
  // Clear a concentric hole for the actual shaft. The narrow carrier
  // lip follows the rounded rear corners and cannot stick out as a fin.
  const seat=group(swivel)
  seat.name='903SH stationary shoulder'
  plate(seat,m.gasket,outline(0,0,46.12,10.876,1.74),
    [new T.Path().absarc(0,0,5.146,0,2*PI)],-.052,.127,.042)
  disc(swivel,m.gun,0,0,.081,4.16,4.612).name='903SH swivel pin'
  disc(seat,m.gun,0,0,.073,5.096,.227)
  torus(seat,m.chrome,0,0,.142,5.01,.071)
  const screen=group(flip,0,0,lidZ)
  const socket=group(screen,0,seam,0)
  socket.name='903SH swivel sleeve'
  socket.rotation.x=-PI/2
  disc(socket,m.chrome,0,0,.337,4.937,.181)
  slab(socket,m.trim,0,0,44.72,9.693,2.332,.268,.556,.11)
  screen.name='903SH clockwise swivel'
  return {flip,screen}
}

// Both the cap and its pad-printed legends follow the same crown.
// Extra contour rows keep the rounded shoulder off the centre of the key.
function keyCrown(geometry,dx=0) {
  const {position:p,normal:n}=geometry.attributes
  for(let i=0;i<p.count;i++){
    const v=p.getY(i)/2.913,u=(p.getX(i)+dx)/7.1
    // The crown tapers out at the return, leaving a flat underside
    // to clear the common frame during the full button stroke.
    const crown=T.MathUtils.smoothstep(p.getZ(i),-1.326,-.741)
    p.setZ(i,p.getZ(i)-crown*(.163*v*v+.064*u*u))
    n.setX(i,n.getX(i)+.01803*u*n.getZ(i))
    n.setY(i,n.getY(i)+.11191*v*n.getZ(i))
  }
  geometry.normalizeNormals()
}
function keyInk(kit,pad,x,w,h,draw,color,emission){
  const label=ink(kit,pad,x,0,-.71,w,h,draw,color,emission)
  // White keycaps use dark blue ink in daylight. Expose that stencil
  // against the darkened cap, even if the finish changes in night mode.
  label.material.userData.lowLightRadiance=
    'totalEmissiveRadiance*mix(vec3(3.1,8.7,5.9),vec3(1.),smoothstep(.08,.32,diffuseColor.r))'
  kit.keyLabels.push({material:label.material,color,emission})
  label.geometry.dispose()
  label.geometry=new T.PlaneGeometry(w,h,10,9)
  keyCrown(label.geometry,x)
}

function sharpNumber(c,i){
  // Narrow, squared numerals, with an upright six-point asterisk.
  const paths=[
    'M-.687 -1.51H0V1.51',
    'M-1.092 -1.51H1.092V-.191L-1.092 .214V1.51H1.092',
    'M-1.092 -1.51H1.092V1.51H-1.092M-.619 -.094H1.092',
    'M.731 1.51V-1.51L-1.282 .582H1.323',
    'M1.092 -1.51H-1.092V-.233H1.092V1.51H-1.092',
    'M1.092 -1.51H-1.092V1.51H1.092V-.104H-1.092',
    'M-1.092 -1.51H1.092L-.595 1.51',
    'M-1.092 -1.51H1.092V1.51H-1.092ZM-1.092 -.07H1.092',
    'M-1.092 1.51H1.092V-1.51H-1.092V-.019H1.092',
    'M-1.225 -1.348L1.225 1.348M-1.225 1.348L1.225 -1.348M-1.322 0H1.322',
    'M-1.092 -1.51H1.092V1.51H-1.092Z',
    'M-.46 -1.372L-.728 1.372M.766 -1.372L.47 1.372M-1.298 -.643H1.311M-1.363 .679H1.263',
  ]
  c.lineJoin='round'
  c.lineCap='square'
  c.lineWidth=i===9?.326:.406
  c.stroke(new Path2D(paths[i]))
}

function sharpKana(c,i) {
  c.font='500 1.96px Arial, "Hiragino Kaku Gothic ProN", sans-serif'
  c.lineWidth=.188
  if(i>0&&i<9){
    c.fillText(['','ABC か','DEF さ','GHI た','JKL な','MNO は','PQRS ま','TUV や','WXYZ ら'][i],0,.795,8.074)
  }else if(!i){
    for(const x of [-3.092,-1.515]){
      c.beginPath();c.arc(x,.733,.618,0,PI*2);c.stroke()
    }
    c.fillRect(-3.092,1.269,1.577,.184)
    c.fillText('@ あ',1.511,.799)
  }else if(i===9){
    c.strokeRect(-3.691,.17,1.262,1.223)
    c.stroke(new Path2D('M-3.57 .15V-.427A.504 .504 0 0 1 -2.562 -.427V.15'))
    c.fillText('゛゜絵',1.083,.924)
  }else if(i===10){
    c.fillText('、。＋ わ',0,.868,7.88)
    c.strokeRect(1.923,-1.79,2.014,1.498)
    c.stroke(new Path2D('M3.312 -1.479V-.939H2.429'))
  }else{
    c.stroke(new Path2D('M-3.919 .602Q-4.521 -.61 -3.201 -.61Q-1.962 -.61 -2.698 .576L-2.827 .858H-3.627ZM-3.611 1.219H-2.989'))
    c.fillText('記号',.769,.896)
  }
}

function keys(kit,b) {
  const {m}=kit
  // The moulded faces have a cleaner gloss than the painted web.
  // Preserve the shell colour through all three finishes.
  const lacquer=m.paint.clone()
  lacquer.color=m.paint.color
  lacquer.clearcoat=.67
  coated(lacquer,.257,.143,.649,.009)
  const cy=-25.95
  const keypad=group(b)
  for(const side of [-1,1]) {
    for(const dy of [-6.37,6.37]){
      const id=dy>0?(side<0?'prev':'clear'):(side<0?'play':'exit')
      const crown=geometry=>{
        const p=geometry.attributes.position
        for(let i=0;i<p.count;i++){
          if(p.getZ(i)<-1.225)continue
          const r=Math.hypot(p.getX(i)/4.39,p.getY(i)/4.59)
          p.setZ(i,p.getZ(i)+.108*(1-r))
        }
        geometry.computeVertexNormals()
      }
      const k=action(group(keypad,side*16.728,cy+dy),id)
      // The left and right soft keys and the green call key duplicate
      // commands elsewhere, but each moves its own cap and light mask.
      const pressKey=id==='exit' ? id : 'round-'+id
      k.userData.pressKey=pressKey
      kit.buttons.set(pressKey,{key:k,depth:.141})
      slab(keypad,m.gasket,side*16.728,cy+dy,9.126,9.554,4.467,-1.789,-1.397,.089,{steps:5})
      const cap=slab(k,m.trim,0,0,8.932,9.36,4.467,-1.226,-.839,.161,{steps:6})
      crown(cap.geometry)
      torus(k,m.paint,0,0,-.813,4.041,.118)
      const color='#fff8ef'
      const print=ink(kit,k,0,0,-.713,6.75,6.53,c=>{
        c.strokeStyle='#fff'
        c.lineWidth=.538
        c.lineCap='round'
        if(dy>0) {
          c.rotate(side<0?.515:-.515)
          c.stroke(new Path2D('M-2.03 0H2.03'))
        }
        else{
          c.save()
          c.translate(side<0 ? .466 : 0,-1.137)
          if(side<0)c.rotate(.519)
          c.fill(new Path2D('M-2.18 .52C-2.08 -1.75 2.08 -1.75 2.18 .52L1.13 .69L.992 -.188Q0 -.68 -.992 -.188L-1.13 .69Z'))
          c.restore()
          c.lineWidth=.345
          if(side>0)c.stroke(new Path2D('M-.427 .94A.915 .915 0 1 0 .427 .94M0 .48V1.715'))
          else {
            c.lineWidth=.239
            c.strokeRect(-1.651,1.027,1.548,1.523)
            c.stroke(new Path2D('M-1.239 .619H.297V2.14M-.846 .222H.687V1.754'))
          }
        }
      },color,color)
      print.geometry.dispose()
      print.geometry=new T.PlaneGeometry(6.75,6.53,12,12)
      print.position.z-=.108
      crown(print.geometry)
      print.material.color.multiplyScalar(.706)
    }
  }
  const nav=group(keypad,0,cy)
  disc(nav,m.gasket,0,0,-1.495,11.259,.741)
  const rim=polished(finish(0xe8ebef,.137,.864),.312,.104,.81)
  // The bright surround is round outside but the shaded edge of the
  // rocker follows a rounded diamond. Its centre is an open bearing.
  const rocker=group(nav)
  rocker.rotation.z=PI/4
  plate(rocker,rim,circle(0,0,10.936),[outline(0,0,18.945,18.945,7.864)],-1.338,-.738,.186)
  torus(nav,rim,0,0,-.918,10.835,.291)
  const ring=plate(rocker,lacquer,outline(0,0,17.786,17.786,7.254),[circle(0,0,4.524)],-1.253,-.707,.133)
  const {position:ringPos,normal:ringNormal}=ring.geometry.attributes
  for(let i=0;i<ringPos.count;i++){
    const x=ringPos.getX(i),y=ringPos.getY(i)
    ringPos.setZ(i,ringPos.getZ(i)+.00174*(94-x*x-y*y))
    ringNormal.setXY(i,ringNormal.getX(i)+.00348*x*ringNormal.getZ(i),ringNormal.getY(i)+.00348*y*ringNormal.getZ(i))
  }
  ring.geometry.normalizeNormals()
  for(let i=0;i<4;i++) {
    const q=group(nav)
    q.rotation.z=i*PI/2
    slab(q,m.trim,0,7.705,1.827,.372,.179,-.685,-.588,.038)
    const sec=mesh(q,new T.RingGeometry(5.72,9.891,26,1,PI/4,PI/2),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}),0,0,-.441)
    action(sec,['play','prev','play','next'][i])
  }
  const centre=action(group(nav),'play')
  kit.buttons.set('play',{key:centre,depth:.126})
  disc(centre,m.gun,0,0,-.703,4.201,.55)
  torus(centre,m.chrome,0,0,-.508,3.937,.252)
  const button=turned(centre,m,0,0,-.436,3.774,.37)
  // Soft satin finish over the radial tooling marks on the selection key.
  const brush=button.material.map
  const c=brush.image.getContext('2d')
  c.fillStyle='rgba(241,240,234,.11)'
  c.fillRect(0,0,brush.image.width,brush.image.height)
  brush.needsUpdate=true
  // The Japanese 903SH has a continuous painted web between rows.
  // In the side-lit review photo a key is 60 pixels high on an
  // approximately 89 pixel pitch. The two feelers sit on that web.
  for(const sign of [-1,1]){
    const bead=mesh(keypad,new T.SphereGeometry(.5,30,15),m.paint,0,keypadY+sign*4.244,-1.61)
    bead.scale.set(2.24,.992,.858)
  }
  for(let row=0;row<5;row++) {
    const y=keypadY+(2-row)*8.488
    const outer=[row===0?2.287:.128,row===4?2.287:.128]
    slab(keypad,m.deep,0,y,43.51,6.142,outer,-2.206,-1.592,.113)
    for(let col=0;col<3;col++){
      const x=(col-1)*14.399
      const corners=col===0?[.119,outer[0],outer[1],.119]:col===2?[outer[0],.119,.119,outer[1]]:.119
      const i=(row-1)*3+col
      const id=row?'key:'+digits[i]:['prev','clear','next'][col]
      const pad=action(group(keypad,x,y),id)
      const cap=form(pad,lacquer,0,0,14.174,5.774,corners,[
        [-1.41,.181],[-1.372,.053],[-1.321,0],[-1.13,.024],
        [-.935,.089],[-.813,.174],[-.744,.263],[-.725,.387],
        [-.725,.713],[-.725,1.064],[-.725,1.738],[-.725,2.36],[-.725,2.728],
      ],{steps:8,sideSteps:10})
      keyCrown(cap.geometry)
      kit.buttons.set(id,{key:pad,depth:.141})
      if(!row){
        keyInk(kit,pad,0,12.39,4.83,c=>{
          c.font='600 1.802px Arial, "Hiragino Kaku Gothic ProN", sans-serif'
          c.lineWidth=.274
          if(col===1) {
            c.fillText('CLEAR',-.42,-.752)
            c.fillText('/BACK',.45,.998)
          } else if(!col) {
            c.fillText('A/a',2.432,.628)
            c.beginPath();c.arc(-2.084,0,1.284,-2.095,2.97);c.stroke()
            c.fill(new Path2D('M-4.91 -.83L-3.19 -.442L-3.07 -.827L-2.19 .118L-3.598 .517L-3.484 .127L-5.064 -.203Z'))
          } else {
            c.fillText('文字',3.551,.6)
            c.strokeRect(-5.28,-1.113,2.805,2.215)
            for(const pos of [-.66,.681])c.fillRect(-5.266,pos,2.8,.179)
            c.stroke(new Path2D('M-2.305 1.03V-.99L-1.155 -1.151V.721'))
            for(const d of [-1,1]){
              c.beginPath();c.ellipse(-2.088+d*.575,.83-.185*d,.486,.332,-.41,0,2*PI);c.fill()
            }
          }
        },'#f9f3ee','#ffe5b7')
      }else{
        keyInk(kit,pad,-4.364,4.51,4.65,c=>sharpNumber(c,i),'#fffcfa','#fffaf0')
        keyInk(kit,pad,2.099,8.687,4.484,c=>sharpKana(c,i),'#ffdab6','#ffad54')
      }
    }
  }
  for(const s of [-1,1]){
    disc(b,m.gun,s*19.44,-94.297,-1.627,1.263,.22)
    disc(b,m.paint,s*19.44,-94.297,-1.486,1.147,.225)
  }
  bowSlot(b,m,10.82,-89.735,-1.649,3.721,1.097)
  disc(b,m.gasket,4.9,-89.71,-1.623,.601,.17)
  // The small lightning transfer sits below #, on the dark tray
  // (also dark on the snow-white edition). It has no lamp.
  print(b,canvasMap(96,162,c=>{
    c.fillStyle='#efe3db'
    c.fill(new Path2D('M33 6H70L47 72H82L59 123H75L32 158L25 117H39L46 94H9Z'))
  }),14.39,-85.729,-1.659,1.668,2.815)
}

function backCamera(b,kit) {
  const {m,outerMarks}=kit
  const back=group(b)
  back.rotation.y=PI
  slab(back,m.dark,0,-95.89,49.05,9.74,[.94,5.18],10.78,15.52,1.21)
  for(const s of [-1,1])slab(back,m.gasket,s*11.23,-98.97,2.408,1.162,.392,15.272,15.589,.1)
  // Match the camera housing's lower edge. The side shoulders stop
  // at the same joint rather than peeking through the camera end.
  form(back,m.paint,0,-61.805,49.27,72.52,[.985,6.323],[
    [13.191,.42],[14.041,.067],[14.79,.264],[15.433,1.063],
    [15.979,2.28],[16.221,3.94],[16.244,4.384],
  ].map(([z,inset])=>[z,inset,{height:72.52+.944*inset,y:.472*inset}]),{steps:18})
  const batteryEdge=[4.51,2.369]
  // The battery door curves into the lower edge of the camera housing.
  const rebate=slab(back,m.trim,0,-55.698,39.54,69.681,batteryEdge,15.51,16.31,.165,{sideSteps:54})
  // The removable door has a finer pebbled texture than the glossy
  // camera surround. Keep the transfer on top of the lacquer.
  const texture=canvasMap(256,448,(c,w,h)=>{
    const field=c.createImageData(w,h)
    let seed=903
    for(let i=0;i<field.data.length;i+=4){
      const v=228+((seed=(Math.imul(1664525,seed)+1013904223)>>>0)>>>27)*.84
      field.data[i]=field.data[i+1]=field.data[i+2]=v
      field.data[i+3]=255
    }
    c.putImageData(field,0,0)
  })
  texture.colorSpace=T.NoColorSpace
  const enamel=m.paint.clone()
  enamel.color=m.paint.color
  enamel.roughness=.246
  enamel.bumpMap=texture
  enamel.bumpScale=.023
  enamel.map=texture
  coated(enamel,.192,.112,.744,.011)
  const door=form(back,enamel,0,-55.698,39.254,69.413,batteryEdge,[
    [16.227,.11],[16.286,0],[16.364,.13],[16.433,.69],[16.445,.97]
  ],{sideSteps:54})
  // The leading shoulders taper into the horizontal camera seam.
  for(const panel of [door,rebate]){
    const p=panel.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const y=p.getY(i), x=p.getX(i)
      p.setX(i,x*(1-.171*T.MathUtils.smoothstep(y,20.97,35.01)))
    }
    panel.geometry.computeVertexNormals()
  }
  // The clear coat rolls towards both sides before the part line.
  // Keep the door and the camera end on one continuous highlight.
  function roll(panel,amount){
    const {position,normal}=panel.geometry.attributes
    for(let i=0;i<position.count;i++){
      const x=position.getX(i)
      normal.setX(i,normal.getX(i)+amount*normal.getZ(i)*x*Math.abs(x))
    }
    panel.geometry.normalizeNormals()
  }
  roll(door,.00069)
  slab(back,m.trim,0,-21.39,2.419,.542,.266,16.298,16.501,.071)
  outerMarks.push(voda(back,-8.71,-70.86,16.457,PI/2))
  const q=action(group(back,0,-9.801,0),'jack')
  // The parting line turns down the shoulders of the cover at both
  // ends. A flat strip here would stick out in the oblique macro view.
  const seamInk=m.trim.clone()
  seamInk.color=m.trim.color
  seamInk.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight*=.46;\n#include <opaque_fragment>')
  }
  const joint=slab(q,seamInk,0,-16.082,48.114,.422,.194,13.476,16.291,.125)
  const points=joint.geometry.attributes.position
  for(let i=0;i<points.count;i++) {
    const dx=Math.max(0,Math.abs(points.getX(i))-19.89)
    points.setZ(i,points.getZ(i)-.022*dx**3*T.MathUtils.smoothstep(points.getZ(i),13.48,16.19))
  }
  joint.geometry.computeVertexNormals()
  // The camera cover meets the door behind its raised centre. Keep
  // the two lateral shoulders flat down to the actual parting line.
  const rearShell=form(q,m.paint,0,.262,49.427,33.918,[6.128,.785],[
    [14.149,.373],[14.328,.11],[14.65,.53],[15.34,1.45],[15.888,2.923],
    [16.207,4.346],[16.265,5.444],[16.265,5.61],
  ].map(([z,inset])=>[z,inset,{height:33.918+.883*inset,y:-.4415*inset}]),{steps:17})
  roll(rearShell,.00069)
  const printGroup=group(q,5.331,.341,16.277)
  printGroup.rotation.z=PI/2
  outerMarks.push(
    legend(printGroup,'3.2',-.778,-.134,0,4.517,3.176),
    legend(printGroup,'MEGA PIXELS',7.216,-.674,0,10.42,1.399),
    legend(printGroup,'2x OPTICAL ZOOM',7.216,.986,0,10.42,1.376),
  )
  // Move the barrel, bright surround and glass as one optical assembly.
  const camera=group(q,-3.989,2.675)
  camera.scale.set(.982,.982,1)
  disc(camera,m.gasket,0,0,16.344,6.925,.238)
  collar(camera,m.gun,0,0,16.452,6.151,5.233,.414)
  disc(camera,m.deep,0,0,16.501,5.242,.086)
  torus(camera,m.gun,0,0,16.544,4.321,.054)
  torus(camera,m.dark,0,0,16.554,3.698,.089)
  cameraLens(camera,0,0,16.544,3.506,.284,{color:0x162235,pupil:.51,reflection:.81})
  torus(camera,m.silver,0,0,16.664,6.472,.402)
  lens(camera,0,0,17.15,12.156,12.156,6.078,.284,{reflection:1.79})
  const flash=group(q,5.4,-7.498,16.3)
  flash.scale.set(.918,.918,1)
  const socket=new T.Path().absarc(0,0,3.06,0,PI*2)
  cutOpening(rearShell,flash,socket,1.19)
  disc(flash,m.gasket,0,0,-.884,3.09,.327)
  torus(flash,m.chrome,0,0,-.042,2.932,.201)
  collar(flash,m.silver,0,0,-.732,3.034,2.502,.434)
  disc(flash,finish(0xe5e6e2,.386,0,{emissive:0x373737}),0,0,-.579,2.532,.322)
  for(let i=-3;i<=3;i++)slab(flash,m.silver,i*.601,0,.094,3.722-.146*i*i,.043,-.426,-.334,.03)
  lens(flash,0,0,-.059,5.445,5.445,2.721,.239,{reflection:2.12})
}

function body(kit,b) {
  const {m}=kit
  // Retain the tall camera end of the back while stepping the keyboard
  // down behind the fold. The lower end stays fixed for the port opening.
  const shoulder={height:94.58,y:-7.02,radius:[3.9,6.099]}
  const part=form(b,m.paint,0,-46.573,50,108.62,[6.733,6.099],[
    [-15.52,3.43],[-15.427,2.423],[-14.924,1.31],[-14.414,.679],
    [-14.21,.41,shoulder],[-12.535,.117,shoulder],[-11.315,0,shoulder],
    [-4.478,0,shoulder],[-3.811,.069,shoulder],[-3.28,.338,shoulder],[-3.262,.674,shoulder],
  ],{exponent:2.47,steps:17})
  const rim=slab(b,m.dark,0,-53.536,49.984,94.319,[3.9,6.39],-3.691,-2.174,.606)
  // The camera shell rolls back inside the top of the phone. A flat
  // termination left an exposed fin above the two hinge cheeks.
  // The inner face follows the swept arc of the folding bridge.
  const lip=new T.Shape()
  lip.moveTo(14.647,5.86)
  lip.quadraticCurveTo(14.48,7.185,14.064,7.185)
  lip.bezierCurveTo(13.331,7.185,12.693,6.984,12.917,6.428)
  lip.bezierCurveTo(13.627,4.157,14.043,1.946,14.164,.05)
  lip.lineTo(14.218,-5.93)
  lip.lineTo(14.648,-5.93)
  lip.closePath()
  const roll=mesh(b,new T.ExtrudeGeometry(lip,{depth:47.38,steps:72,bevelSegments:4,bevelSize:.074,
    bevelThickness:.074,curveSegments:16}),m.paint,-23.69,0,0)
  roll.rotation.y=PI/2
  roll.name='903SH camera shell return'
  // Turn the same section down into the corners at the edges of
  // the cover. The inner radius follows the narrower end journals.
  const returnPoints=roll.geometry.attributes.position
  for(let i=0;i<returnPoints.count;i++){
    const x=Math.abs(returnPoints.getZ(i)+roll.position.x)
    const y=returnPoints.getY(i),back=returnPoints.getX(i)
    const corner=T.MathUtils.smoothstep(x,18.19,24.54)
    returnPoints.setY(i,y-2.963*corner*T.MathUtils.smoothstep(y,-3,6.5))
    const bend=T.MathUtils.smoothstep(x,20.44,23.92)
    returnPoints.setX(i,back-bend*(.74+.483*T.MathUtils.smoothstep(x,22.49,23.69)))
  }
  roll.geometry.computeVertexNormals()
  // Stop the fixed webs before the sweep of the lid's horizontal
  // bearing. The camera-end shell forms the back of this pocket.
  slab(b,m.gun,0,-7.881,47.5,5.192,[1.5,2.24],-14.39,-6.19,.572)
  slab(b,m.dark,0,-7.717,47.16,4.76,[1.47,2.24],-11.672,-5.72,.475)
  for(const s of [-1,1]){
    const cheek=group(b,s*23.891,-1.541,-9.104)
    cheek.rotation.y=s*PI/2
    const outer=slab(cheek,m.paint,0,0,11.644,16.434,[2.473,1.13],-.382,.248,.231)
    outer.name='903SH horizontal cheek '+s
    const inner=slab(cheek,m.dark,-s*.59,-.49,8.386,15.863,[1.474,.63],.109,.363,.118)
    inner.name='903SH cheek insert '+s
    // Ease both fixed cheek tips back under the rolled corners of
    // the camera cap. Keep the journal and clearance in X unchanged.
    for(const [web,tip] of [[outer,6.676],[inner,5.9005]]){
      const p=web.geometry.attributes.position
      for(let i=0;i<p.count;i++){
        const x=23.891+p.getZ(i), y=cheek.position.y+web.position.y+p.getY(i)
        const stop=4.55-1.92*(x-23.5)-(web===inner ? .24 : 0)
        const t=T.MathUtils.clamp((y+2)/(tip+2),0,1)
        p.setY(i,p.getY(i)+(stop-tip)*t)
        // The camera cover also rolls down in depth at this corner.
        // Trim the rear face only, clear of the horizontal journals.
        const back=T.MathUtils.smoothstep(s*p.getX(i),4.54,5.5)
        p.setX(i,p.getX(i)-s*.232*back*T.MathUtils.smoothstep(y,-.13,1.61))
      }
      web.geometry.computeVertexNormals()
    }
  }
  const tray=form(b,m.trim,0,-52.896,48.857,94.557,[2.9,5.24],[
    [-2.861,.576],[-2.61,.108],[-2.353,0],[-2.088,.176],[-1.867,.571],[-1.701,1.174],[-1.67,1.934]
  ])
  // The tray rises outboard of the key rows. Lower the ledges at
  // the ends for the swept hinge cheeks and the earpiece end radius.
  for(const s of [-1,1]){
    const ledge=form(b,m.trim,s*23.117,-52.588,2.172,89.916,[.837,1.06],[
      [-2.476,.274],[-2.236,.083],[-2.075,.008],[-1.44,0],
      [-.216,.114],[.068,.252],[.289,.503],[.368,.672],[.381,.895],
    ],{steps:9,sideSteps:96,exponent:2})
    ledge.name='903SH tray ledge '+s
    const p=ledge.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const y=p.getY(i)+ledge.position.y
      const top=T.MathUtils.smoothstep(y,-22.56,-18.58)
      const pivot=T.MathUtils.smoothstep(y,-12.76,-7.28)
      const bottom=T.MathUtils.smoothstep(-y,90.5,96.87)
      p.setZ(i,p.getZ(i)-(.448*top+1.374*pivot+.897*bottom)
        *T.MathUtils.smoothstep(p.getZ(i),-2.1,-.4))
      p.setX(i,p.getX(i)-s*.863*bottom)
    }
    ledge.geometry.computeVertexNormals()
    // A dark return behind the lacquered ledge blocks the sight line
    // to the key edges at shallow angles. It ends short of both hinges.
    slab(b,m.gasket,s*23.117,-56.09,.736,70.56,.358,.143,.639,.192).name='903SH tray return '+s
  }
  keys(kit,b)
  backCamera(b,kit)
  // The four side controls occupy the bottom half of the body.
  // Set out from the port end using the 903SH-02 and -12 side photos.
  const side=group(b,24.884,-51.391,-8.391)
  side.rotation.y=PI/2
  side.scale.z=.69
  const strip=finish(0x26232e,.357,.258)
  slab(side,strip,0,-1.7,8.422,87.017,2.781,-.715,.38,.36)
  slab(side,m.gasket,0,14.04,7.95,.171,.081,.274,.392,.053)
  disc(side,m.gun,0,18.314,.394,1.074,.068)
  legend(side,'Vodafone 903SH',0,31.15,.396,13.47,1.897,'#8c8991',-PI/2,'500')
  for(const [y,h,id] of [[3.396,14.013,'next'],[-12.184,5.946,'play'],[-24.766,8.53,'shutter'],[-37.312,6.043,'clear']]){
    const q=action(group(side,0,y,0),id)
    q.name='903SH side '+id
    q.userData.pressKey='side-'+id
    kit.buttons.set(q.userData.pressKey,{key:q,depth:.111})
    slab(side,m.gasket,0,y,4.362,h+.602,2.127,.306,.548,.119)
    const cap=slab(q,m.chrome,0,0,3.791,h,1.887,.703,1.147,.202)
    if(id==='next') {
      slab(q,m.silver,0,0,3.343,1.037,.349,.971,1.366,.179)
      for(const s of [-1,1]){
        const triangle=canvasMap(88,88,c=>{
          c.fillStyle='#575861'
          c.fill(new Path2D('M12 11L78 44L12 77Z'))
        })
        print(q,triangle,0,s*3.958,1.16,1.49,1.49,s*PI/2)
      }
    } else {
      const icon=canvasMap(320,160,c=>{
        c.strokeStyle='#65636a'
        c.lineWidth=10
        c.lineCap='round'
        if(id==='shutter') {
          c.beginPath()
          c.roundRect(126,53,137,84,12)
          c.moveTo(161,53);c.lineTo(171,34);c.lineTo(218,34);c.lineTo(227,53)
          c.stroke()
          c.beginPath();c.arc(195,94,22,0,PI*2);c.stroke()
        } else {
          c.stroke(new Path2D(id==='clear'?'M161 110L249 57':'M102 107L213 56'))
        }
      })
      print(q,icon,0,0,1.16,id==='shutter'?6.38:5.16,2.812,PI/2)
      if(id!=='play'){
        const dot=group(q,0,id==='shutter'?-2.042:-1.504,1.16)
        cutOpening(cap,dot,circle(0,0,.838),.219)
        collar(dot,m.silver,0,0,-.197,.841,.731,.187,.038)
        const enamel=finish(id==='clear'?0x96303f:0x18677e,.216,.23)
        disc(dot,enamel,0,0,-.121,.744,.148)
      }
    }
  }
  const left=group(b,-24.916,-52.337,-8.671)
  left.rotation.y=-PI/2
  slab(left,m.dark,0,0,7.98,73.891,2.81,-.69,.135,.347)
  for(const [y,h,label] of [[9.54,25.36,'miniSD'],[-19.71,22.04,'AV OUT']]){
    slab(left,m.gasket,0,y,6.394,h,1.48,-.14,.221,.153)
    slab(left,m.gun,0,y,6.027,h-.612,1.33,.056,.343,.136)
    legend(left,label,0,y,.395,11.95,2.833,'#d5d8dc',-PI/2)
  }
  slab(left,m.gasket,0,28.339,5.234,8.193,1.978,.021,.261,.116)
  const port=action(group(b,0,-100.913,-8.601),'top')
  port.rotation.x=PI/2
  // Only the rolled mouth sees direct light. Shade the inner face
  // behind the lip so an oblique view does not read as a white hole.
  const innerMetal=finish(0x44484f,.344,.53)
  socket(port,{...m,chrome:innerMetal},[part,rim,tray],19.888,4.716,17)
  plate(port,m.silver,outline(0,0,19.888,4.716,.56),[outline(0,0,19.098,3.976,.34)],-.111,.076,.035)
  for(const s of [-1,1]){
    slab(port,m.gun,s*17.534,0,4.531,3.491,.699,-2.175,.048,.313)
    slab(port,m.gold,s*17.534,0,3.624,2.574,.581,-.128,.193,.141)
  }
}

function coated(part,light,lift,metal,grain){
  polished(part,light,lift,metal,grain)
  const studio=part.onBeforeCompile
  part.onBeforeCompile=shader=>{
    studio(shader)
    // Limit the broad untinted bounce in red lacquer, while allowing
    // the polished bead to go white on the crest of each reflection.
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float ruby=smoothstep(.15,.36,diffuseColor.r-diffuseColor.g);
      float spec=smoothstep(.24,.72,outgoingLight.g);
      outgoingLight.gb*=1.-ruby*(1.-spec)*.52;
      float falloff=pow(grazing,3.);
      float stripeEdge=1.-smoothstep(.018,.09,abs(ray.x-.38*ray.y-.641));
      outgoingLight*=1.-ruby*.115*smoothstep(.03,.37,grazing);
      outgoingLight+=ruby*vec3(.11,.073,.065)*(falloff+.58*stripeEdge);
      #include <opaque_fragment>`)
  }
  part.customProgramCacheKey=()=>'903sh-lacquer'
}

function createPhone(map) {
  const kit=metals(),{root,m}=kit
  const b=group(root)
  m.paint=new T.MeshPhysicalMaterial({metalness:.31,roughness:.182,clearcoat:.46,clearcoatRoughness:.079})
  m.trim=new T.MeshPhysicalMaterial({metalness:.26,roughness:.195,clearcoat:.46,clearcoatRoughness:.101})
  coated(m.paint,.192,.112,.744,.011)
  coated(m.trim,.123,.091,.642,.012)
  polished(m.chrome,.272,.05,.72)
  kit.keyLabels=[]
  kit.outerMarks=[]
  body(kit,b)
  const {flip,screen}=hinge(kit,b)
  const showViewfinder=upperDisplay(kit,screen,map)
  function paint(finish) {
    kit.paint(finish)
    // Snow white keeps a graphite faceplate. Only marks printed on the
    // white shell and the light keycaps need to change polarity.
    for(const mark of kit.outerMarks)mark.material.color.set(finish.outerInk??0xffffff)
    for(const {material,color,emission} of kit.keyLabels){
      material.color.set(finish.keyInk??color)
      // Diffuse ink over dark lacquer transmits more than it reflects.
      // Preserve the dark transfer on white caps and all lamp colours.
      if(!finish.keyInk)material.color.multiplyScalar(.808)
      material.emissive.set(finish.keyLight??emission)
    }
    kit.receiverTrim.material=finish.keyInk?m.silver:m.paint
  }
  let flash=0
  const fill=mesh(screen,new T.PlaneGeometry(36.637,48.782),
    new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}),0,lcdY,4.788)
  fill.renderOrder=2
  fill.visible=false
  let landscape=false
  function slide(t) {
    const angle=T.MathUtils.smoothstep(t,1,1.5)
    const open=T.MathUtils.clamp(t,0,1)*(1-T.MathUtils.smoothstep(t,1.5,2))
    flip.rotation.x=PI+(incline-PI)*open
    screen.rotation.y=-angle*PI
    b.position.set(0,46.417*(1-open),1.563-8.188*open-32*Math.sin(PI*open))
    landscape=t>1.868
    showViewfinder(landscape)
  }
  function trigger(id){ if(id==='shutter'&&landscape)flash=1 }
  function tick(dt) {
    if(flash<=0)return false
    flash=Math.max(0,flash-dt*3.1)
    fill.material.opacity=flash
    fill.visible=flash>0
    return flash>0
  }
  slide(1)
  return {...kit,slide,tick,action:trigger,paint}
}
export const handset={
  id:'903sh',brand:'Sharp',model:'903SH',series:'Vodafone',accent:'#b11631',pixels:[240,320],
  finishes,createPhone,standby,sample,controlIcon:'flip',detailIcons:['camera','turn'],
  hint:'打开手机后旋转屏幕，合成横向取景器。点机身顶部的银色快门键模拟拍摄。',
  home:{pitch:-.152,yaw:-.383,roll:-.147,zoom:.634},
  states:[
    {value:1,label:'打开翻盖',roll:-.147,yaw:-.383},
    {value:2,label:'旋屏取景',roll:PI/2,yaw:-.365,keypad:false,zoom:1.27},
    {value:0,label:'收起屏幕',roll:-.154,yaw:-.379,keypad:false,zoom:1.753},
  ],
  views:{
    lcd:{open:1,y:lcdY*Math.cos(incline)-(lidZ+4.71)*Math.sin(incline),z:-6.625+lcdY*Math.sin(incline)+(lidZ+4.71)*Math.cos(incline),pitch:-incline,width:56.6,height:77.1},
    keypad:{open:1,y:keypadY,z:-7.69,width:56.7,height:60.1},
    navigation:{open:1,y:-24.698,z:-7.69,width:56.9,height:53.6},
    top:{open:0,label:'底部接口',y:-54.496,z:-7.038,pitch:-PI/2,width:57,height:36},
    jack:{open:0,label:'CCD 镜头',yaw:PI,x:1.75,y:38.362,z:-15.117,width:52.9,height:49},
    adapter:{open:1.25,label:'双转轴',yaw:1.045,pitch:.279,y:13.136,z:-9.42,width:71,height:65.6},
  },
}
