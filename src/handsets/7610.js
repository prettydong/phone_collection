import { polish } from './nseries-finish.js'
import * as T from 'three'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { canvasMap, disc, finish, form, group, nokiaMark, print, slab, torus } from '../parts.js'
import { circle, cutOpening, outline, plate } from '../openings.js'
import { lens } from '../handset.js'
import { bottom, box, spot, ramp, text } from '../screens.js'
import { abc, chassis, display, key, legend, lit, socket, symbols } from './nseries-parts.js'
import { cameraLens } from './compact-optics.js'
import { locator } from './key-locator.js'
import { rollHighlights } from './coat-highlights.js'

// The photographed handset is locked. Its Series 60 header carries
// an outlined clock and two columns of independent LCD indicators.
function lockedHeader(c) {
  c.save()
  c.scale(240/176,320/208)
  const ink='#203f49'
  box(c,ramp(c,0,0,0,46,'#679e9bd4','#79b5aee4','#6ea8a8de'),0,0,176,46)
  box(c,'#32576b97',11,1,153,44,4)
  box(c,'#acd5bdc9',12,2,151,25,3)
  box(c,'#234b594f',13,27,148,2)
  box(c,'#86b5aeca',12,29,151,15,2)
  box(c,'#acd5ca80',11,44,151,1)
  // Native, integer-pixel clock segments and the one-pixel lowlight.
  const rails=[[1,0,8,2],[8,1,2,9],[8,11,2,9],[1,19,8,2],
    [0,11,2,9],[0,1,2,9],[1,9,8,2]]
  for(const [x,segments] of [[13,'12'],[25,'0123456'],[41,'01643'],[52,'01236']]){
    for(const [dx,color] of [[1,'#2b5151'],[0,'#c9d79d']]){
      for(const i of segments){
        const [u,v,w,h]=rails[+i]
        box(c,color,x+u+dx,5+v+dx,w,h)
      }
    }
  }
  for(const y of [10,18]){
    box(c,'#2b5151',38,y+1,2,3)
    box(c,'#dde9a9',37,y,2,3)
  }
  text(c,'Utel',65,23,17,ink,'left')
  text(c,'На улице',90,41,12,ink)
  for(let i=0;i<7;i++){
    const tone=i>4?'#a29c70':'#315e62'
    box(c,tone,2,25-i*3,7-i*.5,2)
    box(c,tone,167+i*.5,25-i*3,7-i*.5,2)
  }
  box(c,ink,2,31,9,11,1)
  text(c,'G',6,40,10,'#a4b5a6','center',600)
  box(c,ink,169,30,4,2)
  box(c,ink,168,32,6,7,1);box(c,'#8cb9ad',169,33,4,5)
  box(c,ink,159,50,9,2);box(c,ink,159,51,2,3);box(c,ink,162,51,1,2)
  box(c,ink,167,48,6,7,1);box(c,'#99bba9',169,50,2,3)
  box(c,'#e5bc7b95',0,191,176,17)
  text(c,'Откл. бл.',3,205,15,'#503528','left')
  c.restore()
}

function standby(c,reference=false) {
  // Early Series 60 home screen. Draw the distant trees and flower field
  // locally, in the shallow raster of the 176 x 208 panel.
  box(c, ramp(c,0,0,0,238,'#185779','#37879d','#7dafa9','#d3be96'),0,0,240,320)
  let seed=7610
  function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
  for(let i=0;i<27;i++){
    const x=random()*240,y=74+random()*115,r=18+random()*43
    const cloud=c.createRadialGradient(x,y,0,x,y,r)
    cloud.addColorStop(0,'#ffede837');cloud.addColorStop(1,'#dff9ff00')
    spot(c,cloud,x,y,r)
  }
  c.save()
  if(reference)c.translate(0,10.5)
  c.fillStyle='#618695'
  c.fill(new Path2D('M0 208Q36 198 63 205Q93 182 121 203Q178 188 240 205V238H0Z'))
  for(let i=0;i<86;i++)spot(c,i%3?'#41756e':'#4f7462',random()*240,211,random()*9)
  box(c,ramp(c,0,206,0,320,'#a86741','#883b31','#aa7944','#b89562'),0,206,240,117)
  for(let i=0;i<2100;i++){
    const t=random(),x=random()*240,y=206+t*117
    const r=.34+4.9*t*t*random()
    c.fillStyle=i%3?'#71352d':'#563c23';c.fillRect(x,y,.4+r*.35,r*2)
    spot(c,['#eec276','#98273c','#c84143','#a01c2e','#fdcf71','#ee824a'][i%6],x,y,r)
  }
  c.restore()
  if(reference)return lockedHeader(c)
  const ink='#16374e'
  box(c,ramp(c,0,0,0,67,'#a8c4bea0','#7abac0a8','#7fc0b9cf'),0,0,240,67)
  box(c,'#b0e3e365',17,4,201,35,4)
  box(c,'#124e7285',18,38,199,1)
  c.save();c.scale(.75,1);text(c,'18:23',26,32,35,'#d7e5ba','left',500);c.restore()
  text(c,'中国移动',97,28,19,ink,'left',600)
  text(c,'标准模式',120,57,15,ink)
  for(const s of [-1,1])for(let i=0;i<7;i++)box(c,ink,s<0?5:235-i-4,35-5*i,4+i,3.5)
  box(c,ink,223,40,9,7,1)
  text(c,'G',11,51,13,ink,'center',700)
  box(c,ramp(c,0,288,0,320,'#e7c59c69','#e1ba8cdd'),0,288,240,32)
  bottom(c,'照相机','通讯录','#512c2c')
}

// The fan and the two painted ribbons share a common drawing grid.
// A straight 3 × 4 matrix would cut straight across those ribbons.
const X = u => (u - 156) * 0.257,
  Y = v => (216 - v) * 0.257
function segment(parent, material, points, back, front, e = 0.094) {
  const p = new T.Path()
  for (const [i, v] of points.entries()) {
    if (!i) p.moveTo(X(v[0]), Y(v[1]))
    else if (v.length === 2) p.lineTo(X(v[0]), Y(v[1]))
    else p.quadraticCurveTo(X(v[0]), Y(v[1]), X(v[2]), Y(v[3]))
  }
  p.closePath()
  return plate(parent, material, p, [], back, front, e)
}

