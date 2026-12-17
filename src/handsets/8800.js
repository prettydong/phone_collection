import { arch } from './nseries-finish.js'
import * as T from 'three'
import { canvasMap, disc, finish, form, group, mesh, nokiaMark, print, slab, torus } from '../parts.js'
import { circle, cutOpening, outline, plate } from '../openings.js'
import { lens } from '../handset.js'
import { bottom, box, ramp, spot, text } from '../screens.js'
import { abc, chassis, display, key, lit, symbols } from './nseries-parts.js'
import { cameraLens } from './compact-optics.js'

function sample(c) {
  box(c, ramp(c, 0, 0, 157, 300, '#071022', '#0b233a', '#0d3762', '#061831', '#030a11'), 0, 0, 240, 320)
  c.save()
  c.globalCompositeOperation = 'screen'
  for (let i = 0; i < 106; i++) {
    const t = i / 106
    c.strokeStyle = i % 17 === 0 ? '#a7e8ff5f' : '#64b7f421'
    c.lineWidth = i % 17 === 0 ? 0.819 : 1.62
    c.beginPath()
    c.moveTo(-12, 134 + 101 * t)
    c.bezierCurveTo(74, 102 + t * 108, 154, 122 - t * 33, 254, 22 + t * 114)
    c.stroke()
    c.strokeStyle = '#2372d61f'
    c.beginPath()
    c.moveTo(-8, 125 + t * 97)
    c.bezierCurveTo(20 + t * 80, 180, 124, 150 + t * 97, 257, 111 + t * 137)
    c.stroke()
  }
  // A softer reflected copy of the upper ribbon crosses the lower half.
  for (let i = 0; i < 47; i++) {
    c.strokeStyle = i === 0 ? '#76b5da7d' : '#5499be12'
    c.lineWidth = 1.054
    c.beginPath()
    c.moveTo(-15, 161 + i * 0.848)
    c.bezierCurveTo(100, 177 + i * 0.14, 141, 192 + i * 0.378, 250, 268 + i * 1.11)
    c.stroke()
  }
  const halo = c.createRadialGradient(160, 104, 0, 160, 104, 66)
  halo.addColorStop(0, '#88dafa')
  halo.addColorStop(0.23, '#237999')
  halo.addColorStop(1, '#08152300')
  spot(c, halo, 160, 104, 67)
  c.restore()
}

function standby(c) {
  sample(c)
  // Series 40 groups the battery with the signal meter at top left.
  // The time is opposite it, with the operator name on the second line.
  const ice='#d1ecff'
  c.strokeStyle=ice
  c.lineWidth=1.5
  c.stroke(new Path2D('M8 20V6M4 6H12L8 12Z'))
  for(let i=0;i<6;i++)box(c,ice,12+3.85*i,17-2*i,2.8,3+2*i)
  box(c,'#3885ae',38,7,24,12,1)
  box(c,ramp(c,38,8,38,18,'#e2f6ff','#84d2f8','#479cda'),39,8,21,10)
  box(c,ice,62,10,2,6)
  text(c,'10:08',235,24,21,ice,'right',500)
  text(c,'中国移动',5,39,14,ice,'left')
  bottom(c,'捷径','通讯录',ice,'功能表')
}

function clock() {
  return canvasMap(240, 320, (c, w, h) => {
    box(c, '#020204', 0, 0, w, h)
    c.translate(120, 146)
    c.strokeStyle = '#a29b8a'
    c.lineWidth = 1.53
    c.beginPath()
    c.arc(0, 0, 99, 0, Math.PI * 2)
    c.stroke()
    for (let i = 0; i < 60; i++) {
      box(c, i % 5 ? '#75736f' : '#e9ddc3', i % 5 ? -0.62 : -1.47, -93, i % 5 ? 1.24 : 2.94, i % 5 ? 3.74 : 11.63)
      c.rotate(Math.PI / 30)
    }
    for (const [angle, size, width, color] of [
      [-56, 56, 5, '#e3d6bd'],
      [48, 78, 3, '#fff9ee'],
      [156, 84, 1.3, '#be8552'],
    ]) {
      c.save()
      c.rotate((angle * Math.PI) / 180)
      box(c, color, -width / 2, -size, width, size + 8, width / 2)
      c.restore()
    }
    spot(c, '#f4d9a3', 0, 0, 5)
    text(c, '01   /   01', 0, 135, 16, '#c6bcab')
  })
}

const travel = 27.68
// Both black caps meet at the same height. Trim only the straight part of
// the sidewall. The radius of the rolled shoulder, the rails and the gap
// behind the display are independent of the thickness of that wall.
const capDrop = 0.87
const deck = z => z - capDrop

// Keep the mating edge straight as each end of the shell rolls inwards.
// The opposite end and both sides follow the full inset of the profile.
function shell(parent, material, y, height, endRadius, profile, direction) {
  const rings = profile.map(([z, inset]) => [z, inset, {
    height: height + inset,
    y: -direction * inset / 2,
    radius: direction > 0 ? [endRadius, inset + 0.16] : [inset + 0.16, endRadius],
  }])
  return form(parent, material, 0, y, 45.6, height, 0, rings, {
    exponent: 2, steps: 20, sideSteps: 8,
    curve: (x, v) => -direction * 0.83 * (x / 22.8) ** 2 * (0.5 + direction * v / height),
  })
}

// Each stainless steel edge is a single bent strip with a hollow underside.
// Its legs terminate at the side rails, leaving the keypad passage clear.
function rolledEdge(parent, metal, y) {
  const frame = group(parent, 0, y)
  frame.rotation.x = Math.PI / 2
  const edge = new T.Path()
  edge.moveTo(22.79, 1.9)
  edge.lineTo(22.79, deck(4.38))
  edge.absarc(19.61, deck(4.38), 3.18, 0, Math.PI / 2)
  edge.lineTo(-19.61, deck(7.56))
  edge.absarc(-19.61, deck(4.38), 3.18, Math.PI / 2, Math.PI)
  edge.lineTo(-22.79, 1.9)
  edge.lineTo(-22.06, 1.9)
  edge.lineTo(-22.06, deck(4.38))
  edge.absarc(-19.61, deck(4.38), 2.45, Math.PI, Math.PI / 2, true)
  edge.lineTo(19.61, deck(6.83))
  edge.absarc(19.61, deck(4.38), 2.45, Math.PI / 2, 0, true)
  edge.lineTo(22.06, 1.9)
  edge.closePath()
  plate(frame, metal, edge, [], -0.325, 0.325, 0.08)
}

