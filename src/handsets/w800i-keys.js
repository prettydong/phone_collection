import * as T from 'three'
import { group, mesh, canvasMap, print, slab, disc, finish, form } from '../parts.js'
import { figures } from './se-kit.js'
import { locator } from './key-locator.js'
import { rollHighlights } from './coat-highlights.js'

export function walkman(color) {
  return canvasMap(360,183,c=>{
    c.fillStyle=color
    c.fill(new Path2D('M6 70C6 37 56 29 59 71C62 107 95 98 93 56C91 -2 161 -4 164 46C167 96 205 88 205 46C205 -9 284 -13 284 40C284 66 268 81 241 85C212 89 227 164 177 164C127 164 158 88 119 89C87 90 109 166 74 166C36 166 62 110 28 100C12 95 6 89 6 70Z'))
    c.beginPath(); c.arc(312,135,43,0,7); c.fill()
  })
}

function stencil(i,lit) {
  return canvasMap(510,206,c=>{
    c.fillStyle=lit?'#000':'#fff'
    c.fillRect(0,0,510,206)
    // The service marks in the last row transmit less orange than the
    // central numerals. Keep them visible as the light guide warms up.
    // The strongest light in the photograph falls on the two inner
    // edges of a row. On the right column it reaches 6 and 9 more
    // strongly than the alphabet next to them. Unlit ink stays dark.
    const strength=[.15,.563,.391,.241,.76,.774,.227,.745,.753,.14,.411,.436][i]
    const ink=lit?'rgb('+Math.round(255*strength)+','+Math.round(52*strength)+',2)':'#28232a'
    if (lit) {
      const glow=c.createRadialGradient(227,106,34,228,106,219)
      glow.addColorStop(0,'#551403')
      glow.addColorStop(1,'#150300')
      c.fillStyle=glow;c.fillRect(0,0,510,206)
      c.shadowColor='#ff4c00'; c.shadowBlur=13
    }
    c.fillStyle=c.strokeStyle=ink
    c.save()
    c.translate(i===0?128:121,56)
    c.scale(1.79,1.82)
    c.lineWidth=6.317; c.lineCap='square'; c.lineJoin='round'
    c.stroke(new Path2D(figures[i===9?10:i===10?0:i===11?11:i+1]))
    c.restore()
    if(lit){
      const side=[.37,.49,.158,.527,.676,.246,.659,.638,.219,.302,.32,.17][i]
      c.fillStyle=c.strokeStyle='rgb('+Math.round(255*side)+','+Math.round(52*side)+',2)'
    }
    c.lineWidth=6;c.lineJoin='round'
    const letters=['','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ'][i]
    if (letters) {
      c.save(); c.translate(248,134); c.scale(.942,1)
      c.font='500 81px "Arial Narrow",Arial'
      c.fillText(letters,0,0,221)
      c.restore()
    } else if(i===0) {
      c.strokeRect(254,79,73,49)
      c.stroke(new Path2D('M255 80L290 107L326 80 M348 118H394'))
      for(const x of [348,394]){c.beginPath();c.arc(x,106,12,0,7);c.stroke()}
    } else if(i===9) {
      c.font='bold 50px Arial';c.fillText('a/A',242,121,73)
      c.stroke(new Path2D('M337 107H392M337 107V125M354 107V121M392 94H413V120H392Z'))
    } else if(i===10) {
      c.lineWidth=9
      c.stroke(new Path2D('M280 103H325M302 80V126'))
    } else {
      c.lineWidth=7
      c.stroke(new Path2D('M237 101V120H299V101 M351 118V75L399 90V130 M332 89L419 111'))
      for(const [x,y] of [[339,122],[387,135]]){
        c.beginPath(); c.ellipse(x,y,15,9,-.3,0,7); c.fill()
      }
    }
  })
}