// Broad softbox reflected by the gently crowned keytops. Its image
// follows the surface normal, right across the polished edge of each cap.
function keyFinish(material,shine,tone,dome=false) {
  material.onBeforeCompile=shader=>{
    shader.uniforms.keyFinish={value:new T.Vector3(shine,tone,dome?1:0)}
    shader.fragmentShader='uniform vec3 keyFinish;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      vec2 side=vec2(ray.x+.138+ray.y*.162,ray.y+.087);
      float strip=exp(-dot(side*side,vec2(495.,14.)));
      vec2 card=vec2(ray.x-.101,ray.y+.185-.21*ray.x);
      float key=exp(-dot(card*card,vec2(28.,338.)));
      float spot=exp(-104.*dot(card,card));
      float shine=mix(.27*strip+.81*key,spot,keyFinish.z)*smoothstep(.6,.97,ray.z);
      // Compress the brightest part of a reflected light card so that
      // it doesn't bleach the legends at an oblique viewing angle.
      vec3 base=diffuseColor.rgb+.044;
      vec3 lit=outgoingLight*keyFinish.y;
      vec3 glare=max(lit-base,vec3(0.));
      outgoingLight=min(lit,base)+glare/(1.+4.7*glare)
        +vec3(1.,.993,.956)*shine*keyFinish.x;
      #ifdef USE_CLEARCOAT
        // Backscatter from the tinted layer directly below the clear coat.
        float pigment=clamp(diffuseColor.r-diffuseColor.b,0.,1.);
        float edge=1.-smoothstep(.011,.076,abs(ray.x+.18*ray.y-.103));
        float tip=1.-smoothstep(.003,.026,abs(ray.y+.19-.21*ray.x));
        float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
        outgoingLight+=pigment*(diffuseColor.rgb*(.146+.342*edge)+vec3(.101*edge+.19*grazing));
        outgoingLight+=vec3(.084*tip)*smoothstep(.23,.68,keyFinish.x);
      #endif
      #include <opaque_fragment>`)
  }
  return material
}

// Lacquer over an opaque colour coat. The white specular reflection
// belongs to the transparent acrylic surface rather than the pigment.
function lacquer(base, shine, tone, dome=false) {
  const coat=new T.MeshPhysicalMaterial({
    roughness:.193,metalness:.149,clearcoat:1,clearcoatRoughness:.063,
    envMapIntensity:1.56,
  })
  coat.color=base.color
  return keyFinish(coat,shine,tone,dome)
}

