import * as T from 'three'
import { group, mesh, form, slab, finish, canvasMap, disc, torus } from '../parts.js'
import { circle, plate, cutOpening, outline } from '../openings.js'
import { panel, lens } from '../handset.js'
import { text, box, ramp, spot } from '../screens.js'
import { PI, metals, collar, screw, action, ink, socket, border, digits, polished } from './moto-kit.js'
import { cameraLens } from './compact-optics.js'
import { engrave } from './aura-engraving.js'

const finishes=[
  {name:'精钢银',color:'#c2c0b8',shell:'#d9d7d0',trim:'#3c3b40'},
  {name:'香槟金',color:'#d3a66c',trim:'#54432e'},
  {name:'钛黑',color:'#404551',trim:'#16171d'},
]

// The open and closed positions have different standby faces. The outer
// display keeps its upright orientation as the blade rotates around it.
function openFace(c) {
  c.save()
  c.scale(1,4/3)
  const dye=c.createRadialGradient(122,115,5,120,120,116)
  dye.addColorStop(0,'#ff725d')
  dye.addColorStop(.38,'#c51828')
  dye.addColorStop(.8,'#240f21')
  dye.addColorStop(1,'#090913')
  box(c,dye,0,0,240,240)
  c.save()
  c.translate(120,120)
  c.rotate(.069)
  c.globalCompositeOperation='screen'
  for(const [x,y,w,h,color] of [[-29,-3,144,15,'#9e74ff'],[20,4,109,11,'#d4a8ff'],[-10,22,132,16,'#bc79ff'],[6,-19,97,15,'#ffb4eb']]){
    c.save()
    c.translate(x,y)
    c.scale(w,h)
    const soft=c.createRadialGradient(0,0,0,0,0,1)
    soft.addColorStop(0,color)
    soft.addColorStop(.55,color+'ad')
    soft.addColorStop(1,color+'00')
    spot(c,soft,0,0,1)
    c.restore()
  }
  c.filter='blur(8px)'
  box(c,ramp(c,-71,0,94,0,'#fff9ff22','#ffe9ffff','#ffececfa','#faf0ff94'),-67,-21,156,13,6)
  box(c,ramp(c,-72,0,87,0,'#ada2ffc8','#ffe1fffd','#ffe9fdda'),-65,-4,157,11,5)
  c.filter='blur(3px)'
  box(c,'#fff9f9a4',-57,-20,140,9,4)
  box(c,'#ffffee92',-21,-3,99,8,4)
  c.restore()
  c.save()
  c.shadowColor='#0c1322';c.shadowBlur=2.5
  c.translate(120,74)
  c.scale(.86,1)
  text(c,'AT&T',0,0,16,'#f6faff','center',600)
  c.restore()
  box(c,'#180d20cb',65,169,77,26,3)
  box(c,'#170920bf',147,169,29,26,3)
  // Squared figures in the original split time-and-day panel.
  c.save()
  c.lineWidth=2.43;c.lineJoin='round';c.lineCap='square';c.strokeStyle='#f5faff'
  c.beginPath()
  c.roundRect(84,175,9.56,13.21,2.18)
  c.stroke()
  c.stroke(new Path2D('M76 175V188 M105.5 175H112Q114.5 175 114.5 178V179.3Q114.5 181 111.7 181L108 181.7Q105.3 182.3 105.3 185V188H114.6 M123.1 175V188'))
  box(c,'#f5faff',98,177,2.54,2.54)
  box(c,'#f5faff',98,184,2.54,2.54)
  c.lineWidth=2.09
  c.stroke(new Path2D('M157 177V187 M163 187H167Q169 187 169 184V179Q169 177 167 177H164Q162 177 162 179V181Q162 183 164 183H169'))
  c.restore()
  text(c,'Shortcuts',83,212,12.4,'#fcfbff','center',600)
  text(c,'Menu',168,212,13.97,'#fcfbff','center',600)
  for(let i=0;i<8;i++){
    const x=i<5?43.5+6.84*i:163+(i-5)*12.38
    const y=120-Math.sqrt(115.8**2-(x-120)**2)
    const d=i<5?3.9:6.96,s=(x-120)*.035
    c.fillStyle=i<5?'#8391c6':'#6977ac'
    c.fill(new Path2D(`M${x} ${y}l${d} ${s*1.43}v7.69l${-d} ${-s*1.43}Z`))
  }
  c.fillStyle='#dae6ff'
  c.fill(new Path2D('M76 12H87L82.8 17V23H80.5V17Z M151 13H153V11H157V13H159V23H151Z'))
  c.fillStyle='#bdffe3'
  c.fill(new Path2D('M99 10H104V12H101V13H104V15H101V16H104V18L100 22H97L99 18Z'))
  c.fillStyle='#fff5d7'
  c.fill(new Path2D('M134 20L135.7 17.5V13Q139 7 142 13V17.5L143.6 20H140V21.5H137.6V20Z'))
  c.restore()
}

function dial(c,{number,song,progress,playing}={}) {
  c.save()
  c.scale(1,4/3)
  const bg=c.createRadialGradient(133,134,4,125,122,121)
  bg.addColorStop(0,'#b3111a')
  bg.addColorStop(.66,'#5b0710')
  bg.addColorStop(1,'#100b1b')
  box(c,bg,0,0,240,240)
  c.translate(120,120)
  for(let i=0;i<96;i++){
    c.strokeStyle='#ff6d7027'
    c.lineWidth=.46
    c.beginPath()
    c.ellipse(0,-22,22,46,PI/4,0,PI*2)
    c.stroke()
    c.rotate(PI/48)
  }
  c.save()
  // The photograph has a small minute track inside the numerals and
  // no outer scale. Leave space for the curved signal and battery bars.
  for(let i=0;i<60;i++){
    const major=i%5===0
    box(c,major?'#f9f5ffca':'#7e6c8f71',major?-.77:-.38,-47,major?1.54:.76,major?6.06:3.74)
    c.rotate(PI/30)
  }
  c.restore()
  if(number||song) {
    spot(c,'#2a0006c6',0,0,102)
    text(c,number?'拨号':'播放器',0,-38,15,'#ffd7b9')
    text(c,number||song,0,7,number?.length>9?22:26,'#fff')
    if(song){
      box(c,'#481217',-73,27,146,4,2)
      box(c,'#ffd8a3',-73,27,146*progress,4,2)
      text(c,playing?'正在播放':'暂停',0,57,16)
    }else text(c,'清除',0,58,17,'#f5dece')
  }else{
    c.textBaseline='middle'
    for(const [digit,x,y] of [['12',0,-72],['3',85,2],['6',0,80],['9',-85,2]]) {
      const dye=ramp(c,0,y-29,0,y+27,'#620d1f','#e32730','#730b19')
      text(c,digit,x,y,66,dye,'center',700)
    }
    for(const [angle,length] of [[-49.5,79],[126,105]]){
      c.save()
      c.rotate(angle*PI/180)
      box(c,'#d12d448c',-2.36,-length,4.72,length-43,1.86)
      box(c,'#faf0ff',-1.35,-length,2.7,length-43,1.34)
      c.restore()
    }
    for(let j=0;j<5;j++){
      box(c,'#e1eaff',-74+6*j,-90-3*j,3.54,7+j*.43)
      box(c,'#dee7ff',41+7*j,-107+3.57*j,5.45,10)
    }
    c.fillStyle='#f7fbff'
    c.fill(new Path2D('M-43 -108H-34L-38 -103V-97H-40V-103Z'))
  }
  c.restore()
}

