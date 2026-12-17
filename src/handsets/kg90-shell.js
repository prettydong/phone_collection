import * as T from 'three'
import { form, group, print, slab, canvasMap, finish, disc, torus } from '../parts.js'
import { plate, outline, circle, cutOpening } from '../openings.js'
import { lens, panel } from '../handset.js'
import { cameraLens } from './compact-optics.js'
import { selfieMirror } from './camera-mirror.js'

// A vector transfer with the open circle, dot and the narrow L inset.
function logotype(color,stroke=5) {
  return canvasMap(540, 240, c => {
    c.scale(2, 2)
    c.fillStyle = c.strokeStyle = color
    c.beginPath()
    c.arc(60, 60, 58, 0, 2 * Math.PI)
    c.fill()
    c.globalCompositeOperation = 'destination-out'
    c.lineWidth = stroke
    c.beginPath()
    c.arc(60, 60, 46, 0, 1.51 * Math.PI)
    c.stroke()
    c.stroke(new Path2D('M108 60H75M60 30V87H73'))
    c.beginPath()
    c.arc(41, 41, 6.4, 0, 7)
    c.fill()
    c.globalCompositeOperation = 'source-over'
    c.fill(new Path2D('M137 22H157V79H186V96H137ZM261 45H240C237 34 210 31 210 59C210 83 232 87 244 79V68H229V54H263V90C237 106 189 101 189 59C189 11 254 6 261 45Z'))
  })
}

function lattice(parent, m, x, y, z) {
  const vent = group(parent, x, y, z)
  slab(vent, m.dark, 0, 0, 9.84, 1.83, .86, -.37, .025, .05)
  for (let i = -13; i <= 13; i++) {
    slab(vent, m.wall, i * .329, 0, .064, 1.3, .025, .02, .075, .01, {steps:2})
  }
  plate(vent, m.wall, outline(0, 0, 9.93, 1.96, .96), [outline(0, 0, 9.37, 1.35, .65)], -.035, .394, .049)
}

// Measured about the metal OK frame. The two bottom symbols sit
// slightly above the tip of the down arrow in the open product photo.
const softX=15.69, softY=9.711, horizontalX=12.91
const callX=-15.48, clearX=16.02

function touchMap() {
  return canvasMap(1050, 800, c => {
    c.translate(525, 400)
    c.scale(25, 25)
    c.lineWidth = .431
    c.lineJoin = 'miter'
    c.strokeStyle = c.fillStyle = '#e72620'
    c.shadowColor = '#fe0117c5'
    c.shadowBlur = 24
    const arrows = new Path2D('M-1.44 -9.54L0 -10.74L1.44 -9.54 M-1.44 9.54L0 10.74L1.44 9.54')
    const lines = new Path2D()
    for (const side of [-1,1]) {
      lines.moveTo(side*(softX-2.5),-softY)
      lines.lineTo(side*(softX+2.5),-softY)
      arrows.moveTo(side*(horizontalX-.535),-1.38)
      arrows.lineTo(side*(horizontalX+.535),0)
      arrows.lineTo(side*(horizontalX-.535),1.38)
    }
    const letters = new Path2D('M14.89 8.82H12.42C10.84 8.82 10.84 11.1 12.42 11.1H14.89')
    const call = new Path2D('M-15.6 10.71Q-15.66 8.94 -13.13 8.94Q-10.5 8.94 -10.35 10.71Q-11.1 11.3 -11.86 10.95L-12.15 10.14Q-13.13 9.67 -14 10.14L-14.18 10.95Q-14.9 11.28 -15.6 10.71')
    // Light diffuses through the clear overlay immediately around the
    // printed symbols. Keep a dim broad spill and a narrow bright core.
    for (const blur of [29, 11]) {
      c.shadowBlur = blur
      const strength=blur===29?.61:.88
      c.globalAlpha=strength
      c.stroke(lines)
      c.globalAlpha=.812*strength
      c.stroke(arrows)
      c.save()
      c.globalAlpha=.534*strength
      c.scale(.83,.83)
      c.stroke(new Path2D('M.4 -1.19V1.19 M.4 .25L2.43 -1.19M1 -.2L2.46 1.2'))
      c.beginPath();c.ellipse(-1.45,0,1.01,1.06,0,0,Math.PI*2);c.stroke()
      c.restore()
      c.save()
      c.translate(clearX-12.77,-.61)
      c.stroke(letters)
      c.restore()
      c.save()
      c.globalAlpha=.607*strength
      c.translate(callX+13.05,-.37)
      c.fill(call)
      c.restore()
    }
  })
}

