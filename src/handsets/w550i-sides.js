import * as T from 'three'
import { group, slab, form, finish, canvasMap, print, disc } from '../parts.js'
import { circle, outline, cutOpening, plate } from '../openings.js'
import { PI, symbol } from './se-kit.js'

// With the phone closed, the right-hand edge reads from the strap
// towards the shutter and FastPort. +Y on this plane points to the back.
function edge(parent,sign,x,y,z) {
  const section=group(parent,sign*x,y,z)
  section.rotation.y=sign*PI/2
  section.rotateZ(-sign*PI/2)
  return section
}

// The shutter's lower radius is larger than half the height of the key.
// Loft the arcs at full size and shorten only the straight vertical sides.
function pad(parent,material,w,h,r,profile,hole=false) {
  const extend=Math.max(0,2*Math.max(...[r].flat())-h)
  const part=form(parent,material,0,0,w,h+extend,r,profile,{steps:14,exponent:2,hole})
  if(extend>0) {
    const points=part.geometry.attributes.position
    for(let i=0;i<points.count;i++) {
      const y=points.getY(i)
      points.setY(i,y-Math.sign(y)*extend*.5)
    }
    part.geometry.computeVertexNormals()
  }
  return part
}

// The steel caps straddle the seam between the enamel and its silver
// undercut. Cut each affected layer and seat the black gasket below it.
function recess(layers,seat,m,w,h,top,bottom,depth=1.09) {
  const cut=outline(0,0,w,h,top,bottom)
  for (const layer of layers) cutOpening(layer,seat,cut,depth)
  slab(seat,m.gap,0,0,w+.053,h+.059,[top,bottom],-depth-.142,-.521,.113).name='W550i switch bed'
  return pad(seat,m.graphite,w,h,[top,bottom],[
    [-.481,.012],[-.104,.009],[-.023,.046],[.009,.082],[-.018,.126],[-.085,.154],[-.424,.165]
  ],true)
}

// A silver key with a gently domed lip and a flat pad for its engraving.
function sideButton(parent,material,x,w,h,r,name,crown=false) {
  const key=group(parent,x,0)
  const cap=pad(key,material,w,h,r,[
    [-.321,.083],[-.034,.004],[.137,0],[.257,.032],
    [.347,.123],[.391,.234],[.421,.328],[.427,.428]
  ])
  if(crown) {
    // Preserve the engraving bed and the gasket contact. Roll the two
    // long edges away from the pad, more strongly on the orange side.
    const p=cap.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),z=p.getZ(i)
      const fall=Math.max(0,Math.abs(y)-h*.5+.428)
      p.setZ(i,z-(y<0?.513:.339)*fall*fall*T.MathUtils.smoothstep(z,-.04,.31))
    }
    cap.geometry.computeVertexNormals()
  }
  cap.name='W550i '+name
  return key
}

function triangle(parent,m,x,direction) {
  const cap=parent.children[0]
  const glyph=group(parent,x,0,.427)
  glyph.rotation.z=direction<0?PI:0
  // Stamp into the key face. The dark and light edges switch as the
  // body turns because the recessed flanks have different normals.
  const trianglePath=scale=>{
    const path=new T.Path()
    path.moveTo(-.238-.517*scale,-.648*scale)
    path.lineTo(-.238+1.05*scale,0)
    path.lineTo(-.238-.517*scale,.648*scale)
    path.closePath()
    return path
  }
  const path=trianglePath(1)
  cutOpening(cap,glyph,path,.094)
  for (const wall of glyph.children)wall.material=m.steel
  plate(glyph,m.trim,path,[],-.137,-.084,0)
  plate(glyph,cap.material,trianglePath(.656),[],-.11,-.004,.032)
}

