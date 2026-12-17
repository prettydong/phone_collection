import * as T from 'three'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { group, mesh, form, slab, finish, disc, torus, canvasMap } from '../parts.js'
import { lens } from '../handset.js'
import { drawV70, inversePanel } from './v70-lcd.js'
import { acousticCloth } from './acoustic-cloth.js'
import { cutOpening, circle, outline, plate } from '../openings.js'
import { bore } from '../ports.js'
import { PI, metals, collar, mark, action, legend, bowSlot, socket, border, ink, digits, polished } from './moto-kit.js'

const finishes=[
  {name:'钛银',color:'#acc2ce',shell:'#aecbdc',trim:'#24324d'},
  {name:'曜石黑',color:'#272b32',trim:'#131921'},
  {name:'雾蓝',color:'#748ca8',trim:'#132946'},
]

// A concave fillet runs from the straight sides to the rim. The blade
// faces +Y when open, while the fixed keypad housing faces -Y.
function shoulder(shell,direction) {
  const geo=shell.geometry, p=geo.attributes.position
  const radius=direction>0?24.5:23
  for(let i=0;i<p.count;i++) {
    const y=direction*(p.getY(i)+shell.position.y)
    if(y>=15.8||y<=0)continue
    // Ease the lip back inside the pivot beyond the tangent point.
    const d=15.8-Math.max(6.4,y)
    const flare=(radius-Math.sqrt(radius*radius-d*d))*T.MathUtils.smoothstep(y,0,6.4)
    const x=p.getX(i)
    p.setX(i,x+flare*T.MathUtils.clamp(x/12,-1,1))
  }
  geo.computeVertexNormals()
}