// Work in the reference photo's local drawing grid. Remove the slight
// tilt of the sample before projecting the common key boundaries.
function fan(h){
  const {m,root}=h
  const panel=group(root,0,0,.071)
  const X=u=>(u-460)*.0827
  const Y=v=>(695-v)*.083
  const silver=m.silver, black=lacquer(m.black,.343,.913)
  black.roughness=.16
  const red=lacquer(m.stripe,.931,1.586)
  red.roughness=.143
  red.clearcoatRoughness=.052
  rollHighlights(red,.686,.955)
  const seam=polish(finish(0xe4ded1,.16,.69,{envMapIntensity:1.95}),.81,0,1.14)
  const tessellate=new TessellateModifier(1.32,10)
  const colouredKeyInk=[]
  const paint=h.paint
  h.paint=finish=>{
    paint(finish)
    // The same white ink would disappear into the pearl-white keycaps.
    const pale=red.color.g>.58
    for(const [mat,glow,hangup] of colouredKeyInk){
      // The handset symbol sits in the bright return of the red key.
      // Retain a muted rose tint, distinct from the adjacent white numerals.
      const tinted=hangup&&red.color.r>red.color.b&&!pale
      mat.color.set(pale?0x2e3039:tinted?0x98dbe5:0xffffff)
      mat.emissive.set(hangup?0x571b29:pale?0x1c5aab:glow)
    }
  }
  const rows=[
    [[361,1059],[388,1038,404,1004],[443,1036,521,1026],[494,1092],[416,1107,361,1059]],
    [[496,1092],[525,1026],[647,996],[627,1068]],
    [[631,1069],[651,998],[722,984],[725,1051]],
    [[313,1104],[359,1062],[409,1105,492,1097],[447,1163],[359,1163,313,1104]],
    [[451,1164],[497,1096],[628,1072],[607,1144]],
    [[611,1142],[632,1072],[725,1056],[725,1124]],
    [[261,1134],[309,1106],[347,1162,444,1168],[390,1224],[297,1207,261,1134]],
    [[395,1224],[448,1169],[605,1147],[574,1210]],
    [[578,1211],[609,1148],[725,1126],[725,1191]],
    [[215,1153],[258,1137],[289,1207,386,1228],[335,1280],[255,1263,215,1153]],
    [[339,1282],[391,1228],[574,1215],[541,1286],[417,1299,339,1282]],
    [[545,1286],[578,1215],[724,1195],[724,1259],[704,1274,545,1286]],
  ]
  function tile(parent,mat,points){
    const outline=new T.Path()
    let l=1000,r=0,t=2000,b=0
    for(const [i,row] of points.entries()){
      const x=row.at(-2),y=row.at(-1)
      l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);b=Math.max(y,b)
      if(!i) outline.moveTo(X(x),Y(y))
      else if(row.length===4) outline.quadraticCurveTo(X(row[0]),Y(row[1]),X(x),Y(y))
      else outline.lineTo(X(x),Y(y))
    }
    outline.closePath()
    const carrier=group(parent,X((l+r)*.5),Y((t+b)*.5))
    const local=group(carrier,-carrier.position.x,-carrier.position.y)
    // The perimeter rolls away in polished silver before it meets the dark trough.
    // The underlay ends at 8.097. Keep both moving layers above it
    // throughout the stroke, including the low corners of the crown.
    plate(local,seam,outline,[],8.202,8.725,.154)
    const face=plate(local,mat,outline,[],8.322,8.891,.128)
    face.name='7610 cap'
    const w=(r-l)*.0827, height=(b-t)*.083
    // The extruded bevel grows outwards. A small roll keeps the top
    // surfaces close without letting the skirts cross at the 7 / * turn.
    carrier.scale.set(1-.296/w,1-.296/height,1)
    // Subdivide the irregular front polygons before crowning them.
    // Apply the very same field to the printed characters on each cap.
    const original=face.geometry
    face.geometry=tessellate.modify(original)
    original.dispose()
    function bow(part,printLayer=false){
      const {position:p,normal:n}=part.geometry.attributes
      const a=part.rotation.z,c=Math.cos(a),s=Math.sin(a)
      const sx=printLayer?carrier.scale.x:1,sy=printLayer?carrier.scale.y:1
      const rx=w*.5*sx,ry=height*.5*sy
      for(let i=0;i<p.count;i++){
        const x=(part.position.x+c*p.getX(i)-s*p.getY(i)-carrier.position.x)/rx
        const y=(part.position.y+s*p.getX(i)+c*p.getY(i)-carrier.position.y)/ry
        const dx=(.205+.124*x*x)*x/rx,dy=(.369+.148*y*y)*y/ry
        p.setZ(i,p.getZ(i)+.302-(.1025+.031*x*x)*x*x-(.1845+.037*y*y)*y*y)
        n.setX(i,n.getX(i)+n.getZ(i)*(c*dx+s*dy))
        n.setY(i,n.getY(i)+n.getZ(i)*(c*dy-s*dx))
      }
      part.geometry.normalizeNormals()
      return part
    }
    bow(face)
    // Both locating dots follow the slant of the central black leaf.
    if(parent.userData.action==='key:5'){
      locator(face,m.glossy,X(486),Y(1133),.312,.17)
      locator(face,m.glossy,X(605),Y(1115),.312,.17)
    }
    return (label,glow)=>{
      const plane=label.geometry
      label.geometry=new T.PlaneGeometry(plane.parameters.width,plane.parameters.height,8,6)
      plane.dispose()
      const pickup=mat===silver&&parent.userData.action==='play'
      const hangup=mat===red&&parent.userData.action==='exit'
      const ink=lit(h,bow(label,true),pickup?0x0c673d:mat===silver?0x1d569a:glow)
      if(mat===silver)ink.material.userData.lowLightRadiance='3.2*totalEmissiveRadiance'
      if(hangup)ink.material.userData.lowLightRadiance='vec3(10.,4.,3.)*totalEmissiveRadiance'
      ink.name='7610 legend'
      if(mat===red)colouredKeyInk.push([ink.material,glow,hangup])
      return ink
    }
  }
  const legends=[
    [474,1066,422,1061],[603,1046,561,1048],[703,1026,670,1031],
    [430,1133,383,1115],[578,1117,538,1120],[693,1100,658,1101],
    [375,1180,330,1166],[543,1188,495,1189],[691,1164,646,1174],
    [293,1213,275,1193],[507,1254,432,1258],[649,1243,621,1244],
  ]
  const alphabet=['','АБВГ','ДЕЖЗ','ИЙКЛ','МНОП','РСТУ','ФХЦЧ','ШЩЪЫ','ЬЭЮЯ']
  for(const [i,points] of rows.entries()) {
    const [u,v,ax,ay]=legends[i]
    const cap=key(h,panel,'key:'+symbols[i],0,0,null,.121)
    const mark=tile(cap,i>=6?silver:i===2||i===5?red:black,points)
    const ink=i>=6?'#242532':'#eff1ed'
    const label=(str,x,y,w,size,weight=600,a=.074)=>mark(legend(cap,str,X(x),Y(y),8.904,w,size,ink,weight,a),0x8bc9f7)
    if(i===9){
      const star=canvasMap(164,164,c=>{
        c.translate(82,82)
        c.fillStyle=ink
        for(let ray=0;ray<3;ray++){
          c.fillRect(-74,-14,148,28)
          c.rotate(Math.PI/3)
        }
      })
      mark(print(cap,star,X(u),Y(v),8.904,1.83,1.83,-.087),0x8bc9f7)
    }else label(symbols[i],u,v,i===0?1.21:2.04,3.978,700,i%3===2?.137:-.087)
    if(i===0){
      const voicemail=canvasMap(172,80,c=>{
        c.strokeStyle=ink;c.lineWidth=10;c.beginPath();c.arc(42,40,26,0,Math.PI*2)
        c.moveTo(155,40);c.arc(129,40,26,0,Math.PI*2);c.moveTo(42,66);c.lineTo(129,66);c.stroke()
      })
      mark(print(cap,voicemail,X(ax),Y(ay),8.905,3.14,1.477))
    } else if(i===10){
      const web=canvasMap(156,106,c=>{
        c.fillStyle='#167e9c'
        c.fill(new Path2D('M55 2Q-10 17 8 69Q22 104 77 101Q142 99 149 58Q154 17 102 3Q144 40 110 70Q97 83 59 78L80 36H50L30 59Q15 29 55 2ZM73 5Q99 1 94 19Q89 33 71 32Q51 32 57 17Q62 5 73 5Z'))
      })
      mark(print(cap,web,X(ax),Y(ay),8.904,3.41,2.136))
      const space=canvasMap(184,62,c=>{
        c.strokeStyle=ink;c.lineWidth=10
        c.stroke(new Path2D('M12 10V50H172V10'))
      })
      mark(print(cap,space,X(469),Y(1259),8.904,1.802,.587,.074),0x8bc9f7)
    }else if(i===9||i===11)label(abc[i],ax,ay,1.51,2.329)
    else{
      const letters=abc[i].toUpperCase()
      const angle=i%3===2?.152:i%3===0?-.087:.078
      label(letters,ax,ay+9,letters.length*.993,1.856,500,angle)
      label(alphabet[i],ax,ay-8,2.788,1.467,600,angle)
    }
  }
  const soft=[
    [silver,[[194,870],[249,871],[276,995],[196,1008]],'call',233,961,'#047460','play'],
    [silver,[[197,1012],[277,999],[306,1104],[255,1138,212,1151],[196,1070,197,1012]],'edit',247,1069,'#353842',''],
    [black,[[253,871],[371,872],[382,947],[344,979,280,993]],'line',318,916,'#3898ba',''],
    [black,[[280,997],[336,984,383,951],[401,1001],[361,1050,310,1099]],'menu',339,1023,'#3591a8',''],
    [black,[[557,870],[663,866],[657,927],[546,945]],'line',612,911,'#48a7bc','clear'],
    [black,[[546,949],[656,931],[646,992],[528,1022]],'C',613,973,'#f7f8f6','clear'],
    [red,[[667,868],[719,865],[722,980],[651,994]],'call',689,958,'#ff8c8c','exit'],
  ]
  for(const [mat,points,mark,u,v,color,id]of soft){
    const node=group(panel)
    node.userData.action=id
    node.userData.symbian = mark==='line' ? (u<460?'LSK':'RSK') :
      mark==='call' ? (id==='exit'?'END':'CALL') : {menu:'MENU',C:'CLEAR'}[mark]
    // The green key and centre dome can both invoke play. A press
    // should move only the cap under the pointer.
    if(id){
      const pressKey='soft-'+mark+'-'+id
      node.userData.pressKey=pressKey
      h.buttons.set(pressKey,{key:node,depth:.104})
    }
    const imprint=tile(node,mat,points)
    if(mark==='C'){
      imprint(legend(node,mark,X(u),Y(v),8.904,2.11,3.66,color,600,.071))
      continue
    }
    const ink=canvasMap(170,120,c=>{
      c.fillStyle=color
      if(mark==='call')c.fill(new Path2D('M9 89V39Q9 24 24 24H145Q161 24 161 40V89H128V57H41V89Z'))
      if(mark==='edit')c.fill(new Path2D('M9 74L106 7L160 8L149 67L51 115ZM25 77L100 27L130 61L53 98ZM115 20L139 50L147 19Z'),'evenodd')
      if(mark==='line')c.fill(new Path2D('M4 61L144 17Q167 11 167 57Q166 112 139 103Z'))
      if(mark==='menu')c.fill(new Path2D('M37 57V23Q37 6 65 6H96V18H78Q62 18 62 37V57ZM85 23H131V51H85ZM95 31V44H121V31ZM37 73Q37 57 54 57Q73 57 73 73Q73 87 54 87Q37 87 37 73ZM103 61H126V96Q126 114 98 114H77V102H91Q103 102 103 85Z'),'evenodd')
    })
    const label=print(node,ink,X(u),Y(v),8.906,mark==='line'?5.945:3.174,mark==='line'?1.018:mark==='menu'?3.364:2.075)
    if(mark==='line'&&u>460) label.rotation.z=Math.PI
    if(mark==='menu')label.rotation.z=-.349
    imprint(label,id==='exit'?0xeb3943:0x6dddee)
  }
  const joy=key(h,panel,'play')
  tile(joy,black,[[375,872],[553,870],[542,945],[524,1022],[456,1033,405,1001],[385,947]])
  const j=group(joy,X(464),Y(949),.067)
  j.userData.symbian = 3.1
  disc(j,m.joint,0,0,9.031,5.571,.283)
  const profile=[[5.49,9.077],[5.489,9.213],[5.391,9.318],[5.171,9.364],
    [4.678,9.399],[4.236,9.408],[3.641,9.373],[3.239,9.311],[3.105,9.208],[3.094,9.081]]
  const ring=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),96)
  j.add(new T.Mesh(ring.rotateX(Math.PI/2),black))
  torus(j,m.metal,0,0,9.31,5.339,.078)
  torus(j,m.graphite,0,0,9.26,3.13,.069)
  const dome=new T.Mesh(new T.SphereGeometry(3.061,64,32,0,2*Math.PI,0,Math.PI/2),lacquer(m.black,.871,1.02,true))
  dome.geometry.rotateX(Math.PI/2)
  dome.position.z=9.167
  // Keep the silver rim and the bearing plane in place. The centre
  // is a shallow convex pad in the low-angle connector photograph.
  dome.scale.z=.18
  j.add(dome)
  for(let i=0;i<4;i++){
    const n=group(j)
    n.rotation.z=i*Math.PI/2
    slab(n,m.silver,0,4.454,.772,.342,.164,9.368,9.437,.022)
  }
}

