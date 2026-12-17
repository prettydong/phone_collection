import * as T from 'three'
import { canvasMap, disc, finish, form, group, mesh, slab, torus } from '../parts.js'
import { circle, cutOpening, outline, plate } from '../openings.js'
import { lens } from '../handset.js'
import { connectors, endRoll, lightCap } from './7280-ends.js'
import { fashionTag } from './7280-fabric.js'
import { polish } from './nseries-finish.js'
import { box, ramp, spot, text } from '../screens.js'
import { chassis, display, key } from './nseries-parts.js'
import { cameraLens } from './compact-optics.js'

// The exposed red sleeve spans about 42–44 px over a 498 px body
// in the side and camera views. Keep the closed end stops unchanged.
const travel = 11.08
const spinnerX = 22.414,
  spinnerY = 1.915
const alphabet = '0123456789*#'
const lcdInk = '#1d2546'

function softKeys(c, labels) {
  for (const [i, label] of labels.entries()) {
    text(c, label, 205, 15 + 42 * i, i === 1 ? 14 : 12, lcdInk, 'right', i === 1 ? 700 : 500)
  }
}

// The landscape editor uses the same narrow right-hand softkey column
// as standby. Its highlighted cell follows the physical wheel.
function numberEditor(c, number, index) {
  box(c, ramp(c, 0, 0, 0, 104, '#d3e6ff', '#f5fbff', '#d0dffc'), 0, 0, 208, 104)
  box(c, '#9caed9', 3, 17, 160, 1)
  box(c, '#455588', 5, 3, 25, 12)
  text(c, '123', 17, 13, 11, '#fff', 'center', 700)
  text(c, number.length + '/12', 159, 14, 12, lcdInk, 'right')
  text(c, number, 6, 47, number.length > 10 ? 19 : 22, lcdInk, 'left')
  box(c, lcdInk, Math.round(7 + c.measureText(number).width), 29, 1, 21)
  if (index !== undefined) {
    box(c, '#35426c', 4, 75, 158, 26)
    box(c, '#e4edff', 5, 76, 156, 24)
    for (let i = -3; i <= 3; i++) {
      const x = 83 + i * 20
      if (!i) box(c, '#991039', x - 10, 76, 20, 24)
      text(c, alphabet[T.MathUtils.euclideanModulo(index + i, 12)], x, 94, 17, i ? lcdInk : '#fff')
    }
    c.fillStyle = lcdInk
    c.fill(new Path2D('M8 88L12 84V92Z M158 88L154 84V92Z'))
  }
  softKeys(c, ['操作', '选择', '清除'])
}

function screen(c, data = {}) {
  c.save()
  c.scale(240 / 208, 320 / 104)
  box(c, ramp(c, 0, 0, 164, 94, '#fffcf8', '#e8dcd6', '#e6d0cf', '#fff8ee'), 0, 0, 208, 104)
  const ink = '#2f2531'
  if (data.song) {
    box(c, ramp(c, 0, 0, 208, 78, '#370f17', '#ab173b', '#310f13'), 0, 0, 208, 104)
    text(c, '♫', 31, 57, 33, '#ffc58e')
    text(c, data.song, 60, 46, 17, '#fff', 'left', 700)
    text(c, data.playing ? '正在播放' : '暂停', 60, 65, 12, '#fff4e7', 'left')
    box(c, '#fff6', 14, 80, 180, 3)
    box(c, '#ffe7ca', 14, 80, 180 * data.progress, 3)
  } else if (data.number) {
    numberEditor(c, data.number)
  } else {
    c.strokeStyle = '#794640'
    c.lineWidth = 1.8
    c.stroke(new Path2D('M0 95Q66 87 72 16M34 83L25 55M50 76L96 71M63 57L100 25M3 62L42 85'))
    for (const [x, y, r] of [
      [28, 58, 15],
      [73, 25, 23],
      [53, 80, 17],
      [101, 62, 10],
      [11, 86, 12],
    ]) {
      c.save()
      c.translate(x, y)
      for (let i = 0; i < 13; i++) {
        c.rotate((Math.PI * 2) / 13)
        c.beginPath()
        c.ellipse(-r * 0.556, 0, r * 0.511, r * (i % 2 ? 0.118 : 0.172), 0, 0, Math.PI * 2)
        c.fillStyle = ramp(c, -r, 0, 0, 0, '#eeac90', '#a31d3c', '#481a32')
        c.fill()
      }
      spot(c, '#f1bd72', 0, 0, r * 0.219)
      c.restore()
    }
    box(c, '#ffffffe6', 0, 0, 164, 18)
    box(c, '#c0aab2', 0, 18, 164, 1)
    for (let i = 0; i < 5; i++) box(c, ink, 3 + 3 * i, 12 - i * 2, 2, 3 + i * 2)
    text(c, '中国移动', 22, 14, 12, ink, 'left', 600)
    box(c, ink, 135, 5, 21, 10)
    box(c, ink, 156, 8, 2, 4)
    for (let i = 0; i < 5; i++) box(c, '#d9edae', 137 + 4 * i, 7, 2, 6)
    text(c, '10:08', 118, 14, 13, ink, 'right', 600)
    box(c, '#fff8', 164, 0, 44, 104)
    softKeys(c, ['捷径', '菜单', '名片'])
  }
  c.restore()
}

