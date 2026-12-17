import * as T from 'three'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { mesh, form, slab, group, finish, disc, torus, canvasMap } from '../parts.js'
import { cutOpening, outline, plate, circle } from '../openings.js'
import { glowMark } from './se-kit.js'
import { walkman } from './w800i-keys.js'

// On the W550 the outer land is a rounded square. Its inside edge rolls
// down into a circular, dark chromium cup. A single shared mesh avoids
// the intersecting circular trims that were visible in the four corners.
function turnedSquare(parent,material,sections) {
  const v=[], uv=[], faces=[], n=140
  for(let j=0;j<sections.length;j++){
    const [a,b,z,p=2]=sections[j]
    for(let i=0;i<n;i++){
      const t=2*Math.PI*i/n, x=Math.cos(t),y=Math.sin(t)
      const r=Math.pow(Math.abs(x/a)**p+Math.abs(y/b)**p,-1/p)
      v.push(x*r,y*r,z)
      uv.push(x*r/(2*sections[0][0])+.5,y*r/(2*sections[0][1])+.5)
      if(j) {
        const k=n*j+i,l=n*j+(i+1)%n
        faces.push(k-n,l-n,k,k,l-n,l)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return mesh(parent,geo,material,0,0,0)
}

export function metal(tone,brightness=1,grain=.07) {
  const material=finish(tone,.198,.81,{envMapIntensity:1.48})
  material.onBeforeCompile=program=>{
    program.uniforms.wBrightness={value:brightness}
    program.uniforms.wGrain={value:grain}
    program.vertexShader='varying vec3 partPoint,partAxis;\n'+program.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npartPoint=position;partAxis=normalMatrix[2];')
    program.fragmentShader='varying vec3 partPoint,partAxis; uniform float wBrightness,wGrain;\n'+program.fragmentShader.replace(
      '#include <opaque_fragment>',`
      vec3 v=normalize(vViewPosition),r=reflect(-v,normal);
      // The long white diffuser falls across one side of the concave
      // metal. Thin dark cards distinguish the knuckle from its seat.
      float h=r.x+.31*r.y+.012*partPoint.x;
      float l=r.y-.19*r.x+.011*partPoint.y;
      float strip=1.-smoothstep(.006,.074,abs(h-.102));
      float side=1.-smoothstep(.015,.061,abs(abs(h)-.568));
      float lamp=1.-smoothstep(.041,.257,abs(l-.214));
      float shadow=smoothstep(-.036,.06,l)*(1.-smoothstep(.109,.248,l));
      float edge=1.-abs(dot(normal,v));
      vec2 cell=floor(partPoint.xy*vec2(13.,17.));
      vec3 fleck=fract(cell.xyx*vec3(.1031,.11369,.13787));
      fleck+=dot(fleck,fleck.yzx+19.19);
      float noise=fract((fleck.x+fleck.y)*fleck.z)-.5;
      float textureScale=1.-smoothstep(.3,4.,length(fwidth(partPoint.xy*13.)));
      float brushed=smoothstep(.45,.72,diffuseColor.r);
      vec3 steel=diffuseColor.rgb*(.21+.29*smoothstep(-.43,.36,h)+.22*lamp+brushed*.265);
      vec3 glint=vec3(.934,.962,.994)*wBrightness*(.326*strip+.315*lamp+.96*side+.218*edge);
      vec3 image=(steel+glint+outgoingLight/(1.+outgoingLight)*.36)*(1.-(.71-.33*brushed)*shadow);
      image/=1.+.52*brushed*max(vec3(0.),image-.395);
      outgoingLight=image*(1.+wGrain*noise*textureScale)+totalEmissiveRadiance;
      #include <opaque_fragment>`)
  }
  return material
}

export const rockerGeometry={y:-28.884,xScale:.911,yScale:.924}

function directional(front,m,buttons,layers,glass) {
  const pad=group(front,0,rockerGeometry.y)
  // Relative to the soft-key split the centre of the photographed
  // rocker is 6 mm lower. Both the bore and control travel with it.
  pad.scale.set(rockerGeometry.xScale,rockerGeometry.yScale,1)
  pad.userData.action='play'
  const bore=group(pad,0,0,9.94)
  const opening=new T.Path()
  for(let i=0;i<=56;i++){
    const a=2*Math.PI*i/56
    opening[i?'lineTo':'moveTo'](6.653*Math.cos(a),6.653*Math.sin(a))
  }
  for(const shell of layers)cutOpening(shell,bore,opening,1.082)
  // Match the upper shoulder of the rocker, not the circular button
  // bore underneath it. The transparent sheet stops at the outer return.
  const lip=new T.Path()
  for(let i=0;i<=72;i++){
    const a=2*Math.PI*i/72,x=Math.cos(a),y=Math.sin(a)
    const r=(Math.abs(x/9.863)**3.54+Math.abs(y/9.68)**3.54)**(-1/3.54)
    lip[i?'lineTo':'moveTo'](x*r,y*r)
  }
  cutOpening(glass,bore,lip,.29,m.graphite)
  pad.name='W550i four-way rocker'
  const trim=metal(0x302d29,1.13,.143), throat=metal(0x1e1c1b,.117,.097)
  trim.roughness=.094
  trim.metalness=.94
  const finishRim=trim.onBeforeCompile
  trim.onBeforeCompile=program=>{
    finishRim(program)
    program.fragmentShader=program.fragmentShader.replace('#include <opaque_fragment>',`
      // A spun finish throws narrow radial lobes over the four flattened
      // sides of the key. The direction is measured against the light.
      float disk=length(partPoint.xy);
      vec2 a=normalize(vec2(dFdx(disk),dFdy(disk))+vec2(.0001));
      vec2 beam=normalize(vec2(.94,.31)+vec2(.54,-.81)*r.xy);
      float facing=abs(dot(a,beam));
      float band=1.-smoothstep(.009,.091,abs(facing-.949));
      float flag=1.-smoothstep(.006,.087,abs(facing-.641));
      float horizon=smoothstep(-.12,.06,partPoint.y*.127-.11*partPoint.x+r.y*.79);
      float rim=smoothstep(.12,.91,edge);
      // Narrow reflected cards turn on the rolled corners, above the
      // darker flag reflected in the flat shoulder of the chrome.
      float ribbon=1.-smoothstep(.014,.111,abs(r.y-.31*r.x-.076*partPoint.y-.061));
      float specLine=1.-smoothstep(.012,.064,abs(r.x+.19*r.y-.476));
      vec3 reflection=vec3(1.,.976,.924)*(.033+.054*horizon+.448*band+.364*rim+.425*ribbon+1.13*specLine);
      // Fine, aperiodic inclusions under the plated film. A regular
      // pattern here looks like a woven mesh on close inspection.
      float fine=1.-smoothstep(.42,3.39,length(fwidth(partPoint.xy*14.)));
      outgoingLight=(outgoingLight*.216+reflection)*(1.-flag*.77)*(1.+noise*fine*.244);
      #include <opaque_fragment>`)
  }
  trim.customProgramCacheKey=()=>'w550-steel-ring'

  turnedSquare(pad,m.gap,[
    [9.765,9.597,9.351,3.54],[9.798,9.61,9.839,3.54],
    [9.706,9.535,9.946,3.54],[9.279,9.304,9.97,3.38],[9.19,9.25,9.26,3.3],
  ])
  const rim=turnedSquare(pad,trim,[
    [9.52,9.39,9.47,3.36],[9.538,9.406,9.87,3.36],[9.486,9.352,10.049,3.35],
    [9.403,9.269,10.156,3.33],[9.233,9.095,10.195,3.34],[8.978,8.851,10.212,3.29],
    [8.306,8.22,10.226,2.96],[7.652,7.61,10.217,2.54],[7.094,7.09,10.19,2.23],
    [6.768,6.768,10.086,2.07],[6.637,6.637,10.016],[6.589,6.589,9.74],
  ])
  rim.name='W550i rolled chrome ring'
  // Inside the bowl the rim blocks the wide diffuser. A reflected
  // strip is still visible on the steep face nearest the centre key.
  const finishBowl=throat.onBeforeCompile
  throat.onBeforeCompile=shader=>{
    finishBowl(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rolled=smoothstep(6.08,6.53,length(partPoint.xy));
      float bevel=1.-smoothstep(4.32,4.62,length(partPoint.xy));
      outgoingLight*=.61+.35*rolled+.19*bevel;
      // At oblique incidence the turned bowl sees the diffuser above
      // the keys, while its recess stays dark in a head-on view.
      float wallReturn=1.-smoothstep(.54,.951,dot(normalize(partAxis),v));
      outgoingLight+=vec3(.259,.244,.22)*wallReturn*(.52+.486*lamp+.438*side);
      #include <opaque_fragment>`)
  }
  throat.customProgramCacheKey=()=>'w550-inner-chrome'
  const cup=turnedSquare(pad,throat,[
    [6.615,6.615,9.66],[6.604,6.604,10.026],[6.539,6.539,10.104],
    [6.419,6.419,10.126],[6.254,6.254,9.998],[5.986,5.986,9.831],
    [5.578,5.578,9.692],[5.116,5.116,9.621],[4.701,4.701,9.613],[4.433,4.433,9.737],
    [4.293,4.293,9.779],[4.19,4.19,9.716],[4.125,4.125,9.46],
  ])
  cup.name='W550i rocker bowl'
  disc(pad,m.gap,0,0,9.087,6.63,.42).name='W550i center well'
  // This lip continues down into the well. There is no solid material
  // behind the moving button within its press stroke.
  turnedSquare(pad,m.gap,[[4.161,4.161,9.677],[4.126,4.126,9.497],[4.126,4.126,9.251]])
  torus(pad,m.chrome,0,0,9.786,4.223,.075)
  const click=group(pad)
  click.scale.set(.974,.974,1)
  const centre=finish(0xcbd1d5,.272,.217,{envMapIntensity:1.46,map:canvasMap(320,320,(ctx,w,h)=>{
    const g=ctx.createRadialGradient(156,184,25,166,174,168)
    g.addColorStop(0,'#fdfdfb');g.addColorStop(.52,'#f1f3f5');g.addColorStop(.86,'#a1a8af');g.addColorStop(1,'#f8f6f3')
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
    for(let i=0;i<160;i++){
      ctx.strokeStyle=i%2?'#565f660f':'#ffffff0f'
      ctx.beginPath();ctx.arc(160,160,i,0,Math.PI*2);ctx.stroke()
    }
  })})
  // Silvered light guide underneath a separate clear resin crown. A
  // radial edge on the inner face stays visible through the curved top.
  const core=turnedSquare(click,centre,[
    [4.037,4.037,9.58],[4.011,4.011,9.97],[3.942,3.942,10.066],
    [3.812,3.812,10.169],[3.441,3.441,10.282],[2.955,2.955,10.364],
    [2.157,2.157,10.441],[1.206,1.206,10.486],[.001,.001,10.49],
  ])
  const c=core.geometry.attributes.position
  for(let i=0;i<c.count;i++){
    const h=c.getZ(i)
    c.setZ(i,h-.21*T.MathUtils.smoothstep(h,9.59,10.25))
  }
  core.geometry.computeVertexNormals()
  const resin=new T.MeshPhysicalMaterial({
    color:0xe2e7e9,roughness:.107,clearcoat:.93,clearcoatRoughness:.054,
    ior:1.49,transparent:true,opacity:.183,depthWrite:false,
  })
  resin.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 v=normalize(vViewPosition),r=reflect(-v,normal);
      float l=1.-smoothstep(.046,.171,abs(r.x-.24*r.y+.285));
      float edge=1.-abs(dot(v,normal));
      float reflection=1.-smoothstep(.009,.077,abs(r.y+.23*r.x-.202));
      diffuseColor.a+=.457*edge+.279*l+.117*reflection;
      outgoingLight+=vec3(.97,.99,1.)*(.534*l+.38*edge+.361*reflection);
      #include <opaque_fragment>`)
  }
  const dome=turnedSquare(click,resin,[
    [3.88,3.88,9.851],[3.825,3.825,10.063],[3.71,3.71,10.119],
    [3.472,3.472,10.227],[2.98,2.98,10.346],[2.177,2.177,10.427],
    [1.201,1.201,10.529],[.001,.001,10.56],
  ])
  dome.renderOrder=2
  torus(click,m.chrome,0,0,10.052,3.84,.093)
  buttons.set('play',{key:click,depth:.189})
}

// A polished return around each half-key, plus two genuinely separate
// capsule ends. The dark divider follows the joint in the larger panels.
// Crown the four silver caps. Use the same sag across the printed
// strokes, or a flat decal will cut through the raised press surface.
function crownKey(part,ink=false) {
  const old=part.geometry
  const g=ink?new T.PlaneGeometry(old.parameters.width,old.parameters.height,10,8):
    new TessellateModifier(.837,8).modify(old)
  part.geometry=g
  old.dispose()
  const {position,normal}=g.attributes
  for(let i=0;i<position.count;i++){
    const x=position.getX(i)+part.position.x,y=position.getY(i)+part.position.y
    const z=position.getZ(i),nz=normal.getZ(i)
    const f=ink?1:T.MathUtils.smoothstep(z,9.716,10.073)
    position.setZ(i,z+f*(.111-.0091*x*x-.00576*y*y))
    normal.setXY(i,normal.getX(i)+.0182*x*nz*f,normal.getY(i)+.01152*y*nz*f)
  }
  g.normalizeNormals()
}

// A shallow crown meets the return at r=2.25. The ink follows its
// actual parabola, including the edges of the globe and Walkman dot.
const stampZ=(x,y)=>10.209-.0194*(x*x+y*y)
function stampRoundKey(label){
  const prev=label.geometry,{width,height}=prev.parameters
  const g=label.geometry=new T.PlaneGeometry(width,height,28,21)
  prev.dispose()
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    p.setZ(i,stampZ(p.getX(i),p.getY(i))+.012-label.position.z)
  }
  g.computeVertexNormals()
}

export function controls(front,m,buttons,lights,layers,glass) {
  const chrome=metal(0xa4a4a3,.853,.093)
  const rolled=metal(0xa4a4a3,.853,.093)
  const rim=rolled.onBeforeCompile
  rolled.onBeforeCompile=shader=>{
    rim(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      // A diffused reflection, wider than a single pixel as the
      // cylindrical return turns edge-on. It follows the local arc.
      float radius=length(partPoint.xy);
      vec2 radial=normalize(vec2(dFdx(radius),dFdy(radius))+vec2(.000001));
      float beam=smoothstep(.331,.933,-radial.y+.134*radial.x);
      float broad=1.-smoothstep(.47,.96,abs(r.x+.328*r.y));
      float glancing=1.-smoothstep(.654,.971,dot(normalize(partAxis),v));
      outgoingLight=outgoingLight*.793+vec3(1.,.982,.93)*1.592*beam*(.46+.54*broad)*glancing;
      #include <opaque_fragment>`)
  }
  rolled.customProgramCacheKey=()=>'w550-shortcut-bead'
  const satin=metal(0xd4d4d1,.454,.158)
  const base=satin.onBeforeCompile
  satin.onBeforeCompile=shader=>{
    base(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float reflectedCard=1.-smoothstep(.02,.32,abs(l-.074*partPoint.y+.19*h-.197));
      float reflectedEdge=1.-smoothstep(.007,.095,abs(h+.028*partPoint.x-.16));
      outgoingLight=outgoingLight*(.093*edge+.903+.362*reflectedCard)+vec3(.163*reflectedEdge);
      #include <opaque_fragment>`)
  }
  satin.customProgramCacheKey=()=>'w550-key-plate'
  for(const s of [-1,1]){
    const pair=group(front,14.626*s,-22.918)
    pair.scale.set(.956,.974,1)
    pair.rotation.z=.019*s
    const seat=group(pair,0,0,9.933)
    for(const shell of layers)cutOpening(shell,seat,outline(0,0,6.739,13.836,3.35),.987)
    cutOpening(glass,seat,outline(0,0,7.051,14.102,3.516),.29,m.graphite)
    slab(pair,m.black,0,0,6.803,13.901,3.368,8.907,9.365,.084).name='W550i soft well'
    // Rolled edges on the fixed shell surround two separate plungers.
    // At full travel each cap still clears the black backing.
    form(pair,m.gap,0,0,6.935,13.999,3.446,[
      [9.313,.106],[9.698,0],[9.789,.052],[9.83,.147],[9.819,.24],[9.312,.256],
    ],{hole:true,exponent:2,steps:19})
    form(pair,chrome,0,0,6.719,13.748,3.342,[
      [9.334,.015],[9.79,.016],[9.852,.041],[9.878,.119],[9.829,.178],[9.34,.178],
    ],{hole:true,exponent:2,steps:19})
    slab(pair,m.gap,0,0,6.416,.561,.122,9.326,9.889,.053).name='W550i soft divider'
    for(const k of [-1,1]){
      const cap=group(pair,0,k*3.425)
      const action=k>0?s<0?'prev':'next':s<0?'exit':'clear'
      cap.userData.action=action
      const shape=k>0?[3.075,.14]:[.14,3.075]
      crownKey(slab(cap,satin,0,0,6.136,6.179,shape,9.579,10.118,.219,{exponent:2.07,steps:19}))
      const label=glowMark(cap,lights,'soft',0,.018,10.128,k>0?3.632:s<0?3.38:3.05,k>0?3.19:2.348,0x11131a,0xff7e07)
      label.material.userData.dimKeyLight=.037
      crownKey(label,true)
      if(k<0){
        label.material.map.dispose()
        label.material.map=canvasMap(245,160,c=>{
          c.fillStyle=c.strokeStyle='#fff'
          if(s<0){
            c.fill(new Path2D('M117 17L16 58L117 82V60H173V49H117Z'))
            c.lineWidth=10
            c.stroke(new Path2D('M160 54H188C234 54 232 123 188 123H44'))
          }else{
            c.lineWidth=16
            c.stroke(new Path2D('M177 43C159 0 63 0 63 80C63 160 154 160 177 117'))
          }
        })
      }
      buttons.set(action,{key:cap,depth:.137})
    }
    const control=group(front,s*14.814,-34.538)
    control.scale.set(.961,.961,1)
    control.userData.action=s>0?'play':'slide'
    control.userData.pressKey=s>0?'walkman-key':'globe-key'
    const opening=group(control,0,0,9.82)
    const socket=new T.Path(circle(0,0,2.897).getPoints(28))
    cutOpening(layers[0],opening,socket,.614)
    disc(control,m.black,0,0,9.366,2.954,.365).name='W550i switch bed'
    torus(control,m.gap,0,0,9.758,2.865,.127)
    const button=group(control)
    buttons.set(control.userData.pressKey,{key:button,depth:.118})
    const collar=turnedSquare(button,s<0?chrome:rolled,[
      [.001,.001,9.738],[2.568,2.568,9.738],[2.665,2.665,9.812],
      [2.675,2.675,9.94],[2.611,2.611,10.021],[2.528,2.528,10.054],
      [2.469,2.469,10.043],[2.407,2.407,9.987],[2.407,2.407,9.857],
      [.001,.001,9.857],
    ])
    collar.name='W550i rolled shortcut rim'
    const lens=satin.clone()
    lens.emissive.set(s<0?0xffcd32:0x3e1907)
    lens.userData.dimKeyLight=s<0?1.571:.045
    lens.emissiveIntensity=0
    lens.customProgramCacheKey=()=>'w550-round-key'
    lens.onBeforeCompile=shader=>{
      satin.onBeforeCompile(shader)
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float spread=1.-smoothstep(1.28,2.47,length(partPoint.xy-vec2(.02,.32)));
        float intensity=max(emissive.r,emissive.g);
        float domeCard=1.-smoothstep(.105,.426,abs(r.y-.36*r.x-.743));
        float radius=length(partPoint.xy);
        vec2 radial=normalize(vec2(dFdx(radius),dFdy(radius))+vec2(.000001));
        float edgeBand=smoothstep(1.962,2.312,radius);
        float edgeLight=1.-smoothstep(.057,.57,abs(r.y+.19*r.x-.112));
        // Scattering in the amber insert broadens the white reflection.
        // Keep its local contrast below that of the bare silver cap.
        float arcLight=smoothstep(.532,.946,-radial.y+.134*radial.x)*
          (1.-.914*smoothstep(.1,1.,intensity))*
          (1.-smoothstep(.654,.971,dot(normalize(partAxis),v)));
        outgoingLight+=vec3(.946,.967,1.)*(.389*domeCard*spread+
          edgeBand*(.787*edgeLight+1.932*arcLight));
        totalEmissiveRadiance*=.171+1.177*spread;
        outgoingLight=mix(outgoingLight,totalEmissiveRadiance,clamp(.81*intensity*spread,0.,1.));
        #include <opaque_fragment>`)
    }
    lights.push(lens)
    const crown=turnedSquare(button,lens,[
      [.001,.001,9.857],[2.356,2.356,9.857],[2.384,2.384,9.985],
      [2.373,2.373,10.042],[2.325,2.325,10.091],
      ...Array.from({length:13},(_,i)=>{
        const r=Math.max(.001,2.25*(1-i/12))
        return [r,r,stampZ(r,0)]
      }),
    ])
    crown.name='W550i shortcut crown'
    if(s>0){
      const mark=finish(0x1c1d20,.39,.068,{map:walkman('#fff'),alphaTest:.17,emissive:0xff7400,emissiveIntensity:0})
      mark.userData.dimKeyLight=.052
      stampRoundKey(mesh(button,new T.PlaneGeometry(3.539,1.782),mark,0,0,10.088))
      lights.push(mark)
    }
    else {
      const symbol=glowMark(button,lights,'globe',0,0,10.088,5.053,3.183,0x17191c,0xae5910)
      stampRoundKey(symbol)
      symbol.material.userData.dimKeyLight=1.267
    }
  }
  directional(front,m,buttons,layers,glass)
}

export function receiver(front,m,layers,glass) {
  const ear=group(front,0,35.265,9.706)
  ear.scale.set(.915,.851,1)
  const shape=outline(0,0,12.822,3.764,.33,1.879)
  for(const shell of layers)cutOpening(shell,ear,shape,1.73)
  cutOpening(glass,ear,outline(0,0,13.52,4.345,.463,2.112),.093,m.graphite)
  plate(ear,m.graphite,outline(0,0,13.211,4.03,.37,2.007),[outline(0,0,12.457,3.587,.325,1.779)],-1.55,.043,.066)
  slab(ear,m.black,0,0,12.77,3.742,[.296,1.762],-1.75,-.528,.1).name='W550i receiver cavity'
  const holes=[]
  for(let j=0;j<4;j++){
    const y=(j-1.5)*.827
    for(let i=-6;i<=6;i++){
      const x=(i+(j%2?.25:-.25))*.966
      if(Math.abs(x)>5.61 || (j===0&&Math.abs(x)>5.03))continue
      holes.push(circle(x,y,.383))
    }
  }
  const meshMetal=finish(0xdad8cc,.283,.46,{envMapIntensity:1.354})
  // The top return shades the first row more strongly than the last.
  meshMetal.onBeforeCompile=shader=>{
    shader.vertexShader='varying float slotY;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nslotY=position.y;')
    shader.fragmentShader='varying float slotY;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      outgoingLight*=1.-.48*smoothstep(.32,1.86,slotY);
      #include <opaque_fragment>`)
  }
  const grille=plate(ear,meshMetal,outline(0,0,12.44,3.61,.31,1.632),holes,-.502,-.281,.029)
  grille.name='W550i receiver grille'
}