// Seen from the left, with the strap to the left, the local axes run
// left and down. The key and play arrows both point toward the chin.
function sideMarks(play,lock,alloy){
  const shadow=finish(0x686963,.486,.244,{side:T.DoubleSide})
  const floor=finish(0x96958d,.491,.321)
  function stamp(button,path,x=0,y=0){
    const mark=group(button,x,y,.438)
    cutOpening(button.children[0],mark,path,.094,shadow)
    plate(mark,floor,path,[],-.118,-.084,0)
    return mark
  }
  const arrow=new T.Path()
  arrow.moveTo(-.61,0)
  arrow.lineTo(.514,-.554)
  arrow.lineTo(.514,.554)
  arrow.closePath()
  const playArrow=stamp(play,arrow,.724)
  const centre=new T.Path()
  centre.moveTo(-.369,0)
  centre.lineTo(.368,-.353)
  centre.lineTo(.368,.353)
  centre.closePath()
  plate(playArrow,alloy,centre,[],-.093,-.013,.017)
  for(const x of [-.348,-.923])stamp(play,outline(0,0,.257,1.074,.067),x)
  stamp(lock,arrow,2.776)
  const ring=stamp(lock,new T.Path(circle(0,0,.598).getPoints(14)),-.943)
  disc(ring,alloy,0,0,-.049,.364,.081)
  stamp(lock,outline(0,0,1.681,.212,.064),-2.382)
  for(const x of [-2.523,-3.115])stamp(lock,outline(0,0,.209,.405,.032),x,.306)
  // One raised transverse grip, centred just left of the key symbol.
  slab(lock,alloy,.672,0,.842,2.909,[.126,.198],.275,.654,.159)
}