// A radial section runs from the outside wall in towards the axis.
// The rolled edges catch the studio lights independently as the handset turns.
function turned(parent, material, profile) {
  const geometry = new T.LatheGeometry(profile.map(([r, z]) => new T.Vector2(r, z)), 128)
  geometry.rotateX(Math.PI / 2)
  mesh(parent, geometry, material, 0, 0, 0)
}

function brushedCap() {
  const grain = canvasMap(256, 256, (c, w, h) => {
    box(c, '#888580', 0, 0, w, h)
    // Short, overlapping scratches avoid periodic bars at high magnification.
    let seed = 7280
    const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296)
    for (let i = 0; i < 4600; i++) {
      c.fillStyle = random() < 0.52 ? '#655f5927' : '#ffffff39'
      c.fillRect(random() * w - 32, random() * h, 9 + 54 * random(), .795)
    }
  })
  return new T.MeshPhysicalMaterial({
    map: grain, bumpMap: grain, bumpScale: 0.0007, metalness: 0.69, roughness: 0.428,
    anisotropy: 0.68, envMapIntensity: 1.08,
  })
}

function wheel(h, body, pixels) {
  const { m } = h
  const nav = group(body, spinnerX, spinnerY)
  // Leave a narrow band of black lacquer between steel and ivory.
  nav.scale.set(.962,.962,1)
  // A shallow chamfer seats the wheel inside its circular recess.
  disc(nav,m.joint,0,0,8.396,10.393,.367)
  const chrome = finish(0xf2f2ed, 0.102, 0.92, { envMapIntensity: 2.65 })
  polish(chrome,2.59,.014,1.035)
  turned(nav, m.glossy, [[10.59, 8.51], [10.53, 8.9], [10.37, 9.14], [10.1, 9.26], [9.87, 9.15], [9.82, 8.73]])
  turned(nav, chrome, [
    [9.83, 8.71], [9.85, 9.13], [9.79, 9.31], [9.63, 9.47], [9.42, 9.54],
    [9.21, 9.56], [8.99, 9.51], [8.81, 9.39], [8.72, 9.22], [8.68, 8.71],
  ])
  const dial = group(nav)
  const face = finish(0x373335, 0.496, 0.044, { envMapIntensity: .99 })
  polish(face,.054,.13,1)
  turned(dial, face, [
    [8.59, 8.72], [8.59, 9.12], [8.53, 9.26], [8.35, 9.31], [8.14, 9.28],
    [7.57, 9.12], [6.52, 8.99], [5.68, 8.96], [4.9, 8.99], [4.16, 9.1], [3.81, 9.22], [3.691, 8.74],
  ])
  disc(dial, m.silver, 0, 7.94, 9.225, 0.23, 0.096)
  torus(nav,m.black,0,0,9.075,3.512,.129)
  turned(nav,m.joint,[[3.61,8.46],[3.61,9.026],[3.42,9.026],[3.42,8.46]])
  const click = key(h, nav, 'dial-enter')
  click.scale.set(1.012,1.012,1)
  turned(click, chrome, [
    [3.15, 8.74], [3.15, 9.57], [3.09, 9.75], [2.97, 9.86], [2.81, 9.9], [2.69, 9.82],
  ])
  const button=disc(click,brushedCap(),0,0,9.806,2.82,.172)
  const buttonGeo=button.geometry
  const {position,normal}=buttonGeo.attributes
  for(let j=0;j<position.count;j++){
    const x=position.getX(j),y=position.getY(j)
    const h=1-(x*x+y*y)/7.9524
    if(position.getZ(j)>.08){
      position.setZ(j,.086+.114*h)
      normal.setXY(j,normal.getX(j)+x*.029*normal.getZ(j),normal.getY(j)+y*.029*normal.getZ(j))
    }
  }
  buttonGeo.normalizeNormals()
  // Two independent half-annuli remain fixed while the wheel
  // rotates under them. This makes the same gestures work on touchscreens.
  for (const s of [-1, 1]) {
    const hit = mesh(
      nav,
      new T.RingGeometry(3.493, 10.362, 40, 1, s < 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI),
      m.black.clone(),
      0,
      0,
      9.822,
    )
    hit.material.visible = false
    hit.userData.action = s < 0 ? 'dial-prev' : 'dial-next'
  }

  const chooser = canvasMap(104, 208, () => {})
  chooser.colorSpace = T.NoColorSpace
  const c = chooser.image.getContext('2d')
  c.setTransform(0, 1, -1, 0, 104, 0)
  const uniforms = pixels.material.uniforms
  const base = uniforms.pixels.value
  uniforms.chooser = { value: chooser }
  let step = 0,
    picker = false,
    angle = 0
  h.input = id => {
    if (id === 'dial-prev' || id === 'dial-next') {
      step += id === 'dial-next' ? 1 : -1
      picker = true
      return 'dial-refresh'
    }
    if (id === 'dial-enter') {
      picker = true
      return 'key:' + alphabet[T.MathUtils.euclideanModulo(step, 12)]
    }
    if (id !== 'clear') picker = false
  }
  h.displaying = (_, number) => {
    uniforms.pixels.value = picker ? chooser : base
    if (!picker) return
    numberEditor(c, number, step)
    chooser.needsUpdate = true
  }
  h.tick = dt => {
    const target = (-step * Math.PI) / 6
    if (angle === target) return false
    angle = T.MathUtils.damp(angle, target, 18, dt)
    if (Math.abs(angle - target) < 0.001) angle = target
    dial.rotation.z = angle
    return angle !== target
  }
}

