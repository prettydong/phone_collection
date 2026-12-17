import * as T from 'three'
import { group, mesh, finish, slab, form, torus, disc, canvasMap, print } from '../parts.js'
import { circle, cutOpening, outline, plate } from '../openings.js'
import { PI, plating } from './se-kit.js'
import { rearEmblem } from './se-badges.js'
import { cameraLens } from './compact-optics.js'
import { lens } from '../handset.js'

// Back of the W550i, looking at the closed handset with its loop up.
// The removable cover has a scallop concentric with the camera bezel.
const cx=-4.74, cy=18.44, deckZ=10.094
// Digitised along the orange/silver junction of the landscape press
// photograph. The shoulder levels off before the edge of the case.
const joint=x=>8.14-3.7*Math.exp(-((Math.abs(x+4.81)/7.8)**2.72))
// Amount of the battery shell seen around the side of the silver frame.
// All three mating skins use this contour, evaluated in base coordinates.
// The full-width silver land is retained under the FastPort lid and the
// right-hand speaker trough. The opposite side has no such obstruction.
export function batteryReturn(x,y){
  const ramp=T.MathUtils.smoothstep
  const side=ramp(Math.abs(x),11.77,20.46)
  const left=2.214*(1.-ramp(y,5.05,7.539))
  // The right-hand return levels off under the IR window. Terminating
  // the clearance twice used to leave a pointed tab at the junction.
  const speaker=ramp(x,13.84,20.72)*ramp(y,-36.48,-29.51)
  const right=1.785*(1.-ramp(y,1.13,6.91))*(1.-speaker)
  return side*(x<0?left:right)
}
// Each cover follows the curve of the lens shoulder. Use matching
// sample density on both lips so the opening stays narrow at macro scale.
const edge=halfSpan=>Array.from({length:79},(_,i)=>halfSpan*((i+1)/40-1))
const turn=(parent,material,x,y,z,profile)=>{
  const points=profile.map(([r,h])=>new T.Vector2(r,h))
  const geometry=new T.LatheGeometry(points,120).rotateX(PI/2)
  return mesh(parent,geometry,material,x,y,z)
}

// Centred in a 300 x 40 box, shared by the painted face and the
// debossed lettering on the battery cover.
export function drawWordmark(c,color) {
  const letters={
    S:[29,'M26 2H8Q2 2 2 8V11Q2 16 8 16H20Q26 16 26 21V24Q26 30 20 30H2'],
    o:[24,'M7 10H17Q22 10 22 15V25Q22 30 17 30H7Q2 30 2 25V15Q2 10 7 10Z'],
    n:[24,'M2 30V10H17Q22 10 22 15V30'],
    y:[24,'M2 10V25Q2 30 7 30H22M22 10V34Q22 39 17 39H4'],
    E:[27,'M25 2H8Q2 2 2 8V24Q2 30 8 30H25M2 16H21'],
    r:[16,'M2 30V15Q2 10 7 10H14'],i:[6,'M3 30V10M3 2V4'],
    c:[23,'M21 10H7Q2 10 2 15V25Q2 30 7 30H21'],
    s:[22,'M20 10H7Q2 10 2 15Q2 20 7 20H15Q20 20 20 25Q20 30 15 30H2'],
    ' ':[9,'']
  }
  const name=[...'Sony Ericsson'].map(letter=>letters[letter])
  const size=name.reduce((a,[width])=>a+width+4,0)-4
  c.save()
  c.scale(300/size,1)
  c.translate(-size/2,-19.5)
  c.lineJoin='round'
  const inks=color?[[3.306,color,0]]:[[5.39,'#ffffff',.74],[4.89,'#5b5b5b',-.39],[3.54,'#989898',.18]]
  for(const [width,path] of name){
    const glyph=new Path2D(path)
    for(const [weight,ink,offset] of inks){
      c.save()
      c.translate(-offset,offset)
      c.lineWidth=weight
      c.strokeStyle=ink
      c.stroke(glyph)
      c.restore()
    }
    c.translate(width+4,0)
  }
  c.restore()
}