function cameraRing(back, cover, m) {
  const eye = group(back, 4.83, 20.86, 9.119)
  eye.userData.action = 'jack'
  // The rear window wraps around the camera. A broad black ledge
  // carries both arcs of lettering outside the recessed glass.
  cutOpening(cover, eye, circle(0, 0, 6.823), .204, m.black)
  disc(eye, m.black, 0, 0, -.041, 6.785, .332)
  torus(eye, m.metal, 0, 0, .158, 6.64, .139)
  plate(eye, m.glossy, circle(0, 0, 6.514), [circle(0, 0, 4.136)], .083, .386, .108)
  torus(eye, m.graphite, 0, 0, .208, 4.031, .104)
  disc(eye, m.graphite, 0, 0, .15, 3.968, .088)
  for (const r of [1.61, 2.13, 2.776, 3.367]) torus(eye, m.black, 0, 0, .198, r, .057)
  cameraLens(eye, 0, 0, .19, 1.52, .181, { color: 0x282b34, pupil: .514, reflection: .36 })
  const glass = new T.MeshPhysicalMaterial({
    color: 0x798598, opacity: .284, transparent: true, depthWrite: false,
    roughness: .114, clearcoat: .94, clearcoatRoughness: .079, metalness: .426, envMapIntensity: 1.812,
  })
  const dome = new T.Mesh(new T.SphereGeometry(3.979, 64, 24, 0, 2 * Math.PI, 0, Math.PI / 2), glass)
  // Reflect the optics beneath the much shallower outer glass.
  dome.geometry.rotateX(Math.PI / 2).scale(1, 1, .51)
  const p = dome.geometry.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * .1)
  dome.position.z = .206
  eye.add(dome)
  const inscription = canvasMap(420, 420, c => {
    c.translate(210, 210)
    c.fillStyle = '#e6e7df'
    c.textAlign = 'center'
    function arc(text, y, span) {
      const widths = [...text].map(ch => c.measureText(ch).width + 4.2)
      const total = widths.reduce((a, b) => a + b)
      let angle = -span / 2
      for (const [i, ch] of [...text].entries()) {
        const advance = span * widths[i] / total
        c.save()
        c.rotate(-Math.sign(y) * (angle + advance / 2))
        c.fillText(ch, 0, y)
        c.restore()
        angle += advance
      }
    }
    c.font = 'bold 30px Arial'
    arc('NOKIA', -157, 1.038)
    c.font = 'bold 28px Arial'
    arc('MEGA PIXEL 3.7MM 1:2.8', 178, 4.319)
  })
  print(eye, inscription, 0, 0, .402, 13.57, 13.57)
}