// The dial and the rocker share the same reflected cards. The underside
// of the rocker is dark enough for the two crests to read at small scales.
function plated(color,brightness) {
  const metal=finish(color,.108,.946)
  metal.onBeforeCompile=shader=>{
    shader.uniforms.platingLevel={value:brightness}
    shader.fragmentShader='uniform float platingLevel;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float plane=ray.x-.24*ray.y;
      float horizon=ray.y+.17*ray.x;
      float wall=smoothstep(-.32,.39,plane);
      float key=1.-smoothstep(.027,.189,abs(plane-.47));
      float strip=1.-smoothstep(.014,.116,abs(ray.x+.68-.14*ray.y));
      float panel=1.-smoothstep(.012,.177,abs(plane-.235));
      float upper=smoothstep(.07,.66,horizon);
      float flag=1.-smoothstep(.028,.248+fwidth(horizon),abs(horizon+.175));
      float glint=1.-smoothstep(.012,.151+fwidth(plane),abs(plane+.228));
      float roll = smoothstep(-.051,.036,plane+.103*ray.y);
      float cards=.029+.169*wall+.294*roll+.219*upper+.67*key+.692*strip+.081*panel+.154*glint;
      vec3 tinted=mix(vec3(.80,.88,1.),vec3(.93,.97,1.),upper);
      outgoingLight=(.217*outgoingLight+cards*platingLevel*tinted)*(.99-.508*flag);
      #include <opaque_fragment>
    `)
  }
  return metal
}

// A single hourglass profile, tangent to both end radii. Each cross-section
// is elliptical with a low saddle in the middle of the two domes.
function rockerProfile(radius,neck) {
  const half=2.72, join=half-.95
  const edge=Math.sqrt(radius*radius-.95*.95)
  const rings=96,profile=[]
  for(let i=0;i<=rings;i++){
    const y=(half+radius)*Math.sin(PI*(i/rings-.5))
    const a=Math.abs(y), d=a-half, t=Math.min(1,a/join)
    const width=a<join
      ? neck+(edge-neck)*t*t*(3.-2.*t)+.95*join/edge*t*t*(t-1)
      : Math.sqrt(Math.max(0,radius*radius-d*d))
    profile.push(new T.Vector2(width,y))
  }
  return profile
}

function rockerCap(rocker,material,radius,neck,lift,base) {
  const profile=rockerProfile(radius,neck)
  const rings=profile.length-1,segments=64
  const heights=profile.map(({x,y})=>{
    const crown=.37+.63*T.MathUtils.smoothstep(Math.abs(y),.53,2.72)
    return lift*crown*(Math.abs(y)>2.72?x/radius:1)
  })
  const g=new T.LatheGeometry(profile,segments)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const ring=i%(rings+1)
    p.setZ(i,Math.cos(2*PI*Math.floor(i/(rings+1))/segments)*heights[ring])
  }
  g.computeVertexNormals()
  // Merge the duplicated meridian normals so the front reflection runs
  // uninterrupted over both lobes.
  const n=g.attributes.normal, seam=segments*(rings+1)
  for(let i=0;i<=rings;i++){
    const v=new T.Vector3().fromBufferAttribute(n,i)
    v.add(new T.Vector3().fromBufferAttribute(n,i+seam)).normalize()
    if(i===0||i===rings)v.set(0,i===0?-1:1,0)
    for(const j of [i,i+seam])n.setXYZ(j,v.x,v.y,v.z)
  }
  return mesh(rocker,g,material,0,0,base)
}

function dialRim(dial,material,profile) {
  const g=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),192)
  g.rotateX(PI/2)
  mesh(dial,g,material,0,0,0)
}

// Sample the uncut acoustic dome at each slot. Both the shallow roll
// and the recessed land then follow the local shell instead of a plane.
function soundSlot(cover,mount,m,x,y,width,height,centre=false) {
  const frame=group(mount,x,y)
  cover.updateWorldMatrix(true,false)
  frame.updateWorldMatrix(true,false)
  const ray=new T.Raycaster()
  ray.ray.direction.set(0,0,-1).transformDirection(frame.matrixWorld)
  const surface=Array.from({length:17},(_,j)=>Array.from({length:5},(_,i)=>{
    ray.ray.origin.set((i/4-.5)*width,(j/16-.5)*height,1).applyMatrix4(frame.matrixWorld)
    return 1-ray.intersectObject(cover,false)[0].distance
  }))
  cutOpening(cover,frame,outline(0,0,width,height,width*.496),centre?2.63:3)
  for(const wall of frame.children)wall.material=m.gasket
  const profiles=[
    [-.122,width+.018,height+.018,.72],[-.017,width+.024,height+.024,.93],
    [.008,width-.014,height-.014,1],[-.014,width-.115,height-.115,.94],
    [-.072,width-.205,height-.205,.75],
    ...centre ? [[-.183,1.791,5.521,.65],[-.245,1.517,5.222,.56],
      [-.268,1.22,3.51,.51],[-.279,.946,1.785,.48],[-.305,.781,1.56,.29],
      [-.382,.701,1.471,.086],[-.484,.69,1.45,.035]] : [[-.14,1.467,5.73,.24]]
  ]
  const metal=finish(0xffffff,.474,.223,{vertexColors:true,envMapIntensity:.61})
  metal.color=m.paint.color
  const edge=form(frame,metal,0,0,width,height,width*.496,
    profiles.map(([z,w,h])=>[z,0,{width:w,height:h,radius:w*.496}]),{hole:true,steps:14,exponent:2})
  const p=edge.geometry.attributes.position
  const colour=new T.BufferAttribute(new Float32Array(3*p.count),3)
  for(let k=0;k<p.count;k++){
    const u=T.MathUtils.clamp(4*(p.getX(k)/width+.5),0,4)
    const v=T.MathUtils.clamp(16*(p.getY(k)/height+.5),0,16)
    const i=Math.min(3,Math.floor(u)),j=Math.min(15,Math.floor(v))
    const row=a=>T.MathUtils.lerp(surface[a][i],surface[a][i+1],u-i)
    p.setZ(k,p.getZ(k)+T.MathUtils.lerp(row(j),row(j+1),v-j))
    const shade=profiles[Math.floor(k*profiles.length/p.count)][3]
    colour.setXYZ(k,shade,shade,shade)
  }
  edge.geometry.setAttribute('color',colour)
  edge.geometry.computeVertexNormals()
  edge.name='V70 acoustic roll'
}

function upper(kit,body,m) {
  // The blade rotates between the smoked keypad tray and the dial.
  const blade=action(group(body),'slide')
  const opts={steps:18, exponent:2.08,sideSteps:48}
  const backing=form(blade,m.trim,0,32.83,31.6,56.28,[15.3,1.8],[
    [2.213,1.88],[2.26,1.066],[2.46,.46],[2.89,.16],[3.54,.084],[3.79,.07],
  ],opts)
  shoulder(backing,1)
  // The thin rotating leaf grows into a rounded speaker enclosure. Move
  // the upper section centres as the lower end of each loop recedes.
  const crown=Array.from({length:25},(_,i)=>{
    const t=i/24
    return [7.37-1.04*Math.cos(PI*t),3.46+12.27*t,{height:31.92,y:12.33,radius:15.92}]
  })
  const cover=form(blade,m.paint,0,32.85,31.92,56.58,[15.48,1.8],[
    [3.68,.42],[3.72,.14],[3.88,0],[4.36,.06],[4.97,.25],
    [5.51,.68],[5.94,1.23],[6.21,1.92],[6.31,2.58],
    [6.33,3.1,{height:48,y:4.29,radius:[15.76,7.3]}],
    ...crown,
  ],opts)
  shoulder(cover,1)
  cover.name='V70 rotating front blade'
  const mount=group(blade,0,48.15,8.43)
  for(const s of [-1,1]) {
    soundSlot(cover,mount,m,8.76*s,0,1.711,5.974)
    slab(mount,m.deep,8.76*s,0,1.79,6.08,.886,-3.06,-2.36,.05)
    for(let j=-6;j<=6;j++)slab(mount,m.gasket,8.76*s,j*.39,1.376,.09,.04,-2.37,-2.24,.013,{steps:2})
  }
  soundSlot(cover,mount,m,0,1.98,2.113,5.873,true)
  slab(mount,m.deep,0,1.98,1.487,2.357,.658,-2.123,-1.744,.091)
  cutOpening(cover,mount,circle(-3.2,5.7,.251),2.54)
  disc(mount,m.deep,-3.2,5.7,-2.23,.27,.12)
  const rocker=group(blade,0,25.22,6.32)
  rockerCap(rocker,m.chrome,2.153,1.718,.135,-.005)
  rockerCap(rocker,m.gasket,2.011,1.576,.182,.043)
  const button=finish(0x7992a9,.151,.835,{envMapIntensity:1.6})
  button.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float strip=1.-smoothstep(.036,.32,abs(ray.y-.234*ray.x-.51));
      outgoingLight=outgoingLight/(1.+outgoingLight)+vec3(.82,.92,1.)*(.013+.448*strip);
      #include <opaque_fragment>`)
  }
  rockerCap(rocker,button,1.846,1.39,.877,.089)
  // The mating faces are concentric with the pivot. Cut a recess in
  // the moving leaf for the projecting dial barrel and the lock ring.
  const hub=group(blade,0,0,8.77)
  const recess=new T.Path(circle(0,0,18.24).getPoints(32))
  // Terminate each wall at its own inner face. Continuing the cuts
  // below the backing would sweep through the fixed keypad surround.
  cutOpening(backing,hub,recess,6.56)
  cutOpening(cover,hub,recess,5.092)
  collar(blade,m.trim,0,0,5.204,18.371,16.163,1.058,.118).name='Moving sleeve'
  const underside=group(blade,0,37.32,2.286)
  underside.rotation.y=PI
  const liner=slab(underside,m.trim,0,0,27.66,37.34,[10.75,4.37],-.51,.076,.241)
  // The two slots are visible on the underside of the open blade.
  // Only the fixed rear shell exposes two silver screw heads.
  for(const s of [-1,1]) {
    const slot=group(underside,s*8,8.49,.136)
    const opening=outline(0,0,1.26,4.91,.628)
    cutOpening(liner,slot,opening,.498,m.gun)
    cutOpening(backing,slot,opening,.501,null)
    slab(slot,m.gun,0,0,1.38,5.026,.685,-.574,-.422,.064)
  }
  for(const y of [-14.81,-9.69])
    disc(underside,m.gasket,0,y,.067,1.021,.093)
  return blade
}