// The letters in the orange shell are debossed, not a flat paint
// transfer. Use the lettering itself for the normals of the surface.
function moulding(accent,ridge=false) {
  const map=ridge?null:canvasMap(1536,1800,(c,w,h)=>{
    c.fillStyle='#f0f0f0'
    c.fillRect(0,0,w,h)
    c.translate(w/2,h/2)
    c.scale(w/45.521,h/53.42)
    c.translate(13.08,-8.77)
    c.rotate(-PI/2)
    c.scale(.102,.098)
    c.translate(0,2.5)
    drawWordmark(c)
  })
  const paint=accent.clone()
  paint.color=accent.color
  paint.map=map
  paint.bumpMap=map
  paint.bumpScale=.119
  paint.metalness=.132
  paint.roughness=.363
  paint.clearcoatRoughness=.238
  paint.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 resin;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nresin=position;')
    shader.fragmentShader='varying vec3 resin;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Both pieces share a painted surface. The ledge is in the rear
      // frame, the turned-over battery cover in its own local frame.
      vec2 xy=${ridge?'resin.xy':'-resin.xy-vec2(0.,18.696)'};
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      vec3 p=floor(resin*13.);
      float dither=fract(52.982*fract(dot(p,vec3(.0671,.005837,.0651))))-.5;
      float fleck=dither*(1.-smoothstep(.6,3.6,length(fwidth(resin*10.))));
      float fade=smoothstep(13.,23.,abs(xy.x))+.79*smoothstep(30.,45.,-xy.y);
      float roll=1.-smoothstep(8.87,10.21,resin.z);
      float orange=max(0.,diffuseColor.r-diffuseColor.b);
      float sweep=1.-smoothstep(.034,.529,abs(ray.x-.37*ray.y+xy.x*.016+.3));
      // The clear coat picks up a broad softbox across the back.
      // Use the same coordinates for the turned cover and thumb ledge.
      float sheen=1.-smoothstep(.019,.477,abs(ray.x+.173*ray.y+.0152*xy.x-.0058*xy.y-.079));
      float flank=1.-smoothstep(.012,.335,abs(ray.x-.227*ray.y+.0137*xy.x+.0061*xy.y-.774));
      float shoulder=smoothstep(8.17,10.12,resin.z);
      vec3 base=mix(outgoingLight,diffuseColor.rgb,.353)*(1.+.236*fleck);
      base*=1.-.145*fade-.18*roll;
      base*=mix(vec3(1.),vec3(.915,.679,.456),orange*(.34+fade*.63+roll*.28));
      base*=1.-.076*shoulder*(1.-sheen);
      base+=vec3(1.,.79,.67)*(sweep*.035+(.066*sheen+.062*flank)*shoulder);
      base*=mix(vec3(1.),vec3(.937,.837,.765),clamp(orange,0.,1.));
      float side=1.-smoothstep(.018,.174,abs(ray.x+.27*ray.y+.441));
      base+=vec3(1.,.861,.711)*.112*side;
      #ifdef USE_MAP
        // The same recessed letter edges pick up a pale grazing
        // reflection on deep blue resin. Preserve the colour of the
        // whole cover and the inverted normals of the stamped finish.
        float darkBlue=smoothstep(.042,.168,diffuse.b-diffuse.r);
        float stamp=1.-smoothstep(.277,.824,texture2D(map,vMapUv).g);
        vec3 relief=diffuse*vec3(.35,.276,.204);
        base=mix(base,relief,stamp*.331*(1.-darkBlue));
        base*=1.-.236*stamp;
        base+=vec3(.176,.204,.251)*darkBlue*stamp;
      #endif
      // Contact underneath the lip and its two square returns.
      float dx=abs(xy.x)-16.74;
      float dy=xy.y+36.21-1.49*pow(abs(xy.x)/16.74,2.);
      float shadow=(1.-smoothstep(.095,.738,abs(dy+.815)))*(1.-smoothstep(.07,.55,dx));
      shadow+=.61*(1.-smoothstep(.08,.487,abs(dx)))*smoothstep(-1.15,0.,dy)*(1.-smoothstep(0.,3.21,dy));
      outgoingLight=base*(1.-.653*shadow);
      float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      float excess=max(0.,peak-.722);
      outgoingLight*=(peak-excess+excess/(1.+3.81*excess))/max(peak,.0001);
      #include <opaque_fragment>`)
  }
  return paint
}

