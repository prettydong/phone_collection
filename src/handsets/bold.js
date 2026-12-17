import * as T from 'three'
import { mesh, form, group, print, finish, canvasMap, disc, slab, torus } from '../parts.js'
import { plate, outline, cutOpening, circle } from '../openings.js'
import { usb, miniB, bore } from '../ports.js'
import { panel, lens } from '../handset.js'
import { cameraLens } from './compact-optics.js'
import { acousticCloth } from './acoustic-cloth.js'
import { berries, standby, mode } from './bold-screen.js'

const finishes = [
  { name:'曜石黑',color:'#111015',band:'#dfe2ea' },
  { name:'咖啡棕',color:'#624333',band:'#d6bfa0' },
  { name:'绛紫红',color:'#621937',band:'#aaa1a6' },
]
const bend = x => 2.96*(x/30)**2

function label(symbol,alt,num,right) {
  return canvasMap(symbol==='space'?630:210,207,(c,w,h)=>{
    c.fillStyle='#000'
    c.fillRect(0,0,w,h)
    c.fillStyle=c.strokeStyle='#eeeefb'
    c.lineWidth=6
    c.textAlign='center'
    function number(str,x,y){
      c.save()
      c.scale(1.184,1)
      c.fillText(str,x/1.184,y)
      c.restore()
    }
    if (symbol==='0') {
      c.fillStyle='#ee281d';c.font='bold 80px Arial';number('0',50,101)
    } else if (symbol.length===1) {
      c.font='italic bold 78px Arial'
      c.fillText(symbol,w*(right ? .445 : .55),174)
      if(symbol==='$'){
        c.fillStyle=c.strokeStyle='#e62a26'
        c.fill(new Path2D('M106 42H126L145 26V87L126 72H106Z'))
        c.stroke(new Path2D('M158 33Q181 56 158 80M172 20Q208 55 172 93'))
      }
    } else if (symbol==='shift') {
      c.stroke(new Path2D('M79 77L105 42L131 77H118V95H92V77Z'))
      c.font='bold 57px Arial';c.fillText('aA',105,146)
    } else if (symbol==='del') {
      c.font='bold 54px Arial';c.fillText('del',104,85)
      c.fill(new Path2D('M149 127H96V117L61 135L96 153V143H149Z'))
    } else if (symbol==='enter') c.fill(new Path2D('M151 79V105Q151 127 131 127H107V139L72 120L107 98V109H129Q134 109 134 104V79Z'))
    else {
      c.font=symbol==='space'?'italic bold 75px Arial':'bold 54px Arial'
      c.fillText(symbol,w*.5,125)
    }
    if (alt) {
      c.font=num?'bold 79px Arial':'bold 74px Arial'
      c.fillStyle=num?'#fa342b':'#fff'
      if(alt==='*'){
        c.strokeStyle=c.fillStyle;c.lineWidth=8
        c.stroke(new Path2D('M32 54H78M44 35L66 73M44 73L66 35'))
      } else if(num) number(alt,48,85)
      else c.fillText(alt,right?143:55,85)
    }
  })
}

// A rolled edge catches the overhead strip along the entire arc.
function fret(parent,metal,y,z,span=30,r=.285) {
  const curve = new T.QuadraticBezierCurve3(
    new T.Vector3(-span,y+bend(span),z),
    new T.Vector3(0,y-bend(span),z),
    new T.Vector3(span,y+bend(span),z))
  mesh(parent,new T.TubeGeometry(curve,44,r,20,false),metal,0,0,0)
}

// Fret faces are concave on the low edge. A centre fan would bridge
// the gap to the corner keys, so triangulate the full bent outline.
function fretOutline(halfWidth,r,curve=bend){
  return {curve,steps:7,bottomEdge:(d,y)=>Array.from({length:31},
    (_,i)=>[(i-15)*(halfWidth-Math.max(d,r))/16,y])}
}