export function sideKeys(front,m,cover,buttons) {
  // Do not cut the dark underside. Its continuous plane clears the keys
  // throughout swivel travel, including at the intermediate positions.
  const layers=front.children.filter(part=>{
    if(!part.isMesh || !part.geometry.index)return false
    if(part===cover)return true
    if(part.material!==m.silver && part.material!==m.edge && part.material!==m.trim)return false
    part.geometry.computeBoundingBox()
    return part.geometry.boundingBox.max.x>22.5
  })
  const satin=finish(0x96948f,.474,.358,{envMapIntensity:.956})
  const lightAlloy=finish(0xc5c5c0,.439,.301,{envMapIntensity:1.3})
  const steel=finish(0x999691,.159,.828,{envMapIntensity:1.46})
  const shutter=finish(0x878683,.148,.876,{envMapIntensity:1.55})
  for(const surface of [steel,shutter]){
    surface.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 switchPoint;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nswitchPoint=position;')
      shader.fragmentShader='varying vec3 switchPoint;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
          vec3 r=reflect(-normalize(vViewPosition),normal);
          float crown=smoothstep(.179,.416,switchPoint.z);
          float sweep=1.-smoothstep(.013,.179,abs(r.y+.27*r.x-.049*switchPoint.x-.27));
          float roll=1.-smoothstep(.013,.197,abs(r.x-.34*r.y+.418));
          float lip=(1.-smoothstep(.32,.411,switchPoint.z))*smoothstep(.104,.317,switchPoint.z);
          // The broad crown reflects the dark field below the camera.
          // The steeper shoulder rolls up into a separate reflected strip.
          float edgeOn=1.-smoothstep(.28,.818,dot(normalize(vViewPosition),normal));
          float lightEdge=1.-smoothstep(.069,.331,abs(r.y-.39*r.x-.15));
          float shoulder=smoothstep(.66,1.553,-switchPoint.y);
          float band=1.-smoothstep(.064,.51,abs(r.x-.23*r.y-.42));
          float line=smoothstep(.562,1.09,abs(switchPoint.y))*crown;
          outgoingLight*=(.807-.095*crown)*(1.-.619*crown*edgeOn);
          outgoingLight+=vec3(.959,.924,.849)*(
            .294*roll+.371*sweep+.445*lip+.271*band*line+
            .733*shoulder*(.366+.594*lightEdge)+.057*crown*(1.-edgeOn));
          float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
          float excess=max(0.,peak-.638);
          outgoingLight*=1.-(excess-excess/(1.+3.43*excess))/max(.001,peak);
          #include <opaque_fragment>`)
    }
  }
  const volume=edge(front,1,23.175,13.918,4.339)
  recess(layers,volume,m,20.102,3.971,.404,2.367)
  for (const s of [-1,1]) {
    const profile=s<0?[.18,.235,2.186,.171]:[.235,.18,.171,2.186]
    // The reference shows two narrow grooves at the centre, including
    // the working split. Keep the two triangular stamps symmetric.
    const offset=.177
    const key=sideButton(volume,steel,s*4.939+offset,9.79-2*s*offset,3.58,profile,'volume '+s,true)
    key.userData.action=s<0?'next':'prev'
    key.userData.pressKey=s<0?'volume-up':'volume-down'
    buttons.set(key.userData.pressKey,{key,depth:.125})
    triangle(key,m,s*2.064-offset,s)
    if(s<0)slab(key,m.trim,4.405,0,.108,2.394,.05,.303,.43,.014)
  }
  const camera=edge(front,1,23.175,-24.781,4.151)
  recess(layers,camera,m,8.736,3.953,.561,3.301)
  const release=sideButton(camera,shutter,0,8.312,3.563,[.352,3.095],'shutter',true)
  release.userData.action='jack'
  release.userData.pressKey='camera-key'
  buttons.set('camera-key',{key:release,depth:.145})
  const icon=print(release,symbol('camera'),0,.04,.437,2.607,1.956,0,.69)
  icon.material.color.set(0xcac5ba)

  // The two left controls sit against the silver return. The opposite
  // edge of each key is arched towards the top of the orange moulding.
  // The rectified photo places their centres at about 17 and 57 percent
  // of the length of the coloured panel from the lanyard end.
  const player=edge(front,-1,23.175,23.538,4.123)
  recess(layers,player,m,12.988,3.583,.263,2.849)
  const play=sideButton(player,lightAlloy,0,12.533,3.188,[.177,2.658],'play / pause',true)
  play.userData.action='play'
  play.userData.pressKey='side-play'
  buttons.set('side-play',{key:play,depth:.128})
  const track=edge(front,-1,23.175,-10.466,4.095)
  track.userData.action='side-lock'
  // Round the orange wall into the dark slide channel. The retaining
  // lip is outside the area swept by the silver sliding cap.
  pad(track,m.accent,10.976,3.923,[.404,1.792],[
    [-.243,.039],[-.093,.018],[-.011,.046],[.024,.094],[.011,.141],[-.18,.185],
  ],true)
  recess(layers,track,m,10.626,3.574,.229,1.611).name='W550i lock bezel'
  slab(track,m.graphite,0,0,10.277,3.179,[.18,1.358],-.556,-.383,.073).name='W550i lock rail'
  const lock=sideButton(track,lightAlloy,.86,8.389,3.076,[.181,1.339],'lock slider')
  lock.name='W550i lock actuator'
  sideMarks(play,lock,lightAlloy)
  const power=group(front,0,38.075,4.822)
  power.rotation.x=-PI/2
  recess(layers,power,m,11.945,3.936,1.893,1.893)
  const button=sideButton(power,satin,0,11.31,3.316,1.648,'power')
  const badge=canvasMap(144,144,c=>{
    c.lineWidth=13;c.lineCap='round';c.strokeStyle='#383a40'
    c.beginPath();c.arc(72,75,52,-.312*PI,1.312*PI);c.stroke()
    c.beginPath();c.moveTo(72,10);c.lineTo(72,69);c.stroke()
  })
  print(button,badge,0,0,.438,2.055,2.055)
}