const shoulder = [
  [4.38, 0], [5.17, 0.106], [5.91, 0.413], [6.55, 0.9], [7.03, 1.54],
  [7.34, 2.28], [7.445, 3.07], [7.445, 3.28],
].map(([z, inset]) => [deck(z), inset])

function front(h, slide, map) {
  const { m } = h
  const cap = group(slide, 0, 16.24)
  cap.userData.action = 'slide'
  // The return just behind the steel lip faces into the sliding key
  // tray. Do not reflect the open studio across that shadowed wall.
  const movingCase=gloss(m.casing.clone(),.182,.174)
  movingCase.color=m.casing.color
  movingCase.roughness=.114
  const lacquer=movingCase.onBeforeCompile
  movingCase.onBeforeCompile=shader=>{
    lacquer(shader)
    shader.vertexShader='varying float returnShade, shoulder;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      shoulder=smoothstep(3.86,5.83,position.z)*smoothstep(.16,.44,normal.z);
      returnShade=smoothstep(37.72,37.97,-position.y)*smoothstep(.66,.97,-normal.y);`)
    shader.fragmentShader='varying float returnShade, shoulder;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=shoulder*vec3(.095,.098,.104)*smoothstep(.076,.65,length(r.xy));
      outgoingLight*=1.-.925*returnShade;
      #include <opaque_fragment>`)
  }
  movingCase.customProgramCacheKey=()=>'arte-slide-return'
  const housing = shell(cap, movingCase, 0, 75.98, 9.27, [
    [1.87, 0.461], [2.01, 0.096], [2.23, 0], ...shoulder,
  ], 1)
  const head = group(cap, 0, 0, -capDrop)
  const bezel = slab(head, m.glossy, 0, 0, 41.94, 74.26, [7.32, 0.88], 6.81, 7.49, 0.294, { bow: 0.418 })
  const window = group(head, 0, 7.746)
  const recess = group(window, 0, -1.46, 8)
  const glassSeat = outline(0, 0, 31.76, 41.95, 0.55)
  cutOpening(housing, recess, glassSeat, 1.4)
  cutOpening(bezel, recess, glassSeat, 1.4)
  // The black print touches the inner face. Only the clear cover reflects
  // the studio, avoiding a second grey reflection on the printed border.
  const mask=new T.MeshBasicMaterial({color:0x090a0d})
  display(window,{...m,graphite:mask},map,0,-1.46,8.53,30.53,40.718,
    {kind:'oled',border:.61,cover:false,depth:.601,radius:.545,frame:mask})
  // The small dark window at the left of the receiver is beneath
  // the continuous outer glass. Open the black mask only.
  const sensorX=-13.44,sensorY=25.87
  plate(window, mask, outline(0, 0, 41.53, 57.932, 6.82, 1.23),
    [outline(0, -1.46, 31.167, 41.368, 0.513),circle(sensorX,sensorY,.789)],7.236,7.919,.076)
  disc(window,m.hole,sensorX,sensorY,7.69,.778,.19)
  disc(window,finish(0x28272b,.317,.49),sensorX,sensorY,7.841,.678,.108)
  print(window, nokiaMark('#d0d2d6'), 0, 21.94, 7.929, 11.14, 1.928)
  const cover = lens(window, 0, 0, 8.522, 41.661, 58.107, [6.82, 1.235], 0.593)
  cover.material.uniforms.reflectionGain.value = 1.13
  cover.material.uniforms.aperture.value.set(15.584,20.684,-1.46)
  cover.material.fragmentShader=cover.material.fragmentShader
    .replace('edgeLight * mix(','.46 * edgeLight * mix(')
    .replace('float reflection =',`
    // Above and below the handset, the reflected ray meets a broad
    // card. Both the dim wash and its bright edge obey the glass Fresnel.
    float ceiling=smoothstep(.61,.914,abs(ray.y));
    float strip=ray.x+.47*(ray.z+.282);
    float panel=smoothstep(-.028,.002,strip)*(1.-smoothstep(.002,.122,strip));
    float glint=1.-smoothstep(.001,.011+.64*fwidth(strip),abs(strip+.006));
    light+=ceiling*(1.-bevel)*(.91*panel+.72*glint);
    float reflection =`)
  const watch = print(window, clock(), 0, -1.46, 7.539, 30.53, 40.718)
  watch.visible = false
  watch.renderOrder = 1
  watch.raycast = () => {}
  h.input = id => {
    if (id !== 'shutter') watch.visible = false
  }
  h.action = id => {
    if (id === 'shutter') watch.visible = !watch.visible
  }
  const sound = group(head, 0, 34.976)
  sound.userData.action = 'adapter'
  const throat=group(sound,0,0,8.736)
  cutOpening(cover,throat,outline(0,0,12.706,2.11,.751),.747)
  throat.children[0].material=m.black
  slab(sound, m.hole, 0, 0, 12.88, 2.216, .844, 7.897, 8.118, .064)
  for (let i = -11; i <= 11; i++) slab(sound, m.joint, i * 0.49, 0, 0.127, 1.552, 0.051, 8.057, 8.201, 0.04)
  const nav = group(head, 0, -29.337)
  nav.userData.action = 'shutter'
  const surround=slab(nav,m.glossy,0,0,41.86,14.78,[.649,.874],6.691,7.59,.433)
  // Leave a guided opening and stop above the black backing even
  // at the bottom of the navigation key's stroke.
  cutOpening(surround,group(nav,0,0,7.7),outline(0,0,13.756,13.185,3.843),.376,m.hole)
  for (let side of [-1, 1]) {
    const control = group(nav, side * 13.96)
    control.userData.action = side === -1 ? 'play' : 'clear'
    slab(control, m.black, 0, 0, 13.788, 14.18, 0.588, 7.416, 7.729, 0.154)
    for (const s of [-1, 1]) {
      const k = group(control, 0, s * 3.24)
      if (s === -1 && side === 1) k.userData.action = 'exit'
      const line = finish(0x35393d, .248, .217, {
        emissive: side === 1 && s === -1 ? 0xf9514b : side === -1 && s === -1 ? 0x86ffb7 : 0xd5ecff,
        emissiveIntensity: 0,
      })
      line.emissive.multiplyScalar(.695)
      h.navLights.push(line)
      slab(k, line, 0, 0, 6.26, .497, .221, 7.697, 7.757, .027)
      if (s < 0) slab(k, line, side*2.889, .508, .483, 1.451, .221, 7.697, 7.756, .026)
      const hit = slab(k, m.joint.clone(), 0, 0, 13, 6.34, 0.364, 7.809, 7.851, 0.019)
      hit.material.visible = false
    }
    slab(control, m.joint, 0, 0, 13.31, 0.104, 0.05, 7.695, 7.742, 0.021)
  }
  const center = key(h, nav, 'play')
  slab(center, m.hole, 0, 0, 13.42, 12.817, 3.93, 7.668, 7.837, .076)
  // The outside shoulder and the return into the black centre are
  // both polished. A shadow line remains around the smaller inlay.
  const inside={width:10.766,height:10.197,radius:2.741}
  form(center,m.rim,0,0,13.064,12.461,3.79,[
    [7.824,.155],[8.113,0],[8.347,.094],[8.526,.316],
    [8.581,.561],[8.55,.801],[8.461,-.084,inside],
    [8.332,0,inside],[7.828,0,inside],
  ],{hole:true,steps:16,exponent:2.23})
  slab(center,m.joint,0,0,10.759,10.188,2.735,7.825,8.303,.112)
  arch(slab(center,m.glossy,0,0,10.244,9.721,2.579,8.278,8.735,.19),.175,10.244,9.721,8.531)
  rolledEdge(cap, m.rim, -37.61)
}

