import * as T from 'three'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { mesh, group, form, slab, torus, disc, finish, print, canvasMap } from '../parts.js'
import { outline, cutOpening, plate, circle } from '../openings.js'
import { bore } from '../ports.js'
import { lens, panel } from '../handset.js'
import { cameraLens } from './compact-optics.js'
import { dialCells, mode, standby } from './iphone-screen.js'

const finishes=[
  {name:'铝银色',color:'#c6cbd0',edge:'#17191e'},
  {name:'香槟金',color:'#d8b78f',edge:'#3a2b24'},
  {name:'钛灰色',color:'#575b65',edge:'#101012',lettering:0xc1c4ca},
]

// The steep outside wall catches a darker horizon, while a white
// diffuser is reflected along the inner shoulder beside the black glass.
function brightTrim() {
  const chrome=finish(0xf0eded,.121,.936,{envMapIntensity:1.42})
  chrome.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float horizon=ray.z+.077*ray.x-.029*ray.y;
      float lamp=smoothstep(.684,.941,horizon);
      float shoulder=1.-smoothstep(.058,.192+fwidth(horizon),abs(horizon-.54));
      float band=1.-smoothstep(.005,.084+fwidth(horizon),abs(horizon+.22));
      vec3 studio=vec3(.209,.197,.189)*(.94+.17*ray.y)+vec3(.102*shoulder+.34*band);
      vec3 base=outgoingLight/(1.+1.25*outgoingLight);
      // The bright side of the rolled chrome still reflects a gradient
      // across the diffuser, particularly near a side-on view.
      float falloff=smoothstep(.938,1.005,horizon);
      vec3 card=vec3(.993,.984,.972)*(.765+.151*falloff)+.071*base;
      outgoingLight=mix(base*.41+studio,card,lamp);
      #include <opaque_fragment>`)
  }
  chrome.customProgramCacheKey=()=>'iphone-chrome'
  return chrome
}

