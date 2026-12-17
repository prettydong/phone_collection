import * as T from 'three'
import { slab,group,finish,canvasMap,disc,torus,form,mesh } from '../parts.js'
import { outline,plate } from '../openings.js'

// Boundaries taken relative to the four corners of the LCD. Each successive
// column bends further around the handgrip. The digits stay near the centre
// of each cap even when the outer edge is substantially wider.
function grid(u,v) {
  return [24.18+u*8.66-(.17+.701*u)*v*v, v*(7.591+.687*u)]
}

// Moulded clear polycarbonate over the rocker and both raised gaming keys.
// The crown is an actual turned part. Its steep return reflects a second,
// foreshortened view of the pearl insert at the edge of the rocker.
function dome(parent,x,y,z,radius,height,rocker=false) {
  const section=[
    [.93,-.08],[.98,-.04],[1,.04],[.998,.17],[.986,.31],[.958,.45],
    [.91,.57],[.84,.67],[.735,.76],[.62,.835],[.50,.896],[.375,.942],
    [.25,.974],[.125,.993],[0,1],
  ].map(([r,h])=>new T.Vector2(r*radius,h*height))
  const geometry=new T.LatheGeometry(section,112)
  geometry.rotateX(Math.PI/2)
  const {uv,position}=geometry.attributes
  for(let i=0;i<position.count;i++) {
    uv.setXY(i,.5+.5*position.getX(i)/radius,.5+.5*position.getY(i)/radius)
  }
  const resin=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    defines:rocker?{ROCKER:1}:{},
    vertexShader:`
      varying vec3 sight, localEye, surface;
      varying vec2 face;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        sight=-p.xyz;
        localEye=sight*mat3(modelViewMatrix);
        surface=normalMatrix*normal;
        face=2.*uv-1.;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 sight, localEye, surface;
      varying vec2 face;
      void main(){
        vec3 n=normalize(surface), eye=normalize(sight), local=normalize(localEye);
        vec3 ray=reflect(-eye,n);
        float angle=clamp(dot(n,eye),0.,1.);
        float fresnel=.049+.951*pow(1.-angle,5.);
        float r=length(face);
        // The dark rim and the two studio cards move independently.
        float side=dot(ray,normalize(vec3(.77,.32,.49)));
        float strip=dot(ray,normalize(vec3(-.53,.76,.45)));
        float broad=smoothstep(.71,.996,side);
        float glint=smoothstep(.939,.987,side);
        float top=smoothstep(.906,.969,strip);
        float edge=smoothstep(.80,.99,r);
        float right=abs(ray.x-.32-.15*ray.y);
        float card=(1.-smoothstep(.029,.045,right))*(1.-smoothstep(.07,.23,abs(ray.y-.055)))*smoothstep(.61,.75,ray.z);
        float arc=(1.-smoothstep(.038,.073,abs(ray.y-.70-.17*ray.x)))*smoothstep(.51,.63,ray.z);
        vec3 shade=vec3(.035,.036,.054);
        float opacity=.048+edge*.38;
        #ifdef ROCKER
          // Approximate the underside image in the rolled peripheral wall.
          // At oblique angles the visible arc moves to the far side.
          vec2 radial=face/max(r,.001);
          float band=smoothstep(.788,.865,r)*(1.-smoothstep(.973,1.,r));
          vec2 image=radial*(.607+1.46*(.896-r))-.092*local.xy;
          vec2 xy=abs(image);
          float crossArm=1.-smoothstep(.223,.28,min(xy.x,xy.y));
          float orange=1.-smoothstep(.093,.125,length(vec2(max(xy.x,xy.y)-.60,min(xy.x,xy.y))));
          float bounce=.778*band*crossArm*smoothstep(.003,.24,dot(local.xy,radial)+.025);
          shade=mix(shade,mix(vec3(.74,.72,.66),vec3(.92,.15,.016),orange),bounce);
          opacity+=bounce*.5;
        #endif
        float light=1.-exp(-fresnel*(.24+2.75*broad+18.1*glint+14.1*top+9.9*card+2.3*arc));
        #ifndef ROCKER
          float rim=1.-smoothstep(.032,.174,abs(ray.x-.22*ray.y-.642));
          float lightbox=1.-smoothstep(.073,.29,abs(ray.y+.52*ray.x+.536));
          opacity+=.22*edge;
          light=1.-(1.-light)*exp(-fresnel*(9.4*rim+6.7*lightbox)*smoothstep(.36,.86,r));
        #endif
        float a=opacity+(1.-opacity)*light;
        vec3 color=mix(shade,vec3(.94,.97,1.),light/a);
        gl_FragColor=vec4(color,a);
        #include <colorspace_fragment>
      }`,
  })
  resin.userData.keySkin=true
  const part=mesh(parent,geometry,resin,x,y,z)
  part.renderOrder=4
  return part
}