// The top and bottom lines of all keys on a row are samples of one arc.
// Each face twists slightly towards the thumb of the corresponding hand.
function keyboard(root,m,buttons) {
  const deck = group(root,0,-19.13,6.53)
  deck.name = 'QWERTY deck'
  const rows = [
    ['QWERTYUIOP'.split(''),['#','1','2','3','(',')','_','-','+','@']],
    [['A','S','D','F','G','H','J','K','L','del'],['*','4','5','6','/',':',';',"'",'"']],
    [['alt','Z','X','C','V','B','N','M','$','enter'],['','7','8','9','?','!',',','.','']],
    [['shift','0','space','sym','shift'],[],[7.36,6.68,20.05,6.68,7.36]],
  ]
  for(const [row,[symbols,alts,widths]] of rows.entries()) {
    const y=-row*7.69
    const contour=fretOutline(30.04,.22)
    if(row<3) {
      slab(deck,m.steel,0,y-3.88,60.08,.58,.22,.035,.72,.16,contour)
      fret(deck,m.chrome,y-3.88,.67)
    }
    if(row===3) fret(deck,m.steel,y-3.721,.049,21.1,.085)
    let left=widths ? -24.065 : -30
    symbols.forEach((symbol,i)=>{
      const w=widths?.[i]??6, x=left+w/2
      left += w
      const key=group(deck,x,y)
      const action = {del:'clear',enter:'exit',space:'key: ',shift:'caps',alt:'alt',sym:'key:.'}[symbol] || 'key:'+symbol
      key.name = symbol
      key.userData.action=action
      if(symbol==='shift'&&i===4)key.userData.pressKey='caps2'
      const alt=alts[i], number=!!alt&&/^[1-9]$/.test(alt)
      const led=label(symbol,alt,number,x>0)
      const ink=canvasMap(led.image.width,207,()=>{})
      const c=ink.image.getContext('2d')
      c.fillStyle='#0f0f12'
      c.fillRect(0,0,ink.image.width,207)
      c.globalCompositeOperation='screen'
      c.drawImage(led.image,0,0)
      c.globalCompositeOperation='source-over'
      const material=finish(0xffffff,.191,.082,{map:ink,emissive:0xffffff,emissiveMap:led,emissiveIntensity:0})
      material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 surface=outgoingLight-totalEmissiveRadiance;
          // Avoid clipping the glossy flanks into white seams between keys.
          float legend=smoothstep(.048,.31,max(diffuseColor.r,diffuseColor.b));
          surface/=1.+surface*mix(2.31,.394,legend);
          vec3 dir=reflect(-normalize(vViewPosition),normal);
          float gloss=1.-smoothstep(.014,.128+fwidth(dir.x),abs(abs(dir.x)-.262-.306*dir.y));
          float crown=smoothstep(.244,.778,dir.y);
          float edge=smoothstep(.008,.105,min(vMapUv.x,1.-vMapUv.x));
          surface*=mix(.37,1.,max(edge,legend));
          surface+=vec3(.622,.585,.517)*crown*gloss*(1.-legend)*edge;
          outgoingLight=surface+totalEmissiveRadiance;
          #include <opaque_fragment>`)
      }
      const curve = u=>bend(x+u)
      const r = row===3 ? [ .53,.53,i===0?3:.76,i===4?3:.76 ] : .392
      const cap=form(key,material,0,0,w-.108,7.044,r,[
        [.316,.13],[.382,.01],[.431,0],[.64,.068],[.793,.191],[.908,.445],[.977,1.052],[.983,1.92],
      ],{curve,steps:6})
      const {position:p,normal:n}=cap.geometry.attributes
      for(let j=0;j<p.count;j++) {
        const u=p.getX(j), v=p.getY(j)
        const tilt = Math.sign(x)*u/(w/2)
        const edge = tilt - .075*(v-bend(x+u))
        // Analytic slopes keep highlights continuous across the
        // triangulated crown and its transition to the key flank.
        const roll=.295*tilt + .332*Math.cos(edge*2.73)
        const z=p.getZ(j), k=(z-.316)/(.983-.316)
        p.setZ(j,z+roll*k)
        const dt=Math.sign(x)/(w/2)
        const dr=-.332*2.73*Math.sin(edge*2.73)
        const du=k*(.295*dt+dr*(dt+.075*5.92*(x+u)/900))
        const dv=k*dr*(-.075)
        n.setXY(j,n.getX(j)-du*n.getZ(j),n.getY(j)-dv*n.getZ(j))
      }
      cap.geometry.normalizeNormals()
      if(alt==='5'){
        // On the Vodafone layout the raised pip is between the red
        // digit and D. Locate it on the actual sloping cap.
        key.updateWorldMatrix(true,true)
        const point=key.localToWorld(new T.Vector3(.416,bend(x+.416)+.161,3))
        const hit=new T.Raycaster(point,new T.Vector3(0,0,-1)).intersectObject(cap,false)[0]
        const q=key.worldToLocal(hit.point)
        const pip=mesh(key,new T.SphereGeometry(.289,24,12),finish(0x212126,.26,.187),
          q.x,q.y,q.z-.024)
        pip.scale.z=.715
        pip.name='Bold D tactile dot'
      }
      buttons.set(action+(symbol==='shift'&&i===4?'2':''),{key,material,depth:.225})
    })
  }
}