function battery(rear,m,deck){
  // The slanted edges meet over a single dark rebate underneath.
  const p=deck.geometry.attributes.position
  const rim=deck.geometry.attributes.normal
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)
    rim.setX(i,rim.getX(i)+.00369*x*rim.getZ(i))
  }
  deck.geometry.normalizeNormals()
  const deckPaint=finish(0xeaeae8,.354,.314,{envMapIntensity:1.17})
  deckPaint.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 deckPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ndeckPoint=position.xy;')
    shader.fragmentShader='varying vec2 deckPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r=reflect(-normalize(vViewPosition),normal);
      float sky=smoothstep(-.75,.63,r.y-.31*r.x);
      outgoingLight=outgoingLight*.824+vec3(.167,.178,.187)*(.62+sky);
      vec2 delta=deckPoint+vec2(4.74,.877);
      float ring=1.-smoothstep(11.,12.18,length(delta));
      float shade=1.-smoothstep(10.763,13.317,length(delta+vec2(-.32,.527)));
      outgoingLight*=1.-.251*ring-.273*shade;
      float hot=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      outgoingLight/=1.+.915*max(0.,hot-.644);
      #include <opaque_fragment>`)
  }
  deck.material=deckPaint
  const cover=moulding(m.accent)
  slab(rear,m.trim,0,1.25,43.01,15.481,[1.791,1.94],8.54,9.675,.382,{
    curve:(x,y)=>(joint(x)-8.14)*T.MathUtils.smoothstep(y,0,6)
  })
  // Loft from the opposite end so that bottomEdge runs along the
  // scallop on both parts. Flip the UV axes with the cover.
  // Fold the inside of the skirt back to a planar inner skin. Capping
  // the non-planar first lip directly creates long, sloping triangles
  // that cut through the speaker throat when seen from the bottom.
  const shell=form(rear,cover,0,-18.696,45.521,53.42,[12.056,1.586],[
    [9.264,2.855],[8.91,1.897],[7.543,1.264],[7.317,1.092],
    [7.273,.825],[7.791,.298],[8.769,.217],[9.525,.515],[9.89,.878],
    [10.091,1.293],[10.168,1.895],[10.206,2.828],
  ].map(([z,d])=>[z,d,{height:53.42+.932*d,y:-.466*d,radius:[12.056,d+.741]}]),{
    steps:22,sideSteps:66,exponent:2,
    curve:(x,y)=> (8.14-joint(-x))*T.MathUtils.smoothstep(-y,12,21)
      -1.827*(x/22.76)**2*T.MathUtils.smoothstep(y,11,25),
    bottomEdge:(d,y)=>edge(22.7605-d-.741).map(x=>[x,y]),
    uv:(x,y)=>[.5-x/45.521,.5-y/53.42]
  })
  shell.rotation.z=PI
  shell.name='W550i removable cover'
  // Keep highlights off the long diagonals used to triangulate the
  // concave top surface. Only the rolled edge carries curved normals.
  const {position,normal}=shell.geometry.attributes
  // The removable colour shell wraps over the silver battery cradle.
  // Roll only the outer return outwards, keeping the flat printed field
  // and the camera scallop fixed in the back view.
  const sectionSize=position.count/12
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    const depth=i<sectionSize ? 0 : 1.-T.MathUtils.smoothstep(z,8.36,10.23)
    const side=T.MathUtils.smoothstep(Math.abs(x),15.3,22.63)
    const tail=T.MathUtils.smoothstep(y,13.8,26.03)
    // Tuck the removable shell behind the pressed speaker trough on
    // the right. Preserve the wrap under the supported bottom corner.
    const relief=T.MathUtils.smoothstep(x,14.72,21.43)*(1.-T.MathUtils.smoothstep(y,9.34,18.53))
    const rollX=x+Math.sign(x)*side*(.192+.347*depth-relief*(.415+.275*depth))
    const rollY=y+tail*(.497+.417*depth)
    position.setXYZ(i,rollX,rollY,z-depth*batteryReturn(rollX,-18.696-rollY))
  }
  shell.geometry.computeVertexNormals()
  for(let i=0;i<position.count;i++){
    if(position.getZ(i)>10.2)normal.setXYZ(i,0,0,1)
  }
  // A formed thumb ledge, steep on the end facing FastPort, gently
  // returning into the resin towards the camera. Square ends are visible.
  const ridge=new T.Shape()
  ridge.moveTo(-.816,9.99)
  ridge.lineTo(-.639,10.837)
  ridge.quadraticCurveTo(-.541,11.134,-.195,11.134)
  ridge.bezierCurveTo(.52,11.134,.87,10.65,1.564,10.436)
  ridge.quadraticCurveTo(2.13,10.221,3.78,10.093)
  ridge.lineTo(3.78,9.99)
  ridge.closePath()
  const g=new T.ExtrudeGeometry(ridge,{depth:33.48,steps:58,curveSegments:10,
    bevelEnabled:true,bevelSize:.106,bevelThickness:.106,bevelSegments:4})
  const verts=g.attributes.position
  for(let i=0;i<verts.count;i++){
    const x=verts.getZ(i)-16.74,y=verts.getX(i),z=verts.getY(i)
    const taper=1-.219*T.MathUtils.smoothstep(y,-.32,3.47)*T.MathUtils.smoothstep(Math.abs(x),13.64,16.88)
    verts.setXYZ(i,x,-36.21+y*taper+1.49*(x/16.74)**2,z)
  }
  g.computeVertexNormals()
  // Carry the same colour and normals into the slope without a hard
  // tonal step where the release merges with the battery cover.
  const n=g.attributes.normal
  for(let i=0;i<n.count;i++){
    const z=verts.getZ(i)
    if(n.getY(i)>0&&n.getZ(i)>.65){
      const t=T.MathUtils.smoothstep(z,10.21,10.64)
      n.setXYZ(i,n.getX(i)*t,n.getY(i)*t,n.getZ(i))
    }
  }
  g.normalizeNormals()
  const moulded=moulding(m.accent,true)
  moulded.map=canvasMap(2,2,c=>{c.fillStyle='#f0f0f0';c.fillRect(0,0,2,2)})
  mesh(rear,g,moulded,0,0,0).name='Battery release ridge'
}