// Insert shared vertices along the seam, across both the flat rear
// triangle fan and the corners. Each new edge is split only once.
function antennaJoint(body) {
  const geometry=body.geometry
  const {position,normal,uv}=geometry.attributes
  const p=Array.from(position.array),n=Array.from(normal.array),tex=Array.from(uv.array)
  let faces=geometry.index.array
  const joint=-36.89
  for(const offset of [-.218,-.149,-.063,.063,.149,.218]){
    const y=joint+offset
    const next=[],crossings=new Map()
    function split(a,b){
      const key=Math.min(a,b)+':'+Math.max(a,b)
      if(crossings.has(key))return crossings.get(key)
      const t=(y-p[3*a+1])/(p[3*b+1]-p[3*a+1])
      const id=p.length/3
      for(const values of [p,n,tex]){
        const stride=values===tex?2:3
        for(let k=0;k<stride;k++)
          values.push(T.MathUtils.lerp(values[stride*a+k],values[stride*b+k],t))
      }
      crossings.set(key,id)
      return id
    }
    for(let i=0;i<faces.length;i+=3){
      const a=faces[i],b=faces[i+1],c=faces[i+2]
      const A=p[3*a+1]>y,B=p[3*b+1]>y,C=p[3*c+1]>y
      if(A===B && B===C){next.push(a,b,c);continue}
      const [u,v,w]=B===C?[a,b,c]:C===A?[b,c,a]:[c,a,b]
      const left=split(u,v),right=split(u,w)
      next.push(u,left,right,left,v,w,left,w,right)
    }
    faces=next
  }
  for(let i=0;i<p.length;i+=3){
    const s=p[i+1]-joint
    if(Math.abs(s)>.219||p[i+2]>3.08)continue
    const t=T.MathUtils.clamp((Math.abs(s)-.049)/.169,0,1)
    const recess=.071*(1-t*t*(3-2*t))
    const mag=Math.hypot(n[i],n[i+2])
    p[i]-=recess*n[i]/mag
    p[i+2]-=recess*n[i+2]/mag
    n[i+1]-=Math.sign(s)*mag*(.071/.169)*6*t*(1-t)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geometry.setIndex(faces)
  geometry.normalizeNormals()
  body.name='iPhone aluminium and antenna cover'
}

function housing(root,m) {
  // The upper aluminium and lower radio window share a continuously rounded
  // perimeter. UVs indexed by the physical Y coordinate keep the split level.
  const map=canvasMap(8,4096,()=>{})
  const metalMap=canvasMap(8,1024,c=>{
    c.fillStyle='#dfdfdf';c.fillRect(0,0,8,1024)
    c.fillStyle='#0a0a0a';c.fillRect(0,839,8,185)
  })
  metalMap.colorSpace=T.NoColorSpace
  // A fine bead-blast on the aluminium, and a smoother black RF cover.
  // Roughness alone varies with the grain; it does not tint the metal.
  const texture=canvasMap(768,1440,(c,w,h)=>{
    const pix=c.createImageData(w,h)
    let seed=371
    for(let i=0;i<w*h;i++){
      seed=Math.imul(seed,1664525)+1013904223>>>0
      const lower=i>w*h*.819
      pix.data.set([0,lower ? 72+(seed>>>28) : 164+(seed>>>28),0,255],i*4)
    }
    c.putImageData(pix,0,0)
  })
  texture.colorSpace=T.NoColorSpace
  const shellMat=finish(0xffffff,.576,.525,{map,metalnessMap:metalMap,roughnessMap:texture})
  // Use object-space speckle on the rounded side. The planar UVs
  // collapse into lines on end walls, unlike a bead-blasted surface.
  shellMat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 shellPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      shellPoint=position;`)
    shader.fragmentShader='varying vec3 shellPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 p=fract(floor(shellPoint*19.3)*vec3(.1321,.1671,.1743));
      p+=dot(p,p.yzx+21.42);
      float speckle=fract((p.x+p.y)*p.z)-.5;
      float fade=1.-smoothstep(1.46,4.62,length(fwidth(shellPoint))*19.3);
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float wash=1.-smoothstep(.04,.71,abs(ray.x+.37*ray.y+.145));
      float aluminum=smoothstep(-37.22,-36.55,shellPoint.y);
      // The rolled shoulder reflects a dark floor and a brighter wall.
      // Keep the flat centre matte and the RF cap reflection narrower.
      float edgeShade = (1.-smoothstep(-.18,.791,ray.z))*(1.-smoothstep(-.56,.39,ray.y));
      float wall=1.-smoothstep(.042,.384,abs(ray.y-.604));
      float edgeBand = 1.-smoothstep(.009,.271+fwidth(ray.y),abs(ray.y-.64));
      outgoingLight /= 1.+.264*outgoingLight;
      outgoingLight+=aluminum*diffuseColor.rgb*(.132+.162*wash+.148*speckle*fade);
      outgoingLight*=1.-(.114*(1.-smoothstep(.03,.58,ray.z))+.484*edgeShade)*aluminum;
      outgoingLight+=vec3(.972,.987,1.)*(.038*edgeBand*(1.-aluminum)+.109*wall*aluminum);
      outgoingLight/=1.+max(vec3(0.),outgoingLight-.56)*.913;
      #include <opaque_fragment>`).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=mix(.254,roughnessFactor,smoothstep(-37.22,-36.55,shellPoint.y));`)
  }
  const body=form(root,shellMat,0,0,61,115,10.29,[
    [-5.82,7.6],[-5.806,6.03],[-5.762,4.96],[-5.55,3.67],[-5.18,2.56],
    [-4.639,1.641],[-4.071,1.06],[-3.4,.564],[-2.61,.231],[-1.82,.046],
    [-.98,0],[2.91,.024],[3.14,.076],[3.26,.293],[3.27,.568],
  ],{exponent:2.14,steps:21,sideSteps:76})
  // The black antenna cover returns around each lower corner. Its leading
  // lip stands just proud of the bezel; the dock and speaker faces stay put.
  const {position}=body.geometry.attributes
  for(let i=0;i<position.count;i++){
    const x=position.getX(i), y=position.getY(i), z=position.getZ(i)
    const cap=1-T.MathUtils.smoothstep(y,-37.51,-36.52)
    const roll=T.MathUtils.smoothstep(Math.abs(x),20.21,30.5)
    const lip=T.MathUtils.smoothstep(z,-4.3,2.78)
    position.setX(i,x+.098*Math.sign(x)*cap*roll*lip)
  }
  body.geometry.computeVertexNormals()
  slab(root,m.dark,0,0,60.92,114.85,10.46,3.04,3.515,.167)
  const bezel=brightTrim()
  form(root,bezel,0,0,60.98,115.12,10.44,[
    [3.285,.247],[3.38,.031],[3.72,0],[4.17,.075],[4.62,.268],
    [5.03,.489],[5.361,.809],[5.54,1.182],[5.643,1.766],[5.695,2.187],
    [5.665,2.428],[5.53,2.546],[5.31,2.575],[3.64,2.58],
  ],{steps:24,exponent:2,hole:true})
  form(root,m.dark,0,0,56.1,110.1,7.9,[
    [4.95,0],[5.5,0],[5.582,.069],[5.57,.132],[5.46,.179],[4.95,.179],
  ],{steps:24,exponent:2,hole:true})
  function paint({color,edge}) {
    const c=map.image.getContext('2d')
    c.fillStyle=color;c.fillRect(0,0,8,4096)
    c.fillStyle='#e7eaf0'; c.fillRect(0,3354,8,3)
    c.fillStyle='#040508'; c.fillRect(0,3357,8,10)
    c.fillStyle=edge;c.fillRect(0,3367,8,729)
    map.needsUpdate=true
  }
  return {body,paint}
}

function back(root,m) {
  const shell=group(root,0,0,-5.8)
  shell.rotation.y=Math.PI
  // Polished inlay. The edge bevel and both faces catch the studio lights
  // independently from the bead-blasted back as the handset rotates.
  const fruit=new T.Shape(), leaf=new T.Shape()
  fruit.moveTo(252,166)
  fruit.bezierCurveTo(211,167,178,126,112,148)
  fruit.bezierCurveTo(6,184,-8,321,42,438)
  fruit.bezierCurveTo(76,521,119,576,169,568)
  fruit.bezierCurveTo(215,562,235,528,309,550)
  fruit.bezierCurveTo(369,576,392,574,444,502)
  fruit.quadraticCurveTo(479,459,496,411)
  fruit.bezierCurveTo(401,373,375,250,472,185)
  fruit.quadraticCurveTo(405,109,305,150)
  fruit.quadraticCurveTo(267,165,252,166)
  leaf.moveTo(245,126)
  leaf.bezierCurveTo(244,69,281,20,359,7)
  leaf.bezierCurveTo(358,65,312,128,245,126)
  const badge=new T.ExtrudeGeometry([fruit,leaf],{
    depth:1.2,bevelSize:2.4,bevelThickness:.75,bevelSegments:3,curveSegments:14,
  })
  badge.translate(-256,-288,0)
  const mirror=finish(0xe4ded6,.096,.96)
  mirror.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float d=ray.y+.63*ray.x;
      float light=smoothstep(.038,.063,d)*(1.-smoothstep(.102,.297,d));
      float fill=1.-smoothstep(.017,.114,abs(ray.x-.42));
      float sky=smoothstep(-.42,.38,ray.y-.19*ray.x);
      float bevel=1.-smoothstep(.75,.982,dot(normal,normalize(vViewPosition)));
      vec3 shade=mix(vec3(.041,.026,.019),vec3(.107,.083,.066),sky);
      vec3 image=.395*outgoingLight/(1.+outgoingLight)+shade;
      image+=vec3(.99,.95,.91)*(.817*light+.69*fill);
      outgoingLight=image*(1.-.712*bevel);
      #include <opaque_fragment>`)
  }
  const mark=mesh(shell,badge,mirror,0,27.36,.018)
  mark.scale.set(.027,-.0287,.027)
  const lettering=print(shell,canvasMap(1280,432,c=>{
    c.fillStyle='#fff';c.textAlign='center'
    c.font='500 148px Helvetica,Arial'; c.fillText('iPhone',640,118)
    c.font='35px Arial'
    c.fillText('Designed by Apple in California  Assembled in China   Model No. A1203',640,198,1180)
    c.fillText('FCC ID: BCG-A1203   Serial No. •••••••••••    IMEI No. •••••••••••••••',640,249,1190)
    c.strokeStyle=c.fillStyle;c.lineWidth=4
    c.beginPath(); c.roundRect(539,297,202,100,16); c.stroke()
    c.font='500 59px Arial';c.fillText('8GB',640,369)
  }),0,-28.61,.039,41.6,14.04)
  // The outer rim overlaps the start of the radiused shoulder. Extend
  // the lens seat inwards so it meets the gently curved metal there.
  const eye=group(shell,-22.87,47.36,.009)
  eye.userData.action='adapter'
  eye.scale.set(.928,.928,.88)
  disc(eye,m.dark,0,0,-.246,2.662,.726)
  // Keep the seat and the outer radius. Roll the silver lip further
  // inward over the black mask around the camera.
  torus(eye,finish(0xd5d3cb,.251,.62),0,0,.048,2.494,.248)
  disc(eye,m.ink,0,0,.104,2.273,.052)
  torus(eye,m.graphite,0,0,.153,1.75,.039)
  torus(eye,m.ink,0,0,.162,2.114,.039)
  cameraLens(eye,0,0,.13,1.41,.055,{color:0x1c1923,pupil:.537,reflection:.294})
  lens(eye,0,0,.27,4.438,4.438,2.219,.069,{reflection:.469})
  return lettering.material
}