function navigation(root,m,buttons,navLights) {
  const row=group(root,0,-8.145,6.54)
  // Keep the call keys and trackball surround on the same black moulding
  // as the screen mask. Only the outer bed follows the body colour.
  const functionKey=m.key.clone()
  functionKey.color.set(finishes[0].color)
  functionKey.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight*=1.-.51*smoothstep(.14,.77,abs(normal.x));
      #include <opaque_fragment>`)
  }
  slab(row,m.dark,0,0,60.24,13.07,.85,-.41,.12,.14,
    fretOutline(30.12,.85,(u,v)=>bend(u)*(.5-v/13)))
  slab(row,m.steel,0,-6.91,60.29,.645,.23,.018,.61,.2,fretOutline(30.145,.23))
  fret(row,m.chrome,-6.91,.591,30.1,.318)
  for(const s of [-1,1]) {
    for(const outer of [false,true]){
      const x=s*(outer?24.11:9.13)
      const key=group(row,x,0)
      const action=outer ? (s===1?'exit':'play'):(s===1?'clear':'play')
      key.userData.action=action
      const curve=(u,v)=>bend(u+x)*(.5-v/13)
      const cap=slab(key,functionKey,0,0,outer?11.48:18.091,13.016,.34,.331,.74,.24,{curve})
      if(!outer){
        // The two inner keys move independently around the stationary
        // trackball seat. Keep the cut wall on the moving key.
        const slot=group(key,-x,.08,.899)
        cutOpening(cap,slot,new T.Path(circle(0,0,4.236).getPoints(48)),.581,m.dark)
      }
      const logo=canvasMap(240,170,c=>{
        c.lineCap='round';c.lineWidth=12
        c.strokeStyle=c.fillStyle='#f8fbff'
        if(outer) {
          c.lineWidth=15
          c.strokeStyle=s===1?'#e04c45':'#91cc4e'
          c.stroke(new Path2D('M37 83Q37 51 78 51H171Q209 51 209 83L182 79M37 83L63 79'))
          if(s===1) c.stroke(new Path2D('M119 70V106M95 89A30 30 0 1 0 143 89'))
        } else if (s===1) {
          c.stroke(new Path2D('M108 46H151C218 46 218 126 151 126H91'))
          c.fill(new Path2D('M33 46L115 19V59Z'))
        } else berries(c,47,37,147,'#fff')
      })
      const symbol=finish(0xd8d8d8,.734,.014,{
        map:logo,transparent:true,depthWrite:false,emissiveMap:logo,emissive:0xc1c1c1,emissiveIntensity:0
      })
      mesh(key,new T.PlaneGeometry(7.32,4.935),symbol,outer?0:s*3.22,outer ? .72 : -.12,.749)
      navLights.push(symbol)
      // Back and End share commands with the keyboard's Del and Enter,
      // but have their own mechanical travel and pressure feedback.
      key.userData.pressKey=outer?(s<0?'green-call':'red-call'):(s<0?'play':'back-key')
      buttons.set(key.userData.pressKey,{key,depth:.16})
    }
  }
  const bezel=group(row,0,.08,.74)
  form(bezel,functionKey,0,0,10.5,10.5,5.25,[[0,0],[.276,.36],[.472,1],[.418,1.77],[.283,2.202],[.002,2.45]],{exponent:2,hole:true})
  plate(row,m.dark,circle(0,.08,4.1),[circle(0,.08,2.776)],.55,.97,.045)
  disc(row,m.ink,0,.08,.651,2.781,.232)
  torus(row,m.chrome,0,.08,1.04,3.328,.221)
  torus(row,m.steel,0,.08,1.24,3.134,.144)
  torus(row,m.dark,0,.08,1.17,2.876,.194)
  // A frosted core catches light at its rim under the polished skin.
  const ball=new T.MeshPhysicalMaterial({
    color:0x544030, roughness:.417, metalness:.012, clearcoat:.421,
    clearcoatRoughness:.261, sheen:.197, sheenColor:0xe3e4ed,
    emissive:0xc5e3ff,emissiveIntensity:0
  })
  ball.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
      vec3 r=reflect(-normalize(vViewPosition),normal);
      float gleam=pow(max(0.,dot(r,normalize(vec3(-.37,.59,1.)))),106.);
      float glow=smoothstep(.094,.682,edge)*(1.-smoothstep(.57,1.,edge));
      outgoingLight+=vec3(.061,.052,.044)*glow+vec3(.091,.085,.072)*gleam+vec3(.023,.025,.037)*edge*edge;
      #include <opaque_fragment>`)
  }
  const carriage=group(row)
  // A spherical cap protrudes through the capture ring. Its lower
  // edge clears the dark seat through the entire click travel.
  const radius=2.84,centre=2.653-radius
  const g=new T.SphereGeometry(radius,72,32,0,2*Math.PI,0,Math.acos((.913-centre)/radius))
  const sphere=mesh(carriage,g.rotateX(Math.PI/2),ball,0,.08,centre)
  sphere.name='Bold trackball crown'
  sphere.userData.action='play'
  sphere.userData.pressKey='trackball'
  buttons.set('trackball',{key:carriage,depth:.127})
  navLights.push(ball)
  return ball
}