function rearHardware(rear,dome,m){
  const head=finish(0xb9b5ad,.262,.668)
  const ports=[]
  for(const s of [-1,1]){
    // The countersink passes through the painted rear plate into its
    // support. Its rolled edge ends just inside the annular housing.
    const boss=group(rear,14.871*s,4.087,8.897)
    ports.push(circle(boss.position.x,boss.position.y,1.816))
    cutOpening(dome,boss,circle(0,0,1.792),1.09,null)
    const profile=[[1.183,-.948],[1.833,-.948],[1.833,-.031],[1.782,.011],
      [1.719,.013],[1.647,-.013],[1.475,-.198],[1.261,-.451],[1.183,-.532],[1.183,-.948]]
    const bowl=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),60)
    mesh(boss,bowl.rotateX(PI/2),m.paint,0,0,0)
    disc(boss,m.gasket,0,0,-.771,1.316,.569)
    const socket=new T.Path()
    for(let i=0;i<60;i++){
      const a=i*PI/30,r=.517+.091*Math.cos(6*a)
      if(!i)socket.moveTo(r,0)
      else socket.lineTo(r*Math.cos(a),r*Math.sin(a))
    }
    socket.closePath()
    plate(boss,head,circle(0,0,1.05),[socket],-.552,-.252,.079).name='V70 recessed head'
  }
  // Pale flush plug on the antenna side. The two vents opposite it
  // are curved slots, with a separate oblique opening near the rim.
  const offwhite=finish(0xc2bdb0,.486,.064)
  ports.push(circle(-8.965,9.921,2.041))
  disc(rear,m.gun,-8.965,9.921,8.729,2.11,.124)
  disc(rear,offwhite,-8.965,9.921,8.792,1.947,.116)
  const angle=-.237
  const notch=new T.Path()
  for(const [i,p] of outline(0,0,3.273,1.017,.21).getPoints(6).entries()){
    p.rotateAround(new T.Vector2(),angle)
    if(!i)notch.moveTo(4.368+p.x,15.686+p.y)
    else notch.lineTo(4.368+p.x,15.686+p.y)
  }
  ports.push(notch)
  slab(rear,m.deep,4.368,15.686,3.457,1.16,.241,8.64,8.719,.039).rotation.z=angle
  slab(rear,m.deep,6.842,10.858,3.26,2.497,.358,8.64,8.719,.039)
  for(const s of [-1,1]){
    const arc=new T.Path()
    arc.absarc(6.842,10.858,1.438,s<0?2.38:-.761,s<0?3.903:.761)
    arc.absarc(6.842,10.858,.983,s<0?3.903:.761,s<0?2.38:-.761,true)
    arc.closePath()
    ports.push(arc)
  }
  // Curved slots are concave, so use the plate's triangulated holes.
  plate(rear,m.paint,circle(0,0,17.49),ports,7.887,8.897,.038)
}