function homeKey(mid,m) {
  const button=group(mid,0,-46.28)
  button.userData.action='home'
  // The dark backing follows the key. Leave clearance above the tray
  // when depressed and inside the bevel of the retaining aperture.
  disc(button,m.ink,0,0,4.739,5.74,.368).name='Home backing'
  const black=finish(0x030305,.24,.06)
  black.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      // Only the lower edge of the dish sees the bright overhead card in
      // a head-on view. The glint crosses the key when the phone turns.
      float d=ray.y+.019*ray.x;
      float light=smoothstep(-.037,.237,d)*(1.-smoothstep(.239,.41,d));
      light*=1.-smoothstep(.018,.357,abs(ray.x+.018));
      float side=1.-smoothstep(.055,.22,abs(abs(ray.x)-.71));
      vec3 glossy=outgoingLight/(1.+4.*outgoingLight);
      outgoingLight=.19*glossy+vec3(.99,.92,.91)*(.163*light+.027*side);
      #include <opaque_fragment>`)
  }
  black.customProgramCacheKey=()=>'iphone-home'
  const radius=5.675
  const dish=r=>5.286+.518*(r/radius)**2
  const rings=[[0,4.926],[radius-.048,4.926],[radius,5.765],[radius-.039,5.788]]
  for(let i=1;i<=24;i++){
    const r=radius*(1-i/24)
    rings.push([r,dish(r)])
  }
  const cap=new T.LatheGeometry(rings.map(([r,z])=>new T.Vector2(r,z)),120)
  mesh(button,cap.rotateX(Math.PI/2),black,0,0,0)
  const ink=new T.MeshBasicMaterial({color:0xa7a6a6})
  const mark=plate(button,ink,outline(0,0,3.96,3.96,.908),[outline(0,0,3.508,3.508,.672)],.004,.024,.005)
  // Long triangles would bridge the hollow of the dish. Subdivide the
  // four straight strokes as well as their rounded corners before bending.
  const raw=mark.geometry
  mark.geometry=new TessellateModifier(.19,8).modify(raw)
  raw.dispose()
  mark.name='Home square'
  const points=mark.geometry.attributes.position
  for(let i=0;i<points.count;i++){
    points.setZ(i,points.getZ(i)+dish(Math.hypot(points.getX(i),points.getY(i))))
  }
  return button
}