function speaker(rear,m,deck) {
  const grille=group(rear,13.164,27.419,deckZ)
  grille.userData.action='jack'
  const w=5.968,h=12.335,r=w/2
  // The punched sheet extends under the rolled rim.
  const seat=d=>outline(0,0,w+2*d,h+2*d,r+d)
  cutOpening(deck,grille,seat(.463),1.182,m.graphite)
  // The emboss closes over a larger recess on the back of the sheet.
  const rebate=group(grille,0,0,-1.136)
  rebate.rotation.y=PI
  cutOpening(deck,rebate,seat(.837),.568,m.graphite)
  const cloth=slab(grille,m.gap,0,0,w+1.468,h+1.468,r+.734,-1.205,-1.046,.064)
  cloth.name='W550i rear grille backing'
  const holes=[],samples=[]
  // In the 1550 px landscape photo, autocorrelation peaks at 25 px
  // along the long axis and 14 px across. In portrait orientation
  // successive horizontal rows are staggered by half the column pitch.
  // In the landscape reference the columns read 3,6,7,6,...,5,4.
  // The bezel partially obscures the holes at the two terminal arcs.
  for(const [row,count] of [3,6,7,6,7,6,7,6,7,6,7,6,5,4].entries()){
    const y=(row-6.468)*.894
    for(let col=0;col<count;col++){
      const x=(col-(count-1)/2)*1.016+.011
      if(Math.hypot(x,Math.max(0,Math.abs(y)-(h-w)/2))<r-.051)samples.push([x,y])
      const path=new T.Path()
      for(let i=0;i<24;i++){
        const u=x+.378*Math.cos(i*PI/12),v=y+.378*Math.sin(i*PI/12)
        if(i===0)path.moveTo(u,v)
        else path.lineTo(u,v)
      }
      path.closePath()
      holes.push(path)
    }
  }
  cloth.userData.samples=samples
  const steel=finish(0xe5e1d6,.391,.273,{envMapIntensity:1.155,vertexColors:true})
  steel.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      outgoingLight*=.737;
      outgoingLight/=1.+.941*max(0.,peak-.534);
      #include <opaque_fragment>`)
  }
  const grillePlate=plate(grille,steel,seat(.776),holes,-.864,-.608,.024)
  grillePlate.name='W550i perforated speaker grille'
  const {position}=grillePlate.geometry.attributes,shades=[]
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i)
    const d=Math.hypot(x,Math.max(0,Math.abs(y)-(h-w)/2))
    const shade=1-.39*T.MathUtils.smoothstep(d,r-.52,r+.12)
    shades.push(shade,shade,shade)
  }
  grillePlate.geometry.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  grillePlate.material=[steel,finish(0x5b5852,.431,.389)]
  form(grille,m.silver,0,0,w+1.12,h+1.12,r+.56,[
    [-.608,.204],[-.164,.117],[-.027,.017],[.009,.099],
    [.028,.324],[.009,.422],[-.118,.504],[-.508,.553],[-.608,.557],
  ],{steps:20,exponent:2,hole:true}).name='W550i rear grille lip'
}