function keyFace(parent,material,w,h,shape,depth=11.02,stencilSize=[7.85,8.46]) {
  // Carry the arch across the whole skewed cap. A single triangle fan
  // here creates six apparent facets in a moving reflection.
  const geo=form(parent,material,0,0,w,h,.53,[
    [9.12,.193],[9.587,0],[depth-.475,.013],[depth-.248,.061],
    [depth-.125,.14],[depth-.064,.274],[depth-.013,.492],
    ...Array.from({length:10},(_,i)=>[depth,.71+i*(Math.min(w,h)*.48-.71)/9]),
  ],{steps:6,sideSteps:12}).geometry
  const p=geo.attributes.position
  const [cx,cy]=shape(.5,.5)
  for(let i=0;i<p.count;i++) {
    const a=p.getX(i)/w,b=p.getY(i)/h
    const [x,y]=shape(.5+a,.5+b)
    const arch=.134*(1-4*a*a)+.106*(1-4*b*b)
    // Preserve the bowed front. Shorten the underside so the cap can
    // descend without crossing the rigid black surround at z=9.8.
    const t=p.getZ(i),bow=.45*(Math.abs(x)/51)**4
    const shoulder=depth-.125
    const capHeight=z=>z-bow+arch*T.MathUtils.smoothstep(z,9.53,depth)
    const z=t>=shoulder?capHeight(t):
      T.MathUtils.lerp(10.146,capHeight(shoulder),(t-9.12)/(shoulder-9.12))
    p.setXYZ(i,x,y,z)
    // The stencil is pad-printed after moulding. Its baseline stays straight
    // even on the most skewed corner of the keypad.
    geo.attributes.uv.setXY(i,(x-cx)/stencilSize[0]+.5,(y-cy)/stencilSize[1]+.5)
  }
  geo.computeVertexNormals()
  const guideLight=material.onBeforeCompile
  const lightKey=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>lightKey+'-qd-clear-shoulder'
  material.onBeforeCompile=shader=>{
    guideLight(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float arc=abs(ray.x+.36-.41*ray.y);
      float card=(1.-smoothstep(.05,.112,arc))*smoothstep(.54,.67,ray.y);
      float roll=smoothstep(.16,.29,length(normal.xy));
      float lamp=(1.-smoothstep(.016,.154,abs(ray.y+.23*ray.x-.07)));
      float edge=1.-smoothstep(.0,.16,abs(normal.z));
      outgoingLight*=1.-.37*edge;
      float strip=1.-smoothstep(.026,.153,abs(ray.x+.23*ray.y-.509));
      outgoingLight+=vec3(.87,.92,1.)*(.213*card*roll+.184*lamp*roll+.21*strip*roll);
      #include <opaque_fragment>`)
  }
}

const numbers=['1','2','3','4','5','6','7','8','9','*','0','#']
const abc=['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','','']
function stencil(i,lit) {
  const pale=i%3!==1, highlighted=i===4||i===6
  return canvasMap(348,340,c=>{
    const base=lit?'#000':pale?'#e4e3d9':'#111019'
    c.fillStyle=base
    c.fillRect(0,0,348,340)
    c.save()
    c.translate(174,156)
    c.scale(highlighted?1.075:1.08,1.067)
    if(highlighted) {
      c.lineWidth=4
      c.strokeStyle=lit?'#8d4118':pale?'#d29462':'#b2663c'
      c.beginPath();c.ellipse(0,9,143,127,0,-2.08,3.93);c.stroke()
    }
    c.fillStyle=c.strokeStyle=lit?(pale?'#bb4c0c':'#ff6914'):highlighted?'#ff873c':pale?'#13131a':'#fcfaf3'
    c.lineJoin=c.lineCap='round'
    c.textAlign='center'
    if(highlighted) {
      c.fill(new Path2D(i===4
        ? 'M-41 -88H63L58 -72H-23L-28 -58H36Q53 -58 49 -43L42 -24Q38 -10 24 -10H-62L-57 -26H18L24 -42H-57Z'
        : 'M-46 -88H57L52 -72L2 -45L-10 -10H-38L-21 -56L9 -72H-51Z'))
    } else {
      c.font='italic 500 100px Arial'
      c.save(); c.scale(1.49,.862); c.fillText(numbers[i],0,-11); c.restore()
    }
    c.font='italic 500 69px "Trebuchet MS",Arial'
    c.save(); c.scale(1.25,.94); c.fillText(abc[i],0,85,202); c.restore()
    c.lineWidth=8
    if(i===0){
      const path=new Path2D('M-50 85H50')
      for(const x of [-46,46]){path.moveTo(x+27,58);path.arc(x,58,27,0,6.29)}
      c.stroke(path)
    }
    if(i===10)c.fill(new Path2D('M-20 4H20L14 23H-31ZM-8 34C-66 36-68 100-12 100C38 100 59 41 17 36L4 52C29 54 16 90-9 90C-42 90-28 53 0 52Z'))
    if(i===11)c.stroke(new Path2D('M-27 60L0 28L27 60H13V94H-13V60Z'))
    c.restore()
  })
}

function wings(root,m) {
  const face=group(root)
  const surround=new T.Shape()
  surround.moveTo(-26.12,26.36)
  surround.bezierCurveTo(-53.2,22.48,-57.65,1.63,-42.48,-16.77)
  surround.quadraticCurveTo(-37.5,-21.5,-32.9,-24.42)
  surround.quadraticCurveTo(0,-31.45,33.1,-24.39)
  surround.quadraticCurveTo(38,-22.4,41.35,-19.52)
  surround.quadraticCurveTo(59.84,0,41.35,19.52)
  surround.quadraticCurveTo(38,22.4,33.1,24.39)
  surround.quadraticCurveTo(4,30.79,-26.12,26.36)
  const charcoal=finish(0x181821,.291,.058)
  plate(face,charcoal,surround,[outline(0,0,37.17,43.74,.356)],7.91,9.8,.113)
  // The left crescent flows into the upper trim without a joint.
  const band=new T.Shape()
  band.moveTo(-26.12,25.94)
  band.bezierCurveTo(-52.68,22.09,-57,1.8,-42.165,-16.497)
  band.lineTo(-35.953,-16.08)
  band.bezierCurveTo(-45.73,1.59,-39.89,19.35,-30.95,22.21)
  band.bezierCurveTo(-19.32,26.54,14.63,27.83,29.02,22.57)
  band.lineTo(32.78,24.05)
  band.quadraticCurveTo(4,30.37,-26.12,25.94)
  plate(face,m.silver,band,[],9.29,9.84,.113)
  const trim=new T.Shape()
  trim.moveTo(-32.66,-24.08)
  trim.quadraticCurveTo(0,-31.02,32.78,-24.05)
  trim.lineTo(29.02,-22.57)
  trim.quadraticCurveTo(0,-29.36,-30.37,-22.82)
  trim.closePath()
  plate(face,m.silver,trim,[],9.29,9.84,.113)
  for(const s of [-1,1]){
    const insert=new T.Shape()
    insert.moveTo(-19.86,-18.83)
    insert.bezierCurveTo(-19.85,-23.46,-30.611,-16.44,-31.279,-7.78)
    insert.bezierCurveTo(-32.225,1.08,-34.051,17.873,-22.27,20.43)
    insert.quadraticCurveTo(-19.86,21.031,-19.86,18.321)
    insert.closePath()
    const wing=plate(face,m.inset,insert,[],9.29,9.884,.126)
    wing.scale.x=s
    slab(face,m.silver,s*22.68,0,.465,32.68,.22,9.718,9.967,.118)
  }
}

function pad(root,m,buttons) {
  const control=group(root,-35.892,7.02)
  disc(control,m.dark,0,0,9.695,9.572,.744)
  torus(control,m.chrome,0,0,10.336,9.241,.144)
  disc(control,m.graphite,0,0,10.048,9.135,.191)
  const travel=group(control)
  buttons.set('rocker',{key:travel,depth:.061})
  const rocker=group(travel,0,0,10.38)
  // A radial mesh gives the translucent rocker a smooth crown across the
  // centre as well as at the four lobes. The dots follow its local slope.
  const pearl=finish(0xf2f1e9,.35,.159)
  const cross=form(rocker,pearl,0,0,16.42,16.42,8.21,[
    [-.07,.2],[.12,0],[.878,0],[1.06,.055],[1.151,.169],[1.2,.36],
    ...Array.from({length:12},(_,i)=>[1.21,.53+i*.63]),
  ],{exponent:2,steps:36})
  const xyz=cross.geometry.attributes.position
  for(let i=0;i<xyz.count;i++){
    const x=xyz.getX(i),y=xyz.getY(i),z=xyz.getZ(i)
    const scale=.75+.20*Math.tanh(1.94*Math.cos(4*Math.atan2(y,x))+.22)
    const dist=scale*scale*(x*x+y*y)
    const curve=.0103*dist+.28*Math.exp(-dist*.116)
    xyz.setXYZ(i,x*scale,y*scale,z-(z>.12?curve:0))
  }
  cross.geometry.computeVertexNormals()
  const rgb=new T.BufferAttribute(new Float32Array(3*xyz.count),3)
  for(let i=0;i<xyz.count;i++){
    const shade=.71+.29*T.MathUtils.smoothstep(Math.hypot(xyz.getX(i),xyz.getY(i)),.6,5.6)
    rgb.setXYZ(i,shade,shade,shade)
  }
  cross.geometry.setAttribute('color',rgb)
  pearl.vertexColors=true
  for(let i=0;i<4;i++){
    const q=group(rocker)
    q.rotation.z=i*Math.PI/2
    // The compass dots are coloured plastic, outside the keypad guide.
    const dot=finish(0xfa7325,.253,.069)
    disc(q,dot,5.463,0,.866,.97,.149).rotation.y=.112
  }
  // The four contacts and the central press sit under one clear circular cap.
  const cap=dome(rocker,0,0,0,9.005,1.658,true)
  cap.userData.pressKey='rocker'
  rocker.userData.symbian = 2.6
  cap.userData.action=uv=>{
    const x=uv.x-.5,y=uv.y-.5
    if(Math.hypot(x,y)<.143) return 'play'
    if(Math.abs(x)>Math.abs(y)) return x>0?'next':'prev'
    return y<0?'exit':'play'
  }
  const cup=group(root,-26.44,-4.03)
  const select=group(cup)
  select.userData.action='play'
  disc(cup,m.dark,0,0,10.046,3.32,.642)
  torus(cup,m.chrome,0,0,10.343,3.112,.128)
  const check=canvasMap(256,256,c=>{
    c.fillStyle='#f6f5ee'; c.fillRect(0,0,256,256)
    c.translate(43,46); c.scale(.867,.867)
    c.fillStyle='#514d43'
    c.fill(new Path2D('M34 114Q72 102 92 137Q108 88 171 52Q169 97 108 152L80 151Q67 127 34 114'))
  })
  const mirror=finish(0xe1e1db,.158,.822,{map:check,envMapIntensity:1.72})
  form(select,mirror,0,0,5.906,5.906,2.953,[
    [10.608,.138],[10.665,0],[10.715,.063],[10.871,.216],[11.018,.414],
    [11.121,.65],[11.108,.874],[11.036,1.201],[10.898,1.682],
    [10.778,2.18],[10.727,2.793],
  ],{exponent:2,steps:20})
  buttons.set('play',{key:select,depth:.192})
}

// Each border is shared between adjacent function keys. The outside ends
// converge into the swept chrome trim at the two tips of the rubber shell.
function softKey(root,buttons,id,label,pale,coords,ink) {
  const key=group(root)
  key.userData.action=id
  key.userData.pressKey=id+'-'+label
  key.userData.symbian=label==='call'?(id==='exit'?'END':'CALL'):
    label==='bar'?(id==='prev'?'LSK':'RSK'):{menu:'MENU',C:'CLEAR'}[label]
  const symbol=lit=>canvasMap(352,201,c=>{
    c.fillStyle=lit?'#000':pale?'#ebe9e1':'#191922'; c.fillRect(0,0,352,201)
    c.fillStyle=c.strokeStyle=lit?(label==='call'?id==='exit'?'#be4311':'#469736':pale?'#bb500c':'#ffac42'):ink||'#ece9e6'
    c.lineWidth=9
    if(label==='call') {
      c.fill(new Path2D('M108 112C113 42 239 42 244 112L213 123L206 101Q173 72 146 101L139 123Z'))
      if(id==='exit'){ c.beginPath(); c.arc(176,119,16,0,2*Math.PI); c.fill() }
    }
    if(label==='menu') {
      c.save()
      c.translate(174,103);c.rotate(.643);c.scale(.646,.518);c.translate(-90,-115)
      c.lineWidth=21
      c.stroke(new Path2D('M42 115C24 111 11 88 18 49Q25 17 79 31M124 106C184 118 165 208 104 205'))
      c.fill(new Path2D('M95 28L144 24L153 76L106 83Z'))
      c.beginPath();c.arc(53,175,37,0,2*Math.PI);c.fill()
      c.restore()
    }
    if(label==='bar'){
      c.translate(176,100)
      c.rotate(id==='prev'?.49:-.49)
      c.fillRect(-67,-10,134,20)
    }
    if(label==='C') c.fill(new Path2D('M214 57H150Q131 57 131 76V116Q131 135 150 135H214V117H157Q152 117 152 112V80Q152 75 157 75H214Z'))
    if(label==='pencil')c.stroke(new Path2D('M121 66L137 46L211 119L219 151L192 139ZM143 77L195 129'))
  })
  const material=finish(0xffffff,.255,.13,{map:symbol(false),emissiveMap:symbol(true),emissive:0xffffff,emissiveIntensity:0})
  if(label!=='call')guide(material,pale?1.32:.71)
  buttons.set(key.userData.pressKey,{key,material,depth:.124})
  keyFace(key,material,9,5,(u,v)=>{
    const [a,b,c,d,e,f,g,h]=coords
    const s=.018+.964*u,t=.028+.944*v
    return [(a*(1-s)+c*s)*t+(g*(1-s)+e*s)*(1-t),(b*(1-s)+d*s)*t+(h*(1-s)+f*s)*(1-t)]
  },10.58,label==='call'?[10.35,5.71]:[8.27,5.2])
}

// Photo of the QD at night shows a hot spot at C and on 0, with
// substantially less light on 3/6/9. The pale printed legends on the
// black keys transmit the same orange as the rest of the dial pad.
function guide(material,gain) {
  material.userData.lowLightRadiance='totalEmissiveRadiance*vec3('+gain.toFixed(3)+',.40,.29)'
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float guidePower=smoothstep(.015,.692,emissive.r);
      float stroke=texture2D(emissiveMap,vEmissiveMapUv).r;
      vec3 enamel=max(outgoingLight-totalEmissiveRadiance,vec3(0.));
      outgoingLight=enamel*(1.-.86*guidePower*smoothstep(.008,.43,stroke))+totalEmissiveRadiance;
      #include <opaque_fragment>`)
  }
}