// Keep the illuminated numerals seated on the arched key faces. In an
// oblique view a flat label would lift clear of the top and bottom edges.
function padPrint(h, sign, color) {
  const {width,height}=sign.geometry.parameters
  sign.geometry.dispose()
  const geo=sign.geometry=new T.PlaneGeometry(width,height,10,8)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    const x=(p.getX(i)+sign.position.x)/6.289, y=(p.getY(i)+sign.position.y)/3.1695
    p.setZ(i,-.299*(.16*x*x+y*y))
  }
  geo.computeVertexNormals()
  // Tinted translucent printing keeps a visible difference between
  // reflected daylight and the fully illuminated glyph.
  const ink=lit(h,sign,color)
  ink.material.color.set(0xb2b3b5)
  ink.material.emissive.multiplyScalar(.607)
  return ink
}

// The markings on an Arte ridge are a single illuminated transfer.
// The right hand column reads inwards, with the numeral on the right.
function arteLegend(i) {
  return canvasMap(540,222,c=>{
    c.translate(270,111)
    c.scale(50,50)
    const stroke=(path,width=.224)=>{
      c.lineWidth=width
      c.stroke(new Path2D(path))
    }
    const side=i%3===2?-1:1
    const forms=[
      'M-.72 -1.26H.03V1.26',
      'M-.92 -1.26H.74Q.94 -1.26 .94 -1.03V-.61L-.94 .73V1.26H.96',
      'M-.97 -1.26H.78Q.94 -1.26 .94 -1.04V1.06Q.94 1.26 .73 1.26H-.97M-.66 -.05H.94',
      'M.54 1.26V-1.26L-1.04 .51H1.04',
      'M.9 -1.26H-.94V-.13H.71Q.94 -.13 .94 .11V1Q.94 1.26 .68 1.26H-.96',
      'M.92 -1.26H-.72Q-.94 -1.26 -.94 -1.03V1.02Q-.94 1.26 -.72 1.26H.72Q.94 1.26 .94 1.02V.15Q.94 -.08 .72 -.08H-.94',
      'M-1 -1.26H.97L-.48 1.26',
      'M-.93 -.04H.93M-.72 -1.26H.72Q.94 -1.26 .94 -1.04V1.04Q.94 1.26 .72 1.26H-.72Q-.94 1.26 -.94 1.04V-1.04Q-.94 -1.26 -.72 -1.26Z',
    ]
    c.fillStyle=c.strokeStyle='#f1f2f4'
    c.lineJoin='round'
    c.lineCap='square'
    c.save()
    c.translate(-side*3.325,0)
    if(i<9){
      if(i===8)c.rotate(Math.PI)
      stroke(forms[i===8?5:i],.288)
    }else if(i===9){
      for(let n=0;n<3;n++){
        stroke('M0 -1.145V1.145',.229)
        c.rotate(Math.PI/3)
      }
    }else if(i===10){
      c.beginPath()
      c.roundRect(-.943,-1.254,1.886,2.508,.186)
      c.lineWidth=.25
      c.stroke()
    }else stroke('M-.48 -1.224V1.224M.48 -1.224V1.224M-1.015 -.443H1.015M-1.015 .443H1.015',.236)
    c.restore()
    c.translate(side*1.262,0)
    if(!i){
      for(const x of [-.958,.958]){
        c.beginPath();c.roundRect(x-.721,-.481,1.442,1.281,.188)
        c.lineWidth=.205;c.stroke()
      }
      stroke('M-.968 .802H.968',.188)
    }else if(i<9){
      c.font='500 1.971px Arial, sans-serif'
      c.textAlign='center'
      c.fillText(abc[i].toUpperCase(),0,.732,5.43)
    }else if(i===9)stroke('M-.664 0H.664M0 -.742V.742')
    else if(i===10){
      stroke('M-1.042 .84V1.375H1.042V.84',.209)
      c.beginPath();c.ellipse(0,-.53,1.035,.721,0,-1.035,4.047)
      c.lineWidth=.232;c.stroke()
      c.beginPath();c.arc(.1,-1.038,.213,0,Math.PI*2);c.fill()
      stroke('M-.169 -.568H.079L-.184 -.021H.117',.209)
    }else{
      stroke('M-1.86 -.028L-1.185 -.784L-.51 -.028H-.88V.84H-1.49V-.028Z',.173)
      c.beginPath();c.ellipse(.684,.526,.436,.345,-.37,0,Math.PI*2);c.fill()
      stroke('M1.024 .513V-1.02L1.571 -.776M.447 -1.015L1.845 .785',.234)
    }
  })
}