function controls(h, body, face) {
  const { m } = h
  for (const s of [-1, 1]) {
    const x = spinnerX + s * 16.355
    for (const sign of [-1, 1]) {
      const g = group(body, x, sign * 6.72)
      const color = s < 0 ? 0x1894ea : sign > 0 ? 0xf34433 : 0x84c737
      const id = s < 0 ? (sign > 0 ? 'clear' : 'dial-enter') : sign > 0 ? 'exit' : 'play'
      g.userData.action = id
      const emitter = s < 0 ? 0x007bea : sign > 0 ? 0xea2718 : 0x4fb311
      const cue = finish(color, 0.39, 0.086, { emissive: emitter, emissiveIntensity: 0.1 })
      h.navLights.push(cue)
      slab(g, m.graphite, 0, 0, .954, 2.266, .195, 8.248, 8.352, .039)
      slab(g, cue, 0, 0, .896, 2.197, .17, 8.236, 8.385, .067)
      const hit = slab(g, m.black.clone(), 0, 0, 5.452, 10.92, 1.231, 8.431, 8.532, 0.047)
      hit.material.visible = false
    }
  }
  fashionTag(body,m,face)
  const side = group(body,23.82,-15.966,2.274)
  side.rotation.x = Math.PI / 2
  side.name='7280 SIM tray'
  // Opposite ends of the metal ejector strip have unlike corner radii.
  const cut=(inset)=>{
    const w=12.443-inset,h=1.693-inset,r=2.361-inset
    const s=new T.Path()
    s.moveTo(-w,-h)
    s.lineTo(w-r,-h)
    s.absarc(w-r,-h+r,r,-Math.PI/2,0)
    s.lineTo(w,h)
    s.lineTo(-w+r,h)
    s.absarc(-w+r,h-r,r,Math.PI/2,Math.PI)
    s.closePath()
    return s
  }
  cutOpening(face,side,cut(0),2.667,m.joint)
  plate(side,m.joint,cut(-.028),[circle(9.986,.062,.843)],-2.717,-.238,.034)
  const stainless=polish(finish(0x9c9a93,.254,.731,{envMapIntensity:1.226}),.864,.065,.928,.019)
  plate(side,stainless,cut(.214),[circle(9.986,.062,.672)],-.329,.079,.079)
  plate(side,m.graphite,circle(9.986,.062,.89),[circle(9.986,.062,.58)],-1.874,.012,.042)
  disc(side,m.hole,9.986,.062,-1.881,.91,.075).name='7280 eject recess'
}

// The far edge carries the long tactile grip. Its painted frame and
// return travel with the earpiece, covering the upper part of the slide.
function grip(moving, m, suede) {
  const side=group(moving,0,15.962,0)
  side.rotation.x=-Math.PI/2
  // Only the inside of the grip is relieved. Preserve its exposed
  // frame and nap while the long red sleeve passes underneath.
  slab(side,m.white,-25.395,.46,30.58,10.642,2.166,-.387,.121,.136).name='7280 grip backing'
  slab(side,suede,-25.926,-.123,25.96,7.58,1.244,-.338,.171,.213)
}
function inlays(body,m) {
  const top=group(body,0,15.975,0)
  top.rotation.x=-Math.PI/2
  const trim=new T.Shape()
  trim.moveTo(10.52,-1.93)
  trim.lineTo(10.52,.64)
  trim.quadraticCurveTo(10.52,3.57,13.42,3.57)
  trim.lineTo(57.47-endRoll(15.975),3.57)
  trim.lineTo(57.47-endRoll(15.975),1.42)
  trim.lineTo(14.29,1.42)
  trim.quadraticCurveTo(11.91,1.42,11.91,-.91)
  trim.lineTo(11.91,-1.93)
  trim.closePath()
  mesh(top,new T.ExtrudeGeometry(trim,{depth:.179,bevelEnabled:false}),m.white,0,0,-.149)
  const lower=group(body,0,-15.972,0)
  lower.rotation.x=Math.PI/2
  slab(lower,m.joint,-23.028,-3.17,11.087,2.918,.934,-1.34,.03,.223)
  slab(lower,m.glossy,-23.028,-3.17,10.72,2.657,.903,-.557,.077,.119)
}