function navigation(parent, m) {
  const pad = group(parent, 0, -29.32)
  const regions = group(pad)
  // Dark silk screen and luminous graphics are below one uninterrupted
  // clear window. There is no 3D displacement on the capacitive controls.
  const marks = touchMap()
  const diffusion = canvasMap(1050,800,c=>{
    c.filter='blur(13px)'
    c.drawImage(marks.image,0,0)
  })
  // Place the scattered light between the dark silk screen and the
  // crisp symbols. Both layers are behind the uninterrupted front lens.
  const spill = print(pad, diffusion, 0, 0, 7.05, 42, 32)
  spill.renderOrder=1
  spill.raycast=()=>{}
  const glow = print(pad, marks, 0, 0, 7.069, 42, 32)
  glow.renderOrder = 2
  glow.raycast = () => {}
  // Both maps describe the red light guide, not reflective paint. The
  // opacity below still shuts the lamps off when the slider closes.
  glow.material.userData.lowLightRadiance = 'diffuseColor.rgb'
  spill.material.userData.lowLightRadiance = 'diffuseColor.rgb*.79'
  const surround=finish(0xdadade,.175,.836,{envMapIntensity:.94})
  // In a frontal view the silver band reflects a soft light across
  // the land as well as two much narrower polished edges.
  surround.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r=reflect(-normalize(vViewPosition),normal);
      float card=smoothstep(.45,.956,r.z);
      outgoingLight+=vec3(1.,.993,.964)*card*(.139+.089*smoothstep(-.42,.36,r.y));
      #include <opaque_fragment>`)
  }
  surround.customProgramCacheKey=()=>'kg90-ok-band'
  const rim = form(pad, surround, 0, 0, 18.46, 13.02, 3.12, [
    [7.05,.14], [7.65,0], [7.767,.048], [7.838,.134], [7.891,.269],
    [7.899,.658], [7.874,1.108], [7.819,1.242], [7.72,1.304], [7.04,1.322],
  ], {hole:true, exponent:2.47, steps:16, bow:.24})
  rim.userData.action = 'play'
  for (const [x,y,w,h,id] of [
    [0,0,16,11,'play'], [-horizontalX,0,8,8,'prev'], [horizontalX,0,8,8,'next'],
    [callX,-9.63,8,7,'play'], [clearX,-9.35,8,7,'clear'],
    [-softX,softY,8,7,'play'], [softX,softY,8,7,'exit'], [0,10.14,9,7,'prev'], [0,-10.14,9,7,'next'],
  ]) {
    const hit = slab(regions, m.hit, x, y, w, h, 1, 7.81, 7.9, .01, {steps:2})
    hit.userData.action = id
  }
  return intensity => {
    glow.material.opacity = .913*intensity
    spill.material.opacity = .49*intensity
    regions.visible = intensity > .1
    rim.userData.action = regions.visible ? 'play' : 'slide'
  }
}