function keys(h, slide) {
  const { m } = h
  const bar = group(slide, 0, -35.48, deck(1.666))
  bar.name='Arte sliding key tray'
  // Full-length black runners slide into the open end of the sleeve.
  slab(bar, m.black, 0, 0, 43.24, 27.871, [0.44, 5.1], -1.76, 2.501, 0.69)
  for (const s of [-1, 1]) {
    const runner = slab(bar, m.glossy, s * 20.94, 0.68, 1.64, 26.41, 0.39, 0.19, 3.927, 0.52, { sideSteps: 26 })
    // Taper the last few millimetres into the curved end of the track.
    const track = runner.geometry.attributes.position
    for (let i = 0; i < track.count; i++) {
      const bend = Math.max(0, -track.getY(i) - 8.21)
      const offset = (s * track.getX(i) + 0.82) * 0.5 * bend ** 2 / 12.6
      track.setX(i, track.getX(i) - s * offset)
    }
    runner.geometry.computeVertexNormals()
    slab(bar, m.metal, s * 21.695, 1.91, 0.197, 23.83, 0.079, 2.53, 2.83, 0.06)
  }
  slab(bar, m.seam, 0, 0, 40.18, 28.033, [1.38, 3.431], 1.383, 2.67, 0.417)
  slab(bar, m.hole, 0, 0, 39.21, 27.52, 0.674, 2.286, 2.733, 0.146)
  // The return behind the last row slides into the rounded throat.
  // Keep it inboard of the curved corners and below the fixed roof.
  slab(bar,m.black,0,-13.379,35.91,.906,.209,2.667,3.912,.071).name='Arte lower tray return'
  for (let s of [-1, 1]) slab(bar, m.rim, s * 19.989, 0.57, 0.884, 26.72, 0.302, 1.967, 3.282, 0.157)
  for (let i = 0; i < 12; i++) {
    const col = i % 3,
      row = Math.floor(i / 3)
    const x = (col - 1) * 12.682
    const mat = gloss(finish(0x06070a, 0.149, 0.567), 0.258, 0.078)
    const keycap = key(h, bar, 'key:' + symbols[i], x, (1.5 - row) * 6.49, mat)
    arch(
      form(keycap, mat, 0, 0, 12.578, 6.339, 0.321, [
        [2.914, 0.129],
        [3.017, 0],
        [3.144, 0.14],
        [3.294, 0.325],
        [3.419, 0.573],
        [3.512, 0.827],
        [3.554, 1.038],
        [3.554, 1.61],
        [3.554, 2.55],
      ].map(([z, inset]) => [z, inset, { radius: inset + 0.18 }]), { steps: 5, sideSteps: 8 }),
      0.299,
      12.578,
      6.339,
      2.99,
    )
    slab(keycap, m.seam, 0, -3.131, 12.461, 0.096, 0.04, 2.966, 3.176, 0.031)
    padPrint(h,print(keycap,arteLegend(i),0,0,3.867,10.8,4.44),0xfff8eb)
    if(i===4) for(const side of [-1,1]){
      const dome=mesh(keycap,new T.SphereGeometry(.32,24,12),m.black,side*5.282,1.756,3.655)
      dome.scale.z=.526
    }
  }
}