function digits(parent,m,buttons) {
  const bed=group(parent,0,-29.66)
  const translucent=new T.MeshPhysicalMaterial({
    color:0xf5f9ff,roughness:.12,metalness:.05,opacity:.096,transparent:true,
    clearcoat:1,clearcoatRoughness:.077,depthWrite:false,ior:1.49,
  })
  const narrow=finish(0x383841,.419,.139)
  for(const [i,letter] of [...'123456789*0#'].entries()) {
    const col=i%3-1,row=Math.floor(i/3)
    const x=col*12.114,y=(1.5-row)*6.237
    const r=col<0?[.231,2.38,2.38,.231]:col>0?[2.38,.231,.231,2.38]:.23
    const curve=u=>-.189*row/3*((u+x)/18.1)**2
    const key=group(bed,x,y)
    key.name='W800i '+letter
    key.userData.action='key:'+letter
    slab(bed,m.shadow,x,y,12.109,5.034,r,8.795,9.068,.079,{curve})
    slab(bed,narrow,x,y,12.085,4.933,r,8.91,9.09,.064,{curve})
    const material=rollHighlights(finish(0xe3edf5,.281,.045,{
      emissive:0xffffff,emissiveIntensity:0,emissiveMap:stencil(i,true),map:stencil(i,false)
    }),.635,.936)
    // The pale light guide has a diffuse orange halo. In a dim room
    // isolate the printed openings so the halo cannot mask the strokes.
    material.userData.lowLightRadiance=`mix(
      .14*totalEmissiveRadiance,
      vec3(.825,.218,.004)*emissive+.19*totalEmissiveRadiance,
      1.-smoothstep(.046,.72,diffuseColor.g)
    )`
    // Leave room above the dark backing for the full .186 mm stroke.
    form(key,material,0,0,11.902,4.669,r,[
      [9.318,.081],[9.342,.008],[9.374,.031],[9.406,.125],
      [9.45,.237],[9.502,.462],[9.536,.71],[9.549,1.126],
    ],{curve,steps:16,exponent:2.08})
    // A clear cap follows the ivory light guide. The ink shines through
    // the middle and the upper lip catches the rectangular studio lights.
    const cap=form(key,translucent,0,0,11.949,4.709,r,[
      [9.324,.007],[9.408,.009],[9.472,.072],[9.58,.188],
      [9.643,.38],[9.668,.57],[9.691,1.091],
    ],{curve,steps:16,exponent:2.08})
    cap.renderOrder=2
    if(i===4)for(const s of [-1,1])locator(cap,m.pearl,s*5.104,0,.382,.167)
    buttons.set(key.userData.action,{key,material,depth:.186})
  }
  print(parent,walkman('#ed4a02'),0,-44.534,9.053,8.298,4.111)
}

// Long, fine strokes in the nickel finish. The map is filtered at a
// distance so the grain never turns into glitter on a moving handset.
function brushedKeys() {
  const grain=canvasMap(512,256,c=>{
    c.fillStyle='#ececec'
    c.fillRect(0,0,512,256)
    let seed=800
    const rand=()=> (seed=seed*16807%2147483647)/2147483647
    for(let i=0;i<3400;i++){
      c.fillStyle=rand()>.47?'#ffffff86':'#38302816'
      c.fillRect(512*rand(),340*rand()-84,.4+rand(),7+rand()*94)
    }
  })
  // The broad faces reflect the dark part of the room. A narrow strip
  // crosses each convex shoulder as the handset is rotated.
  const metal=finish(0x797373,.142,.924,{map:grain,envMapIntensity:1.021,vertexColors:true})
  metal.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float q=ray.x + .24*ray.y;
      float wall=1.-smoothstep(.031,.205,abs(q+.319));
      float strip=1.-smoothstep(.002,.014,abs(q-.154));
      float ceiling=1.-smoothstep(.019,.123,abs(ray.y-.142));
      float shoulder=smoothstep(.106,.327,length(normal.xy));
      outgoingLight=outgoingLight/(1.+.57*outgoingLight)
          +vec3(.96,.98,1.)*(.007+.045*wall+.133*strip+.048*ceiling
          +shoulder*(.106+.34*wall+.611*strip+.279*ceiling));
      #include <opaque_fragment>`)
  }
  return metal
}