export function face(slider, m, map) {
  const shell = form(slider, m.shell, 0, 0, 47.72, 95, 4.06, [
    [1.65,1.12],[1.68,.51],[1.84,.16],[2.07,.035],[2.4,0],[5.71,0],[6.28,.078],
    [6.67,.24],[6.84,.37],[6.917,.51],[6.975,.68],[7.007,.95],[7.009,1.17],
  ], { bow: 1.29, steps: 22, sideSteps: 12 })
  slider.userData.action = 'slide'
  const stack = group(slider, 0, 12.81, 7.64)
  cutOpening(shell, stack, outline(0,0,34,42,.61), 2.32)
  slab(stack, m.dark, 0, 0, 34.19, 42.17, .57, -2.54, -1.35, .08)
  const lcd=panel(stack,map,0,0,-1.308,32.46,40.575,{obliquity:.895})
  // A curved dark flag is reflected in the idle polarizer. It follows
  // the incident ray and leaves the lit LCD samples untouched.
  lcd.material.fragmentShader=lcd.material.fragmentShader.replace('#include <colorspace_fragment>',`
    // Limit the motion of the internal reflection to the shallow
    // polarizer. At oblique angles the diffuser spreads across a
    // broader area instead of reducing to a sharp corner triangle.
    float tilt=smoothstep(.13,.71,length(eye.xy));
    vec2 projection=panelUV+.26*eye.xy;
    float boundary=.861-.572*smoothstep(.136,1.044,projection.x);
    float feather=.038+.175*tilt;
    // Across the source polarizer the top is brightest on the left;
    // the return below the horizon brightens towards the opposite end.
    float returnShade=.316*smoothstep(.51,.99,projection.x)*smoothstep(.42,.93,1.-projection.y);
    float lower=max(.078,.038+1.068*(.798-projection.y)+.524*projection.x-returnShade);
    float upper=2.058-1.126*projection.x;
    float band=mix(lower,upper,smoothstep(-feather,feather,projection.y-boundary));
    vec3 reflected=mix(unpowered.rgb*band,gl_FragColor.rgb*.716,.81*tilt);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,reflected,unpowered.a);
    #include <colorspace_fragment>`)
  plate(stack,m.mask,outline(0,0,34.04,42.04,.7),[outline(0,0,32.737,40.86,.42)],-1.39,-.67,.058)
  const front = group(slider)
  const die = outline(0,0,46.36,92.96,3.68)
  const mask = plate(front, m.mask, die, [outline(0,12.81,33.09,41.136,.54),outline(0,41.94,9.76,1.78,.89)],6.8,7.036,.027)
  // Match both the printed mask and the lens to the curved short ends.
  const pos = mask.geometry.attributes.position
  for (let i=0;i<pos.count;i++) {
    const y = pos.getY(i)
    const bend = Math.max(0,(Math.abs(y)-41.95)/4.53)
    pos.setY(i,y - Math.sign(y) * bend * 1.23 * (pos.getX(i) / 23.18) ** 2)
  }
  print(front, logotype('#a0a3a5',4), 0,37.28,7.048,10.628,4.715).renderOrder = 1
  // The continuous black edge bond follows the bowed ends of the
  // acrylic cover. Its return is outside both the touch stencil and LCD.
  form(front,m.mask,0,0,46.61,93.413,3.675,[
    [6.926,.094],[7.027,.019],[7.09,.052],[7.09,.754],[6.95,.814],
  ],{hole:true,bow:1.265,steps:24,exponent:2,sideSteps:16})
  const cover = lens(front,0,0,7.64,46.92,93.7,3.81,.55,{bow:1.27,steps:24,sideSteps:16})
  cover.material.uniforms.reflectionGain.value = .675
  // The external strip is reflected by one uninterrupted sheet.
  // Only the much fainter internal ghost changes over the actual LCD.
  cover.material.fragmentShader=cover.material.fragmentShader
    .replace('mix(.81,.44,clear)', '.657')
    .replace('1.03 * seam', '.427 * seam')
    .replace('17. * gleam', '11.7 * gleam')
    .replace('float reflection =',`
      // The polished acrylic is continuous across the lit area and the
      // black mask. The reflected diffuser crosses both without a gap.
      float endLight=smoothstep(.59,.908,abs(ray.y));
      float stripe=ray.x-.46*(ray.z+.279);
      float glow=1.-smoothstep(.004,.092,abs(stripe-.031));
      float border=1.-smoothstep(.001,.019+.6*fwidth(stripe),abs(stripe+.011));
      light+=endLight*(1.-bevel)*(.72*glow+.58*border);
      // A much broader wall returns across the long edge when only
      // the side of the upper cover faces the viewer.
      float sideWall=smoothstep(.36,.77,1.-cosI)*(1.-bevel);
      float falloff=smoothstep(-.86,.44,.37*t.x+t.y+.74*ray.y);
      light+=sideWall*(.36+.38*falloff);
      // The frontal light card is very soft on polished black acrylic.
      // This outer reflection stays put as the LCD is switched off.
      light*=1.-.936*smoothstep(.81,.985,cosI)*(1.-bevel);
      float reflection =`)
  cover.material.uniforms.aperture.value.set(16.545,20.568,12.81)
  const slot = group(front,0,41.94,7.88)
  cutOpening(cover,slot,outline(0,0,9.84,1.82,.9),.92)
  // The return inside the clear sheet is darkened by the black ink
  // behind it. Preserve the gap between the exposed edge and the grille.
  slot.children[0].material=finish(0x212126,.541,.072,{side:T.DoubleSide})
  lattice(front,m,0,41.94,7.06)
  const padLights = navigation(front,m)
  // A narrow contact shadow fades down the key tray as the cover travels.
  const shade = print(slider,canvasMap(512,90,(c,w,h)=>{
    const fall=c.createLinearGradient(0,14,0,h)
    for (const [u,col] of [[0,'#000000c5'],[.23,'#01010976'],[.55,'#01010921'],[1,'#0000']]) fall.addColorStop(u,col)
    c.fillStyle=fall
    for (let x=0;x<w;x++) {
      const u=Math.abs((2*x+1)/w-1)
      c.globalAlpha=1-T.MathUtils.smoothstep(u,.86,1)
      c.save()
      c.translate(0,-19*u*u)
      c.fillRect(x,0,1,h)
      c.restore()
    }
  }),0,-49.09,1.39,46.15,5.4)
  shade.raycast=()=>{}
  return (intensity,open)=>{
    shade.visible=open>.16
    shade.material.opacity=T.MathUtils.smoothstep(open,.16,.47)
    padLights(intensity)
  }
}