export function keyboard(root,m,buttons) {
  wings(root,m)
  pad(root,m,buttons)
  for(let i=0;i<12;i++){
    const row=Math.floor(i/3), col=i%3
    const key=group(root)
    key.userData.action='key:'+numbers[i]
    const mat=finish(0xffffff,col===1?.179:.235,col===1?.096:.187,{
      map:stencil(i,false),emissive:0xffffff,emissiveIntensity:0,emissiveMap:stencil(i,true),
    })
    guide(mat,[.898,.683,.624,1.013,.613,.693,.951,.547,.613,1.035,.946,.92][i])
    keyFace(key,mat,8.53,9,(u,v)=>grid(col+.018+u*.964,1-row+.019+v*.962))
    if(i===4||i===6){
      const [x,y]=grid(col+.5,1.5-row)
      const z=11.169-.45*(x/51)**4
      dome(key,x,y+.112,z,3.336,.853)
    }
    buttons.set(key.userData.action,{key,material:mat,depth:.211})
  }
  softKey(root,buttons,'play','menu',false,[-39,-7.5,-31,-7.4,-27.6,-15.7,-35.68,-16.03])
  softKey(root,buttons,'prev','bar',false,[-35.68,-16.03,-27.6,-15.7,-23.6,-19.98,-30.4,-22.7])
  softKey(root,buttons,'play','call',true,[-42.2,-16.6,-35.68,-16.03,-30.4,-22.7,-32.81,-24.1],'#556326')
  for(const s of [-1,1]){
    const pts=[grid(0,2),grid(1,2),grid(2,2),grid(3,2)]
    const path=coords=>s===1?coords:[coords[6],-coords[7],coords[4],-coords[5],coords[2],-coords[3],coords[0],-coords[1]]
    softKey(root,buttons,s<0?'next':'clear',s<0?'bar':'pencil',false,path([20,19.9,29,22.4,...pts[1],...pts[0]]))
    softKey(root,buttons,s<0?'exit':'clear',s<0?'call':'C',true,path([29,22.4,33,24,...pts[3],...pts[1]]),s<0?'#b54815':'#202026')
  }
}