// A split longitudinal mould. Each section starts at the centre seam and
// rolls around one long edge into the face. Inlays are painted in the
// unwrapped surface coordinates, never suspended above the lacquer.
const radius = 4.72, height = 31.91, zFace = 8.26
const shoulder = height/2 - radius

function arcLength(y,z) {
  const d = Math.abs(y)-shoulder
  if(d<0) return y
  const theta = Math.atan2(d, Math.max(0,Math.abs(z)-(zFace-radius)))
  return Math.sign(y)*(shoulder + radius*theta + Math.max(0,zFace-radius-Math.abs(z)))
}

function shellSection(parent, mat, left, right, face, offset) {
  // Two cut lines on the front and one on the rear meet at the edge.
  // Cut along the same x on the two sidewalls so every action opens
  // a single red band all the way across, even midway through the travel.
  const shiftAt = face>0
    ? y=>35.39*T.MathUtils.smoothstep(y,10.52,11.19)
    : y=>-35.39*(1-T.MathUtils.smoothstep(y,2.22,2.91))
  const origin = left + (face<0 && offset===1 ? -35.39 : 0)
  const limit = right + (face>0 && offset===-1 ? 35.39 : 0)
  const width = zFace-.009
  const r=radius
  const corners = face>0?[.12,r,r,.12]:[r,.12,.12,r]
  const part=form(parent,mat,0,0,width,height,corners,[
    [left,.31],[left+.035,.144],[left+.112,.063],[left+.219,.015],[left+.38,0],
    [right-.43,0],[right-.249,.014],[right-.113,.058],[right-.034,.16],[right,.31],
  ], {steps:22,sideSteps:184,exponent:2})
  const g=part.geometry
  g.rotateY(Math.PI/2)
  g.translate(0,0,face*(width*.5+.009))
  const {position:p,uv}=g.attributes
  const n=g.attributes.normal
  // A faint transverse crown breaks the planar reflection on the long faces.
  for(let i=0;i<p.count;i++){
    const y=p.getY(i), z=p.getZ(i)
    // Stagger the two lap joints. The back opens at the camera only above
    // the returning pinstripe, and exposes a separate strip below it.
    let x=p.getX(i)
    const rel=(x-left)/(right-left)
    const edge=offset===1 ? 1-rel : rel
    x+=shiftAt(y)*edge
    const terminal=Math.sign(x)*T.MathUtils.smoothstep(Math.abs(x),54.5,57.071)
    x-=terminal*endRoll(y)
    const slope=(endRoll(y+.001)-endRoll(y-.001))/.002
    n.setY(i,n.getY(i)+terminal*slope*n.getX(i))
    p.setX(i,x)
    const v=arcLength(y,z)
    uv.setXY(i,(x-origin)/(limit-origin),.5+v/46)
    const f=Math.min(1,Math.abs(z)/zFace)
    const s=y/16
    p.setZ(i,z + face*.085*f*f*(1-s*s))
    n.setY(i,n.getY(i)+n.getZ(i)*face*.010625*s)
  }
  {
    // A thin return wraps the slide rail. Closing the entire section would
    // run a wall through the camera as the cover moves across the lens.
    const ring=(p.count-2)/10
    const indices=Array.from(g.index.array.slice(0,-6*ring))
    for(const side of [0,1]){
      if (offset===1 && side===1 || offset===-1 && side===0) continue // separate end plates
      const end=side?right:left
      const cap=new T.PlaneGeometry(1,1,2,284)
      const attr=cap.attributes.position
      for (let i=0;i<attr.count;i++){
        const f=attr.getX(i)+.5
        const r=radius-.204-.326*f
        const v=attr.getY(i)*2*(shoulder+radius*Math.PI/2+zFace-radius)
        const arc=T.MathUtils.clamp((Math.abs(v)-shoulder)/radius,0,Math.PI/2)
        const sidewall=Math.max(0,Math.abs(v)-shoulder-radius*Math.PI/2)
        const y=Math.sign(v)*(Math.min(shoulder,Math.abs(v))+r*Math.sin(arc))
        const z=face*(zFace-radius+r*Math.cos(arc)-sidewall)
        const shift=(offset===1 ? 1-side : side)*shiftAt(y)
        attr.setXYZ(i, end+shift + (side?-1:1)*(.038+.263*f),y,z)
      }
      cap.computeVertexNormals()
      const returnWall=mesh(parent,cap,finish(0x171114,.381,.13,{side:T.DoubleSide}),0,0,0)
      if(face<0 && offset<0)returnWall.name='Rear slider lip'
    }
    g.setIndex(indices)
  }
  g.normalizeNormals()
  if(face<0) {
    // The white pinstripe crosses the working joint. Keep its ink on
    // both lips, but attenuate the polished clear coat where the two
    // rolled edges turn inward. Use distance in the actual rear plane.
    const coat=mat.onBeforeCompile
    mat.onBeforeCompile=shader=>{
      coat(shader)
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 pJoint=localFinish.xy;
        float edgeX=-35.39*(1.-smoothstep(2.22,2.91,pJoint.y));
        float vertical=abs(pJoint.x-edgeX);
        float ramp=clamp((pJoint.x+35.39)/35.39,0.,1.);
        float horizontal=length(vec2(pJoint.x-clamp(pJoint.x,-35.39,0.),
          pJoint.y-2.22-.69*(.5-sin(asin(1.-2.*ramp)/3.))));
        float seam=min(vertical,horizontal);
        float trimShade=1.-smoothstep(.055,.32,seam);
        outgoingLight=mix(outgoingLight,min(outgoingLight,vec3(.029)),trimShade*.868);
        #include <opaque_fragment>`)
    }
    mat.customProgramCacheKey=()=>'7280-rear-inlay'
  }
  return part
}