function front(root,m,map) {
  const mid=group(root)
  mid.userData.action='slide'
  slab(mid,m.dark,0,0,58.73,112.68,9.4,3.22,4.314,.227)
  const display=panel(mid,map,0,.07,4.492,49.32,73.98,{bits:8,obliquity:.814,margin:1.41})
  // The unpowered polarizer reflects more ceiling light towards the
  // receiver. The broad reflection moves off the face as it turns.
  display.material.fragmentShader=display.material.fragmentShader.replace(
    'gl_FragColor = vec4(mix(outputRGB,polar,unpowered.a),1.);',`
      float lampView=1.-smoothstep(.16,.86,abs(eye.x-.167)+.62*abs(eye.y));
      float reflection=.672+1.158*smoothstep(.079,.95,panelUV.y+.31*eye.y);
      reflection*=1.-.127*smoothstep(.08,.33,panelUV.y-.5)-.382*pow(1.-panelUV.y,6.);
      polar*=mix(1.,reflection,lampView);
      gl_FragColor=vec4(mix(outputRGB,polar,unpowered.a),1.);`)
  const window=outline(0,.07,52.494,77.135,.18)
  const opening=outline(0,0,55.58,109.58,7.67)
  // Keep the cut through the cover circular, even in an oblique macro view.
  const home=new T.Path(circle(0,-46.28,5.831).getPoints(36))
  const ear=outline(0,46.31,11.38,2.45,1.217)
  plate(mid,m.ink,opening,[window,home,ear],4.326,5.256,.056)
  plate(mid,m.graphite,outline(0,0,53.291,77.95,.34),[outline(0,.07,52.32,76.968,.13)],4.375,4.668,.028)
  const glass=lens(mid,0,0,5.783,55.65,109.65,7.685,.502,{steps:24})
  glass.material.uniforms.idleScreen=display.material.uniforms.unpowered
  glass.material.uniforms.aperture.value.set(26.247,38.568,.07)
  // Flat cover glass catches the broad ceiling diffuser. The original
  // Fresnel term still controls the reflectance at grazing angles.
  glass.material.fragmentShader='uniform vec4 idleScreen;\n'+glass.material.fragmentShader.replace(
    'float direct = studio(ray);',`
    float d=ray.y-.48*ray.x-.154;
    float skylight=(1.-smoothstep(.014,.205,abs(d)))*smoothstep(.58,.936,ray.z);
    // Broad upper reflection reveals the dark receiver slot. Its path
    // follows the window normal, so it slides away as the handset turns.
    float high=smoothstep(.008,.123,ray.y)*(1.-smoothstep(.137,.304,ray.y));
    float ceiling=high*smoothstep(.799,.961,ray.z)*(1.-smoothstep(.099,.584,abs(ray.x+.213)));
    float direct=studio(ray)*.213+skylight*3.58+ceiling*17.1;
    float bank=smoothstep(-.74,.84,localPoint.y/halfSize.y);
    direct*=mix(1.,.144+1.638*bank,idleScreen.a);`)
  const surface=group(mid,0,0,6.03)
  for(const shape of [home,ear]) cutOpening(glass,surface,shape,1.033)
  for(const wall of surface.children) wall.material=m.ink
  const button=homeKey(mid,m)
  slab(mid,m.ink,0,46.31,11.38,2.45,1.217,4.27,5.366,.09)
  const grille = canvasMap(525,91,c=>{
    c.fillStyle='#27272a';c.fillRect(0,0,525,91)
    for(let line=0;line<8;line++)for(let j=0;j<43;j++){
      const x=j*12.4+(line%2)*6, y=line*11.1+5
      c.fillStyle='#6c6c70';c.beginPath();c.arc(x,y+1,5,0,7);c.fill()
      c.fillStyle='#010101';c.beginPath();c.arc(x,y,4.8,0,7);c.fill()
    }
  })
  slab(mid,finish(0x686868,.588,.303,{map:grille,envMapIntensity:.25}),0,46.31,10.83,2.028,1.011,5.327,5.414,.032)
  // Pick at the cover, then continue the same ray to the LCD plane.
  // A slanted view otherwise selects the cell next to the visible one.
  const touch=mesh(mid,new T.PlaneGeometry(52.494,77.135),new T.MeshBasicMaterial({visible:false}),0,.07,5.951)
  touch.name='iPhone touch surface'
  const inv=new T.Matrix4(),direction=new T.Vector3()
  touch.raycast=function(ray,hits){
    const first=hits.length
    T.Mesh.prototype.raycast.call(this,ray,hits)
    if(first===hits.length)return
    direction.copy(ray.ray.direction).transformDirection(inv.copy(this.matrixWorld).invert())
    const offset=(display.position.z-this.position.z)/direction.z
    for(let i=first;i<hits.length;i++){
      const {uv}=hits[i]
      uv.set(.5+((uv.x-.5)*52.494+offset*direction.x)/49.32,
        .5+((uv.y-.5)*77.135+offset*direction.y)/73.98)
    }
  }
  let player=false, dialing=false, dialView=false
  touch.userData.action=(uv,state)=>{
    const x=uv.x*320,y=(1-uv.y)*480
    if(x<0||x>=320||y<0||y>=480)return ''
    if(player && y>365) return x<111?'prev':x>207?'next':'play'
    if(!state || dialing){
      const cell=dialCells.find(c=>x>=c.x && x<c.x+c.width && y>=c.y && y<c.y+c.height)
      return cell?.id ?? (y<94?'home':'')
    }
    if(x>238&&y>382) return 'play'
    return 'slide'
  }
  const buttons=new Map([['home',{key:button,depth:.19}]])
  for(const cell of dialCells)buttons.set(cell.id,{key:new T.Group(),depth:.1})
  const target=new T.Vector4()
  const press={value:0}
  display.material.uniforms.touchRect={value:target}
  display.material.uniforms.touchPressure=press
  display.material.fragmentShader='uniform vec4 touchRect; uniform float touchPressure;\n'+
    display.material.fragmentShader.replace('return floor(c * levels + .5) / levels;',`
      vec2 dxy=vec2(p.x,resolution.x-p.y)-touchRect.xy;
      if(touchPressure>0. && all(greaterThanEqual(dxy,vec2(0.))) && all(lessThan(dxy,touchRect.zw))){
        float t=dxy.y/touchRect.w;
        vec3 blue=mix(vec3(.11,.58,.98),vec3(.016,.19,.68),t);
        float ink=smoothstep(.36,.91,c.r);
        c=mix(c,mix(blue,vec3(1.),ink),touchPressure);
      }
      return floor(c * levels + .5) / levels;`)
  return {
    displaying(screen,number) {player=screen==='music';dialing=!!number},
    slide(t){dialView=t<.5},
    tick(){
      press.value=0
      if(player||!(dialView||dialing))return
      for(const c of dialCells){
        const b=buttons.get(c.id),level=-b.key.position.z/b.depth
        if(level>press.value){
          target.set(c.x,c.y,c.width,c.height)
          press.value=level
        }
      }
    },
    buttons
  }
}