// Wide and narrow studio strips are evaluated in reflection space. The
// polished rim, stamped badge and etched steel see the same light source.
function steel(color,roughness,strength,options) {
  const mat=finish(color,roughness,.84,options)
  mat.onBeforeCompile=shader=>{
    shader.uniforms.stripStrength={value:strength}
    shader.fragmentShader='uniform float stripStrength;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float track=ray.y+.13*ray.x;
      float strip=1.-smoothstep(.021,.102,abs(track+.01));
      strip+=.73*(1.-smoothstep(.011,.09,abs(ray.x-.59+.16*ray.y)));
      strip+=.67*(1.-smoothstep(.015,.168,abs(track-.448)));
      strip+=.49*(1.-smoothstep(.018,.134,abs(track+.49)));
      strip+=.85*(1.-smoothstep(.007,.047,abs(ray.x+.71)));
      float dome=smoothstep(.08,.66,ray.y+.31*ray.x);
      float shadow=1.-smoothstep(.017,.137,abs(ray.y-.17*ray.x+.19));
      float card=1.-smoothstep(.014,.146,abs(ray.x-.22*ray.y-.28));
      // A dark flag beside the silver strip keeps the turned edge distinct
      // from the lighter, etched insert as the face rotates.
      vec3 base=outgoingLight/(1.+.59*outgoingLight);
      vec3 refl=diffuseColor.rgb*(.162*roughnessFactor+.145*dome+
                   stripStrength*(.87*strip+.51*card));
      float streak=1.-smoothstep(.016,.185,abs(ray.x+.08*ray.y-.02));
      outgoingLight=(base+refl+diffuseColor.rgb*.157*streak)*(.97-.59*shadow);
      #ifdef USE_BUMPMAP
        // The brushed walls scatter more along the grooves than across
        // them. Recover their projected direction from the relief itself.
        float ridge=texture2D(bumpMap,vBumpMapUv).r;
        vec2 slope=vec2(dFdx(ridge),dFdy(ridge));
        float confidence=smoothstep(.016,.106,length(slope));
        vec2 across=slope*inversesqrt(dot(slope,slope)+.000001);
        float width=abs(dot(across,ray.xy-vec2(.04,.09)));
        float glint=1.-smoothstep(.022,.158,width);
        outgoingLight*=mix(1.,.76+.34*glint,confidence);
        outgoingLight+=diffuseColor.rgb*.131*glint*confidence;
        // A wide reflection bends over the embossed cap and recedes
        // towards the arched receiver. Keep the grooves visible in it.
        float sweep=ray.y+.87*(vBumpMapUv.y-.664)+.06*ray.x;
        float band=1.-smoothstep(.026,.191,abs(sweep));
        float topShade=smoothstep(.115,.314,sweep);
        outgoingLight*=1.-.248*topShade;
        outgoingLight+=.322*band*diffuseColor.rgb*vec3(1.,.992,.919);
      #endif
      outgoingLight/=1.+.21*max(outgoingLight-.66,vec3(0.));
      #include <opaque_fragment>`)
  }
  return mat
}

function mirrorBand() {
  // A wide convex steel shoulder surrounds the much narrower etched plate.
  // The inner black line is the shadow of the rolled lip.
  const metal=finish(0xe5e3dd,.094,.972,{envMapIntensity:1.42})
  metal.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r=reflect(-normalize(vViewPosition),normal);
      float q=r.z+.045*r.x-.08*r.y;
      float roll=smoothstep(-.14,.57,q);
      float mask=smoothstep(.63,.83,q);
      float glint=1.-smoothstep(.027,.102,abs(q-.735));
      float edge=1.-smoothstep(.018,.092,abs(q+.02));
      vec3 mantle=mix(vec3(.011,.013,.019),vec3(.52,.489,.401),roll);
      mantle=mix(mantle,vec3(.071,.073,.082),mask);
      float softbox=1.-smoothstep(.03,.34,abs(r.y-.56*r.x-.23));
      float strip=1.-smoothstep(.012,.088,abs(r.x+.147*r.y+.412));
      float darkCard=1.-smoothstep(.022,.225,abs(r.x+.147*r.y+.176));
      vec3 refl=mantle*(.44+.56*softbox)+vec3(1.08*glint+.406*edge+.424*strip);
      outgoingLight=(diffuseColor.rgb*refl+.285*outgoingLight/(1.+outgoingLight))*(1.-.65*darkCard);
      #include <opaque_fragment>`)
  }
  return metal
}