// The throat is offset inside the long oval. The broad, shallow end
// nearer the IR window flows into a narrower pressed metal surround.
function acousticRecess(seat,m) {
  const sections=[
    [-.77,30.04,5.783,0,0],[-.088,30.09,5.811,0,0],
    [-.023,30.03,5.746,0,0],[-.028,29.97,5.648,.016,0],
    [-.105,29.66,5.472,.106,-.015],[-.341,28.53,5.198,.585,-.068],
    [-.633,25.18,4.715,2.046,-.173],[-.812,20.824,4.291,3.909,-.276],
    [-.848,19.341,4.161,4.502,-.311],[-.889,19.045,3.991,4.653,-.335],
    [-.992,18.908,3.908,4.666,-.348],[-1.156,18.908,3.908,4.666,-.348]
  ]
  const profiles=sections.map(([z,width,height,,y])=>[z,0,{width,height,radius:height*.499,y}])
  const bowl=form(seat,m.silver,0,0,30.09,5.811,2.901,profiles,{hole:true,steps:21,exponent:2})
  const p=bowl.geometry.attributes.position
  const ring=p.count/sections.length
  for(let i=0;i<p.count;i++){
    p.setX(i,p.getX(i)+sections[Math.floor(i/ring)][3])
    // Follow the upper and lower rolls of the silver chassis. The
    // pressed grille is set well below both edges of the moulding.
    const back=Math.max(0,p.getY(i)-1.872),front=Math.max(0,-p.getY(i)-2.223)
    const inset=.213*back+.15*back*back+.136*front+.11*front*front
    p.setZ(i,p.getZ(i)-inset*T.MathUtils.smoothstep(p.getZ(i),-.85,-.06))
  }
  bowl.geometry.computeVertexNormals()
  bowl.name='W550i pressed speaker recess'
  const grill=group(seat,4.666,-.348,0)
  // A dark return runs behind the rolled throat. The metal screen is
  // captured against this flange, leaving the punched faces exposed.
  pad(grill,m.trim,18.999,3.994,1.993,[
    [-1.506,.012],[-1.151,0],[-1.093,.045],[-1.152,.072],[-1.489,.077]
  ],true)
  const holes=[]
  // The long axis is staggered across the grille, not down it. In the
  // rectified right-side photo the lattice repeats every 25.7 px along
  // the phone and 14.3 px across it, with a half-period offset.
  for(let i=-10;i<=10;i++)for(let j=-3;j<=3;j++){
    if((i+j)%2===0)continue
    const x=i*.855,y=j*.483
    if(Math.hypot(Math.max(0,Math.abs(x)-7.455),y)>1.55)continue
    holes.push(circle(x,y,.346))
  }
  const mesh=finish(0xe5e1db,.408,.352,{envMapIntensity:1.175,vertexColors:true})
  const sheet=plate(grill,mesh,outline(0,0,19,4.058,2.018),holes,-1.587,-1.398,0)
  // The overhanging upper lip shades the first line of holes. The
  // bright opposite side is still the same unpainted metal.
  const vertices=sheet.geometry.attributes.position,colors=[]
  for(let i=0;i<vertices.count;i++){
    const light=.524*(1-.73*T.MathUtils.smoothstep(vertices.getY(i),.87,1.932))
    colors.push(light,light,light)
  }
  sheet.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  sheet.material=[sheet.material,m.graphite]
  sheet.name='W550i perforated side speaker'
  slab(grill,m.gap,0,0,19.075,4.095,2.024,-1.893,-1.602,.084)
}

export function speakerEdge(base,m,chassis) {
  const seat=edge(base,1,23.18,-14.162,-4.278)
  cutOpening(chassis,seat,outline(0,0,30.116,5.833,2.906),1.931)
  acousticRecess(seat,m)
  const port=edge(base,1,23.18,8.39,-3.697)
  cutOpening(chassis,port,outline(0,0,9.701,3.674,1.831),1.217)
  slab(port,m.gap,0,0,9.76,3.734,1.861,-1.375,-.045,.117)
  const infrared=new T.MeshPhysicalMaterial({
    color:0x1a191c,roughness:.211,metalness:.049,clearcoat:.572,clearcoatRoughness:.115,
    specularIntensity:.714,envMapIntensity:.351
  })
  form(port,infrared,0,0,9.612,3.594,1.791,[
    [-.297,.046],[-.061,0],[.027,.014],[.059,.121],[.081,.383],[.094,.914],[.102,1.49]
  ],{steps:16,exponent:2}).name='W550i infrared window'
}