function leather() {
  // Short criss-cross wrinkles on the padded cover, deterministic on reload.
  let state=314
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  const tex=canvasMap(512,896,(c,w,h)=>{
    c.fillStyle='#979797';c.fillRect(0,0,w,h)
    for(let i=0;i<56000;i++){
      const x=rand()*w,y=rand()*h
      c.strokeStyle=rand()>.46?'#666666a6':'#e9e9e96e'
      c.lineWidth=.6+rand()*1.96
      c.beginPath(); c.moveTo(x,y);c.quadraticCurveTo(x+rand()*3,y+4,x+rand()*8-4,y+6);c.stroke()
    }
  })
  tex.colorSpace=T.NoColorSpace
  return tex
}

// Both square windows are cut into the same sheet of brushed metal.
// The seven inlaid marks have rolled edges on the original part.
function cameraPod(pod,m) {
  const windows=[[9.24,7.34,7.52,.911],[-.061,8.344,8.58,1.039]]
  const cuts=windows.map(([y,w,h,r])=>outline(0,y,w,h,r))
  for(const [u,v] of [[3,0],[20,0],[1,13],[18,13],[35,7],[33,20],[15,26]]) {
    const x=(u-25.5)*.16,y=-6.913-v*.162
    const mark=new T.Path()
    mark.moveTo(x+.312,y)
    mark.lineTo(x+1.605,y)
    mark.bezierCurveTo(x+2.724,y,x+2.584,y-1.472,x+1.276,y-1.472)
    mark.lineTo(x,y-1.472)
    mark.closePath()
    cuts.push(mark)
  }
  slab(pod,m.dark,0,0,15.53,32.36,2.076,-2.74,.153,.353)
  slab(pod,m.ink,0,-9.71,9.21,6.82,.51,.117,.838,.061)
  const brush=finish(0xd4d0c7,.326,.523,{envMapIntensity:1.18})
  brush.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 grainPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\ngrainPoint=position.xy;')
    shader.fragmentShader='varying vec2 grainPoint;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float u=grainPoint.x*5.67;
        float grain=fract(sin(floor(u)*43.719)*4582.797)-.5;
        vec3 ray=reflect(-normalize(vViewPosition),normal);
        float strip=1.-smoothstep(.03,.39,abs(ray.x+.048*ray.y+.081));
        float roll=1.-smoothstep(.018,.099,abs(ray.x-.764));
        outgoingLight=outgoingLight/(1.+.52*outgoingLight)+vec3(.99,.967,.905)*(.186*strip+.286*roll);
        outgoingLight*=1.+.29*grain*(1.-smoothstep(.65,1.7,fwidth(u)));
        #include <opaque_fragment>`)
  }
  plate(pod,brush,outline(0,0,14.909,31.72,1.963),cuts,.11,.994,.092).name='Bold brushed camera plate'
  const throat=finish(0x292726,.274,.371)
  for(const [y,w,h,r] of windows){
    const lamp=y>0
    const bore=lamp?4.39:4.832
    const round={width:bore,height:bore,radius:bore*.499}
    // Each pressed well starts just behind the cover and transitions
    // from the square opening to a small round optical barrel.
    form(pod,throat,0,y,w,h,r,[
      [.122,.114],[.79,.11],[.842,.165],[.842,.228],[.799,.314],
      [.683,.492,{radius:1.71}],[.511,-.319,round],[.396,-.087,round],
      [.362,0,round],[.132,0,round],
    ],{hole:true,steps:16,exponent:2}).name='Bold optical well'
    disc(pod,m.dark,0,y,.219,bore*.512,.175)
    if(lamp){
      torus(pod,m.graphite,0,y,.347,1.862,.154)
      disc(pod,m.ink,0,y,.348,1.757,.225)
      const diffuser=mesh(pod,new T.SphereGeometry(1.509,48,24),
        finish(0xe7c667,.292,.057),0,y,.457)
      diffuser.scale.z=.141
      diffuser.name='Bold flash diffuser'
    }else{
      torus(pod,m.graphite,0,y,.379,2.049,.157)
      torus(pod,throat,0,y,.431,1.772,.104)
      disc(pod,m.dark,0,y,.374,1.812,.26)
      cameraLens(pod,0,y,.504,1.567,.213,{color:0x1e1d26,reflection:.87})
    }
    lens(pod,0,y,.952,w-.233,h-.233,r-.116,.11,{reflection:.739})
  }
}