function fluting(rear=false) {
  const grooves=canvasMap(720,1512,(c,w,h)=>{
    c.scale(w/(rear?36.8:44),h/(rear?86:92.4))
    c.translate(rear?18.4:22,0)
    c.fillStyle='#ffffff'
    c.fillRect(-22,0,44,93)
    const trace=line=>{
      for(const [width,color] of [[.436,'#cecece'],[.347,'#a7a7a7'],[.243,'#656565']]){
        c.strokeStyle=color
        c.lineWidth=width
        c.stroke(line)
      }
    }
    const boundary=y=>-14.854*T.MathUtils.smoothstep(y,27.86,59.)
    for(let i=1;i<(rear?19:20);i++){
      const r=i*(rear?.971:1.084)
      const line=new Path2D()
      if(rear){
        // The paired grooves open into diagonal strokes below the badge.
        line.arc(0,18.4,r,PI,2*PI)
        for(let j=1;j<=150;j++){
          const y=18.4+j*.46
          const shift=Math.max(0,y-46.15)
          const bias=.246*shift*shift/(shift+14.6)
          line.lineTo(r+(1-r/18.4)*bias*1.66,y)
        }
        line.moveTo(-r,18.4)
        for(let j=1;j<=150;j++){
          const y=18.4+j*.46,shift=Math.max(0,y-45.55)
          const x=-r+(1-r/50)*.566*shift*shift/(shift+13.44)
          line.lineTo(x,y)
        }
        trace(line)
        continue
      }
      line.moveTo(-r,20.87)
      line.arc(0,20.87,r,Math.PI,Math.PI*2)
      for(let j=1;j<147;j++){
        const y=20.87+j*.5
        line.lineTo(r+boundary(y)*(1-r/21.7),y)
      }
      line.moveTo(-r,20.87)
      for(let j=1;j<147;j++){
        const y=20.87+j*.5
        const x=-r+Math.min(1,(y-20.87)/34)**2*(21.7-r)*.291
        if(x>boundary(y))break
        line.lineTo(x,y)
      }
      trace(line)
    }
    if(!rear)trace(new Path2D('M0 20.87V27.86C0 38.24 -14.854 48.62 -14.854 59V94'))
  })
  // The same linear texture controls the depth and the lower reflectance
  // of the recessed steel. It has no painted highlights.
  grooves.colorSpace=T.NoColorSpace
  return steel(0xffffff,.292,rear ? .465 : .701,{
    map:grooves,bumpMap:grooves,bumpScale:rear ? .097 : .135,
  })
}

function lathe(p,mat,x,y,z,profile){
  const geo=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),128)
  return mesh(p,geo.rotateX(PI/2),mat,x,y,z)
}

function emblem(p,m,x,y,z,angle=0,metal=mirrorBand()){
  const badge=group(p,x,y,z)
  badge.rotation.z=angle
  torus(badge,m.gun,0,0,-.032,4.982,.124)
  torus(badge,m.chrome,0,0,-.043,5.086,.065)
  lathe(badge,metal,0,0,0,[
    [4.96,-.125],[4.96,0],[4.8,.12],[4.58,.178],[4.04,.219],
    [3.25,.267],[2.51,.298],[1.5,.323],[0,.327],
  ])
  const wing=new T.Path()
  wing.moveTo(-3.43,-2.12)
  wing.lineTo(-1.41,3.26)
  wing.lineTo(0,-.22)
  wing.lineTo(1.41,3.26)
  wing.lineTo(3.43,-2.12)
  wing.bezierCurveTo(2.7,.125,1.46,.75,0,-1.53)
  wing.bezierCurveTo(-1.46,.75,-2.7,.125,-3.43,-2.12)
  plate(badge,m.gun,wing,[],.132,.339,.112).scale.set(1.032,1.032,1)
  plate(badge,m.stamp,wing,[],.199,.411,.088)
  return badge
}

// The two quarter-round lofts meet at an almost zero-width straight
// segment. Area-weighted triangle normals give a false seam there.
// Share the meridional slope across each circular part of the crown.
function roundTip(part,offset,flat,sign=1){
  const {position:p,normal:n}=part.geometry.attributes
  const bands=new Map()
  for(let i=0;i<p.count;i++){
    const y=sign*p.getY(i)-offset,x=p.getX(i)
    if(y<=.3)continue
    // The battery cover has two concentric rings at the same height.
    const key=p.getZ(i)+':'+Math.round(Math.hypot(Math.max(0,Math.abs(x)-flat),y)*1000)
    if(!bands.has(key))bands.set(key,[])
    bands.get(key).push([i,x-Math.max(-flat,Math.min(x,flat)),y])
  }
  for(const ring of bands.values()){
    if(ring.length<16)continue
    const middle=ring.filter(([,x,y])=>Math.abs(x)>.31*y&&Math.abs(x)<2*y)
    if(!middle.length)continue
    const slope=middle.reduce((sum,[i])=>sum+Math.atan2(n.getZ(i),Math.hypot(n.getX(i),n.getY(i))),0)/middle.length
    for(const [i,x,y] of ring){
      const scale=Math.cos(slope)/Math.hypot(x,y)
      n.setXYZ(i,x*scale,sign*y*scale,Math.sin(slope))
    }
  }
}

function acousticSlot(parent,m,layers,y,w,h,bend,z=7.632,tilt=0){
  const recess=group(parent,0,y,z)
  recess.rotation.x=tilt
  const half=(w-h)/2
  // The long sound channel follows the rim. Cut overlapping convex
  // sections, then use a continuous curved lining without cross walls.
  const segments=bend?12:1
  for(let i=0;i<segments;i++){
    const x0=half*(2*i/segments-1),x1=half*(2*(i+1)/segments-1)
    const y0=-bend*x0*x0,y1=-bend*x1*x1
    const cut=group(recess,(x0+x1)/2,(y0+y1)/2)
    cut.rotation.z=Math.atan2(y1-y0,x1-x0)
    const slot=outline(0,0,Math.hypot(x1-x0,y1-y0)+h,h,h/2)
    for(const part of layers)cutOpening(part,cut,slot,1.17,null)
    cut.removeFromParent()
  }
  const profile={exponent:2,steps:18,curve:x=>-bend*x*x}
  const lining=finish(0x1a1b20,.492,.28)
  form(recess,lining,0,0,w+.163,h+.162,(h+.162)/2,[
    [-.802,.068],[-.104,.017],[-.011,.012],[.014,.071],[.004,.115],[-.067,.153],[-.806,.158]
  ],{...profile,hole:true})
  const weave=canvasMap(Math.round(w*52),Math.round(h*52),(c,width,height)=>{
    c.fillStyle='#0a0a0c'
    c.fillRect(0,0,width,height)
    for(let i=0;i<height;i+=7)for(let x=(i%14?3:0);x<width;x+=7){
      c.fillStyle='#36373b'
      c.fillRect(x,i,3,3)
      c.fillStyle='#121316'
      c.fillRect(x+1,i+2,4,3)
    }
  })
  const screen=finish(0xb9bac0,.663,.163,{map:weave})
  slab(recess,screen,0,0,w+.104,h+.096,(h+.096)/2,-.907,-.766,.031,profile).name=tilt?'AURA rear sound mesh':'AURA acoustic bed'
}