function rear(h) {
  const { m, root } = h
  const back = group(root)
  back.rotation.y = Math.PI
  const panel = group(back, 0, -3.67, 0)
  const base = slab(panel, m.joint, 0, 0, 29.47, 94.32, [2.3, 8.8, 2.31, 8.53], 7.63, 8.693, 0.368)
  // The printed feather sits above a charcoal substrate. It remains
  // visible through the transparent sheet, even between light cards.
  const backing = polish(finish(0x181a1e,.209,.398),.121,.031,.766)
  const paint = slab(panel, backing, 0, 0, 28.72, 93.67, [1.97, 8.29, 2.1, 8.17], 8.652, 8.934, 0.133)
  const feather = canvasMap(464, 1516, c => {
    c.scale(2, 2)
    c.fillStyle = '#202d35'
    c.fill(new Path2D('M198 46C215 250 137 450 3 560V344Q128 302 198 46'))
    c.fillStyle = '#acb1b8'
    c.fill(
      new Path2D(
        'M5 347Q119 296 151 210L120 297Q80 364 5 403ZM5 431C107 338 114 337 155 227Q144 322 140 332L173 269Q122 434 5 535ZM183 55L195 112L174 144Z',
      ),
    )
    c.lineWidth = 2.25
    c.strokeStyle = '#50616b'
    c.stroke(
      new Path2D('M2 128C203 185 188 331 195 6M4 155L121 194L4 204M8 557L218 651M214 58C211 462 95 499 3 588M31 145Q36 182 152 201'),
    )
    c.strokeStyle = '#887b5d'
    c.lineWidth = 3.3
    c.stroke(new Path2D('M129 204Q99 98 216 117M193 102L178 71M136 196L88 207'))
  })
  print(panel, feather, 0, 0, 8.946, 27.96, 92.513)
  const cover = lens(panel, 0, 0, 9.191, 28.62, 93.53, [2, 8.32, 2.11, 8.24], 0.262)
  cameraRing(back, cover, m)
  print(back, nokiaMark('#e3e4e5'), 7.973, 45.04, 8.517, 9.58, 1.58)
  // The small crowned catch sits inside a taller window. The clear
  // fascia, black print carrier and gasket share the same opening.
  const catchSeat=group(panel,0,-41.09,9.191)
  catchSeat.name='7610 battery catch'
  const aperture=outline(0,0,5.287,7.917,1.687)
  for(const layer of [base,paint,cover])cutOpening(layer,catchSeat,aperture,1.463,null)
  slab(catchSeat,m.hole,0,0,5.298,7.956,1.685,-1.545,-1.134,.073)
  plate(catchSeat,m.seam,outline(0,0,5.19,7.836,1.636),
    [outline(0,0,4.875,7.521,1.49)],-1.199,-.022,.059)
  slab(catchSeat,m.joint,0,-.105,4.619,6.035,1.34,-1.177,-.312,.177)
  form(catchSeat,finish(0x2d3138,.401,.14),0,.232,4.391,4.223,1.183,[
    [-.477,.127],[-.327,.005],[-.142,.074],[.004,.23],[.069,.618],[.087,1.351],
  ],{steps:17,exponent:2.25})
  return panel
}