function rear(root,m) {
  const back=group(root)
  back.rotation.y=Math.PI
  form(back,m.hide,0,.12,62.29,110.42,[10.067,11.917],[
    [3.71,1.63],[4.68,.327],[5.18,.09],[5.78,.426],[6.49,1.52],
    [7.01,3.2],[7.4,5.69],[7.62,9.1],[7.665,11.2],
  ],{bow:2.04,exponent:2.66,steps:16})
  const pod=group(back,0,34.62,7.596)
  pod.userData.action='adapter'
  cameraPod(pod,m)
}

function bottomEdge(root,body,m) {
  // Use the actual curved lower rail as a datum. The two outer holes
  // are well into the corner radii, at different depths from the latch.
  const foot=group(root,0,-57)
  foot.rotation.x=Math.PI/2
  root.updateMatrixWorld(true)
  const ray=new T.Raycaster()
  ray.ray.direction.set(0,1,0)
  function seat(x,y,width){
    const n=24,span=width+.26
    const depth=Array.from({length:n+1},(_,i)=>{
      ray.ray.origin.set(x+span*(i/n-.5),-61,y)
      return -57-ray.intersectObject(body,false)[0].point.y
    })
    const frame=group(foot,x,y,depth[n/2])
    function follow(part){
      const attr=part.geometry.attributes.position
      for(let i=0;i<attr.count;i++){
        const u=n*(.5+attr.getX(i)/span),k=Math.floor(u)
        const delta=T.MathUtils.lerp(depth[k],depth[k+1],u-k)-frame.position.z
        attr.setZ(i,attr.getZ(i)+delta)
      }
      part.geometry.computeVertexNormals()
      return part
    }
    return {frame,follow}
  }
  const mic=seat(-21.29,1.71,1.912)
  const strap=seat(23.39,.47,4.182)
  const latch=seat(0,-1.445,16.446)
  for(const [support,w,h,name] of [
    [mic,1.912,1.912,'microphone'],
    [strap,4.182,2.437,'strap eyelet'],
  ]){
    const {frame,follow}=support
    frame.name='Bold '+name
    cutOpening(body,frame,outline(0,0,w,h,h*.493),2.69,null)
    follow(form(frame,m.steel,0,0,w+.042,h+.042,h*.499,[
      [-.548,0],[-.061,0],[-.013,.012],[.004,.034],
      [-.029,.082],[-.19,.144],[-.57,.191],
    ],{hole:true,steps:15,exponent:2}))
    follow(form(frame,m.dark,0,0,w-.273,h-.273,(h-.273)*.497,[
      [-1.689,0],[-.357,0],[-.487,.076],[-1.666,.149],
    ],{hole:true,steps:12,exponent:2}))
    follow(slab(frame,support===mic?acousticCloth():m.ink,0,0,w-.21,h-.21,(h-.21)*.48,-1.748,-1.541,.066))
      .name='Bold '+name+' backing'
  }
  // The broad release has its own dark recess and a short horizontal
  // raised grip. The bottom edge rolls into the leather cover.
  const {frame,follow}=latch
  cutOpening(body,frame,outline(0,0,16.446,5.136,.934,.544),1.697,m.dark)
  follow(slab(frame,m.ink,0,0,16.547,5.237,[.962,.584],-1.716,-.449,.144))
  const satin=finish(0xb6b5b0,.364,.452)
  follow(slab(frame,satin,0,0,15.736,4.567,[.747,.491],-.627,-.058,.226))
    .name='Bold battery release'
  follow(slab(frame,satin,0,-.693,12.644,.651,.324,-.295,.133,.161))
}