function screen(body,m,map,navLights) {
  const dial=action(group(body),'slide')
  const mask=new T.MeshBasicMaterial({color:0x101119})
  disc(dial,m.gun,0,0,1.33,17.33,3.2)
  const dialFace=disc(dial,mask,0,0,4.91,15.85,4.43)
  const faceZ=dialFace.position.z+dialFace.geometry.parameters.height/2
  collar(dial,m.trim,0,0,2.08,18.02,15.95,1.33,.211)
  collar(dial,m.gun,0,0,2.71,18.074,15.84,2.362,.149).name='Lower stop'
  // The moving sleeve is captured between the stationary bearing
  // and the shoulder of the screen. Preserve the axial clearance.
  collar(dial,m.gun,0,0,6.424,19,14.11,1.766,.31).name='Upper stop'
  // The shoulder rolls gradually down into a separate darker inner bevel.
  dialRim(dial,plated(0xe1ebf3,.874),[
    [18.43,7.08],[18.762,7.32],[18.827,7.67],[18.81,8.006],
    [18.74,8.236],[18.608,8.411],[18.37,8.581],[18.02,8.653],
    [17.55,8.689],[16.94,8.704],[16.21,8.686],[15.56,8.647],
    [15.094,8.596],[14.77,8.54],[14.48,8.425],[14.416,7.082],
    [18.43,7.08],
  ])
  dialRim(dial,plated(0x91a7bf,.614),[
    [14.83,6.97],[14.76,8.29],[14.54,8.452],[14.19,8.397],
    [13.65,8.248],[13.46,8.164],[13.39,7.08],[14.83,6.97],
  ])
  // The driven panel stays rectangular. Beyond it a dark moulded
  // surround widens halfway down either side. Only its rolled edge
  // picks up a thin reflection when viewed through the round window.
  const panelSeat=new T.Path()
  panelSeat.moveTo(-9.968,-7.624)
  panelSeat.lineTo(9.968,-7.624)
  panelSeat.quadraticCurveTo(10.503,-7.624,10.598,-7.048)
  panelSeat.lineTo(11.65,-1.422)
  panelSeat.quadraticCurveTo(11.787,-.55,11.65,.322)
  panelSeat.lineTo(10.598,5.948)
  panelSeat.quadraticCurveTo(10.503,6.524,9.968,6.524)
  panelSeat.lineTo(-9.968,6.524)
  panelSeat.quadraticCurveTo(-10.503,6.524,-10.598,5.948)
  panelSeat.lineTo(-11.65,.322)
  panelSeat.quadraticCurveTo(-11.787,-.55,-11.65,-1.422)
  panelSeat.lineTo(-10.598,-7.048)
  panelSeat.quadraticCurveTo(-10.503,-7.624,-9.968,-7.624)
  const returnLip=finish(0x101016,.212,.27)
  returnLip.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float glint=smoothstep(.094,.59,abs(normal.x));
      outgoingLight=mix(diffuseColor.rgb,.604*outgoingLight,glint);
      #include <opaque_fragment>`)
  }
  plate(dial,returnLip,panelSeat,[],7.095,7.25,.071).name='V70 LCD seat'
  inversePanel(dial,map,0,-.55,7.32,20.79,13.86)
  // Seat the emblem's 0.1 mm disc on the dial and pad-print the name
  // just above the same surface, leaving the clear cover independent.
  mark(dial,m,-6.78,8.82,faceZ+.05,1.196)
  legend(dial,'MOTOROLA',1.6,8.82,faceZ+.012,12.56,1.97,'#d7e3ef',0,'italic 900')
  // Keep the edge just inside the narrowest portion of the circular
  // retaining lip. The active 96 by 64 rectangle stays in place.
  lens(dial,0,0,8.328,26.698,26.698,13.349,.431,{reflection:1.34})
  const keys=plated(0xd0d7e2,.537)
  const menu=plated(0x96a6bb,.38)
  const markers=m.glow.clone()
  markers.color.set(0x167491)
  markers.roughness=.206
  navLights.push(markers)
  for(const i of [-1,0,1]) {
    const q=action(group(dial),['prev','play','clear'][i+1])
    q.rotation.z=i*.488
    const arch=(x)=>.0296*x*x
    slab(q,m.gasket,0,-16.61,7.49,3.026,.63,8.33,8.926,.162,{curve:arch})
    // The chrome returns gradually from the edge onto the shallow crown.
    form(q,keys,0,-16.61,7.18,2.74,.55,[
      [8.65,.185],[8.74,.048],[8.923,0],[9.02,.073],[9.079,.223],
      [9.102,.549],[9.119,1.166]
    ],{curve:arch})
    if(i)form(q,markers,.681*i,-16.61+arch(.681),1.248,1.248,.624,[
      [9.075,.023],[9.115,0],[9.139,.032],[9.155,.115],[9.166,.323]
    ],{exponent:2})
    else for(const [y,w] of [[.39,2.103],[-.384,1.18]])
      slab(q,menu,0,-16.61+y,w,.457,.122,9.04,9.256,.092)
  }
}