function dock(root,body,m) {
  const foot=group(root,0,-57.5,.355)
  foot.rotation.x=Math.PI/2
  foot.userData.action='top'
  const hole=outline(0,0,24.36,4.682,.854)
  cutOpening(body,foot,hole,4.97)
  plate(foot,m.dark,hole,[outline(0,0,23.811,4.15,.71)],-5.11,-.079,.092)
  plate(foot,m.steel,outline(0,0,23.871,4.21,.693),[outline(0,0,23.45,3.86,.556)],-4.88,-.16,.06)
  slab(foot,m.ink,0,0,23.6,4,.59,-5.06,-4.71,.049)
  slab(foot,m.graphite,0,-.49,19.47,1.141,.16,-4.94,-.641,.074)
  const gold=finish(0xe4b769,.275,.817)
  for(let i=0;i<30;i++) {
    const x=(i-14.5)*.604
    slab(foot,gold,x,.079,.269,.122,.041,-3.843,-.723,.027,{steps:3})
    slab(foot,gold,x,-.007,.255,.262,.054,-.761,-.612,.031,{steps:3}).name='Dock contact ' + i
  }
  for(const s of [-1,1]){
    slab(foot,m.steel,s*10.85,.009,.51,1.72,.21,-4.03,-.686,.13)
    // Each group of holes is pierced right through the curved skin.
    // The original phone has five staggered rows per side, with the
    // speaker and microphone both backed by dark fabric.
    const section=group(foot,s*18.596,.184)
    const field=outline(0,0,11.65,4.23,.74)
    cutOpening(body,section,field,1.52)
    const holes=[]
    for(let row=0;row<5;row++) for(let i=0;i<5-row%2;i++) {
      holes.push(circle(s*((i-2)*2.25+(row%2)*1.125),(row-2)*.658,.393))
    }
    const dark=slab(section,m.ink,0,0,11.676,4.245,.728,-1.72,-.931,.073)
    const skin=plate(section,m.rim,field,holes,-.677,.004,.035)
    const a=skin.geometry.attributes.position
    for(let i=0;i<a.count;i++){
      const ox=Math.max(0,Math.abs(a.getX(i)+18.596*s)-20.21)
      const down=Math.max(0,a.getY(i)-.545)
      a.setZ(i,a.getZ(i)-ox*ox*.045-down*down*.081)
    }
    dark.name='Acoustic backing'
    skin.geometry.computeVertexNormals()
  }
}