function connectors(h, shell) {
  const { root, m } = h
  const bottom = group(root, 3.359, -54.24, -.216)
  bottom.rotation.x = Math.PI / 2
  bottom.name = '7610 base connector'
  bottom.userData.action = 'top'
  cutOpening(shell, bottom, outline(0, 0, 31.674, 8.965, .913), 5.758, m.joint)
  const block = group(bottom)
  // The rectangular microphone is under the plug, clear of the
  // charger socket. The two silver returns surround the latch bays.
  // The 14 contact centres in the low-angle photograph determine
  // the pitch and offset. Keep the adjacent barrel socket circular.
  const pitch=1.009, k=pitch/1.128, lift=.767, jack=-12.353
  const port = outline(3.418*k,.396+lift,24.923*k,4.995,1.075)
  const charge = circle(jack,-.706,2.551)
  const mic = outline(-.421,-3.072,3.808,.998,.184)
  const apertures = [port,charge,mic]
  plate(block,m.joint,outline(0,0,31.582,8.88,.882),apertures,-5.642,-.478,.049)
  plate(block,m.graphite,outline(0,0,31.313,8.671,.799),apertures,-.573,-.282,.068)
  plate(block,m.joint,outline(jack,-.706,5.655,5.779,.732),[charge],-.336,-.168,.06)
  const barrel={...m,graphite:finish(0x101116,.634,.362),
    rim:finish(0x333035,.412,.748),gold:finish(0x6a4d28,.366,.787)}
  socket(group(block,jack,-.706,-.173),barrel,0,0,1.76,true)
  slab(block,m.joint,0,3.996,30.215,.429,.12,-.358,-.162,.067)
  slab(block,m.hole,-.421,-3.072,4.137,1.184,.245,-2.216,-2.048,.063)
  plate(block,m.joint,outline(-.421,-3.072,5.061,1.829,.223),[mic],-.324,-.206,.045)
  const insert=group(block,0,lift)
  insert.scale.x=k
  // Only the rolled edge is bright. The latch wells and the inner
  // faces of the folded metal insert sit in the shadow of the lip.
  const returnWall=finish(0x212124,.43,.36,{envMapIntensity:.374})
  const nickel=finish(0x99918a,.262,.709,{envMapIntensity:.97})
  const rim=plate(insert,nickel,outline(3.418,.396,24.725,4.802,1.111),
    [outline(3.418,.396,24.145,4.196,.881)],-3.501,-.245,.073)
  rim.material=[nickel,returnWall]
  // The lower return of the stamped shell catches a fine continuous
  // highlight. It seats on the rim, outside the latch and contact bays.
  slab(insert,finish(0xc8c5be,.218,.605),3.418,-1.881,22.592,.167,.081,-.314,-.191,.046)
  slab(insert,m.hole,3.418,.396,25.156,5.084,.97,-5.851,-5.348,.144)
  // In the end-on photograph, the first contact is separated from
  // the row of thirteen by the width of a latch bay.
  slab(insert,m.black,4.324,.396,14.916,3.449,.283,-5.435,-1.109,.125)
  slab(insert,m.black,-6.914,.396,1.451,3.449,.207,-5.435,-1.109,.125)
  for(let i=0;i<14;i++){
    const x=i===0?-6.914:-2.391+(i-1)*1.128
    slab(insert,m.gold,x,.528,.624,1.531,.116,-1.41,-.946,.092)
    slab(insert,m.gold,x,-.344,.674,.347,.084,-1.32,-.881,.056)
  }
  for(const x of [-3.379,12.046]){
    slab(insert,returnWall,x,.396,.482,3.348,.187,-5.389,-1.211,.139)
  }
  for(const x of [-4.851,13.411]){
    slab(insert,m.graphite,x,-.994,1.614,1.006,.135,-5.425,-1.616,.083)
    slab(insert,returnWall,x,-.865,1.238,.671,.069,-1.706,-1.51,.09)
  }
  // The entire socket, including the plate and the circular mouth,
  // recedes together where the asymmetric housing rolls away.
  block.traverse(n=>{
    if(!n.isMesh)return
    let x=0
    for(let p=n;p!==block;p=p.parent)x+=p.position.x
    const a=n.geometry.attributes.position
    for(let i=0;i<a.count;i++)a.setZ(i,a.getZ(i)+.181*Math.min(0,a.getX(i)+x+10.504))
    n.geometry.computeVertexNormals()
  })
  const top = group(root, -12.32, 54.05, .01)
  top.rotation.x = -Math.PI / 2
  top.userData.action = 'adapter'
  // The power key lies between two raised shoulders. The long corners
  // are opposite each other, like the diagonally rounded housing.
  const opening = outline(0, 0, 6.574, 5.296, .417)
  cutOpening(shell, top, opening, .791, m.joint)
  slab(top, m.hole, 0, 0, 6.59, 5.314, .41, -.849, -.285, .065)
  const rubber = finish(0x35383f, .622, .042)
  slab(top, rubber, 0, 0, 5.994, 4.751, [1.84,.354,1.954,.393], -.367, .363, .185)
  torus(top, m.graphite, 0, 0, .354, 1.174, .128)
  slab(top, m.graphite, 0, -.031, .279, 1.278, .139, .321, .472, .069)
  // The wrist-strap slot is on the tight corner at the power-key end.
  const strap = group(root, -24.64, 52.623, .01)
  strap.rotation.set(-Math.PI/2, -Math.PI/4, 0)
  cutOpening(shell, strap, outline(0,0,2.33,5.289,.353),1.89,m.joint)
  slab(strap,m.hole,0,0,2.37,5.31,.351,-1.96,-1.83,.032)
  const side = group(root, -26.059, 31.74, -1.52)
  side.rotation.y = -Math.PI / 2
  side.name = '7610 loudspeaker'
  const wall = finish(0x222630,.648,.048,{side:T.DoubleSide})
  for (const y of [-5.78,0,5.78]) {
    cutOpening(shell,side,outline(0,y,1.677,4.412,.187),1.136,wall)
    slab(side,m.hole,0,y,1.885,4.597,.174,-1.288,-1.038,.061)
  }
}