function paintStock(m, draw) {
  const make=(left,right)=>{
    const mat=new T.MeshPhysicalMaterial({
      roughness:.129, metalness:.073, clearcoat:1,clearcoatRoughness:.045,
      map:canvasMap(Math.round((right-left)*24),1104,()=>{})
    })
    mat.map.anisotropy=8
    // Retain the single coat over the colour break. The lighter inlay
    // catches a softer, wider glint within this continuous clear surface.
    mat.roughnessMap=mat.map
    mat.roughness=.263
    polish(mat,1.15,.004,.918,.032)
    const addPolish=mat.onBeforeCompile
    mat.onBeforeCompile=shader=>{
      addPolish(shader)
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=max(.129,roughnessFactor);')
        .replace('#include <opaque_fragment>',`
          vec2 texel=1.9/vec2(textureSize(map,0));
          vec2 edge=texel+min(fwidth(vMapUv)*.357,texel*1.9);
          float bevel=texture2D(map,vMapUv+edge).g-texture2D(map,vMapUv-edge).g;
          float pale=smoothstep(.23,.49,diffuseColor.g);
          float gleam=1.-smoothstep(.026,.334,abs(reflected.x+.24*reflected.y-.107));
          outgoingLight+=vec3(.96,.942,.827)*pale*(.118*gleam+.26*max(0.,bevel));
          outgoingLight*=1.-.277*pale*max(0.,-bevel);
          #include <opaque_fragment>`)
    }
    mat.customProgramCacheKey=()=>'7280-lacquer-inlay'
    const paint=color=>{
      const c=mat.map.image.getContext('2d')
      c.setTransform(c.canvas.width/(right-left),0,0,-24,-c.canvas.width*left/(right-left),552)
      c.fillStyle=color
      c.fillRect(left-1,-24,right-left+2,48)
      c.lineJoin='round'
      c.lineCap='round'
      c.strokeStyle='#fff9e8'
      draw(c)
      mat.map.needsUpdate=true
    }
    m.wraps.push(paint)
    return mat
  }
  return make
}

function frontStock(m) {
  return paintStock(m,c=>{
    // Two tapered, separated tips run up to the roller. Keep a dark
    // parting line between the key surround and the inner U.
    c.fillStyle=c.strokeStyle
    c.lineWidth=1.22
    c.lineCap='butt'
    c.stroke(new Path2D('M11.21 24V11.9M33.62 24V11.9'))
    c.lineWidth=2.143
    c.stroke(new Path2D('M11.47 10.32V-7.02Q11.47 -9.72 14.17 -9.72H30.65Q33.35 -9.72 33.35 -7.02V10.32'))
    c.fill(new Path2D('M4.86 -24V8.47Q4.86 11.67 8.02 11.67H14.52L13.62 10.74H8.97Q7.22 10.74 7.22 8.32V-24Z M39.97 -24V8.47Q39.97 11.67 36.82 11.67H30.29L31.19 10.74H35.86Q37.61 10.74 37.61 8.32V-24Z'))
    c.fillStyle='#2c2a30'
    c.fill(new Path2D('M14.69 11.91H30.14L30.87 10.59H27.86Q22.41 13.12 16.97 10.59H13.97Z'))
  })(-35.39,57.49)
}