function switches(root,body,m) {
  const head=group(root,0,57.5,.08)
  head.rotation.x=-Math.PI/2
  head.userData.action='jack'
  const jack=group(head,-18.94,.687)
  const power=group(head,18.71,0)
  // The socket and the sleep button both extend into the rolled ends
  // of the rail. Sample the uncut metal before subtracting either one.
  root.updateMatrixWorld(true)
  const ray=new T.Raycaster()
  ray.ray.direction.set(0,-1,0)
  function elevation(x,y){
    ray.ray.origin.set(x,61,head.position.z-y)
    return ray.intersectObject(body,false)[0].point.y-head.position.y
  }
  const buttonProfile=Array.from({length:33},(_,i)=>elevation(power.position.x+(i-16)*.4,0))
  const mouth=Array.from({length:128},(_,i)=>{
    const a=i*Math.PI/64
    return elevation(jack.position.x+3.44*Math.cos(a),jack.position.y+3.44*Math.sin(a))
  })
  cutOpening(body,jack,new T.Path(circle(0,0,3.44).getPoints(64)),5.09,null)
  const shell=new T.LatheGeometry([
    [3.462,-3.24],[3.462,-.036],[3.429,-.008],[3.363,-.045],
    [3.22,-.247],[2.739,-1.932],[2.595,-2.631],[2.589,-3.214],
  ].map(([r,z])=>new T.Vector2(r,z)),128).rotateX(Math.PI/2)
  const lip=shell.attributes.position
  for(let i=0;i<lip.count;i++){
    const t=Math.round(64*Math.atan2(lip.getY(i),lip.getX(i))/Math.PI)
    const z=lip.getZ(i)
    lip.setZ(i,z+mouth[(128+t)%128]*T.MathUtils.smoothstep(z,-2.645,-.248))
  }
  shell.computeVertexNormals()
  mesh(jack,shell,m.steel,0,0,0).name='iPhone sloping jack mouth'
  plate(jack,m.dark,circle(0,0,2.677),[circle(0,0,1.804)],-5.24,-2.79,.05)
  torus(jack,m.chrome,0,0,-2.772,1.907,.101)
  bore(group(jack,0,0,-2.8),1.769,9,true)
  const slot=group(head,-1.32,0)
  // The ejection hole is at the headset end of the tray.
  cutOpening(body,slot,outline(0,0,24.237,2.621,1.301),1.435)
  slab(slot,m.ink,0,0,24.349,2.721,1.351,-1.504,-1.247,.075).name='iPhone SIM tray backing'
  plate(slot,m.graphite,outline(0,0,24.242,2.629,1.302),
    [outline(0,0,23.967,2.468,1.217)],-1.195,-.018,.026)
  const tray=finish(0xc7cbd0,.448,.417)
  const soften=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight/=1.+max(vec3(0.),outgoingLight-.41)*1.46;
      #include <opaque_fragment>`)
  }
  tray.onBeforeCompile=soften
  m.rim.onBeforeCompile=soften
  plate(slot,tray,outline(0,0,23.741,2.263,1.124),
    [new T.Path(circle(-10.64,0,.781).getPoints(42))],-1.182,.021,.052)
    .name='iPhone SIM tray'
  plate(slot,m.dark,circle(-10.64,0,.693),[circle(-10.64,0,.638)],-1.247,-.136,.021)
  cutOpening(body,power,outline(0,0,11.787,2.59,1.289),2.112,m.ink)
  for(const part of [slab(power,m.dark,0,0,11.86,2.69,1.341,-1.383,-.468,.174),
    slab(power,m.rim,0,0,11.522,2.392,1.192,-.378,.448,.311)]){
    const source=part.geometry
    part.geometry=new TessellateModifier(.679,10).modify(source)
    source.dispose()
    const {position:p,normal:n}=part.geometry.attributes
    for(let i=0;i<p.count;i++){
      const u=16+p.getX(i)/.4,k=Math.floor(u)
      p.setZ(i,p.getZ(i)+T.MathUtils.lerp(buttonProfile[k],buttonProfile[k+1],u-k))
      const slope=(buttonProfile[k+1]-buttonProfile[k])/.4
      n.setX(i,n.getX(i)-slope*n.getZ(i))
    }
    part.geometry.normalizeNormals()
  }
  const side=group(root,-30.48,0,0)
  side.rotation.y=-Math.PI/2
  const mute=group(side,0,43.216)
  mute.userData.action='play'
  // On the original aluminium model the switch occupies the screen
  // half of a nearly square black recess when the ringer is on.
  mute.name='iPhone ringer switch'
  cutOpening(body,mute,outline(0,0,4.26,5.018,.962),.832,m.dark)
  slab(mute,m.ink,0,0,4.363,5.116,1.016,-.91,-.388,.124)
  slab(mute,m.dark,0,0,4.124,4.901,.909,-.49,-.048,.147)
  slab(mute,finish(0x191c21,.378,.153),.984,0,2.042,4.721,.821,-.163,.824,.368)
    .name='iPhone ringer tab'
  // Continuous first-generation rocker. The entire crown dips towards
  // the pivot; upper and lower halves retain independent touch actions.
  // Both photos put the two ends roughly 17 and 37 mm above the
  // centre of the body. Keep the cut, gasket and rocker concentric.
  const volume=group(side,0,26.89)
  const length=19.94
  const choose=uv=>uv.y>.5?'next':'prev'
  volume.userData.action=choose
  cutOpening(body,volume,outline(0,0,3.717,length+.401,1.78),.59)
  slab(volume,m.dark,0,0,3.77,length+.448,1.8,-.735,.101,.121)
  const cap=slab(volume,m.rim,0,0,3.306,length,1.637,-.293,.864,.347,{sideSteps:36})
  const p=cap.geometry.attributes.position
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i)
    const dip=1-T.MathUtils.smoothstep(Math.abs(p.getY(i)),.08,length*.365)
    p.setZ(i,z-.36*dip*T.MathUtils.smoothstep(z,.028,.591))
  }
  cap.geometry.computeVertexNormals()

}