// Roll the shoulders and bow the face continuously across each key.
// The inner corner of a soft key turns inward to follow the joystick seat.
function crown(key,metal,w,h,corners,z,notch=false) {
  // Allow the whole skirt to travel .114 mm above the fixed deck.
  // The profile starts just below the rolled shoulder at each corner.
  const cap=form(key,metal,0,0,w,h,corners,[
    [9.301,.074],[9.321,.012],[z-.271,.014],[z-.159,.053],
    [z-.073,.14],[z-.023,.264],[z-.005,.406],[z,.65],
  ],{steps:16,sideSteps:10,exponent:2})
  cap.name='W800i cap'
  const {position,normal,uv}=cap.geometry.attributes
  const kx=.13/(w*.5)**2, ky=.084/(h*.5)**2
  if(notch) {
    for(let i=0;i<position.count;i++){
      const dx=corners[2]-w/2-position.getX(i)
      const dy=corners[2]-h/2-position.getY(i)
      if(dx< -1e-5 || dy< -1e-5) continue
      const inset=corners[2]-Math.hypot(dx,dy)
      position.setXY(i,dy-w/2+inset,dx-h/2+inset)
      uv.setXY(i,(dy+inset)/w,(dx+inset)/h)
    }
    cap.geometry.computeVertexNormals()
  }
  // The turned-over edge is polished smooth after brushing.
  const reflectance=[]
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),depth=position.getZ(i)
    const t=T.MathUtils.smoothstep(depth,z-.53,z-.27)
    position.setZ(i,depth-t*(kx*x*x+ky*y*y))
    const brightness=T.MathUtils.lerp(2.36,notch ? .804 : 1,T.MathUtils.smoothstep(depth,z-.073,z-.005))
    reflectance.push(brightness,brightness,brightness)
    const nz=normal.getZ(i)
    normal.setXY(i,normal.getX(i)+2*kx*x*nz*t,normal.getY(i)+2*ky*y*nz*t)
  }
  cap.geometry.setAttribute('color',new T.Float32BufferAttribute(reflectance,3))
  return cap
}

function joystick(stick,m,buttons) {
  // Turn the orange lip, recessed socket and raised cap from radial
  // sections. Adjacent profiles share a seam instead of overlapping rings.
  function turn(parent,material,section) {
    const profile=section.map(([r,z])=>new T.Vector2(r,z))
    mesh(parent,new T.LatheGeometry(profile,112).rotateX(Math.PI/2),material,0,0,0)
  }
  const nickel=finish(0xafaead,.219,.897,{envMapIntensity:1.15})
  const polished=finish(0xe3e6eb,.221,.79,{envMapIntensity:1.21})
  const lip=new T.MeshPhysicalMaterial({roughness:.195,clearcoat:.95,clearcoatRoughness:.073})
  lip.color=m.accent.color
  // A dark rolled bezel is visible outside the fine orange inlay.
  const bezel=finish(0x49403c,.174,.887,{envMapIntensity:1.13})
  turn(stick,bezel,[[3.787,9.369],[3.724,9.482],[3.628,9.567],[3.552,9.593]])
  turn(stick,lip,[[3.552,9.593],[3.477,9.606],[3.321,9.563]])
  turn(stick,nickel,[[3.321,9.563],[3.272,9.601],[3.226,9.603],[3.178,9.554],
    [3.08,9.463],[2.967,9.435],[2.81,9.428],[2.682,9.445],[2.589,9.529]])
  turn(stick,m.graphite,[[2.589,9.529],[2.513,9.49],[2.472,9.447],[2.16,9.44]])
  // This post and the dedicated Walkman key issue the same command,
  // but have separate moving parts and separate return springs.
  const post=group(stick)
  post.userData.action='play'
  post.userData.pressKey='joystick'
  buttons.set('joystick',{key:post,depth:.185})
  disc(post,m.graphite,0,0,9.697,2.194,.06)
  const head=group(post,0,0,.298)
  head.scale.set(.952,.952,1)
  turn(head,nickel,[[2.282,9.408],[2.31,9.642],[2.292,9.923],[2.237,10.249]])
  turn(head,polished,[[2.237,10.249],[2.2,10.42],[2.104,10.529],
    [2.007,10.568],[1.901,10.583],[1.771,10.566],[1.641,10.49],[1.586,10.421]])
  const face=finish(0x403f44,.233,.526,{envMapIntensity:.83})
  turn(head,face,[[1.586,10.421],[1.536,10.495],[1.486,10.578],[1.28,10.69],
    [.931,10.786],[.53,10.851],[.22,10.874],[0,10.879]])
}