function keypad(kit,body,m) {
  // The smoked frame comes up around the edge of the exposed key mat.
  // Keep its seating flange against the case and cut the top back to
  // the fixed dial. The raised edge stays below the moving screw heads.
  const frame=form(body,m.trim,0,-35.46,30.89,45.79,[5.617,10.38],[
    [-.716,.492],[-.529,.164],[-.111,.016],[.43,0],
    [1.395,.055],[1.719,.147],[1.856,.289],[1.891,.457],
    [1.866,.646],[1.726,.804],[1.354,.935],[.797,1.021],
    [.491,1.071],[.164,1.218],[-.562,1.326]
  ],{steps:16,sideSteps:12,exponent:2,hole:true})
  frame.name='V70 keypad return'
  const cut=group(body,0,0,2.16)
  cutOpening(frame,cut,new T.Path(circle(0,0,17.439).getPoints(32)),2.886)
  for(const wall of cut.children)wall.material=m.trim

  const b=group(body)
  b.name='V70 keypad'
  slab(b,m.gasket,0,-35.5,29.0,44.9,[4.1,9.31],.013,.513,.227)
  const backlight=canvasMap(384,576,(c,w,h)=>{
    c.fillStyle='#001436'
    c.fillRect(0,0,w,h)
    c.translate(w/2,h/2)
    c.scale(w/28.58,h/43.87)
    for(let i=0;i<15;i++){
      const x=(i%3-1)*9.09
      const y=i<3?-11.2:6.64*Math.floor(i/3)-10.37-(x?.61:0)
      c.save()
      c.translate(x,y-.57)
      c.scale(1.26,.9)
      const g=c.createRadialGradient(0,0,.36,0,0,5.18)
      g.addColorStop(0,'#00cfff')
      g.addColorStop(.43,'#007cea')
      g.addColorStop(1,'#00143600')
      c.fillStyle=g
      c.fillRect(-5.2,-5.2,10.4,10.4)
      c.restore()
    }
  })
  const deck=finish(0x15253b,.27,.38,{emissive:0xbbd2ed,emissiveMap:backlight})
  kit.navLights.push(deck)
  // The round opening lies between the two lower rows, to the left of 0.
  // Include it in the plate extrusion so the surrounding light guide
  // cannot cover the bore when the key lighting is switched on.
  const portX=-4.24, portY=-48.13
  const silhouette=rockerProfile(2.12,1.353)
  const side=silhouette.map(({x,y})=>new T.Vector2(.872*x,.794*y-23.44))
  const slot=new T.Path([...side,...side.slice(1,-1).reverse().map(({x,y})=>new T.Vector2(-x,y)),side[0]])
  const wells=[slot,new T.Path(circle(portX,portY,.906).getPoints(48))]
  const metal=finish(0x36383d,.462,.34,{vertexColors:true})
  const bore=collar(b,metal,portX,portY,.494,.817,.644,.354,.052)
  const wall=bore.geometry.attributes.position,shade=[]
  for(let i=0;i<wall.count;i++){
    const light=.056+.944*T.MathUtils.smoothstep(wall.getZ(i),.025,.341)
    shade.push(light,light,light)
  }
  bore.geometry.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  disc(b,acousticCloth(),portX,portY,.514,.706,.053).name='V70 microphone cloth'
  const origin=new T.Vector2()
  // The stamped cap and its rolled perimeter reflect the same lamps.
  // Keep the silver from clipping across the raised pip on the 5 key.
  const rim=polished(m.chrome.clone(),.229,.072,.527,.043)
  const keyFace=polished(m.silver.clone(),.183,.061,.754,.033)
  for(const metal of [rim,keyFace]){
    const reflect=metal.onBeforeCompile
    metal.onBeforeCompile=shader=>{
      reflect(shader)
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float horizon=1.-smoothstep(.025,.391,abs(ray.y+.218*ray.x+.176));
        outgoingLight*=.834-.433*horizon;
        float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
        float excess=max(0.,peak-.492);
        outgoingLight*=1.-(excess-excess/(1.+2.67*excess))/max(peak,.001);
        #include <opaque_fragment>`)
    }
    metal.customProgramCacheKey=()=> 'v70-key-metal'
  }
  function button(x,y,id,label,sub) {
    const holder=group(b,x,y,0)
    holder.rotation.z=x*.0122
    // The slot, diffuser and cap all share the rotation of this key.
    const hole=outline(0,0,6.98,3.227,1.595).getPoints(10)
    wells.push(new T.Path(hole.map(p=>p.rotateAround(origin,holder.rotation.z).add(holder.position))))
    slab(holder,m.gasket,0,0,6.797,3.066,1.49,.411,.792,.102)
    slab(holder,m.glow,0,0,6.445,2.741,1.357,.673,.895,.085)
    const part=action(group(holder),id)
    slab(part,rim,0,0,6.075,2.26,1.12,1.055,1.652,.348)
    form(part,keyFace,0,0,5.43,1.71,.856,[
      [1.468,.141],[1.563,0],[1.655,.038],[1.731,.137],
      [1.772,.307],[1.789,.516],[1.795,.704],
    ],{exponent:2})
    slab(part,rim,0,-.28,4.34,.299,.14,1.743,1.82,.032)
    if(label==='5')
      form(part,rim,0,-.203,.634,.634,.317,[
        [1.756,.051],[1.802,0],[1.867,.016],[1.933,.081],[1.979,.171],[1.99,.285],
      ],{steps:10,exponent:2}).name='V70 tactile dot'
    // The legend stays on the deck between two physical keys. Give
    // the lower stroke clearance above the cap at a low viewing angle.
    if(label)ink(kit,holder,0,2.934,.877,8.18,2.48,c=>{
      if(label==='*'||label==='#'){
        // Small triangles flank the two outer labels.
        const star=label==='*'
        c.save()
        if(star)c.scale(-1,1)
        c.fill(new Path2D('M1.386 .019L.668-.554V.592Z'))
        c.restore()
        if(star){
          c.lineWidth=.18;c.lineCap='round'
          c.stroke(new Path2D('M.031 .037H1.411M.377-.562L1.067 .633M.377 .633L1.067-.562'))
        }else{
          c.font='bold 2.04px Arial';c.fillText('#',-.737,.13)
        }
        return
      }
      if(label==='0'){
        c.font='bold 2.39px Arial';c.fillText('0',-.867,.132)
        c.font='bold 2.062px Arial';c.fillText('+',.845,.098)
        return
      }
      c.font='bold 2.39px Arial'
      c.fillText(label,-2.36,.139)
      c.font='bold 1.07px Arial'
      c.fillText(sub,.931,.111,4.66)
    },'#b4c4d3','#60d0ff')
    const target=mesh(part,new T.PlaneGeometry(8.34,5.98),hit,0,.83,1.94)
    target.name='Contact'
    kit.buttons.set(id,{key:part,depth:.118})
  }
  const hit=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
  for(let i=0;i<12;i++) {
    const x=(i%3-1)*9.09, y=-31.63-6.64*Math.floor(i/3)+(x?.61:0)
    button(x,y,'key:'+digits[i],digits[i],['—','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ'][i])
  }
  button(-9.18,-24.28,'exit')
  button(9.18,-24.28,'play')
  // Illuminate only the printed call and power symbols. Keep the
  // plated capsule tops and the central rocker purely reflective.
  for(const symbol of [
    legend(b,'⏻  ☎',-9.19,-21.58,1.02,6.18,2.62,'#ff7148'),
    legend(b,'☎',9.19,-21.58,1.02,4.1,2.49,'#40e5ac')
  ]){
    const ink=symbol.material
    symbol.material=finish(0xf2f2ef,.631,.014,{map:ink.map,transparent:true,depthWrite:false,
      emissive:0xd9e4eb,emissiveMap:ink.map,emissiveIntensity:0})
    kit.navLights.push(symbol.material)
    ink.dispose()
  }
  const face=plate(b,deck,outline(0,-35.36,28.58,43.87,4.45,9.34),wells,.453,.858,.083)
  const {position,uv}=face.geometry.attributes
  for(let i=0;i<position.count;i++) {
    uv.setXY(i,.5+position.getX(i)/28.58,.5+(position.getY(i)+35.36)/43.87)
  }
  // Both directions are stamped into one waisted metal rocker, with
  // a continuous saddle and a matching cut in the blue light guide.
  const rocker=group(b,0,-23.44)
  rocker.scale.set(.784,.75,1)
  slab(rocker,m.gasket,0,0,4.89,10.68,2.43,.168,.545,.114)
  rockerCap(rocker,m.gun,2.12,1.353,.404,.774)
  const head=rockerCap(rocker,plated(0xced3d7,.814),1.936,1.188,.839,1.077)
  head.name='V70 navigation rocker'
  head.userData.action=uv=>uv.y>.5?'prev':'next'
  for(const s of [-1,1]){
    const q=action(group(rocker,0,s*2.72,1.916),s>0?'prev':'next')
    if(s<0)q.rotation.z=PI
    const arrow=new T.Path()
    arrow.moveTo(-.664,-.561)
    arrow.lineTo(.664,-.561)
    arrow.lineTo(0,.957)
    arrow.closePath()
    cutOpening(head,q,arrow,.212,m.gun)
    plate(q,m.silver,arrow,[],-.276,-.181,.034)
  }
  const badge=group(b,0,-55.25)
  slab(badge,m.gasket,0,0,19.972,3.789,1.889,.715,.957,.104,{bow:1.028})
  slab(badge,m.dark,0,0,19.449,3.322,1.654,.823,.971,.072,{bow:.949})
  legend(badge,'V70',0,0,.993,4.822,1.78,'#dbe6eb')
}