function earStock(m) {
  return paintStock(m,c=>{
    c.lineWidth=2.22
    c.stroke(new Path2D('M-52.81 16.76V-3.41Q-52.81 -5.4 -50.82 -5.4H-41.24Q-39.33 -5.4 -39.33 -3.41V18.72'))
    // Follow the shoulder in the same UV space as the front. A separate
    // planar strip would disappear into the arc where it turns the corner.
    c.fillStyle=c.strokeStyle
    c.fill(new Path2D('M-53.92 16.23V16.84Q-53.92 19.21 -51.24 19.21H-38V17.92H-50.14Q-51.7 17.92 -51.7 16.23Z'))
  })(-57.51,-.17)
}

function earpiece(moving,m,face) {
  const pad=group(moving,-46.08,5.00,8.34)
  cutOpening(face,pad,outline(0,0,11.19,18.29,1.07),1.052)
  const nap=canvasMap(336,592,(c,w,h)=>{
    let seed=135
    const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    c.fillStyle='#0b090b'
    c.fillRect(0,0,w,h)
    for(let i=0;i<43000;i++){
      c.fillStyle=rng()>.51?'#0a070a85':'#62505552'
      c.fillRect(rng()*w,rng()*h,.53+rng()*1.53,1+rng()*3.11)
    }
  })
  const suede=new T.MeshPhysicalMaterial({map:nap,bumpMap:nap,bumpScale:.039,roughness:.989,
    sheen:.159,sheenColor:0x433d40,sheenRoughness:.813})
  const insert=slab(pad,suede,0,0,11.24,18.321,[.48,1.144],-1.038,.069,.182,{sideSteps:18})
  insert.name='7280 receiver insert'
  const g=insert.geometry, p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const y=Math.max(0,p.getY(i)+5.00-shoulder)
    const x=p.getX(i)/5.62
    // Leave a flat inner plane over the telescoping sleeve. Carry
    // the original rolled shoulder only on the exposed suede face.
    const crown=.17*(1-x*x)-radius+Math.sqrt(Math.max(0,radius*radius-y*y))
    p.setZ(i,p.getZ(i)+crown*(p.getZ(i)+1.038)/1.107)
  }
  g.computeVertexNormals()
  const ray=new T.Raycaster()
  insert.updateWorldMatrix(true,false)
  ray.ray.direction.set(0,0,-1).transformDirection(pad.matrixWorld)
  const liner=finish(0x110f11,.837,.034,{side:T.DoubleSide,envMapIntensity:.31})
  for(let i=0;i<5;i++)for(let j=-1;j<=1;j++){
    const x=j*3.385,y=(i-2)*3.06-.13
    ray.ray.origin.set(x,y,1).applyMatrix4(pad.matrixWorld)
    const hit=ray.intersectObject(insert,false)[0]
    if(!hit)throw Error('Missing 7280 earpiece surface')
    const recess=group(pad,x,y,pad.worldToLocal(hit.point).z)
    cutOpening(insert,recess,new T.Path(circle(0,0,.255).getPoints(12)),.683,liner)
    torus(recess,liner,0,0,-.019,.251,.025)
    disc(recess,m.hole,0,0,-.669,.336,.06).name='7280 receiver bore'
  }
  return suede
}

// End the rear shell above the camera with a moulded return. The inside
// edge follows the *dropped* red rail, leaving room for it to telescope.
function cornerGuide(parent,x,name,top,relief=0){
  const path=new T.Path()
  path.moveTo(-.155,15.629)
  path.lineTo(3.54,15.629)
  path.absarc(3.54,11.235,4.394,Math.PI/2,0,true)
  path.lineTo(7.934,10.674)
  path.lineTo(7.762,10.674)
  path.lineTo(7.381,11.265)
  for(let i=0;i<=32;i++){
    const a=.197+(Math.PI/2-.197)*i/32
    const y=10.58+4.85*Math.sin(a)
    const drop=top ? (.718-relief)*T.MathUtils.smoothstep(y,9,15.43) : 0
    path.lineTo(2.335+4.951*Math.cos(a),y-drop+.101*Math.sin(a))
  }
  path.lineTo(-.155,top ? 14.813+relief : 15.531)
  path.closePath()
  const guide=group(parent,x,0,0)
  guide.rotation.set(0,top?Math.PI/2:-Math.PI/2,top?0:Math.PI,'ZXY')
  plate(guide,finish(0x271e21,.498,.065),path,[],-.51,.51,.027).name=name
}