function controls(parent,m,buttons,navLights) {
  const base=group(parent)
  const metal=brushedKeys()
  // There is an unplated strip of exposed plastic between the ranks.
  slab(base,m.graphite,0,-4.55,35.25,8.393,[3.313,.254],8.805,9.145,.087)
  for(const s of [-1,1]){
    slab(base,m.graphite,s*11.966,-12.567,11.242,5.537,s<0?[.104,.103,2.977,.116]:[.103,.104,.116,2.977],8.81,9.127,.067)
  }
  // The pad print must follow the shallow crown. Flat artwork would
  // stand noticeably above the metal near the ends of the strokes.
  function conform(mark,cap){
    mark.name='W800i legend'
    const {width:w,height:h}=mark.geometry.parameters
    mark.geometry.dispose()
    const geo=mark.geometry=new T.PlaneGeometry(w,h,18,10)
    const pos=geo.attributes.position
    // Project onto the triangulated metal instead of the ideal parabola:
    // the two disagree at the shallow facets near the logo's outer edge.
    const ray=new T.Raycaster(), hits=[]
    const point=new T.Vector3(), down=new T.Vector3(0,0,-1)
    cap.updateWorldMatrix(true,false)
    mark.updateWorldMatrix(true,false)
    const inverse=mark.matrixWorld.clone().invert()
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i).applyMatrix4(mark.matrixWorld)
      point.z+=1
      hits.length=0
      ray.set(point,down)
      ray.intersectObject(cap,false,hits)
      if(hits.length)pos.setZ(i,hits[0].point.applyMatrix4(inverse).z+.012)
    }
    geo.computeVertexNormals()
  }
  function glyph(key,map,w,h,z,x,y) {
    const led=finish(0x6c2410,.237,.24,{map,alphaTest:.247,emissive:0xa32b01,emissiveIntensity:0})
    const face=new T.Mesh(new T.PlaneGeometry(w,h),led)
    face.position.set(x,y,z)
    key.add(face)
    navLights.push(led)
    return face
  }
  function bind(key,action,depth=.114) {
    key.userData.action=action
    buttons.set(action,{key,depth})
  }
  for (const s of [-1,1]) {
    const soft=group(base)
    const upper=group(soft,s*10.875,-4.567)
    upper.scale.x=s
    crown(upper,metal,12.925,8.063,[3.33,.185,2.421,.154],9.82,true)
    slab(soft,m.chrome,s*11.572,-5.485,6.642,.722,.359,9.662,9.839,.056)
    glyph(soft,canvasMap(260,40,c=>{
      c.fillStyle='#fff'; c.beginPath(); c.roundRect(5,3,250,34,17); c.fill()
    }),6.389,.632,9.853,s*11.572,-5.485)
    bind(soft,s<0?'prev':'next')
    const lower=group(base,s*11.975,-12.546)
    const corners=s<0?[.164,.169,2.691,.191]:[.169,.164,.191,2.691]
    const returnCap=crown(lower,metal,10.946,5.236,corners,9.799)
    const glyphMap=canvasMap(280,160,c=>{
      c.fillStyle=c.strokeStyle='#fff'; c.lineWidth=13
      if(s<0) c.fill(new Path2D('M96 64L38 39L96 13V31H166C246 31 252 134 161 134H52V118H162C224 118 220 47 165 47H96Z'))
      else c.stroke(new Path2D('M174 51Q171 14 140 14Q104 14 104 80Q104 143 140 143Q170 143 174 109'))
    })
    conform(glyph(lower,glyphMap,4.162,2.151,9.813,0,0),returnCap)
    bind(lower,s<0?'exit':'clear')
  }
  const player=group(base,0,-3.376)
  bind(player,'play')
  slab(player,m.graphite,0,0,8.683,6.036,.28,9.301,9.544,.108)
  slab(player,m.steel,0,0,8.233,5.706,.287,9.42,9.701,.155)
  slab(player,m.chrome,0,0,7.659,5.08,.274,9.626,9.745,.053)
  const musicCap=crown(player,metal,7.39,4.79,[.235,.235,.235,.235],10.014)
  const musicMark=glyph(player,walkman('#fff'),5.034,2.437,10.027,0,0)
  musicMark.material.color.set(0xac3909)
  musicMark.material.emissive.set(0xa33402)
  conform(musicMark,musicCap)
  const stick=group(base,0,-12.11)
  slab(stick,m.groove,0,.083,12.75,11.177,[2.162,.177],8.88,9.167,.109)
  slab(stick,m.white,0,.083,12.674,11.099,[2.11,.168],9.062,9.411,.163)
  joystick(stick,m,buttons)
}

export function keyboard(root,m,buttons,navLights) {
  digits(root,m,buttons)
  controls(root,m,buttons,navLights)
}