// The two stamped rims reach past the straight run of the bottom edge.
// Match the same rounded cross-section as the housing, without curving
// the contact tongue or changing the rectangular opening in front view.
function rollSocket(frame,profile,m) {
  const insetAt=z=>{
    const i=profile.findIndex(p=>p[0]>=z)
    const [z0,d0]=profile[i-1], [z1,d1]=profile[i]
    return T.MathUtils.lerp(d0,d1,(z-z0)/(z1-z0))
  }
  const setback=(x,y)=>{
    const edge=insetAt(frame.position.z+y)
    const r=10.83-edge
    const d=Math.max(0,Math.abs(x)-(31.23/2-10.83))
    return edge+r*(1-(1-(d/r)**2.18)**(1/2.18))
  }
  // The original straight spans have only corner vertices. Subdivide
  // across the face, not throughout the depth of the connector.
  const refine=new TessellateModifier(1.085,10)
  for(const part of frame.children) {
    if(part.geometry?.type!=='ExtrudeGeometry')continue
    const source=part.geometry
    const geometry=refine.modify(source.scale(1,.25,.125)).scale(1,4,8)
    const {position:p,normal:n}=geometry.attributes
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const t=T.MathUtils.smoothstep(z+part.position.z,-3.89,-1.17)
      const drop=setback(x,y)
      p.setZ(i,z-t*drop)
      n.setXY(i,n.getX(i)+t*n.getZ(i)*(setback(x+.01,y)-drop)*100,
        n.getY(i)+t*n.getZ(i)*(setback(x,y+.01)-drop)*100)
    }
    geometry.normalizeNormals()
    part.geometry=geometry
    part.position.z-=.112
    source.dispose()
    part.name=part.material===m.gun?'V70 socket rim':'V70 socket liner'
    if(part.material===m.chrome)part.material=finish(0x847d76,.424,.494,{envMapIntensity:.49})
  }
}