function blade(kit,b,m,rib) {
  // The rotating cover is supported by a recessed bearing concentric
  // with the stationary LCD. The sliding elements clear the key tops.
  const spindle=action(group(b),'slide')
  spindle.name='AURA centre bearing'
  const shaft=disc(spindle,m.gun,0,0,4.09,15.665,7.261)
  shaft.name='Stationary display hub'
  collar(spindle,m.gasket,0,0,.47,18.82,15.71,1.86,.167).name='AURA bearing seat'
  collar(spindle,m.chrome,0,0,.87,18.943,17.978,.817,.074)
  const q=action(group(b),'slide')
  collar(q,m.trim,0,0,2.392,18.46,15.954,.404,.072).name='AURA revolving race'
  const leaf=form(q,m.paint,0,24.65,47.3,96.65,23.64,[
    [2.61,2.93],[2.75,1.42],[3.14,.55],[3.72,.124],[4.1,0],
    [6.34,.013],[6.89,.269],[7.27,.791],[7.52,1.61],[7.53,2.17],
  ],{exponent:2,steps:28})
  const chase=slab(q,rib,0,24.65,43.64,92.19,21.81,7.29,7.63,.146,{exponent:2,steps:24})
  for(const sign of [-1,1]){
    roundTip(leaf,96.65/2-23.64,.01,sign)
    roundTip(chase,92.19/2-21.81,.01,sign)
  }
  // The display stays upright as the leaf revolves. Give its central
  // support a genuine bore through both the steel skin and the carrier.
  const bore=group(q,0,0,7.94)
  const cut=new T.Path(circle(0,0,15.864).getPoints(44))
  cutOpening(leaf,bore,cut,5.36)
  cutOpening(chase,bore,cut,.671)
  leaf.name='Revolving carrier'
  chase.name='Engine-turned steel face'
  emblem(q,m,0,54.34,7.744,PI)
  acousticSlot(q,m,[leaf,chase],69.72,17.022,1.327,.023)
  acousticSlot(q,m,[leaf,chase],62.78,5.96,.864,0)
  const back=group(q,0,0,2.741)
  back.rotation.y=PI
  slab(back,m.trim,0,46.4,43.09,49.85,[21.45,3.7],-.45,.178,.254,{exponent:2})
  // The rear of the leaf carries a light etched insert inside its dark
  // screw flange. Both move as one, with the same available key travel.
  slab(back,m.inner,0,46.46,39.58,47.25,[19.78,2.95],-.16,.207,.128,{exponent:2})
  for(const s of [-1,1]) {
    for(const y of [29.27,52.62]){
      disc(back,m.trim,s*18.72,y,.174,2.08,.128)
      screw(back,m,s*18.72,y,.162,.879)
    }
  }
  slab(back,m.gasket,0,61.84,17.23,1.155,.557,.133,.252,.057,{curve:x=>-x*x*.043})
  const screen=action(group(b),'slide')
  const base=disc(screen,m.gasket,0,0,7.814,22.524,.222)
  base.name='Fixed LCD backing'
  collar(screen,m.trim,0,0,7.709,23.335,20.144,.511,.174)
  // A shallow crown makes the highlight travel around the brushed bezel.
  const rim=[[20.48,0],[22.68,0],[22.82,.84],[22.63,1.04],[22.42,1.09],
    [21.74,1.145],[21.21,1.145],[20.66,1.085],[20.48,.97],[20.48,0]]
  lathe(screen,m.bezel,0,0,7.714,rim)
  torus(screen,m.mirror,0,0,8.622,22.68,.108)
  collar(screen,m.gasket,0,0,7.791,20.67,19.931,.643)
  const display=panel(screen,kit.map,0,0,7.994,37.58,37.58,{bits:8})
  display.geometry.dispose()
  display.geometry=new T.CircleGeometry(19.954,192)
  display.name='480 px circular LCD'
  // The bright inner line seats on the gasket, inside the crystal.
  // A flattened underside keeps the crown below the sapphire's back.
  lathe(screen,m.chrome,0,0,8.434,[
    [19.996,0],[20.265,0],[20.261,.039],[20.222,.077],
    [20.177,.094],[20.127,.102],[20.071,.09],[20.024,.069],
    [19.996,.035],[19.996,0],
  ]).name='AURA polished inner lip'
  // The crystal above the circular LCD is sapphire. Approximate its
  // visible refractive index with one scalar, separate from the camera.
  lens(screen,0,0,9.11,40.728,40.728,20.358,.56,{ior:1.77,reflection:1.242,mirrorGain:1.18})
  const clock=canvasMap(480,480,c=>{
    c.setTransform(0,2,-1.5,0,480,0)
    dial(c)
  })
  clock.colorSpace=T.NoColorSpace
  display.material.uniforms.closedClock={value:clock}
  return {q,display,clock}
}

// Turning marks follow the shafts. Compute the broad reflected lobes in
// view space so they stay with the light rather than spinning like paint.
function machined(color, gain) {
  const surface=finish(color,.263,.728)
  surface.onBeforeCompile=shader=>{
    shader.uniforms.cutGain={value:gain}
    shader.vertexShader='varying vec2 spindlePoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nspindlePoint=position.xy;')
    shader.fragmentShader='uniform float cutGain; varying vec2 spindlePoint;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      float r=length(spindlePoint);
      vec2 radius=spindlePoint/max(r,.0001);
      vec2 axis=normalize(vec2(dFdx(r),dFdy(r))+vec2(.00001));
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float shine=abs(dot(axis,normalize(vec2(.883,.435)+.48*ray.xy)));
      float spec=pow(shine,5.)+.66*pow(shine,27.);
      float brush=1.+.108*sin(55.*r)*(1.-smoothstep(.036,.114,fwidth(r)));
      float facet=1.-smoothstep(.68,.988,abs(normal.z));
      vec3 chrome=vec3(.975,.957,.912)*(.022+.116*spec+.38*facet);
      outgoingLight=brush*(.46*outgoingLight+diffuseColor.rgb*.232+cutGain*chrome);
      #include <opaque_fragment>`)
  }
  return surface
}