function createPhone(map) {
  const h = chassis()
  const { root, m } = h
  m.wraps=[]
  const paint=h.paint
  h.paint=finish=>{
    paint(finish)
    m.wraps.forEach(fn=>fn(finish.color))
  }
  m.casing.roughness=.195
  m.casing.metalness=.19
  m.stripe.roughness=.235
  m.stripe.metalness=.14
  polish(m.stripe,.61,.016,.97)
  const moving=group(root), body=group(root)
  moving.userData.action=body.userData.action='slide'
  const face=shellSection(body,frontStock(m),-35.39,57.49,1,1)
  const ear=shellSection(moving,earStock(m),-57.51,-35.56,1,-1)
  const back=paintStock(m,c=>{
    // The narrow return widens only where it turns toward the strap.
    c.fillStyle=c.strokeStyle
    c.fill(new Path2D('M33.02 24V-3.93Q33.02 -7.89 36.94 -7.89H59V-3.21H37.55Q34.25 -3.21 34.25 .11V24Z'))
    c.lineWidth=3.12
    c.lineCap='butt'
    c.stroke(new Path2D('M-38 -4.58H5.66Q8.91 -4.58 8.91 -8.11V-13.81'))
    // Use the existing lacquer map for the continuous white return.
    // At the centre seam it meets the two front stripes at x=6 and 39.
    c.fill(new Path2D('M-38 -20.42H35.71Q37.81 -20.42 37.81 -22.68V-24H39.97V-22.7Q39.97 -19.09 36.15 -19.09H-38Z'))
    c.fill(new Path2D('M4.86 -24V-17.7C4.86 -15.47 7.35 -15.9 7.35 -13.73H10.47C10.47 -16.38 7.22 -16.3 7.22 -17.95V-24Z'))
  })(-35.35,57.49)
  shellSection(body,back,.04,57.49,-1,1)
  const slider=paintStock(m,c=>{
    c.lineWidth=3.12
    c.stroke(new Path2D('M-45.2 -24V-7.61Q-45.2 -4.58 -42.6 -4.58H0'))
  })(-57.51,-.08)
  shellSection(moving,slider,-57.51,-.08,-1,-1)
  // The upper return travels beyond the deepest section of the
  // camera bay. Ease its inside arc without changing the rolled lip.
  cornerGuide(moving,-.672,'7280 travelling corner',true,.164)
  cornerGuide(body,.629,'7280 fixed corner',true)
  cornerGuide(moving,-36.18,'7280 lower travelling corner',false)
  cornerGuide(body,-34.78,'7280 lower fixed corner',false)
  // Rounded telescoping red sleeve, clear of both turned exterior lips.
  const rail=slab(body,m.stripe,0,0,14.37,30.86,4.85,-47.554,.09,.385,{steps:22,exponent:2})
  rail.name='7280 telescoping sleeve'
  // Drop the sleeve into the recessed camera bay at its far end.
  const lipVertices=rail.geometry.attributes.position
  for (let i=0;i<lipVertices.count;i++) {
    const drop=T.MathUtils.smoothstep(lipVertices.getZ(i),-14,-12.1)
    const t=T.MathUtils.smoothstep(lipVertices.getY(i),9,15.43)
    lipVertices.setY(i,lipVertices.getY(i)-drop*t*.718)
  }
  rail.geometry.computeVertexNormals()
  rail.rotation.y=Math.PI/2
  // A dark return at the base of the red sleeve closes the hairline seam.
  const lip=slab(body,m.joint,0,0,14.59,30.99,4.9,-35.87,-35.197,.108,{steps:22,exponent:2})
  lip.rotation.y=Math.PI/2
  const recess=group(body,-16.682,0,8.44)
  cutOpening(rail,recess,outline(0,0,36.92,20.41,1.426),2.685)
  // The hidden camera and both shell halves are carried on the same axis.
  const rear=group(body)
  rear.rotation.y=Math.PI
  // The labyrinth seam needs a dark stop behind the stepped return.
  // Keep it clear of the camera bay and both exposed red end bands.
  slab(rear,m.joint,17.718,2.51,35.23,.986,.265,6.986,7.286,.061)
  const eye=group(rear,5.897,7.363,7.21)
  disc(eye,m.black,0,0,.017,3.76,.214)
  torus(eye,finish(0x514c48,.297,.491),0,0,.147,3.515,.196)
  for(const r of [3.193,2.79,2.375])torus(eye,m.graphite,0,0,.135,r,.109)
  plate(eye,m.black,circle(0,0,2.241),[circle(0,0,1.597)],.101,.265,.042)
  cameraLens(eye,0,0,.124,1.54,.113,{color:0x212334,pupil:.528,reflection:.741})
  lens(eye,0,0,.372,4.439,4.439,2.219,.107,{reflection:1.446})
  eye.name='Hidden camera'
  eye.userData.action='jack'
  const suede=earpiece(moving,m,ear)
  grip(moving,m,suede)
  inlays(body,m)
  const screenFrame=group(body,-16.682,0,8.44)
  cutOpening(face,screenFrame,outline(0,0,36.84,20.314,1.456),2.627)
  const mirror=polish(finish(0x381e24,.139,.663,{envMapIntensity:1.47}),1.26,.015,1.04)
  const pixels=display(body,m,map,-16.682,0,8.311,33.08,16.54,{border:1.876,radius:1.426,frame:mirror,cover:false})
  lens(screenFrame,0,0,-.134,36.993,20.493,1.505,.452,{reflection:2.034,mirrorGain:3.25})
  controls(h,body,face)
  wheel(h,body,pixels)
  connectors(body,m,face)
  // Shadow the closed end of the upper guide, where the red inner
  // sleeve would otherwise show through the seam above the display.
  const seat=slab(body,m.joint,0,9.24,14.61,12.72,[4.93,.22],-.295,-.008,.074)
  seat.rotation.y=Math.PI/2
  const signal=lightCap(moving,m)
  const dialTick=h.tick
  let pulse=0, lastOpen
  h.tick=dt=>{
    const dial=dialTick(dt)
    if (!pulse) return dial
    pulse=Math.max(0,pulse-dt)
    const power=Math.sin(Math.PI*pulse/1.53)**2
    signal.emissiveIntensity=power*.88
    signal.color.setRGB(.91-.27*power,.9-.87*power,.85-.84*power)
    return pulse>0 || dial
  }
  h.paint(handset.finishes[0])
  h.slide = value => {
    if (lastOpen!==undefined && Math.abs(value-lastOpen)>.01) pulse=1.53
    lastOpen=value
    moving.position.x = (-value * travel) / 2
    body.position.x = (value * travel) / 2
  }
  h.slide(1)
  return h
}