function edges(root, body,m) {
  const left=group(root,-33,0)
  left.rotation.y=-Math.PI/2
  left.userData.action='top'
  const dock=group(left,0,29.51)
  dock.rotation.z=-Math.PI/2
  const frame=outline(0,0,21.6,7.08,3.41)
  cutOpening(body,dock,frame,5.16)
  const audio=circle(-5.65,0,2.06)
  const slot=miniB(-.19)
  for(const segment of slot.curves) {
    for(const v of ['v0','v1','v2','v3']) segment[v]?.add(new T.Vector2(5.67,.2))
  }
  plate(dock,m.graphite,outline(0,0,21.75,7.21,3.41),[audio,slot],-5.22,-.36,.07)
  torus(dock,m.chrome,-5.65,0,-.326,2.11,.238)
  bore(group(dock,-5.65,0,-.389),1.794,10,true)
  const jack=group(dock,5.67,.2,-.336)
  usb(jack,m)
  for(const s of [-1,1]){
    const side=group(root,33*s,0,0)
    side.rotation.y=s*Math.PI/2
    const switches=s===-1?[[9.22,8.18],[-10,21.1]]:[[26.19,19.5],[-13.21,10.55]]
    for(const [y,h] of switches) {
      const key=group(side,0,y)
      const sd=s===-1&&y<0
      slab(key,m.dark,0,0,3.81,h,.88,-.48,.08,.18)
      if(sd) slab(key,m.graphite,0,0,3.49,h-.37,.82,-.083,.38,.176)
      else form(key,m.steel,0,0,3.49,h-.37,.82,[
        [-.104,.053],[.105,.012],[.288,.081],[.389,.182],[.474,.414],[.522,1.026]
      ])
      if(sd) {
        const sign=canvasMap(380,124,c=>{
          c.fillStyle='#e1e2e3';c.font='bold 86px Arial'; c.fillText('microSD',5,92)
        })
        print(key,sign,0,.1,.405,8.81,2.83,Math.PI/2)
      } else key.userData.action=s===-1?'prev':y>0?'next':'play'
    }
    slab(side,m.chrome,.52,-40.38,4.43,6.57,1.47,-.86,.09,.285)
    slab(side,m.dark,.52,-40.38,2.76,4.33,1.1,-.19,.12,.13)
  }
}