// The raised island lives on the moving half. It parks inside the recess
// on the lower half once the slider is closed.
export function camera(slider, m) {
  const back = group(slider, 0, 0, 1.72)
  back.rotation.y = Math.PI
  slab(back, m.dark,0,0,46.18,93.88,3.74,-.43,.115,.19,{bow:1.22})
  const carrier=slab(back,m.wall,0,0,45.61,93.33,3.48,-.06,.245,.13,{bow:1.22})
  carrier.name='KG90 moving plate'
  // The dark folded edges run outside the grooves, passing clear
  // of the key tray even when the slider overlaps the bottom row.
  for(const s of [-1,1])slab(slider,m.wall,s*21.69,0,1.132,86.29,.56,1.39,1.748,.094)
    .name='KG90 sliding return '+s
  slab(slider,m.wall,0,-46.82,20.41,1.343,.591,1.447,2.151,.114,
    {curve:x=>.00219*x*x}).name='KG90 sliding toe'
  const railFinish=finish(0x24252a,.297,.463)
  for (const s of [-1,1]) {
    const way=group(back,s*20.21,9.34,.245)
    cutOpening(carrier,way,outline(0,0,1.539,58.862,.755),.146,m.dark)
    slab(way,m.mask,0,0,1.609,58.94,.782,-.172,-.106,.025)
    slab(way,railFinish,0,0,1.089,58.41,.539,-.129,.115,.114)
    slab(back, m.dark,s*19.49,41.93,4.39,5.43,1.16,.22,.283,.028)
    slab(back, m.wall,s*19.49,41.93,4.15,5.24,1.07,.26,.414,.05)
  }
  print(back,canvasMap(320,400,c=>{
    c.strokeStyle = c.fillStyle = '#646a74'
    c.lineWidth=5
    c.beginPath()
    c.roundRect(63,9,194,378,24)
    c.stroke()
    c.fill(new Path2D('M138 21H182L160 47Z M138 81H182L160 55Z'))
    c.clearRect(0,206,320,81)
    c.fillRect(63,103,194,5)
    c.textAlign='center'
    c.font='bold 64px Arial'
    c.fillText('sliding',160,266)
  }),0,26.4,.256,10.5,13.12)
  const pod = group(back,0,41.29)
  pod.scale.z = .682
  // A strip on the moving plate completes the chrome belt when closed.
  // It occupies only the open channel, so the slider can pass the edge.
  slab(slider,m.silver,0,47.035,31.76,.934,.331,-.348,.668,.177,{curve:x=>-.59*(x/15.88)**2})
  slab(slider,m.wall,0,46.616,31.73,1.52,.36,.639,1.68,.148,{curve:x=>-.59*(x/15.88)**2})
  pod.userData.action = 'jack'
  slab(pod,m.dark,0,0,30.58,9.86,1.94,.19,1.99,.44)
  slab(pod,m.shell,0,0,30.35,9.68,1.9,1.69,2.32,.25)
  slab(pod,m.wall,0,0,29.87,9.17,1.64,2.23,2.39,.072)
  for (const [x,r] of [[-10,2.89],[10,2.67]]) {
    disc(pod,m.dark,x,0,2.383,r,.034)
    torus(pod,m.wall,x,0,2.411,r,.11)
  }
  plate(pod,m.wall,circle(-10,0,2.77),[circle(-10,0,2.16)],2.383,2.536,.032)
  torus(pod,m.steel,-10,0,2.432,1.79,.056)
  cameraLens(pod,-10,0,2.399,1.693,.112,{color:0x1b2529,pupil:.47,reflection:.57})
  lens(pod,-10,0,2.629,5.364,5.364,2.682,.093,{reflection:1.62})
  slab(pod,m.dark,0,0,8.68,5.81,2.86,2.35,2.5,.047)
  // The mirror remains within the same closed pocket depth.
  selfieMirror(pod,0,0,2.74,8.09,5.23,.24,.147)
  disc(pod,m.chrome,10,0,2.416,2.29,.069)
  // The macro photo resolves roughly nine cells across the diffuser.
  const lattice = canvasMap(180,180,c=>{
    c.beginPath(); c.arc(90,90,90,0,7); c.clip()
    const glow=c.createRadialGradient(90,90,12,90,90,88)
    glow.addColorStop(0,'#eed273')
    glow.addColorStop(1,'#878782')
    c.fillStyle=glow;c.fillRect(0,0,180,180)
    const prism=c.createRadialGradient(7,6,1,9,9,12)
    prism.addColorStop(0,'#ffffffef')
    prism.addColorStop(.63,'#fff8')
    prism.addColorStop(1,'#41404277')
    c.fillStyle=prism
    for(let j=0;j<9;j++)for(let i=0;i<9;i++){
      c.save();c.translate(i*20,j*20)
      c.fillRect(0,0,20,20)
      c.restore()
    }
  })
  print(pod,lattice,10,0,2.459,4.019,4.019)
  plate(pod,m.chrome,circle(10,0,2.076),[circle(10,0,1.972)],2.445,2.479,.008)
  torus(pod,m.steel,10,0,2.507,2.23,.153)
  lens(pod,10,0,2.575,4.113,4.113,2.056,.096,{reflection:1.77})
}