export const handset = {
  id: '7280',
  brand: 'Nokia',
  model: '7280',
  series: 'Fashion',
  accent: '#af1830',
  pixels: [208, 104],
  standby: screen,
  mode: screen,
  // The collection keeps the floral standby. Comparison uses the editor
  // that was active in the source photograph, including the letter strip.
  sample(c) {
    c.save()
    c.scale(240/208,320/104)
    box(c,ramp(c,1,0,91,104,'#c9d7f2','#e6eafd','#c7dbfa'),0,0,208,104)
    box(c,'#7e87bb',2,16,156,1)
    c.fillStyle='#394977'
    c.fill(new Path2D('M2 4L5 1L15 11L15 15L11 14Z M3 7L8 12H5L1 8Z'))
    box(c,'#29386b',17,2,22,12,1)
    text(c,'abc',28,12,11,'white','center',600)
    text(c,'134/1',157,13,12,lcdInk,'right')
    text(c,'Stress å skriva',3,34,15,lcdInk,'left',400)
    text(c,'meldinga..',3,53,15,lcdInk,'left',400)
    box(c,'#353960',81,39,1,16)
    box(c,'#4b5e95',1,79,152,24)
    box(c,'#d9e5ff',2,80,150,22)
    box(c,'#85924c',8,85,17,12,1)
    c.fillStyle='#fcf5e3'
    c.fill(new Path2D('M9 95L15 89L18 92L21 88L24 95Z'))
    for(const [i,ch] of [...'‹ B A F S D ›'].entries()) {
      const x=32+i*9.48
      if(i===6)box(c,'#a40a30',x-9.34,80,18.68,22)
      text(c,ch,x,97,15,i===6?'#fff':'#364c88')
    }
    for(const [i,label] of ['Options','Select','Clear'].entries())
      text(c,label,205,15+42*i,i===1?14:12,lcdInk,'right',400)
    c.restore()
  },
  createPhone,
  keyLabel: '拨轮特写',
  wide: { width: 127, height: 32 },
  detailIcons: ['camera', 'turn'],
  hint: '点拨轮两侧选号，按中心确认。上沿的 NOKIA 小布标是原机时尚系列的标识，点它可看织纹。',
  finishes: [
    { name: '黑红', color: '#0d090d', stripe: '#a71826' },
    { name: '墨绿', color: '#133037', stripe: '#b58c4d' },
    { name: '绛紫', color: '#351930', stripe: '#ba6984' },
  ],
  home: { pitch: -0.257, yaw: -0.246, roll: -0.169, zoom: 1.457 },
  states: [
    { value: 1, label: '拉开机身' },
    { value: 0, label: '收拢机身', width: 115, zoom: 1.052 },
  ],
  views: {
    lcd: { x: -16.682, y: 0, z: 7.14, width: 43, height: 30, open: 0 },
    keypad: { x: spinnerX, y: spinnerY, z: 9.38, width: 48, height: 42, open: 0, label: '拨轮' },
    navigation: { x: spinnerX, y: 0, z: 8.35, width: 63, height: 45, open: 0, label: '功能键' },
    top: { yaw: -Math.PI / 2, x: 57.35, y: 0, z: 0, width: 43, height: 46, label: '底部接口', open: 0 },
    jack: { yaw: Math.PI, x: 0, y: 7.46, z: -7.346, width: 53, height: 37, label: '隐藏相机' },
    adapter: { x: 44.4, y: 16.1, z: 3.84, pitch: .31, yaw: -.22, width: 25, height: 20, label: '织标', open: 0 },
  },
}