function createPhone(map) {
  const root=new T.Group(),buttons=new Map(),navLights=[]
  const m={
    metal:finish(0xc1c2c6,.105,.95), chrome:finish(0xe5ebf4,.136,.914,{envMapIntensity:1.49}),
    key:finish(0x141418,.185,.193),dark:finish(0x08090a,.551),
    graphite:finish(0x2d3036,.386,.185),steel:finish(0xa7adb3,.289,.561),
    ink:new T.MeshBasicMaterial({color:0x151518}),
    hide:finish(0x212022,.529,.028,{bumpMap:leather(),bumpScale:.795}),
  }
  // The plated perimeter returns narrow strips of light separated
  // by a dark horizon. Preserve the tint of the selected finish.
  m.metal.onBeforeCompile=shader=>{
    shader.vertexShader='varying float railY;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nrailY=position.y;')
    shader.fragmentShader='varying float railY;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float d=ray.z-.136*ray.x+.237*ray.y;
      float band=1.-smoothstep(.028,.143+fwidth(d),abs(d-.51));
      float rim=1.-smoothstep(.015,.057+fwidth(d),abs(d+.18));
      float wall=smoothstep(.818,.912,d);
      float strip=1.-smoothstep(.01,.082+fwidth(d),abs(ray.y+.142*ray.x-.025));
      vec3 base=outgoingLight/(1.+.9*outgoingLight);
      outgoingLight=.315*base+diffuseColor.rgb*(.028+.621*band+.737*rim+.571*wall+.464*strip);
      float bottom=1.-smoothstep(-55.,-48.,railY);
      outgoingLight=mix(outgoingLight,.39*base+.241*diffuseColor.rgb,.43*bottom);
      #include <opaque_fragment>`)
  }
  const grain = m.hide.bumpMap
  // The crests of the leather grain polish before the valleys do.
  m.hide.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor+=.196*(.43-texture2D(bumpMap,vBumpMapUv).r);`)
  }
  m.hide.map = canvasMap(512,896,c=>{
    c.fillStyle='#d6d6d6'; c.fillRect(0,0,512,896)
    c.globalAlpha=.654; c.drawImage(grain.image,0,0)
  })
  const body=form(root,m.metal,0,0,66,114,[11.37,13.16],[
    [-5.41,3.58],[-5.32,1.57],[-4.76,.448],[-4.24,.104],[-3.11,0],
    [3.943,0],[4.798,.21],[5.592,.628],[6.208,1.26],[6.468,2.31],[6.49,3.24],
  ],{steps:19,bow:3.07,exponent:2.25})
  const bed=slab(root,m.key,0,0,61.573,110.08,[9.68,11.64],5.65,6.566,.393,{bow:2.012,exponent:2.255})
  const window=group(root,0,18.95,7.31)
  window.userData.action='slide'
  const hole=outline(0,0,56.71,38.37,.6)
  for(const part of [body,bed]) cutOpening(part,window,hole,2.367)
  slab(window,m.dark,0,0,56.94,38.57,.74,-2.51,-1.29,.054)
  const lcd=panel(window,map,0,0,-1.201,55.5,37,{margin:.21,obliquity:.836})
  const idle=lcd.material.uniforms.unpowered
  // The ink and the polarizer both pick up the diffuse veil of the
  // dark cover. Keep the unpowered reflection continuous at the edges.
  const glassInk=m.ink.clone()
  glassInk.onBeforeCompile=shader=>{
    shader.uniforms.idlePanel=idle
    shader.vertexShader='varying float printY;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nprintY=position.y;')
    shader.fragmentShader='varying float printY; uniform vec4 idlePanel;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float brightness=.78+.469*smoothstep(-17.,18.,printY);
        outgoingLight=mix(outgoingLight,idlePanel.rgb*brightness,.846*idlePanel.a);
        #include <opaque_fragment>`)
  }
  plate(window,glassInk,outline(0,0,56.84,38.61,.62),[outline(0,0,56.06,37.54,.47)],-1.27,-.443,.063)
  const mask=outline(0,7.73,60.16,56.03,8.535,.57)
  // Follow the same bow as the bezel while keeping the LCD aperture square.
  const shoulder=(x,y)=>-2.12*(x/30)**2*T.MathUtils.smoothstep(y,19.5,34.8)
  const top=mask.curves.find(c=>c.isLineCurve && c.v2.x<c.v1.x && c.v1.y>34)
  mask.curves.splice(mask.curves.indexOf(top),1,new T.QuadraticBezierCurve(
    top.v1,new T.Vector2(0,top.v1.y),top.v2))
  const surround=plate(window,glassInk,mask,[outline(0,0,56.16,37.61,.36)],-.72,-.491,.034)
  const p=surround.geometry.attributes.position
  for(let i=0;i<p.count;i++) p.setY(i,p.getY(i)+shoulder(p.getX(i),p.getY(i)))
  const brand=canvasMap(820,121,c=>{
    berries(c,7,13,135,'#fff')
    c.font='italic bold 121px Arial';c.fillStyle='#fafbff';c.fillText('BlackBerry',147,100,662)
  })
  print(window,brand,0,24.223,-.479,18.624,2.853).renderOrder=1
  // The mouth of the receiver, its dark seat and the perforated sheet
  // follow the same datum in the front cover.
  const receiverY=29.974
  slab(window,m.dark,0,receiverY,15.774,2.812,1.375,-.491,-.462,.013)
  const speaker=finish(0xe2dacc,.278,.494)
  speaker.map=canvasMap(536,82,(c,w,h)=>{
    c.fillStyle='#edeae5'; c.fillRect(0,0,w,h)
    c.fillStyle='#07060a'
    for(let r=0;r<5;r++) for(let i=0;i<33;i++){
      c.beginPath(); c.arc(i*16.9+(r%2)*8.45,7.8+16.5*r,5.19,0,7); c.fill()
    }
  })
  slab(window,speaker,0,receiverY-.16,14.568,2.13,1.05,-.462,-.422,.018)
  // The indicator remains behind the uncut glass, unlike the grille.
  // Stack both inserts on the mask inside the 0.060 mm reveal.
  slab(window,m.dark,17.896,30.947,1.663,3.411,.822,-.491,-.457,.015)
  slab(window,m.steel,17.896,30.947,1.428,3.112,.712,-.457,-.443,.006).name='Bold indicator'
  const glass=lens(window,0,7.815,0,60.53,56.336,[8.535,.69],.431,{
    reflection:1.199, curve:(x,y)=>shoulder(x,y+7.815),
  })
  const mouth=group(window,0,receiverY,0)
  const grille=outline(0,0,15.72,2.755,1.361)
  cutOpening(glass,mouth,grille,.537)
  for(const wall of mouth.children)wall.material=m.dark
  glass.material.uniforms.aperture.value.set(28.08,18.805,-7.815)
  glass.material.uniforms.idlePanel=idle
  // The broad cover also reflects a pair of overhead tubes. Use the
  // reflected ray, so the bands slide off the glass as the phone turns.
  glass.material.fragmentShader='uniform vec4 idlePanel;\n'+glass.material.fragmentShader.replace(
    'float edge = smoothstep(-aa, aa, d);',`
      float feather=aa+.021*idlePanel.a;
      float edge=smoothstep(-feather,feather,d);`)
    .replace('1.03 * seam','(1.03-.884*idlePanel.a) * seam')
    .replace(
    'float direct = studio(ray);', `
    float d = ray.y - .339 - .025 * ray.x;
    float strip = 1. - smoothstep(.0019, .0057+fwidth(d)*.52, abs(abs(d) - .006));
    float falloff = (1. - smoothstep(.018,.098,abs(ray.x+.019))) * smoothstep(.75,.9,ray.z);
    float direct = studio(ray) + falloff * (strip * 15.4 + 2.65 * exp(-d*d/.00038));
    direct=mix(direct,.69*direct+.848,idlePanel.a);
  `)
  // The narrow rail sits between the glass and the row of keys.
  slab(root,m.graphite,0,-1.518,60.19,.188,.091,6.47,7.29,.058).name='Bold lower screen rail'
  slab(root,m.steel,-12,56.57,11.12,1.3,.59,-1.474,1.509,.25)
  const carrier=canvasMap(1100,225,c=>{
    c.fillStyle='#b5b2ad'
    c.beginPath();c.arc(112,113,96,0,2*Math.PI);c.fill()
    // The negative space inside the circular mark shows the actual
    // black chin, with the same glint as the rest of the curved shell.
    c.globalCompositeOperation='destination-out'
    c.fill(new Path2D('M129 30C91 43 62 78 62 116C62 143 84 164 112 164C142 164 164 142 164 115C164 91 147 73 122 70Q114 53 129 30Z'))
    c.globalCompositeOperation='source-over'
    c.font='bold 180px Arial';c.fillText('vodafone',271,161,814)
  })
  const network=print(root,carrier,0,-50.04,6.577,18.05,18.05*225/1100)
  network.name='Bold Vodafone print'
  rear(root,m)
  edges(root,body,m)
  bottomEdge(root,body,m)
  const ball=navigation(root,m,buttons,navLights)
  keyboard(root,m,buttons)
  function paint({color,band}) {
    m.hide.color.set(color)
    m.metal.color.set(band)
    m.key.color.set(color)
  }
  let numeric=false,upper=true
  function input(id) {
    if(id==='alt') {numeric=!numeric;return ''}
    if(id==='caps') {upper=!upper;return ''}
    if(!id.startsWith('key:')) return
    const key=id.slice(4)
    const digit='WERSDFZXC'.indexOf(key)
    if(numeric && digit!==-1) return 'key:'+(digit+1)
    if(!upper) return 'key:'+key.toLowerCase()
  }
  // The handheld photo shows the illuminated trackball. The front
  // Vodafone photo is unpowered and retains the warm translucent core.
  function samplePose(key){
    ball.emissiveIntensity=key==='bold_hand'?1.255:0
    // The handheld unit has no carrier print below the spacebar.
    network.visible=key!=='bold_hand'
  }
  return {root,buttons,navLights,slide(){},paint,input,samplePose}
}