// Stamped into the cover itself. The raised wings and rounded rim share
// the finish of the shell, unlike the printed mark in the display mask.
function rearEmblem(rear,panel,m){
  const seat=group(rear,0,-14.65,9.061)
  cutOpening(panel,seat,new T.Path(circle(0,0,4.292).getPoints(60)),.225,null)
  const profile=[
    [4.313,-.079],[4.313,-.024],[4.294,-.006],[4.251,.012],
    [4.204,.012],[4.167,-.009],[4.126,-.039],[4.075,-.053],[4.058,-.076],
  ]
  const rim=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),120)
  mesh(seat,rim.rotateX(PI/2),m.paint,0,0,0)
  const land=m.paint.clone()
  land.color=m.paint.color
  land.onBeforeCompile=shader=>{
    m.paint.onBeforeCompile(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight*=.867;\n#include <opaque_fragment>')
  }
  // The barrel underneath the battery door reaches within .089 mm
  // of the outside face. Leave room for its uppermost ridge.
  disc(seat,land,0,0,-.067,4.154,.03).name='V70 stamped recess'
  const bat=new T.Path()
  bat.moveTo(-2.938,-2.423)
  bat.lineTo(-1.451,3.082)
  bat.quadraticCurveTo(-1.375,3.34,-1.278,3.065)
  bat.lineTo(0,-1.063)
  bat.lineTo(1.278,3.065)
  bat.quadraticCurveTo(1.375,3.34,1.451,3.082)
  bat.lineTo(2.938,-2.423)
  bat.lineTo(2.708,-2.423)
  bat.bezierCurveTo(2.242,-.293,1.048,.207,0,-1.563)
  bat.bezierCurveTo(-1.048,.207,-2.242,-.293,-2.708,-2.423)
  bat.closePath()
  plate(seat,m.paint,bat,[],-.063,-.002,.026).name='V70 stamped wings'
}