// Wide strip lights reflected in polished steel and dark lacquer. The
// reflection follows the surface normal around the shell and both ends.
function gloss(material, exposure, strength) {
  material.onBeforeCompile = shader => {
    shader.uniforms.lacquer = { value: new T.Vector2(exposure, strength) }
    shader.fragmentShader = 'uniform vec2 lacquer;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 viewRay = normalize(vViewPosition);
      vec3 r = reflect(-viewRay, normal);
      float side = smoothstep(0.75, 0.94, -r.x + 0.04 * r.z);
      float strip = smoothstep(0.50, 0.83, r.x - 0.12 * r.y);
      float top = smoothstep(0.53, 1.05, r.y - 0.57 * r.x);
      // A bright strip on the rolled flanks with black flags either side.
      float edge = 1. - smoothstep(.08, .28, abs(r.y+.21));
      float shade = 1. - smoothstep(.035,.095,abs(r.y+.057));
      float softbox = top * smoothstep(.24, .62, -r.z) * (1. - smoothstep(-.05,.23,r.x));
      float shine = (.88 * side * edge + .24 * strip) * (1. - .87 * shade * side);
      shine += .89 * softbox + .33 * pow(1. - clamp(dot(normal, viewRay), 0., 1.), 4.);
      float ribbon = r.x - .42*r.y;
      float grazing = 1.-clamp(dot(normal,viewRay),0.,1.);
      float reflection = 1.-smoothstep(.017,.161,abs(ribbon-.26));
      reflection += .42*(1.-smoothstep(.017,.102,abs(r.y+.7*r.x+.29)));
      float diagonal=.16+.34*r.x+r.y;
      float returnLight=(1.-smoothstep(.009,.084,abs(diagonal)))*smoothstep(-.96,-.12,r.z);
      float sweep=1.-smoothstep(.014,.114,abs(r.x+.68*r.y-.501));
      shine+=sweep*mix(.17,.03,smoothstep(.19,.5,lacquer.y));
      shine += reflection*(.21+.91*grazing*grazing)+.35*returnLight;
      outgoingLight = outgoingLight * lacquer.x + vec3(0.93, 0.96, 1.) * lacquer.y * shine;
      // A wide light card can otherwise bleach the whole steel band.
      // Keep the darker ends of the reflection and its colour ratios.
      if(lacquer.x>.6){
        float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
        float high=max(peak-.49,0.);
        outgoingLight*=1.-(high-high/(1.+1.94*high))/max(peak,.001);
      }else{
        // A dim diffused room reflection on the polished black glass.
        float ambient=.0028+.0018*smoothstep(-.61,.72,r.y-.34*r.x);
        outgoingLight+=vec3(.85,.93,1.)*ambient;
      }
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => 'arte-gloss'
  return material
}

function weave(h) {
  const cloth = canvasMap(256, 512, (c, w, H) => {
    for (let y = 0; y < H; y += 8)
      for (let x = -8; x < w; x += 8) {
        const v = ((x + y) / 8) % 2
        c.fillStyle = v ? '#35373d' : '#212226'
        c.fillRect(x, y, 8, 8)
        for (let i = 0; i < 4; i++) {
          c.fillStyle = '#686a723e'
          c.fillRect(x + (v ? 2 * i : 0), y + (v ? 0 : 2 * i), v ? 1 : 8, v ? 8 : 1)
        }
      }
  })
  cloth.wrapS = cloth.wrapT = T.RepeatWrapping
  cloth.repeat.set(1.87, 1.72)
  const material = gloss(new T.MeshPhysicalMaterial({
    color:0x19191c, metalness:.47, roughness:.149, map:cloth, clearcoat:.91, clearcoatRoughness:.069,
  }), 0.178, 0.178)
  // Keep the optional weave reachable by the texture disposer in all finishes.
  material.carbonMap = cloth
  const paint = h.paint
  h.paint = f => {
    paint(f)
    material.color.set(f.carbon ? 0xf7f7ff : f.stripe)
    material.map = f.carbon ? cloth : null
    material.roughness = f.carbon ? 0.305 : 0.109
    material.metalness = f.carbon ? .2 : .596
    material.clearcoat = f.carbon ? .36 : .9
    material.needsUpdate = true
  }
  return material
}

// A shallow pressed emblem carries narrow strokes, unlike the white
// screen print on the front. Both the land and the bevel catch light.
function steelStamp(back,metal) {
  const mark=group(back,0,13.59,7.076)
  mark.name='Arte pressed signature'
  const path=points=>new T.Path(points.map(([x,y])=>new T.Vector2(x-5.3,y-.957)))
  const stamp=(face,holes=[])=>plate(mark,metal,face,holes,0,.071,.023)
  stamp(path([[0,0],[0,1.914],[.352,1.914],[1.849,.362],[1.849,1.914],
    [2.134,1.914],[2.134,0],[1.777,0],[.286,1.556],[.286,0],[0,0]]))
  stamp(outline(-1.718,0,1.942,1.914,.298),[outline(-1.718,0,1.365,1.322,.116)])
  stamp(outline(-.137,0,.293,1.914,.012))
  stamp(path([[5.362,.995],[6.562,1.914],[7.028,1.914],[5.833,.995],
    [7.148,0],[6.68,0],[5.362,.995]]))
  stamp(outline(2.394,0,.297,1.914,.012))
  stamp(path([[8.343,0],[9.278,1.914],[9.676,1.914],[10.6,0],[10.252,0],
    [10.025,.478],[8.911,.478],[8.684,0],[8.343,0]]),
    [path([[9.063,.759],[9.474,1.634],[9.891,.759],[9.063,.759]])])
  return mark
}

function sleeve(h, base, slider) {
  const { m } = h
  const inlay = weave(h)
  // Only the black lip and recessed steel backing move past the shoulder.
  // The backing clears the fixed rim even with the slider fully retracted.
  const lip=slab(slider,m.black,0,16.12,45.27,75.82,[9.12,.54],1.717,2.473,.279,{bow:.622})
  lip.name='Arte moving lip'
  const grain=canvasMap(768,192,(c,w,h)=>{
    c.fillStyle='#ececeb'
    c.fillRect(0,0,w,h)
    for(let x=0;x<w;x++){
      c.fillStyle='rgba(41,40,39,'+(.057+.029*Math.cos(3.22*x)+.025*Math.sin(1.772*x))+')'
      c.fillRect(x,0,1,h)
    }
  })
  const backing=finish(0x747779,.409,.577,{map:grain})
  const leaf=slab(slider,backing,0,16.12,43.15,75.39,[8.41,.58],1.635,1.985,.143,{bow:.641})
  leaf.name='Arte carriage back'
  // The dark runners start below the two curved shoulders. The
  // separate shallow notch in the top centre does not pass through.
  const recess=group(slider,0,0,1.599)
  recess.rotation.y=Math.PI
  for(const s of [-1,1]){
    const channel=outline(s*20.327,27.14,1.885,35.948,.187,.716)
    cutOpening(lip,recess,channel,.369,null)
    cutOpening(leaf,recess,channel,.369,m.joint)
    slab(recess,m.hole,s*20.327,27.14,1.997,36.034,[.217,.776],-.41,-.337,.026)
    slab(recess,m.graphite,s*20.181,27.14,.863,35.734,[.152,.421],-.378,-.249,.054)
  }
  const notch=outline(0,52.853,5.176,.893,.17,.31)
  cutOpening(leaf,recess,notch,.231,m.joint)
  cutOpening(lip,recess,notch,.231,null)
  slab(recess,m.graphite,0,52.853,5.22,.953,[.184,.327],-.272,-.167,.047)
  slab(slider, m.black, 0, -35.614, 40.922, 28.037, 1.104, -1.52, 2.62, 0.741)
  const core=slab(base,m.joint,0,.471,44.955,107.115,[8.23,10.26],-4.857,-2.01,.833,{bow:.844})
  const sideWalls = {}
  for (const s of [-1, 1]) {
    sideWalls[s]=slab(base, m.black, s * 21.72, 0.626, 2.089, 88.203, 1.016, -4.7, -0.456, 0.57)
    // The moving key tray reaches x = 21.793. Locate the stationary
    // shoe outside that envelope and below the sliding black lip.
    slab(base, m.black, s * 22.395, -8.432, 1.08, 27.13, .226, 1.15, 1.643, .096).name='Arte guide '+s
    slab(base, m.glossy, s * 22.314, -19.296, .718, 5.217, .27, 1.531, 1.667, .053).name='Arte stop '+s
  }
  // A broad reflection across the satin back is softer than the one
  // running down the polished side band.
  const satin=finish(0xffffff,.286,.762)
  satin.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 steelPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nsteelPoint=position.xy;')
    shader.fragmentShader='varying vec2 steelPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 e=normalize(vViewPosition), r=reflect(-e,normal);
      float edge=1.-clamp(dot(normal,e),0.,1.);
      float sky=smoothstep(-.32,.75,r.y-.52*r.x);
      float brush=1.-smoothstep(.021,.31,abs(r.x+.37*r.y-.265));
      float sweep=smoothstep(-.23,.61,r.y-.59*r.x-vViewPosition.y*.008);
      float shoulder=1.-smoothstep(.057,.374,abs(r.x-.287*r.y-.218));
      float graphite=1.-smoothstep(.045,.185,diffuseColor.r);
      outgoingLight=.164*outgoingLight+
        vec3(.808,.887,1.)*(.001+.011*sky+.02*brush+.015*edge*edge+.026*sweep*sweep);
      outgoingLight*=1.-graphite*(.28-.25*brush);
      outgoingLight+=vec3(.027,.031,.038)*shoulder*graphite*sweep;
      // The softbox falls away towards the port on the rolled steel back.
      float bank=smoothstep(-32.,48.,steelPoint.y+.46*steelPoint.x+17.*r.x);
      float oblique=graphite*smoothstep(.09,.57,edge);
      outgoingLight*=1.-oblique*.77*(1.-bank);
      outgoingLight+=vec3(.054,.058,.073)*oblique*bank*bank;
      // Ambient bounce keeps the brushed lower end dark, with a
      // readable shoulder even when it faces away from the strip.
      outgoingLight+=vec3(.84,.913,1.)*graphite*(.0061+.0058*(1.-smoothstep(.11,.68,abs(r.y+.21))));
      #include <opaque_fragment>`)
  }
  satin.customProgramCacheKey=()=>'arte-satin-back'
  const backCase = form(
    base,
    satin,
    0,
    0,
    45.6,
    108.911,
    [8.577, 10.67],
    [
      [-7.089, 3.82],
      [-7.089, 3.211],
      [-6.963, 2.235],
      [-6.628, 1.423],
      [-6.114, 0.797],
      [-5.406, 0.347],
      [-4.652, 0.097],
      [-4.336, 0.027],
      [-3.021, 0],
      [-2.145, 0.136],
      [-1.606, 0.46],
    ],
    { bow: 1.074, steps: 17 },
  )
  slab(base, m.rim, 0, 21.034, 40.238, 0.855, 0.391, -7.305, -6.774, 0.225)
  const back = group(base)
  back.rotation.y = Math.PI
  // Only the carbon version has an extra inlay. On the black steel
  // housing a shallow rolled shoulder continues to the full width.
  const inset=slab(back, inlay, 0, -16.523, 38.711, 73.685, [0.417, 8.36], 6.417, 7.22, 0.398, { bow: 0.713 })
  const lettering=finish(0x4d5155,.249,.636)
  const stamp=steelStamp(back,lettering)
  const paint=h.paint
  h.paint=f=>{
    paint(f)
    satin.color.set(f.color)
    inset.visible=!!f.carbon
    lettering.color.set(f.stamp)
    stamp.position.z=f.carbon?7.207:7.076
  }
  const cam = group(back, 0, 28.216)
  cam.userData.action = 'jack'
  // The optical stack is sunk behind the near-flush square window.
  // The circular barrel is dark and sits below the black rim.
  const rebate = group(cam,0,0,7.19)
  cutOpening(backCase,rebate,outline(0,0,11.632,10.839,2.03),1.415)
  const rearSurface=backCase.geometry.attributes
  for(let i=0;i<rearSurface.position.count;i++){
    if(rearSurface.position.getZ(i)>-6.4)continue
    rearSurface.normal.setX(i,rearSurface.normal.getX(i)+.00245*rearSurface.position.getX(i))
    rearSurface.normal.setY(i,rearSurface.normal.getY(i)+.00158*rearSurface.position.getY(i))
  }
  backCase.geometry.normalizeNormals()
  plate(cam,m.graphite,outline(0,0,11.994,11.22,2.211),
    [outline(0,0,10.853,10.13,1.727)],5.994,7.163,.11)
  plate(cam,m.black,outline(0,0,10.96,10.23,1.776),
    [outline(0,0,10.217,9.515,1.448)],6.31,6.752,.036)
  slab(cam,m.hole,0,0,11.106,10.337,1.818,5.714,6.213,.127)
  disc(cam,m.black,0,0,6.28,3.468,.249)
  torus(cam,m.graphite,0,0,6.445,3.228,.193)
  for(const r of [2.726,2.316,1.931])torus(cam,m.black,0,0,6.46,r,.131)
  cameraLens(cam,0,0,6.403,1.781,.208,{color:0x20283b,pupil:.52,reflection:.72})
  lens(cam,0,0,7.155,10.59,9.87,1.602,.403,{reflection:1.83})
  const chin = group(base, 0, -38.042)
  chin.userData.action = 'shutter'
  const endcap = shell(chin, m.casing, -0.087, 32.578, 12.65, [
    [-3.01, 0.32], [-2.43, 0.1], [-2, 0.022], [1.68, 0.022],
    [2.01, 0], ...shoulder,
  ], -1)
  slab(chin, inlay, 0, -0.018, 39.67, 29.97, [0.627, 10.34], deck(6.76), deck(7.525), 0.365, {
    bow:.577,steps:21,curve:(x,y)=>.568*(x/19.835)**2*T.MathUtils.smoothstep(-y,4,14)
  })
  rolledEdge(chin, m.rim, 15.89)
  // The matte return sits between the polished band and the moving plate.
  const returnLip = slab(base, m.joint, 0, -.12, 45.46, 108.77, [8.95, 11.86], .98, 1.575, .19, { bow: .797 })
  // A shallow convex section forms the bright edge and the dark reflected
  // line beside it. The front lip dips slightly alongside the keypad.
  const bandSteel=gloss(finish(0xe2e5e7,.117,.843),.771,.824)
  // The polished radius at the socket turns past a dark flag between
  // two strips. Keep the same rolloff as the long sides of the band.
  const bandFinish=bandSteel.onBeforeCompile
  bandSteel.onBeforeCompile=shader=>{
    bandFinish(shader)
    shader.vertexShader='varying float socketEnd;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      socketEnd=smoothstep(41.,52.,-position.y);`)
    shader.fragmentShader='varying float socketEnd;\n'+shader.fragmentShader.replace('if(lacquer.x>.6){',`
      float flag=1.-smoothstep(.057,.276,abs(r.x+.17*r.y+.124));
      float lamp=1.-smoothstep(.011,.134,abs(r.y+.49-.12*r.z));
      outgoingLight*=1.-socketEnd*.893*flag;
      outgoingLight+=socketEnd*vec3(1.,.986,.958)*(.023+.052*lamp)*smoothstep(.25,.76,r.x);
      if(lacquer.x>.6){`)
  }
  bandSteel.customProgramCacheKey=()=>'arte-polished-end'
  const rail = form(base, bandSteel, 0, -0.12, 45.94, 109.12, [8.95, 11.98], [
    [-2.294, .321], [-2.258, .222], [-2.172, .143], [-2.055, .104],
    [-1.543, .047], [-.864, .012], [-.177, 0], [.52, .012], [1.186, .046],
    [1.707, .104], [1.831, .145], [1.914, .221], [1.946, .327], [1.946, .39],
  ], { bow: .797, steps: 21, sideSteps: 32 })
  const band = rail.geometry.attributes.position
  for (let i = 0; i < band.count; i++) {
    const y = band.getY(i), z = band.getZ(i)
    const flare = 1 - T.MathUtils.smoothstep(y, -53.35, -48.1)
    // The steel band dips around the USB opening, then rises again
    // before the microphone on the right. Keep one continuous skin.
    const taper = 1 - flare*(1-T.MathUtils.smoothstep(Math.abs(band.getX(i)), 7.82, 16.88))
    const apron = 1-T.MathUtils.smoothstep(Math.abs(band.getX(i)),4.34,7.22)
    const waist = 1 - T.MathUtils.smoothstep(Math.abs(y + 7.4), 3, 21)
    // The back edge of the steel narrows at the battery latch. The
    // long speaker opening is entirely in the dark metal below it.
    const lift=.958*T.MathUtils.smoothstep(y,.71,9.027)
    const span = 2.92 - waist*.18 - lift
    const flareZ=z+flare*(.485-1.395*apron)*(1-T.MathUtils.smoothstep(z,-1.79,1.15))
    band.setZ(i,T.MathUtils.lerp(flareZ,-1.695+lift+span*(z+2.294)/4.24,taper))
  }
  rail.geometry.computeVertexNormals()
  // Mill the same passage in both the moulding and the metal frame.
  // The far wall is just beyond the fully retracted fourth key row.
  const mouth = group(base, 0, -34.64)
  mouth.rotation.y = Math.PI
  const throat = outline(0, 0, 43.87, 30.46, 0.48, 6.29)
  cutOpening(endcap, mouth, throat, deck(5.86))
  // The slot in the fixed frame spans the entire keypad stroke.
  const slot = outline(0, travel / 2, 43.87, 30.46 + travel, 0.48, 6.29)
  cutOpening(rail, mouth, slot, 1.946)
  cutOpening(returnLip, mouth, slot, 1.575)
  slab(chin, m.black, 0, 2.7, 43.97, 27.15, [0.62, 6.94], deck(5.843), deck(6.02), 0.061)
  const port = group(base, 0, -54.667, -.575)
  port.rotation.x = Math.PI / 2
  port.name='Arte bottom connector'
  port.userData.action = 'top'
  const micro = r => {
    const p = new T.Path()
    const w = 3.835 + r,
      t = 1.422 + r
    // Looking from below, with the screen upwards, the two clipped
    // corners face the back cover. The metal shell sits a little high
    // in the dark, rounded rectangular gasket.
    p.moveTo(-w+.712,.135-t)
    p.lineTo(w-.712,.135-t)
    p.lineTo(w,-.518)
    p.lineTo(w,.135+t)
    p.lineTo(-w,.135+t)
    p.lineTo(-w,-.518)
    p.closePath()
    return p
  }
  // The bottom photograph shows one vertical capsule, beside a wider
  // dark gasket which surrounds the smaller trapezoidal socket.
  const seat=outline(0,0,9.57,3.641,.712)
  const mic=outline(8.04,.812,.981,1.679,.481)
  for(const wall of [rail,endcap,returnLip,core,backCase]){
    cutOpening(wall,port,seat,4.775,wall===rail ? m.joint : null)
    cutOpening(wall,port,mic,1.526,wall===rail ? m.graphite : null)
  }
  slab(port,m.hole,8.04,.812,1.036,1.765,.51,-1.56,-1.387,.064).name='Arte microphone cloth'

  // Side photograph gsmarena_019: the opening occupies roughly
  // fourteen percent of the fixed housing length and ends before
  // the upper corner. Both visible layers are bored into one well.
  // Continue the dark return around the entire rounded top, including
  // the part beyond the end of the straight side rail.
  const shoulderCap=form(base,satin,0,37.367,45.67,34.14,[8.62,.223],[
    [-3.62,.314],[-3.329,.051],[-3.058,.016],[-2.503,.007],
    [-1.046,.018],[-.554,.132],[-.418,.309],
  ],{bow:.733,steps:18})
  // Align the softbox falloff in the two pieces of the satin back.
  shoulderCap.geometry.translate(0,shoulderCap.position.y,0)
  shoulderCap.position.y=0
  const vent=group(base,22.852,38.875,-2.417)
  vent.rotation.y=Math.PI/2
  vent.rotateZ(Math.PI/2)
  vent.name='Arte speaker'
  const slotShape=outline(0,0,15.384,1.425,.143,.368)
  cutOpening(core,vent,slotShape,1.022,null)
  cutOpening(sideWalls[1],vent,slotShape,1.022,null)
  cutOpening(backCase,vent,slotShape,1.022,null)
  cutOpening(shoulderCap,vent,slotShape,1.022,m.joint)
  slab(vent,m.hole,0,0,15.555,1.547,.224,-1.139,-.823,.092).name='Arte speaker cloth'

  plate(port, m.joint, seat, [micro(.154)], -3.796, -.204, .053)
  plate(port, finish(0xa1a3a3,.34,.682), micro(.108), [micro(-.137)], -3.981, -.31, .054)
  plate(port, m.black, micro(-.113), [micro(-.285)], -4.165, -.412, .031)
  slab(port, m.hole, 0, 0, 9.656, 3.73, .781, -4.566, -4.22, .088)
  slab(port, m.graphite, 0, .185, 3.711, .362, .123, -4.268, -1.246, .061)
  for(const side of [-1,1]){
    slab(port,m.joint,side*2.499,.314,1.127,1.434,.39,-4.279,-2.003,.146)
    slab(port,m.hole,side*2.499,-.129,.637,.284,.084,-2.1,-1.983,.028)
  }
  const contact=finish(0xe4b66e,.396,.718,{envMapIntensity:.15})
  contact.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight*=.31;\n#include <opaque_fragment>')
  }
  for(let j=-2;j<=2;j++)slab(port,contact,j*.74,.452,.313,.234,.068,-3.433,-1.34,.063)
    .name='Arte Micro-USB contact'
  // At each end of the rear cover seam the release tapers into the
  // steel belt. Cut the seat through the belt and its black backing.
  function release(inset) {
    const path=new T.Path()
    const l=-10.541+inset,r=10.077-inset,b=-1.103+inset,t=1.422-inset
    path.moveTo(l+.42,b)
    path.lineTo(r-.74,b)
    path.quadraticCurveTo(r,b,r,b+.74)
    path.lineTo(r,t-.85)
    path.quadraticCurveTo(r,t,r-.85,t)
    path.lineTo(-2.619,t)
    path.quadraticCurveTo(-3.392,t,-4.293,t-.135)
    path.lineTo(l+.39,t-1.119)
    path.quadraticCurveTo(l,t-1.173,l,t-1.544)
    path.lineTo(l,b+.42)
    path.quadraticCurveTo(l,b,l+.42,b)
    return path
  }
  const latch=gloss(finish(0x52545a,.223,.672),.49,.198)
  const latchRib=gloss(finish(0x6a6b71,.264,.548),.526,.17)
  for (const s of [-1, 1]) {
    const side=group(base,s*22.426,10.741,-1.966)
    side.rotation.y=s*Math.PI/2
    side.rotateZ(Math.PI/2)
    side.scale.y=s
    for(const wall of [rail,sideWalls[s],backCase])cutOpening(wall,side,release(0),.629,m.joint)
    plate(side,m.hole,release(.03),[],-.658,.147,.049)
    plate(side,latch,release(.279),[],.121,.736,.141).name='Arte cover release '+s
    // A shallow thumb rib follows the narrow end of the release.
    // It stops short of the tapered shoulder and the steel band.
    slab(side,latchRib,-5.024,-.263,8.872,.351,.173,.711,.783,.035)
      .name='Arte release rib '+s
    // Continue the transverse strip around the rolled shoulder.
    const wrap=new T.CatmullRomCurve3([
      [19.66,-6.982],[20.502,-6.839],[21.344,-6.519],
      [22.004,-6.002],[22.434,-5.284],[22.639,-4.436],[22.693,-3.047],
    ].map(([x,z])=>new T.Vector3(s*x,21.034,z)))
    mesh(base,new T.TubeGeometry(wrap,24,.311,14,false),m.rim,0,0,0)
  }
}