function createPhone(map) {
  const h = chassis()
  const { root, m } = h
  const corner = [20.26, 5.36, 20.52, 5.64]
  m.black=new T.MeshPhysicalMaterial({color:0x141319,roughness:.186,metalness:.215,clearcoat:.832,clearcoatRoughness:.098})
  polish(m.black,.174,.043,.802)
  polish(m.glossy,.096,.035,.651)
  // Treat the silver keys as clear acrylic over a metal-coloured base.
  // The steel and nickel rim materials stay independent of this coating.
  m.silver=new T.MeshPhysicalMaterial({
    color:m.silver.color,clearcoat:1,clearcoatRoughness:.082,
  })
  keyFinish(m.silver,.716,1.917)
  // The side inlays sit under smoked lacquer. Keep the hue tied to the
  // selectable finish while leaving the exposed red keycaps brighter.
  const band=lacquer(m.stripe,.52,.785)
  band.metalness=.236
  // The upper turn of the ribbon has a darker return and a small
  // moving glint over the colour layer. Keep the call key independent.
  const lacquerShader=band.onBeforeCompile
  band.onBeforeCompile=shader=>{
    lacquerShader(shader)
    shader.vertexShader='varying float turnHeight;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nturnHeight=position.y;')
    shader.fragmentShader='varying float turnHeight;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float turn=smoothstep(24.,44.,turnHeight);
        float glint=1.-smoothstep(.006,.075,abs(ray.y+.132*ray.x+.089));
        outgoingLight*=1.-turn*.516;
        outgoingLight+=turn*glint*(diffuseColor.rgb*.316+vec3(.072));
        #include <opaque_fragment>`)
  }
  rollHighlights(band,.711,.958)
  const nickel=keyFinish(finish(0xa29586,.194,.878,{envMapIntensity:1.78}),.862,.957)
  m.silver.roughness=.176
  m.silver.metalness=.601
  m.silver.envMapIntensity=1.5
  const shellFinish = polish(m.black.clone(), .174, .043, .802)
  const shellShader = shellFinish.onBeforeCompile
  shellFinish.onBeforeCompile = shader => {
    // Restrict the polished-cover reflection to the two outer cases.
    // A hard strip across the matte centre otherwise reads as a crease.
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 frameLight=outgoingLight;
      #include <opaque_fragment>
    `)
    shellShader(shader)
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float belt = 1.-smoothstep(4.975,5.043,abs(localFinish.z));
      // The narrow reveal blends into the lower moulded end instead
      // of tracing another hard line over the sockets.
      float heel=1.-smoothstep(-53.,-49.,localFinish.y);
      belt=mix(belt,1.-smoothstep(3.27,5.568,abs(localFinish.z)),heel);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.028,.032,.041)*(1.-.226*heel),belt);
    `).replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.643,belt);
      roughnessFactor=mix(roughnessFactor,.418,heel*(1.-belt));
    `).replace('#include <lights_physical_fragment>', `
      #include <lights_physical_fragment>
      material.clearcoat*=(1.-.97*belt)*(1.-.742*heel);
    `).replace('#include <opaque_fragment>', `
      outgoingLight=mix(outgoingLight,frameLight,belt);
      #include <opaque_fragment>
    `)
  }
  shellFinish.customProgramCacheKey = () => '7610-housing'
  rollHighlights(shellFinish,.763,.994)
  const shell = form(
    root,
    shellFinish,
    0,
    0,
    52.96,
    108.94,
    corner,
    [
      [-8.5, 6.04],
      [-8.488, 5.41],
      [-8.18, 3.96],
      [-7.6, 2.64],
      [-6.35, 1.27],
      [-5.27,.619],[-5.127,.572],[-5.017,.734],[-4.948,.379],[-4.81,.049],
      [-4.692,0],[-3.114,0],[-2.953,.073],[-2.826,.343],[-2.706,.421],
      [-2.561,.421],[0,.421],[2.561,.421],[2.706,.421],[2.826,.343],[2.953,.073],[3.114,0],[4.692,0],
      [4.81,.049],[4.948,.379],[5.017,.734],[5.127,.572],[5.27,.619],
      [5.77, 0.728],
      [6.78, 1.397],
      [7.52, 2.46],
      [7.899, 3.5],
      [7.947, 4.216],
    ],
    { steps: 24, sideSteps: 32, exponent: 2.055 },
  )
  const head = group(root)
  head.userData.action = 'slide'
  const underlay=slab(head, m.black, 0, 0, 44.57, 100.44, [15.84, 1.56, 16.1, 1.56], 7.54, 8.097, 0.236)
  // Pocket all three mouldings. This lets the LCD sit below the
  // fascia while retaining the gap between the pixels and the lens.
  const pocket=group(head,0,11.48,8.23)
  const opening=outline(0,0,34.84,41.08,.34)
  for(const moulding of [shell,underlay])cutOpening(moulding,pocket,opening,1.63)
  const bezel=new T.Path()
  bezel.moveTo(X(84),Y(29))
  // Match the bowed upper edge of the red strip. A single large arc
  // used to emerge above the carrier as a black wedge near the crown.
  bezel.quadraticCurveTo(X(129),Y(24.9),X(177),Y(26))
  bezel.quadraticCurveTo(X(236),Y(27),X(236),Y(85))
  bezel.lineTo(X(234),Y(270.4))
  bezel.lineTo(X(84),Y(271))
  bezel.closePath()
  plate(head,m.glossy,bezel,[outline(0,11.48,34.84,41.08,.34)],8.009,8.184,.067)
  const trim=segment(
    head,
    nickel,
    [
      [80.5, 30.1],
      [85, 29.5,91.32,28.5],
      [76.3, 167, 89, 271],
      [71.65, 271],
      [73.5, 112, 80.5, 30.1],
    ],
    7.916,
    8.686,
    0.132,
  )
  // Follow the shallow transverse roll of the metal ribbon. The midline
  // moves inward below the earpiece and back out above the call key.
  const {position,normal}=trim.geometry.attributes
  for(let i=0;i<position.count;i++){
    const v=(216-position.getY(i)/.257-26)/245
    const mid=X(84.5-21.5*v+17*v*v)
    normal.setX(i,normal.getX(i)+normal.getZ(i)*(position.getX(i)-mid)*.145)
    normal.setY(i,normal.getY(i)-normal.getZ(i)*(.008+.081*v*v*v))
  }
  trim.geometry.normalizeNormals()
  const ribbon=segment(
    head,
    band,
    [
      [92, 28.5],
      [129, 26.23, 177, 26.62],
      [237.2, 26.95, 237.45, 87],
      // The strip rolls into the outer shoulder of the end-call key.
      [237.6,178,238.81,268.72],
      [238.84,270,237.57,270],
      [224, 270],
      [234.7, 113, 227.2, 81],
      [223.2, 27.3, 164, 30.5],
      [127, 31, 91, 39],
    ],
    7.955,
    8.685,
    0.162,
  )
  // Round the red inlay across its width, following the turn above
  // the screen. The inner edge catches light as the phone is rotated.
  const {position:p,normal:n}=ribbon.geometry.attributes
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)/.257+156,y=216-p.getY(i)/.257
    const u=Math.max(0,x-168),v=Math.max(0,89-y)
    const radius=Math.hypot(u,v)||1
    const mid=64-8*Math.pow(Math.max(0,168-x)/80,2)
    const offset=(radius-mid)*.016*n.getZ(i)
    n.setX(i,n.getX(i)+offset*u/radius)
    n.setY(i,n.getY(i)+offset*v/radius)
  }
  ribbon.geometry.normalizeNormals()
  // Rounded edges catch the studio lights independently of the flat inlay.
  function bead(mat,z,r,...points) {
    const path = new T.CurvePath()
    let previous = new T.Vector3(...points[0],z)
    for(const [x,y,u,v] of points.slice(1)){
      const end = new T.Vector3(u,v,z)
      path.add(new T.QuadraticBezierCurve3(previous,new T.Vector3(x,y,z),end))
      previous=end
    }
    head.add(new T.Mesh(new T.TubeGeometry(path,84,r,10),mat))
  }
  const chrome=polish(finish(0xb9b7b3,.16,.62),.69,0,.85)
  const lip=polish(finish(0xffffff,.16,.13),.89,.036,2.82)
  lip.color=m.stripe.color
  rollHighlights(lip,.642,.952)
  bead(lip,8.683,.113,[X(91),Y(39)],[X(127),Y(31),X(164),Y(30.5)],
    [X(223.2),Y(27.3),X(227.2),Y(81)],[X(234.7),Y(113),X(224),Y(270)])
  bead(chrome,8.68,.072,[X(91.32),Y(28.5)],[X(76.3),Y(167),X(89),Y(271)])
  bead(chrome,8.68,.067,[X(92),Y(28.5)],[X(129),Y(26.23),X(177),Y(26.62)],
    [X(237.2),Y(26.95),X(237.45),Y(87)],[X(237.6),Y(178),X(238.79),Y(268.92)])
  // Keep the underside mask below the independent cover at z = 8.298.
  // The printed ink must not reflect the studio a second time through
  // the clear acrylic. The recessed wall retains a diffuse response.
  const ink=new T.MeshBasicMaterial({color:0x0b0c10,toneMapped:false})
  const well=finish(0x1b1d21,.55,.025,{envMapIntensity:.241})
  display(head,{...m,graphite:well},map,0,11.48,8.819,34.29,40.528,
    {border:.67,frame:ink,radius:.59,bits:6,cover:false,depth:.541})
  // Black backing closes the window at grazing angles. The upper moulded
  // ridge narrows to a point on each end, just beneath the printed mark.
  plate(head,m.glossy,outline(0,9.12,36.23,46.55,.45),
    [outline(0,11.48,35.58,41.92,.59)],8.12,8.278,.046)
  // The two inlays curve in towards the soft keys. Trim the clear
  // moulding against the inside shoulder of each, preserving the LCD.
  // Keep the top shoulder in place, but let the bottom clear the
  // rising nickel return of the right-hand soft key.
  const window=lens(head,0,9.188,8.788,36.34,46.594,.486,.49,{sideSteps:54})
  head.updateWorldMatrix(true,true)
  const cast=new T.Raycaster()
  const edgeCache=new Map()
  const points=window.geometry.attributes.position
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),side=Math.sign(x)
    if(Math.abs(x)<16.5)continue
    // Carry the last shoulder measurement around the lower radius.
    // Past the inlay end a ray would otherwise miss it and the outer
    // vertices would fold back over the rear face of the window.
    const y=Math.max(-13.82,points.getY(i)+window.position.y)
    const key=side+'/'+y
    if(!edgeCache.has(key)){
      cast.set(new T.Vector3(0,y,8.416),new T.Vector3(side,0,0))
      const wall=cast.intersectObject(side<0?trim:ribbon,false)[0]
      edgeCache.set(key,wall?Math.max(0,18.17+.052-wall.distance):0)
    }
    points.setX(i,x-side*edgeCache.get(key))
  }
  window.geometry.computeVertexNormals()
  // The steep lip next to the metal strip becomes narrower than a
  // pixel obliquely. Average out its glint where the normal changes
  // rapidly, leaving the clear viewing area and the LCD untouched.
  window.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',`
      float lipCoverage=max(.09,1./(1.+3.2*length(fwidth(n))));
      gl_FragColor.a*=mix(1.,lipCoverage,bevel);
      #include <colorspace_fragment>`)
  }
  const arch=new T.Path()
  // Both chrome returns follow the same actual contour as the insert.
  const dx=17.18, end=33.792, upper=36.532, lower=33.613
  arch.moveTo(-dx,end)
  arch.quadraticCurveTo(0,upper,dx,end)
  arch.quadraticCurveTo(0,lower,-dx,end)
  plate(head,m.glossy,arch,[],8.11,8.732,.113)
  bead(chrome,8.715,.061,[-dx,end],[0,upper,dx,end])
  bead(chrome,8.715,.05,[-dx,end],[0,lower,dx,end])
  print(head, nokiaMark('#cbc9c0'), -11.68, 36.958, 8.219, 9.63, 1.675)
  const ear={curve:x=>-.017*x*x}
  // The narrow arched opening rolls down into the dark acoustic seat.
  const slot={width:7.69,height:.41,radius:.19,y:-.03}
  slab(head,m.hole,0,41.35,8.06,.777,.373,8.138,8.248,.032,ear).name='7610 receiver bed'
  form(head,m.glossy,0,41.38,8.54,1.09,.53,[
    [8.138,.122],[8.35,.007],[8.46,.037],[8.521,.124],[8.531,.212],
    [8.519,.253],[8.478,.001,slot],[8.241,0,slot]
  ],{...ear,hole:true,steps:16}).name='7610 receiver rim'
  bead(chrome,8.54,.085,[-3.92,41.37],[0,41.89,3.92,41.37])
  fan(h)
  rear(h)
  connectors(h, shell)
  return h
}