function gear(parent,m,x,y,r,n,mat) {
  const g=group(parent,x,y,0)
  const outer=new T.Path()
  // Both pinions and the driver use the same pitch. Sample an involute
  // from the base circle to the tip, allowing for the edge bevel.
  const pitch=2*PI/n, pressure=25*PI/180
  const base=r*Math.cos(pressure), root=r-.45, tip=r+.339
  const involute=a=>Math.tan(a)-a
  const flank=[]
  for(let i=0;i<=6;i++){
    const radius=T.MathUtils.lerp(Math.max(root,base),tip,i/6)
    const half=pitch/4-.043/r+involute(pressure)-involute(Math.acos(base/radius))
    flank.push([half,radius])
  }
  if(base>root)flank.unshift([flank[0][0],root])
  for(let i=0;i<n;i++){
    const a=(i+.5)*pitch
    const point=(t,r)=>outer.lineTo(r*Math.cos(t),r*Math.sin(t))
    if(!i)outer.moveTo(root,0)
    else point(i*pitch,root)
    for(const [half,radius] of flank)point(a-half,radius)
    point(a,tip)
    for(let j=flank.length-1;j>=0;j--)point(a+flank[j][0],flank[j][1])
  }
  outer.closePath()
  const teeth=plate(g,mat,outer,[],0,.313,.019)
  // Use the actual bevel normals. Preserve tooth pitch and the small
  // clearance to the two pinions, including throughout the turn.
  const edges=teeth.geometry.attributes.normal
  const tints=[]
  for(let i=0;i<edges.count;i++){
    const v=1-Math.abs(edges.getZ(i))
    const light=1+.863*Math.sin(v*Math.PI)-.417*v
    tints.push(light,light,light)
  }
  teeth.geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  teeth.material.vertexColors=true
  disc(g,m.gun,0,0,.254,r*.382,.273)
  torus(g,m.chrome,0,0,.36,r*.268,.076)
  screw(g,m,0,0,.432,.731)
  return g
}

function mechanism(b,m,cover,shell,band) {
  const rev=group(b,0,2.78,0)
  rev.rotation.y=PI
  // Leave a thin roof over the portions of both wheels that run
  // under the etched back. Only the smaller round port is open on top.
  const pocket=group(rev,0,0,7.39)
  pocket.rotation.y=PI
  cutOpening(cover,pocket,new T.Path(circle(0,0,14.39).getPoints(28)),1.555)
  const aperture=new T.Path(circle(0,0,11.35).getPoints(28))
  cutOpening(cover,group(rev,0,0,9.13),aperture,1.83)
  const window=action(group(rev,0,0,7.968),'shutter')
  window.name='Gear train and 2 MP camera'
  // A shallow shadow well around each axis, backed by a brushed plate.
  const floor=polished(finish(0xd9d7d0,.412,.46),.17,.182,.48,.087)
  const bedding=canvasMap(512,512,(c,w,h)=>{
    c.fillStyle='#d9d8d6'
    c.fillRect(0,0,w,h)
    c.translate(w/2,h/2)
    c.scale(w/27,-h/27)
    for(const [x,y,r] of [[0,6.473,4.33],[-9.367,-1.134,4.51],[9.367,-1.134,4.51],[0,-5.008,6.55]]){
      const shade=c.createRadialGradient(x,y,r-.16,x,y,r+1.13)
      shade.addColorStop(0,'#1d1c1f8e')
      shade.addColorStop(.43,'#393b4233')
      shade.addColorStop(1,'#35333900')
      c.fillStyle=shade
      c.fillRect(-14,-14,28,28)
    }
  })
  const bed=disc(window,finish(0xffffff,.37,.23,{map:bedding}),0,0,.066,13.5,.148)
  const {position,uv}=bed.geometry.attributes
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/27,.5+position.getY(i)/27)
  // The underside of the retaining rings is above the moving hubs.
  // At the old depth the rings went through the tips of both pinions.
  const seat=collar(window,m.gun,0,0,.969,11.346,10.85,.414,.094)
  seat.name='Gear window seat'
  collar(window,m.chrome,0,0,1.012,11.996,11.052,.453,.139)
  torus(window,m.dark,0,0,1.436,11.27,.095)
  const train=group(window,0,0,.209)
  train.name='AURA moving gears'
  const recess=finish(0xb8b7b2,.378,.33)
  for (const s of [-1,1]) {
    disc(window,recess,9.367*s,-1.134,.156,4.666,.042)
    disc(window,m.chrome,9.367*s,-1.134,.179,3.12,.05)
  }
  disc(window,recess,0,-5.008,.156,6.644,.041)
  disc(window,m.gun,0,-5.008,.179,4.57,.05)
  const centreDistance=Math.hypot(9.367,5.008-1.134)
  const gears=[
    gear(train,m,0,-5.008,centreDistance*.6,30,m.cog),
    gear(train,m,-9.367,-1.134,centreDistance*.4,20,m.cog),
    gear(train,m,9.367,-1.134,centreDistance*.4,20,m.cog),
  ]
  // A fixed Y-shaped bridge hides the centres of the lower gear and
  // both pivots, leaving the working teeth visible under the sapphire.
  const bridge=new T.Path()
  bridge.moveTo(-7.64,-11.53)
  bridge.quadraticCurveTo(-8.46,-7.98,-3.79,-3.52)
  bridge.quadraticCurveTo(0,.22,3.79,-3.52)
  bridge.quadraticCurveTo(8.46,-7.98,7.64,-11.53)
  bridge.quadraticCurveTo(0,-16.477,-7.64,-11.53)
  plate(window,m.gun,bridge,[],.817,.876,.021)
  plate(window,floor,bridge,[],.862,.957,.036)
  const hub=machined(0xe1dcd0,1.25)
  for(const side of [-1,1]){
    const axis=gears[side<0?1:2]
    disc(axis,hub,0,0,.53,2.785,.245)
    torus(axis,m.chrome,0,0,.646,2.714,.041)
    torus(axis,m.gun,0,0,.608,2.941,.087)
    for(let i=0;i<7;i++){
      const a=i*PI*2/7
      slab(axis,m.gun,2.18*Math.cos(a),2.18*Math.sin(a),.489,.131,.05,.65,.692,.017).rotation.z=a
    }
  }
  const camera=group(window,0,6.473,.39)
  camera.name='AURA optical cell'
  camera.scale.set(.937,.937,.827)
  disc(camera,m.gasket,0,0,0,4.59,.53)
  collar(camera,m.gasket,0,0,.181,4.59,4.012,.257)
  collar(camera,m.gun,0,0,.23,4.023,3.127,.273)
  disc(camera,m.deep,0,0,.345,3.24,.17)
  collar(camera,machined(0x444449,.196),0,0,.411,3.191,1.973,.172,.033)
  torus(camera,m.dark,0,0,.581,2.58,.093)
  cameraLens(camera,0,0,.43,1.956,.204,{color:0x28323e,pupil:.415,reflection:.769})
  // The deep retaining wall occludes the perimeter below the lens.
  const shade=canvasMap(512,512,c=>{
    const pen=c.createRadialGradient(256,256,146,256,256,256)
    pen.addColorStop(0,'#090a0c00')
    pen.addColorStop(.56,'#090a0c14')
    pen.addColorStop(.89,'#070a0f72')
    pen.addColorStop(1,'#070a0fd6')
    c.fillStyle=pen
    c.fillRect(0,0,512,512)
  })
  const occlusion=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false})
  mesh(window,new T.CircleGeometry(10.92,128),occlusion,0,0,1.324).renderOrder=2
  lens(window,0,0,1.749,22.21,22.21,11.1,.36,{reflection:1.592})
  // In the rear close-up the medallion spans just over half of the
  // gear window. Leave its seat depth and the blade mark independent.
  // Only the back carries a silver-on-silver stamp. It has its own
  // sheet finish and the same rolled seat as the polished face emblem.
  emblem(rev,m,0,-32.23,9.013,0,steel(0xdedbd2,.288,.596)).scale.set(1.126,1.126,1)
  // The closing cap is divided by a fine transverse seam. Its narrow
  // curved outlet follows the last section of the brushed insert.
  slab(rev,m.gasket,0,-60.44,33.51,.262,.116,8.906,9.015,.042)
  slab(rev,m.chrome,0,-60.65,33.24,.135,.053,8.924,9.013,.021)
  // This frame is already shifted up by 2.78 mm. Place the outlet on
  // the outer steel shoulder, just clear of the black battery seal.
  acousticSlot(rev,m,[band,shell],-71.689,11.46,1.45,-.0254,8.716,.244)
  // Set each pinion half a tooth out of phase along the line between
  // the two shafts. Its angular speed follows the 30:20 tooth ratio.
  const phases=gears.slice(1).map(pinion=>{
    const delta=pinion.position.clone().sub(gears[0].position)
    const normal=Math.atan2(delta.y,delta.x)
    return normal*2.5+PI-PI/20
  })
  return a=>{
    gears[0].rotation.z=a
    gears[1].rotation.z=phases[0]-1.5*a
    gears[2].rotation.z=phases[1]-1.5*a
  }
}