// Follow the two printed arcs on the machined, satin-finished lens
// surround. The lower line reads upright when viewed in camera mode.
function engraving() {
  return canvasMap(864,864,(c,w,h)=>{
    c.translate(w/2,h/2)
    c.fillStyle='#5e5b56'
    c.textAlign='center'
    c.textBaseline='middle'
    function arc(value,start,span,radius,inward){
      const widths=[...value].map(letter=>c.measureText(letter).width+3)
      const total=widths.reduce((a,b)=>a+b)
      let advance=0
      for(const [i,letter] of [...value].entries()){
        c.save()
        c.rotate(start+span*((advance+widths[i]/2)/total-.5))
        advance+=widths[i]
        c.translate(0,-radius)
        if(inward)c.rotate(PI)
        c.fillText(letter,0,0)
        c.restore()
      }
    }
    c.font='600 47px Arial'
    arc('1.3 MEGA PIXELS',-.216,1.457,364,false)
    c.font='500 45px Arial'
    arc('f=5.0mm 1:2.8',PI-.263,-1.168,362,true)
  })
}

// The studio has a broad softbox above the camera. Its reflection
// travels across the curved glass with the view, unlike the die below it.
function softbox(material){
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r=reflect(-normalize(vViewPosition),normal);
      float sky=smoothstep(-.06,.18,r.y-.32*r.x)*smoothstep(-.11,.38,r.z);
      float strip=1.-smoothstep(.028,.068,abs(r.x+.25*r.y+.229));
      float panel=sky*(1.-smoothstep(.49,.77,r.y));
      outgoingLight+=vec3(.73,.846,.97)*(panel+.48*strip*sky);
      diffuseColor.a=min(1.,diffuseColor.a+.193*panel+.29*sky*strip);
      #include <opaque_fragment>`)
  }
  return material
}