export const handset = {
  id: '7610',
  brand: 'Nokia',
  model: '7610',
  series: 'Fashion',
  pixels: [176, 208],
  sample(c,{photoKey}={}){if(!photoKey||photoKey==='7610_0')standby(c,true)},
  accent: '#b41b39',
  standby,
  createPhone,
  controlIcon: 'turn',
  detailIcons: ['camera', 'turn'],
  hint: '沿弧形键盘试拨号码，点击屏幕翻到背面，查看羽纹和相机。',
  finishes: [
    { name: '黑红', color: '#ad0720' },
    { name: '孔雀蓝', color: '#147f9a' },
    { name: '珍珠白', color: '#e4e3d8' },
  ],
  home: { pitch: -0.148, yaw: 0.378, roll: -0.182, zoom: 1.174 },
  states: [
    { value: 1, label: '回到正面', yaw: 0.378, roll: -0.182 },
    { value: 0, label: '翻看背面', yaw: Math.PI + 0.205, roll: 0.114, keypad: false },
  ],
  views: {
    lcd: { y: 11.48, z: 7.649, width: 54, height: 62 },
    keypad: { y: -34.33, z: 8.713, width: 57, height: 52 },
    navigation: { y: -21.51, z: 8.85, width: 55, height: 42 },
    top: { pitch: -1.48, y: -53.4, z: -0.212, x: 2.21, width: 51, height: 29, label: 'Pop-Port' },
    jack: { yaw: Math.PI, x: -4.83, y: 20.86, z: -9.28, width: 47, height: 40, label: '百万像素' },
    adapter: { pitch: 1.384, roll: Math.PI, x: -8.41, y: 53, z: -.1, width: 51, height: 36, label: '电源键' },
  },
}