function keyboard(kit,b,m) {
  const rows=group(b,0,-.58)
  rows.scale.set(.985,.971,1)
  // The lower arc is a separate insert below the last row of keys.
  const chin=new T.Path()
  chin.absarc(0,-48.46,20.89,-2.36,-.782)
  chin.lineTo(14.82,-65.88)
  chin.absarc(0,-48.46,22.87,-.866,-2.276,true)
  chin.closePath()
  plate(b,m.gasket,chin,[],.53,1.328,.208)
  plate(b,polished(finish(0x817e79,.41,.53),.162,.105),chin,[],1.187,1.354,.064)
  slab(rows,m.gasket,0,-43.71,43.96,53.28,[3.8,21.97],.17,1.28,.212,{exponent:2})
  // A continuous return around the key tray. The hub already reaches
  // the carrier under the LCD. At the opposite end the flat key skirt
  // left a direct sight line into the phone when viewed edge-on.
  const lip=new T.Path()
  lip.moveTo(21.98,-17.36)
  lip.lineTo(21.98,-49.3)
  lip.absarc(0,-49.3,21.98,0,-PI,true)
  lip.lineTo(-21.98,-17.36)
  lip.lineTo(-21.384,-17.36)
  lip.lineTo(-21.384,-49.3)
  lip.absarc(0,-49.3,21.384,-PI,0,false)
  lip.lineTo(21.384,-17.36)
  lip.closePath()
  plate(b,m.trim,lip,[],.815,2.178,.113).name='AURA key tray return'
  const face=polished(new T.MeshPhysicalMaterial({
    color:0xdedcd6,roughness:.373,metalness:.54,anisotropy:.61,anisotropyRotation:.13,
    envMapIntensity:1.38,
  }),.227,.206,.64,.037)
  const shade=polished(finish(0xcac7c3,.326,.524,{envMapIntensity:1.46}),.212,.156,.56,.052)
  for(const surface of [face,shade]){
    const finishKey=surface.onBeforeCompile
    surface.onBeforeCompile=shader=>{
      finishKey(shader)
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
        float bevelLight=smoothstep(.04,.53,grazing);
        float edge=smoothstep(.14,.37,length(normal.xy));
        float glint=stripe(ray.x+.31*ray.y+.488,.108);
        outgoingLight=outgoingLight*(1.-.48*edge)+vec3(.391*glint*edge);
        outgoingLight/=1.+(1.08-.83*bevelLight)*max(0.,peak-.173);
        #include <opaque_fragment>`)
    }
    surface.customProgramCacheKey=()=>'aura-stamped-key'
  }
  const backlight='#fbe4a8'
  function engraving(...args){
    const transfer=ink(kit,...args)
    transfer.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        // The amber emission sits inside a darker etched perimeter.
        // The fixed-width lip is sampled from the original glyph mask.
        vec2 texel=2.63/vec2(textureSize(map,0));
        vec2 dx=vec2(texel.x,0.),dy=vec2(0.,texel.y);
        float edge=max(max(texture2D(map,vMapUv+dx).a,texture2D(map,vMapUv-dx).a),
                       max(texture2D(map,vMapUv+dy).a,texture2D(map,vMapUv-dy).a));
        float power=smoothstep(.014,.49,emissive.r);
        float core=diffuseColor.a;
        diffuseColor.a=max(core,edge*power*.933);
        outgoingLight=mix(vec3(.024,.016,.011),outgoingLight,smoothstep(.026,.891,core));
        #include <opaque_fragment>`)
    }
  }
  const dark='#1d1a1a'
  // Reflect a narrow strip along the stamped bevels. Bend the normals
  // of each key locally, avoiding a common highlight across the keypad.
  function rolled(part){
    const g=part.geometry, {position,normal}=g.attributes
    g.computeBoundingBox()
    const {min,max}=g.boundingBox
    const center=g.boundingBox.getCenter(new T.Vector3())
    for(let i=0;i<position.count;i++){
      if (position.getZ(i)<max.z-.18) continue
      const dx=(position.getX(i)-center.x)/(max.x-min.x)
      const dy=(position.getY(i)-center.y)/(max.y-min.y)
      const f=normal.getZ(i)
      normal.setXY(i,normal.getX(i)+.182*dx*f,normal.getY(i)+.273*dy*f)
    }
    g.normalizeNormals()
  }
  function glyph(p,str,x,y,w,h,size,col=dark){
    engraving(p,x,y,p.userData.faceZ??1.802,w,h,c=>engrave(c,str,w,size),col,backlight)
  }
  function sculpt(path,mat,id,side=1,pressKey=id) {
    const p=action(group(rows),id)
    p.userData.pressKey=pressKey
    const shape=plate(p,mat,path,[],1.494,1.792,.126)
    rolled(shape)
    shape.scale.x=side
    kit.buttons.set(pressKey,{key:p,depth:.106})
    return p
  }
  // These stamped caps already share a continuous gasket at z=1.28.
  // Keep the full stroke out of the gasket and the lower curved insert.
  function rectangular(id,x,y,z,w,h,r){
    const p=action(group(rows,x,y),id)
    slab(p,face,0,0,w,h,r,1.508,z,.109,{steps:9})
    kit.buttons.set(id,{key:p,depth:.126})
    return p
  }
  for(const s of [-1,1]){
    const soft=new T.Path()
    soft.moveTo(7.923,-23.168)
    soft.quadraticCurveTo(12.2,-21.654,17.831,-18.237)
    soft.quadraticCurveTo(21.197,-16.673,21.197,-20.517)
    soft.lineTo(21.197,-31.278)
    soft.lineTo(13.98,-31.278)
    soft.quadraticCurveTo(13.98,-27.452,12.48,-27.452)
    soft.lineTo(7.923,-27.452)
    soft.closePath()
    const p=sculpt(soft,face,s>0?'clear':'prev',s,s>0?'clear':'soft-left')
    glyph(p,'•',s*16.733,-26.82,3.1,3.1,3.39)
    const call=new T.Path()
    call.moveTo(14.016,-31.95)
    call.lineTo(21.191,-31.95)
    call.lineTo(21.191,-40.491)
    call.lineTo(7.923,-40.491)
    call.lineTo(7.923,-37.665)
    call.lineTo(12.405,-37.665)
    call.quadraticCurveTo(14.016,-37.665,14.016,-36.107)
    call.closePath()
    const q=sculpt(call,shade,s>0?'exit':'play',s,s>0?'exit':'green-call')
    engraving(q,s*16.912,-36.021,1.802,4.8,3,c=>{
      c.lineCap='round'
      c.lineWidth=s>0 ? .52 : 1.23
      for(const y of s>0?[-.54,.54]:[0]){
        c.beginPath()
        c.moveTo(-1.25,y)
        c.lineTo(1.25,y)
        c.stroke()
      }
    },s>0?'#721f1d':'#1d3923',s>0?'#ff483b':'#a7e71e')
    const fn=rectangular(s>0?'next':'prev',s*10.579,-32.502,1.763,5.332,9.23,.931)
    fn.userData.faceZ=1.773
    rolled(fn.children[0])
    if(s<0)glyph(fn,'OK',0,0,4.723,4.916,2.219)
    else engraving(fn,0,0,1.773,4.72,4.92,c=>{
      c.lineCap=c.lineJoin='round'
      c.lineWidth=.517
      c.stroke(new Path2D('M1.43 0H-1.43L-.27 -1.15 M-1.43 0L-.27 1.15'))
    },dark,backlight)
  }
  const nav=rectangular('play',0,-32.071,1.792,14.938,16.857,.38)
  disc(nav,m.gun,0,-.412,1.822,6.982,.395)
  torus(nav,m.dark,0,-.412,1.97,6.743,.23)
  // The centre is turned metal, not a flat grey fill. Preserve the
  // machining rings while the broad highlight rotates in reflection space.
  const rings=canvasMap(422,422,(c,w)=>{
    c.fillStyle='#dfdede'
    c.fillRect(0,0,w,w)
    c.lineWidth=.79
    for(let i=1;i<209;i+=1.72){
      c.strokeStyle=i%3<1.5?'#6b727c5b':'#ffffff84'
      c.beginPath();c.arc(w/2,w/2,i,0,PI*2);c.stroke()
    }
  })
  const control=polished(finish(0xa9a7a4,.281,.659,{map:rings,envMapIntensity:1.738}),.246,.112,.731,.021)
  const turn=control.onBeforeCompile
  control.onBeforeCompile=shader=>{
    turn(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 axis=motoPoint.xy/max(.19,length(motoPoint.xy));
      float brushed=dot(axis,normalize(vec2(.53,.87)+.63*ray.xy));
      float arc=pow(abs(brushed),12.);
      float fade=smoothstep(.08,1.79,length(motoPoint.xy));
      outgoingLight=outgoingLight*(1.+(.38*arc-.097)*fade);
      #include <opaque_fragment>`)
  }
  control.customProgramCacheKey=()=>'aura-turned-dial'
  const thumb=lathe(nav,control,0,-.412,1.97,[
    [6.12,0],[6.12,.085],[5.92,.259],[5.47,.292],[3.6,.342],[0,.359],
  ])
  thumb.scale.set(1.043,1.043,1)
  const {position,uv}=thumb.geometry.attributes
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/12.24,.5+position.getY(i)/12.24)
  const alpha=['–.@','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','␣','+↑','♬']
  for(let i=0;i<12;i++){
    const row=Math.floor(i/3),s=i%3-1
    const centre=s===0
    const top=-41.183-row*6.455,base=top-5.841
    let q
    if(centre) {
      const radius=row===3?[.231,3.368]:.263
      q=rectangular('key:'+digits[i],0,(top+base)/2,1.792,14.82,6.082,radius)
      rolled(q.children[0])
      glyph(q,digits[i],-.073,0,3.65,4.713,3.711)
      glyph(q,alpha[i],3.311,.722,4.921,2.891,2.14)
    }else{
      const side=new T.Path()
      const right=v=>Math.sqrt(21.288**2-Math.max(0,-v-48.408)**2)
      side.moveTo(7.921,top)
      side.lineTo(right(top),top)
      const last=row===3?-69.348:base
      for(let j=1;j<=20;j++){
        const v=top+(last-top)*j/20
        side.lineTo(right(v),v)
      }
      if(row===3){
        side.lineTo(.413,-69.348)
        side.lineTo(.413,-66.958)
        side.lineTo(3.992,-66.958)
        side.quadraticCurveTo(7.962,-66.958,7.921,-63.233)
      }else side.lineTo(7.921,base)
      side.closePath()
      q=sculpt(side,face,'key:'+digits[i],s)
      if(row===3){
        glyph(q,digits[i],s*10.953,-62.891,4.251,4.51,3.612)
        glyph(q,alpha[i],s*9.131,-65.124,2.437,2.606,1.891)
      }else{
        glyph(q,digits[i],s*(row===2?15.17:16.868),top-3.129,3.699,4.936,3.891)
        glyph(q,alpha[i],s*(row===2?11.16:11.92),top-2.635,row===2?5.621:6.356,2.961,2.086)
      }
    }
  }
}