function createPhone(map) {
  const kit=metals(), {root,m}=kit
  m.paint=new T.MeshPhysicalMaterial({roughness:.345,metalness:.43,clearcoat:.74,clearcoatRoughness:.137})
  // A wide diffuser gives the satin speaker housing a soft highlight,
  // while the smaller dial components use narrow strips.
  m.paint.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray = reflect(-normalize(vViewPosition),normal);
      float softbox = pow(max(dot(ray,normalize(vec3(.76,.04,1.))),0.),8.);
      float narrow=1.-smoothstep(.004,.071+fwidth(ray.x),abs(ray.x+.23*ray.y-.34));
      float flake=1.-smoothstep(.028,.423,abs(ray.y+.17*ray.x-.145));
      vec3 pearl=mix(vec3(.94,.97,1.),vec3(.88,1.02,1.12),flake);
      outgoingLight=outgoingLight*pearl/(1.+.18*outgoingLight)+vec3(.32,.4,.44)*softbox+vec3(.051)*narrow;
      #include <opaque_fragment>
    `)
  }
  polished(m.chrome,.34,.155,.29)
  polished(m.silver,.23,.143,.78)
  m.glow.emissive.set(0x20b1fa)
  const b=group(root)
  const profile=[
    [-8.84,4.56],[-8.81,3.48],[-8.33,2.04],[-7.58,.895],[-6.55,.348],
    [-5.414,.061],[-2.08,0],[-1.125,.118],[-.336,.456],[.109,1.214],[.259,2.9],
  ]
  // On the rear shell the paint wraps over the sides up to the dark
  // return of the keypad, including the shoulder beneath the mast.
  const housing=form(b,m.paint,0,-23.83,31.23,70.21,[8,10.83],profile,{steps:13,sideSteps:56})
  shoulder(housing,-1)
  const dome=disc(b,m.paint,0,0,-3.74,18.75,9.89)
  collar(b,m.dark,0,0,-7.81,18.851,17.31,.52,.095)
  const rear=group(b)
  rear.rotation.y=PI
  rearHardware(rear,dome,m)
  torus(rear,m.paint,0,0,8.51,17.49,.462)
  // The door flares into the transverse joint rather than ending in
  // two square corners inside the circular plate. Its lower edge rolls
  // around the rear of the recessed socket, stopping short of the blade.
  const rearPanel=form(rear,m.paint,0,-30.683,30.78,59.934,[.703,11.08],[
    [6.926,2.491],[6.972,1.201],[7.066,.448],[7.202,.137],[7.471,0],
    [7.924,.048],[8.373,.298],[8.747,.672],[8.968,1.084],
    [9.061,1.592],[9.061,1.68],
  ],{sideSteps:52,steps:15})
  const edge=rearPanel.geometry.attributes.position
  for(let i=0;i<edge.count;i++){
    const y=edge.getY(i)+rearPanel.position.y,x=edge.getX(i)
    edge.setX(i,x*(1+.161*T.MathUtils.smoothstep(y,-14.9,-.717)))
  }
  rearPanel.geometry.computeVertexNormals()
  rearPanel.name='V70 flared rear door'
  slab(rear,m.gun,0,-.78,35.67,1.08,.491,8.631,9.186,.21)
  rearEmblem(rear,rearPanel,m)
  bowSlot(rear,m,0,-55.43,9.052,5.06,1.89,.89)
  const mast=action(group(b,12.55,0,-4.73),'adapter')
  const ferrule=[[3.57,9],[3.4,16.91],[3.11,17.15],[3.12,17.34],[3.38,17.42],[3.36,17.94],[3.19,18.08]]
  const rubber=[[3.14,17.78],[3.31,18.22],[2.93,30.37],[2.82,31.07],[2.56,31.62],[2.09,32.07],[1.35,32.38],[0,32.52]]
  for(const [profile,mat] of [[ferrule,m.gasket],[rubber,finish(0x212731,.43,.07)]])
    mesh(mast,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),56),mat,0,0,0)
  const jack=action(group(b,-18.78,0,-3.92),'jack')
  jack.rotation.y=-PI/2
  for(const shell of [dome,housing])cutOpening(shell,jack,circle(0,0,1.751),4.18)
  collar(jack,m.chrome,0,0,-.26,2.436,1.751,.572)
  collar(jack,m.dark,0,0,-2.67,1.798,1.211,2.98)
  bore(jack,1.232,4.07,true)
  border(b,m,-1,-23.9,-3.36,31.2,10.8,'next')
  const socketFrame=action(group(b,0,-58.947,-4.14),'top')
  socketFrame.rotation.x=PI/2
  socket(socketFrame,m,[housing],16.81,4.08,17)
  rollSocket(socketFrame,profile,m)
  // Motorola CE bus, phone face upwards. The short group of three
  // sits to the left of the indexing gap. Keep both guide tabs inside
  // the rolled mouth and clear of the recessed contact carrier.
  const pins=socketFrame.children.filter(part=>part.material===m.gold)
  pins.forEach((pin,i)=>{
    pin.position.x=(i-10+(i>=3?4:0))*.554
    pin.position.y-=.032
    pin.scale.x=.828
    pin.scale.y=1.34
    pin.name='V70 CE contact '+(i+1)
  })
  const tongue=socketFrame.children.find(part=>part.material===m.gasket)
  const keyway=group(socketFrame,-3.047,-.518,0)
  cutOpening(tongue,keyway,outline(0,0,1.995,1.421,.136),3.419)
  for(const wall of keyway.children)wall.material=m.gasket
  const tab=finish(0x9fa1a4,.391,.48,{envMapIntensity:.81})
  for(const s of [-1,1]){
    slab(socketFrame,tab,s*7.639,0,.446,1.436,.125,-2.43,-.741,.067).name='V70 retaining tab '+s
  }
  screen(b,m,map,kit.navLights)
  keypad(kit,b,m)
  const blade=upper(kit,b,m)
  function slide(t) {
    blade.rotation.z=(1-t)*PI
    b.position.y=12.11*(1-t)
    b.position.x=18.1*Math.sin(t*PI)
  }
  slide(1)
  return {...kit,slide}
}

export const handset={
  id:'v70', brand:'Motorola', model:'V70', series:'Rotator', pixels:[96,64], finishes,
  accent:'#2870aa', hint:'点击圆形表圈，旋开银色听筒，查看蓝光键盘。', light:1,
  standby:drawV70, mode:drawV70, controlIcon:'twist', detailIcons:['headphones','turn'],
  home:{pitch:-.16,yaw:-.386,roll:-.145,zoom:1.10},
  states:[{value:1,label:'旋开面板'},{value:0,label:'收起面板',keypad:false,zoom:1.198}],
  views:{
    lcd:{y:0,z:7.32,width:43,height:46},
    keypad:{y:-39.18,z:1.64,width:37.1,height:48.39},
    navigation:{y:-17,z:5,width:43.5,height:39.11},
    top:{y:-58.94,z:-4.14,pitch:-PI/2,width:37,height:23,label:'底部接口'},
    jack:{x:-18.78,y:0,z:-3.92,yaw:PI/2,width:31,height:27,label:'耳机孔'},
    adapter:{x:6,y:20,z:-5,yaw:PI-.45,pitch:.22,width:51,height:48,label:'天线与转轴'},
  },createPhone,
}