export function baseShell(base,m) {
  const body = form(base,m.shell,0,0,47.98,95,4.19,[
    [-7.4,3.18],[-7.366,2.21],[-7.185,1.4],[-6.82,.74],[-6.21,.27],
    [-5.42,.053],[-4.87,0],[-1.06,0],[-.86,.075],[-.79,.21],
  ], {bow:1.33,steps:16})
  slab(base,m.dark,0,0,47.75,94.8,4.12,-.98,-.68,.089,{bow:1.33})
  const belt = slab(base,m.silver,0,0,48,95,4.25,-.766,.667,.16,{bow:1.34})
  const plateTop = form(base,m.wall,0,0,47.45,94.55,4.19,[
    [.474,.14],[.663,0],[.758,.126],[.867,.438],[.91,.86],[.914,1.48],
  ],{bow:1.354,steps:16})
  // Longitudinal slot, open at the short end for the moving camera.
  const pocket = group(base,0,39,1)
  for (const part of [belt,plateTop]) cutOpening(part,pocket,outline(0,5,31.96,18.6,1.72),1.447)
  slab(pocket,m.dark,0,1.99,31.95,12.63,1.26,-1.55,-1.414,.06,{bow:.58})
  for (const s of [-1,1]) {
    slab(base,m.dark,s*20.21,11.76,1.49,38,.69,.88,1.06,.07)
    // Leave a running clearance below the two strips on the sliding back.
    slab(base,m.steel,s*20.21,11.76,1.22,38,.59,1,1.316,.09)
  }
  slab(base,m.dark,0,11.22,35,38,2.3,.89,1.411,.15).name='KG90 fixed carriage'
  for(const s of [-1,1]){
    const runner=slab(base,m.dark,s*21.69,0,1.119,86.29,.554,.824,1.302,.103,{sideSteps:48})
    runner.name='KG90 fixed return '+s
    // At the top, the two small pads on the carriage sweep just
    // over the guide. Relieve this end without widening the mid seam.
    const p=runner.geometry.attributes.position
    for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)-.041*T.MathUtils.smoothstep(p.getY(i),35.1,38.21))
    runner.geometry.computeVertexNormals()
  }
  slab(base,m.dark,0,-46.82,20.41,1.343,.591,.579,1.342,.148,
    {curve:x=>.00219*x*x}).name='KG90 fixed toe'
  const rear = group(base,0,0,-7.32)
  rear.rotation.y = Math.PI
  slab(rear,m.dark,0,-14.59,43.88,64.1,3.91,-.59,.142,.22,{bow:1.12})
  const lacquer=m.shell.clone()
  lacquer.color=m.shell.color
  lacquer.roughness=.164
  lacquer.clearcoatRoughness=.067
  lacquer.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r=reflect(-normalize(vViewPosition),normal);
      float sweep=1.-smoothstep(.036,.356,abs(r.x+.256*r.y+.382));
      outgoingLight+=vec3(.013,.015,.018)*sweep;
      #include <opaque_fragment>`)
  }
  slab(rear,lacquer,0,-14.62,43.54,63.81,3.81,-.04,.261,.13,{bow:1.11})
  // The smooth release button fits into the case immediately above
  // the battery seam. Its two lower corners are almost square.
  const latch=group(rear,0,19.261)
  latch.name='KG90 battery catch'
  const capFinish=m.shell.clone()
  capFinish.color=m.shell.color
  capFinish.roughness=.315
  capFinish.clearcoat=.547
  capFinish.clearcoatRoughness=.19
  cutOpening(body,latch,outline(0,0,11.98,3.848,1.298,.298),.452,m.dark)
  slab(latch,m.mask,0,0,12.04,3.911,[1.32,.28],-.486,-.282,.074)
  slab(latch,capFinish,0,0,11.452,3.429,[1.107,.167],-.318,.152,.181)
    .name='KG90 battery button'
  for (const s of [-1,1]) {
    disc(rear,m.dark,18*s,38.72,.039,1.68,.2)
    disc(rear,m.wall,18*s,38.72,.149,1.43,.12)
  }
  print(rear,logotype('#ffffff'),0,-32.16,.278,10.61,4.71).material.color=m.rearInk
  print(rear,canvasMap(500,62,c=>{
    c.font='500 42px Arial'
    c.textAlign='center'
    c.fillStyle='#ffffff'; c.fillText('www.lgmobile.com',250,46)
  }),0,-35.788,.273,16.434,2.04).material.color=m.rearInk

  // The power / MP3 strip and covered accessory port are on the right
  // when looking at the screen. Volume is on the opposite edge.
  let flap
  const keyEdge=finish(0x666a72,.235,.571)
  for (const side of [1,-1]) {
    const wall = group(base,side*23.98,0,-3.64)
    wall.rotation.y = side * Math.PI / 2
    const strip = group(wall,0,side === 1 ? 3.44 : 8.5)
    strip.rotation.z = Math.PI * .5
    cutOpening(body,strip,outline(0,0,21.046,3.996,1.283),.611)
    slab(strip,m.mask,0,0,21.132,4.09,1.32,-.65,-.147,.118)
    plate(strip,keyEdge,outline(0,0,21.028,3.998,1.277),
      [outline(0,0,20.794,3.774,1.167)],-.334,.052,.029)
    for (const s of [-1,1]) {
      const key = group(strip,s*5.125)
      key.userData.action = side === 1 ? (s<0 ? 'play':'exit') : (s<0 ? 'prev':'next')
      const r = s<0 ? [.13,.97,.97,.13]:[.97,.13,.13,.97]
      key.name='KG90 side '+key.userData.action
      slab(key,keyEdge,0,0,10.09,3.46,r,-.217,.423,.141)
      slab(key,m.wall,0,0,9.993,3.28,r,.383,.508,.058)
      const transfer=print(key,canvasMap(400,120,c=>{
        c.lineWidth=8
        c.fillStyle = c.strokeStyle = '#a6abb3'
        if (side < 0) {
          c.translate(200,60)
          c.scale(s,1)
          c.fill(new Path2D('M-19 -24L24 0L-19 24Z'))
        } else if (s > 0) {
          c.fillStyle=c.strokeStyle='#df413e'
          c.fill(new Path2D('M138 49Q138 22 200 22Q262 22 262 49L261 57H231L226 47Q201 39 174 47L169 57H139Z'))
          c.stroke(new Path2D('M200 51V75'))
          c.beginPath();c.arc(200,77,17,0,Math.PI*2);c.stroke()
        } else {
          c.fillRect(43,39,76,49)
          c.fillRect(61,31,39,10)
          c.globalCompositeOperation='destination-out'
          c.beginPath();c.arc(81,63,14,0,Math.PI*2);c.fill()
          c.globalCompositeOperation='source-over'
          c.font='bold 61px Arial'
          c.fillText('/ MP3',138,83)
        }
      }),0,0,.517,9.64,2.89,0,.86)
      transfer.name='KG90 side print'
    }
    if (side < 0) continue
    const port = group(wall,0,30.14)
    port.rotation.z = Math.PI / 2
    port.userData.action = 'top'
    body.name='KG90 lower housing'
    cutOpening(body,port,outline(0,0,12.75,4.26,.64),4.09)
    port.children[0].name='KG90 port lining'
    slab(port,m.dark,0,0,12.68,4.21,.63,-4.21,-3.84,.09)
    plate(port,m.steel,outline(0,0,11.36,3.07,.45),[outline(0,0,10.94,2.66,.32)],-3.92,-.725,.044)
    slab(port,m.wall,0,.32,9.68,1.07,.27,-3.83,-1.02,.134)
    const contact = finish(0xf8bc66,.27,.75)
    for (let i=-5.5; i<=5.5; i++) slab(port,contact,i*.713,-.232,.34,.165,.056,-3.22,-.978,.039,{steps:3})
    // Raise the pivot out of the mouth, keeping the closed cover at
    // its original depth. The end can now swing past the curved side.
    const hinge = group(port,6.32,0,.146)
    hinge.name='KG90 port flap'
    slab(hinge,m.dark,-6.32,0,12.63,4.13,.58,-.586,-.086,.16).name='KG90 flap liner'
    slab(hinge,m.shell,-6.32,0,12.41,3.98,.56,-.175,.088,.12).name='KG90 flap cap'
    print(hinge,canvasMap(150,100,c=>{
      c.strokeStyle='#c7c8ca';c.lineWidth=7
      c.stroke(new Path2D('M32 73V58A43 43 0 1 1 118 58V73M47 49V87H29V49ZM103 49V87H121V49Z'))
    }),-6.32,0,.100,3.7,2.46)
    const fixed=group(port,6.32,0,.146)
    fixed.rotation.x=Math.PI/2
    disc(fixed,m.wall,0,0,0,.055,2.84).name='KG90 cover pin'
    for(const s of [-1,1]){
      slab(port,m.wall,6.459,s*1.33,.224,.217,.063,-.095,.182,.042).name='KG90 pin support '+s
    }
    const bush=group(hinge)
    bush.rotation.x=Math.PI/2
    plate(bush,m.dark,circle(0,0,.113),[circle(0,0,.071)],-1.19,1.19,.004).name='KG90 cover sleeve'
    slab(hinge,m.dark,-.186,0,.202,2.264,.064,-.142,.027,.024).name='KG90 flap link'
    flap = hinge
  }
  return flap
}