function createPhone(map) {
  const kit=metals(),{root,m}=kit
  const b=group(root), rib=fluting(), backRib=fluting(true)
  m.frame=polished(finish(0xffffff,.52,.39),.076,.088,.49,.074)
  m.inner=fluting()
  m.inner.color.set(0x898782)
  m.mirror=steel(0xf7f5f0,.11,.943)
  m.stamp=polished(finish(0xd2cfca,.317,.643),.235,.174,.57,.071)
  m.cog=machined(0x59595e,.55)
  m.bezel=steel(0xe0ded7,.23,.83)
  m.paint=steel(0xffffff,.174,1.06)
  polished(m.chrome,.531,.18,.829)
  polished(m.silver,.287,.286,.488)
  const shell=form(b,m.paint,0,-24.65,47.6,96.9,23.8,[
    [-8.07,3.39],[-8.046,3.036],[-7.831,1.844],[-7.272,1.003],
    [-6.421,.373],[-5.321,.103],[-4.369,0],[-.547,0],
  ],{steps:24,exponent:2})
  const shoulder=form(b,m.frame,0,-24.65,47.6,96.9,23.8,[
    [-.547,0],[.26,.133],[.742,.671],[1.07,1.35],[1.16,2.376],[1.054,3.32],
    [.548,4.278],[.505,4.825],
  ],{steps:24,exponent:2})
  const rear=group(b)
  rear.rotation.y=PI
  const band=mirrorBand()
  const polishedBand=form(rear,band,0,-24.65,47.6,96.9,23.8,[
    [5.24,.116],[5.62,.072],[6.26,.215],[6.84,.482],
    [7.446,.973],[7.939,1.561],[8.309,2.23],[8.622,3.068],
    [8.868,3.97],[8.962,4.65],[8.964,5.077],[8.915,5.23],
    [8.794,5.317],[7.806,5.427],
  ],{exponent:2,steps:38,hole:true})
  const rearSeal=form(rear,m.gasket,0,-24.65,37.12,86.42,18.56,[
    [7.85,.06],[8.837,.07],[8.878,.159],[8.834,.428],[7.85,.551]
  ],{hole:true,exponent:2,steps:38})
  const lid=slab(rear,backRib,0,-24.65,36.28,85.58,18.14,7.52,8.999,.189,{exponent:2,steps:38})
  // The lower halves of these concentric bands meet on the same axis
  // as the upper crown. Smooth all five layers before cutting the port.
  for(const piece of [shell,shoulder,polishedBand,rearSeal,lid]){
    for(const sign of [-1,1])roundTip(piece,24.65,.001,sign)
  }
  const gears=mechanism(b,m,lid,shell,polishedBand)
  const port=action(group(b,0,23.8,-3.38),'top')
  port.rotation.x=-PI/2
  socket(port,m,[shell],8.24,3.3,5,{
    micro:true,lip:finish(0x434445,.381,.476),radius:23.8,
  })
  border(b,m,-1,-25.7,-3.833,47.6,12.621,'next')
  border(b,m,1,-38.6,-3.833,47.6,6.014)
  keyboard(kit,b,m)
  const {q:rotor,display,clock}=blade({...kit,map},b,m,rib)
  function paint(f) {
    kit.paint(f)
    rib.color.set(f===finishes[0]?0xfffdf6:f.shell||f.color)
    backRib.color.copy(rib.color)
    band.color.set(f===finishes[0]?0xf6f5f2:f.color)
    m.frame.color.set(f===finishes[0]?0x625e5d:f.trim)
  }
  let arc=0, target=0, t=1
  function update() {
    const a=(1-t+arc)*PI
    rotor.rotation.z=a
    display.material.uniforms.pixels.value=t<.29?clock:map
    gears(a)
    b.position.set(20*Math.sin(t*PI),24.65*(1-t),0)
  }
  function slide(open){t=open;update()}
  function trigger(id){if(id==='shutter')target=target?0:1}
  function focus(name,dt){
    if(name!=='jack')target=0
    if(arc===target)return false
    arc=T.MathUtils.damp(arc,target,7.2,dt)
    if(Math.abs(arc-target)<.0001)arc=target
    update()
    return arc!==target
  }
  slide(1)
  return {...kit,slide,paint,action:trigger,focus}
}

export const handset={
  id:'aura',brand:'Motorola',model:'AURA',series:'R1',pixels:[480,480],accent:'#9a273b',
  finishes,standby:openFace,mode:dial,controlIcon:'twist',detailIcons:['turn','screen'],
  hint:'进入「齿轮窗」，点齿轮让机盖转动，观察相邻齿轮反向旋转。',
  home:{pitch:-.131,yaw:-.337,roll:-.177,zoom:.88},
  states:[{value:1,label:'旋开机盖'},{value:0,label:'收起机盖',keypad:false,zoom:1.434}],
  views:{
    lcd:{y:0,z:7.99,width:55,height:57.3},
    keypad:{y:-48.09,z:1.8,width:52.8,height:59},
    navigation:{y:-28.97,z:2,width:52.5,height:51.9},
    top:{label:'Micro-USB',y:48.45,z:-3.38,pitch:1.51,roll:PI,width:41,height:30,open:0},
    jack:{label:'齿轮窗',yaw:PI,y:2.78,z:-9.28,width:48,height:47},
    adapter:{label:'金属蚀纹',y:47.89,z:7.73,width:56,height:70,pitch:-.23,yaw:-.28},
  },createPhone,
}