export const handset={
  id:'bold', brand:'BlackBerry', model:'Bold 9000', series:'QWERTY',
  accent:'#325684', pixels:[480,320], finishes, createPhone, standby, mode, alpha:true,
  hint:'试打全键盘，Alt 切换红色数字，点击轨迹球播放。翻面可看皮纹和镜头。',
  home:{pitch:-.154,yaw:.392,roll:-.161,zoom:1.114},
  controlIcon:'turn',detailIcons:['screen','camera'],
  states:[{value:1,label:'返回正面',yaw:.392,roll:-.161},{value:0,label:'翻看背壳',yaw:Math.PI+.212,roll:.119,keypad:false}],
  views:{
    lcd:{y:18.95,z:6.1,width:71,height:50,open:1},
    keypad:{y:-29.83,z:7.3,width:74,height:54,open:1,label:'全键盘'},
    navigation:{y:-7.41,z:7.5,width:74,height:40,open:1,label:'轨迹球'},
    top:{pitch:-.11,yaw:1.49,roll:Math.PI/2,x:-32.8,y:29.51,z:0,width:42,height:32,open:1,label:'侧面接口'},
    jack:{yaw:Math.PI,y:0,z:-7.3,width:94,height:147,open:0,label:'皮纹背盖'},
    adapter:{yaw:Math.PI,y:34.62,z:-8.5,width:42,height:47,open:0,label:'后置镜头'},
  },
}