function createPhone(map) {
  const h = chassis()
  gloss(h.m.casing, 0.086, 0.061)
  h.m.casing.roughness = 0.089
  h.m.casing.metalness = 0.526
  gloss(h.m.black, 0.202, 0.053)
  gloss(h.m.glossy, 0.197, 0.091)
  h.m.glossy.roughness = .113
  h.m.rim.metalness = 0.868
  h.m.rim.roughness = 0.097
  gloss(h.m.rim, 0.752, 1.073)
  const base = group(h.root),
    slide = group(h.root)
  sleeve(h, base, slide)
  front(h, slide, map)
  keys(h, slide)
  // The brochure shows four white illuminated bars. This hook is used
  // on the comparison copy only. The interactive call keys keep their
  // green/red lamps and smoke-tinted transfers when powered down.
  h.sampleLight=level=>{
    for(const lamp of h.navLights) {
      if(!lamp.map)lamp.emissive.set(0xdde1eb)
      lamp.emissiveIntensity=level*(lamp.map ? .84 : .65)
    }
  }
  h.slide = value => {
    slide.position.y = (value * travel) / 2
    base.position.y = (-value * travel) / 2
  }
  h.slide(1)
  return h
}

export const handset = {
  id: '8800',
  brand: 'Nokia',
  model: '8800',
  series: 'Arte',
  accent: '#756343',
  pixels: [240, 320],
  standby,
  sample,
  createPhone,
  detailIcons: ['camera', 'screen'],
  hint: '点击屏幕开合滑盖，轻点机身下方的饰板，查看模拟指针钟。',
  finishes: [
    { name: '墨黑', color: '#282930', stripe: '#100f16', stamp:'#51565a' },
    { name: '碳纤银', color: '#adb4bd', stripe: '#24252c', carbon: true, stamp:'#d6d7df' },
    { name: '琥珀金', color: '#bea071', stripe: '#543832', stamp:'#e8d6b2' },
  ],
  home: { pitch: -0.168, yaw: 0.443, roll: -0.177, zoom: 0.957 },
  states: [
    { value: 1, label: '打开滑盖' },
    { value: 0, label: '合上滑盖', keypad: false, zoom: 1.163 },
  ],
  views: {
    lcd: { y: 22.526, z: deck(7.36), width: 50, height: 57, open: 0 },
    keypad: { y: -35.48 + travel / 2, z: deck(5.189), width: 51, height: 44 },
    navigation: { y: -13.097, z: deck(7.73), width: 54, height: 37, open: 0 },
    top: { pitch: -1.513, y: -53, z: 0.144, width: 49, height: 28, open: 0, label: 'Micro-USB' },
    jack: { yaw: Math.PI, y: 28.2, z: -7.69, width: 47, height: 42, open: 0, label: '相机' },
    adapter: { pitch: 0.288, y: 45.53, z: deck(7.98), width: 53, height: 36, open: 0, label: '听筒' },
  },
}