function createPhone(map) {
  const root=new T.Group()
  const m={
    dark:finish(0x14161b,.45), ink:new T.MeshBasicMaterial({color:0x030405}),
    rim:finish(0x111217,.213,.22), chrome:finish(0xe2e3e6,.142,.91),
    steel:finish(0xa6a7aa,.246,.65), metal:finish(0xb5b8bf,.283,.48), graphite:finish(0x434752,.387,.41),
  }
  const {body,paint:paintShell}=housing(root,m)
  const controls=front(root,m,map)
  const lettering=back(root,m)
  function paint(finish) {
    paintShell(finish)
    lettering.color.set(finish.lettering??0x64676b)
  }
  dock(root,body,m)
  switches(root,body,m)
  antennaJoint(body)
  return {root,navLights:[],paint,...controls}
}

export const handset={
  id:'iphone', brand:'Apple', model:'iPhone', series:'Original · 2007', accent:'#2464a5',
  pixels:[320,480], finishes, createPhone, standby, mode,
  home:{pitch:-.157,yaw:.438,roll:-.168,zoom:1.112},
  controlIcon:'screen',detailIcons:['headphones','camera'],backlight:false,keyLabel:'触屏特写',
  hint:'点屏幕调出拨号盘，点 iPod 图标播放音乐。按圆形主屏幕键返回。',
  states:[{value:1,label:'返回主页'},{value:0,label:'拨号键盘',display:'dial'}],
  views:{
    lcd:{y:.07,z:4.48,width:66,height:95,open:1},
    keypad:{y:0,z:5.81,width:66,height:104,open:0,label:'拨号盘'},
    navigation:{y:-42.12,z:5.78,width:62,height:41,open:1,label:'主屏幕键'},
    top:{pitch:-1.527,y:-57.49,z:.34,width:68,height:32,open:1,label:'30 针接口'},
    jack:{pitch:1.524,roll:Math.PI,y:57.38,z:.21,width:65,height:33,open:1,label:'耳机与卡槽'},
    adapter:{yaw:Math.PI,y:2,z:-5.81,width:87,height:139,open:1,label:'金属背壳'},
  },
}