function camera(rear,m){
  const pod=group(rear,cx,cy,deckZ)
  pod.userData.action='jack'
  // The pressed shell is about 45.5 mm wide. Allow half that width
  // for the entire camera trim, keeping the optical barrel circular.
  pod.scale.set(.975,.975,1)
  const chrome=plating(0xadadb0,.872,.011)
  const satin=plating(0xbfc0bc,.373,.028)
  // A narrow specular band can cross several pixels in one fragment
  // on the outer roll. Broaden it according to the projected footprint
  // while conserving the width of the reflected strip.
  chrome.fragmentShader=chrome.fragmentShader.replace(
    'return 1.-smoothstep(size-width,size+width,abs(p));',`
      float blur=length(vec2(dFdx(p),dFdy(p)))*.495;
      float band=sqrt(size*size+blur*blur);
      return (size/band)*(1.-smoothstep(band-width-blur,band+width+blur,abs(p)));`
  ).replace('vec3 base=tone',`
    float roll=1.-smoothstep(.056,.458,length(fwidth(q)));
    wall=mix(.512,wall,roll);
    vec3 base=tone`)
  satin.fragmentShader=satin.fragmentShader.replace('vec3 base=tone',`
    float radius=length(surface.xy);
    float lathe=sin(radius*37.)*(1.-smoothstep(.021,.103,fwidth(radius)));
    brushing*=1.+.078*lathe;
    vec3 base=tone`)
  turn(pod,m.trim,0,0,0,[[11.67,-.33],[11.69,.043],[11.63,.156],[11.39,.201],[10.69,.196],[10.69,-.31]])
  turn(pod,chrome,0,0,0,[
    [11.521,.029],[11.481,.549],[11.347,.822],[11.183,1.062],[10.97,1.114],
    [10.748,1.022],[10.669,.796],[10.464,.621],[10.288,.643],[10.149,.787],[9.92,.773],[9.87,.211]
  ])
  turn(pod,satin,0,0,0,[[10.203,.45],[10.174,.734],[10.094,.814],[9.897,.839],[0,.839]])
  print(pod,engraving(),0,0,.851,20.21,20.21)
  const bridge=group(pod)
  bridge.rotation.z=.2618
  const lensX=-3.948,mirrorX=5.078
  const housing=new T.Path()
  housing.moveTo(lensX,4.573)
  housing.bezierCurveTo(-.964,4.573,-.681,3.376,mirrorX,3.376)
  housing.absarc(mirrorX,0,3.376,PI/2,-PI/2,true)
  housing.bezierCurveTo(-.681,-3.376,-.964,-4.573,lensX,-4.573)
  housing.absarc(lensX,0,4.573,-PI/2,PI/2,true)
  housing.closePath()
  const carrier=plating(0xabadab,.796,.018)
  // The drawn cups deflect the reflection at the neck of the stamped carrier.
  carrier.fragmentShader=carrier.fragmentShader.replace('vec2 q=r.xy',`
    vec2 crown=vec2(surface.x*.009,surface.y*.032);
    vec2 q=crown+r.xy`)
  plate(bridge,carrier,housing,[circle(lensX,0,3.677),circle(mirrorX,0,2.613)],.739,1.089,.148)
  turn(bridge,plating(0x848688,.946,.011),lensX,0,0,[
    [3.829,.868],[3.838,1.098],[3.69,1.162],[3.523,1.126],
    [3.301,.969],[3.04,.892],[2.91,.875],[2.812,.714],[2.809,.514]
  ])
  // The black optical barrel and the self-portrait mirror share the
  // silver carrier but have separate recessed lips.
  const barrel=group(bridge,lensX,0)
  barrel.name='W550i optical cell'
  disc(barrel,m.black,0,0,.844,2.847,.122)
  turn(barrel,m.trim,0,0,0,[
    [2.865,.836],[2.851,1.017],[2.78,1.065],[2.546,1.065],
    [2.503,1.041],[2.442,.942],[2.306,.924],[2.228,.902],[2.228,.866],
  ])
  for(const r of [2.141,1.939])torus(barrel,m.graphite,0,0,.922,r,.047)
  cameraLens(barrel,0,0,.905,1.827,.124,{color:0x142736,pupil:.525,reflection:.613})
  lens(barrel,0,0,1.177,5.53,5.53,2.765,.112,{reflection:1.352})
  const mirror=softbox(finish(0xf7f9fe,.069,.942,{envMapIntensity:2.26}))
  turn(bridge,m.graphite,mirrorX,0,0,[[2.639,.786],[2.592,1.063],[2.419,1.119],[2.341,1.071],[2.241,.79]])
  const dome=mesh(bridge,new T.SphereGeometry(2.465,64,32),mirror,mirrorX,0,.848)
  dome.scale.z=.337
  dome.name='W550i convex self-portrait mirror'
}

function flash(rear,m,deck){
  const lamp=group(rear,-16.39,28.81,deckZ)
  lamp.userData.action='jack'
  cutOpening(deck,lamp,outline(0,0,6.161,8.246,3.08),1.049)
  lamp.children[0].material=m.dark
  slab(lamp,plating(0x949dab,.587,.026),0,0,6.375,8.386,3.17,-1.09,-.947,.069)
  form(lamp,m.steel,0,0,6.549,8.556,3.263,[
    [-.284,.181],[.014,.025],[.034,.044],[-.046,.224],[-.239,.337],[-.631,.459],[-.953,.655],
  ],{hole:true,steps:18})
  turn(lamp,plating(0x434543,.412,.015),0,-.864,0,[
    [2.614,-.925],[2.619,-.653],[2.528,-.487],[2.477,-.473],
    [2.399,-.544],[2.343,-.745],[2.269,-.791],[2.182,-.95]
  ]).name='W550i flash reflector'
  slab(lamp,finish(0xada88a,.414,.223),0,-.864,3.721,3.721,.702,-.988,-.741,.107)
  slab(lamp,finish(0xe8d788,.424,.139),0,-.864,2.478,2.478,.496,-.773,-.628,.059)
  const acrylic=finish(0xd0e3f0,.074,.171,{transparent:true,opacity:.233,depthWrite:false,envMapIntensity:2.37})
  const dome=mesh(lamp,new T.SphereGeometry(2.38,48,32),softbox(acrylic),0,-.864,-.653)
  dome.scale.z=.196
  dome.name='W550i flash condenser'
  // A second, nearly flush, clear window closes the reflector cup.
  const window=finish(0xe6eef3,.135,.077,{transparent:true,opacity:.117,depthWrite:false,envMapIntensity:1.12})
  const glass=form(lamp,softbox(window),0,0,5.978,7.884,2.975,[
    [-.163,.125],[-.137,.05],[-.098,.02],[-.048,.109],[-.031,.29],[-.029,.592]
  ],{steps:20,exponent:2})
  glass.renderOrder=2
  const dot=group(rear,-6.139,33.033,deckZ)
  cutOpening(deck,dot,circle(0,0,2.829),.526)
  dot.children[0].material=m.trim
  disc(dot,finish(0xdbdcd5,.481,.109),0,0,-.249,2.854,.499)
  torus(dot,m.steel,0,0,.01,2.721,.058)
  disc(dot,m.gap,0,0,.018,.436,.072)
}

// Recessed green enamel emblem in the silver deck. The silver ribbon
// follows the upright handset orientation in the back-view photograph.
function medallion(rear,m,deck) {
  const mark=group(rear,13.273,13.616,deckZ)
  cutOpening(deck,mark,circle(0,0,2.914),.61)
  mark.children[0].material=m.trim
  turn(mark,m.steel,0,0,0,[[3.02,-.22],[2.985,.009],[2.864,.041],[2.734,-.04],[2.59,-.347],[2.537,-.601]])
  disc(mark,m.graphite,0,0,-.483,2.627,.274)
  rearEmblem(mark,0,0,-.346,2.535,{color:0x126949,rise:.505})
}

export function rearAssembly(rear,m) {
  const deck=slab(rear,m.silver,0,19.317,43.836,36.198,[6.399,1.2],8.23,deckZ,.835,{
    bow:1.24,bottomEdge:(_,y)=>edge(21.918-1.2).map(x=>[x,y]),
    curve:(x,y)=>{
      const stock=1.218+1.24*(x/21.918)**2
      const blend=1-T.MathUtils.smoothstep(y+19.317,4.5,17)
      const inset=T.MathUtils.clamp(y+19.317-stock,0,.865)
      return (joint(x)-stock-.81*inset)*blend
    }
  })
  deck.name='W550i camera deck'
  battery(rear,m,deck)
  camera(rear,m)
  speaker(rear,m,deck)
  flash(rear,m,deck)
  medallion(rear,m,deck)
}
