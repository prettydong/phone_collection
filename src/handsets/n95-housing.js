import * as T from 'three'
import { canvasMap, disc, finish, form, group, mesh, nokiaMark, print, slab, torus } from '../parts.js'
import { circle, cutOpening, outline, plate } from '../openings.js'
import { lens, panel } from '../handset.js'

function textMap(label, color) {
  return canvasMap(236, 130, (ctx, w, h) => {
    ctx.font = '500 102px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    ctx.fillText(label, w / 2, h * 0.54, w)
  })
}

export function face(slider, m, map) {
  const silver = m.satin.clone()
  // Very fine flakes in the silver paint, with a smooth clear window above
  // the LCD. Keep grain off both the window and the active picture area.
  silver.color.set(0xe5e1d9)
  silver.roughness = 0.301
  silver.metalness = 0.422
  silver.onBeforeCompile=shader=>{
    // Hold detail in the grain when the clear coat faces a bright card.
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 excess=max(vec3(0.),outgoingLight-.43);
      outgoingLight-=excess-excess/(1.+1.85*excess);
      #include <opaque_fragment>`)
  }
  silver.map = canvasMap(512, 1024, (ctx, w, h) => {
    const data = ctx.createImageData(w, h)
    let seed = 95
    for (let i = 0; i < data.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647
      const gray = 234 + seed / 107374182
      data.data.set([gray, gray, gray, 255], i)
    }
    ctx.putImageData(data, 0, 0)
  })
  const body = form(
    slider,
    silver,
    0,
    0,
    48.82,
    97.93,
    2.24,
    [
      [4.68, 0.43],
      [4.71, 0.21],
      [4.79, 0.046],
      [4.94, 0],
      [6.74, 0.03],
      [7.58, 0.12],
      [8.11, 0.26],
      [8.53, 0.51],
      [8.86, 0.87],
      [9.078, 1.29],
      [9.17, 1.82],
      [9.18, 2.11],
    ],
    { bow: 0.96, steps: 16 },
  )
  body.userData.action = 'slide'
  slab(slider, m.shadow, 0, 0, 48.55, 97.83, 2.1, 4.38, 4.75, 0.166, { bow: 0.97 })
  slab(slider, m.pearl, 0, 0, 48.35, 97.72, 2.28, 4.063, 4.46, 0.19, { bow: 0.92 })
  // The metal carriage is visible when the phone is turned around.
  const subplate=slab(slider, m.steel, 0, 0, 46.52, 96.95, 1.68, 3.961, 4.21, 0.117, { bow: 0.81 })
  const plateFinish=m.satin.clone()
  plateFinish.map=silver.map
  const leaf=slab(slider,plateFinish,0,0,43.16,96.74,1.37,3.94,4.09,.066,{bow:.82})
  leaf.name='N95 sliding plate'
  const guideFinish=finish(0x9e9fa1,.39,.426)
  for (const s of [-1, 1]) {
    // The guide and both heads are on a common centre line. Roll
    // the long edges into the shallow groove in the silver stamping.
    const track=group(slider,s*20.96,0,3.93)
    track.rotation.y=Math.PI
    cutOpening(leaf,track,outline(0,0,.561,94.26,.266),.093,m.shadow)
    const runner=slab(track,guideFinish,0,0,.553,94.29,.265,-.107,-.036,.029)
    for (const y of [-42.3, 42.3]) {
      const x = 20.96 * s
      const screw=group(slider,x,y,3.8)
      screw.rotation.y=Math.PI
      // Stop the longitudinal groove at the actual fastener recess.
      for(const sheet of [leaf,runner,subplate])cutOpening(sheet,screw,circle(0,0,1.662),.212,null)
      disc(screw,m.shadow,0,0,-.164,1.676,.146)
      disc(slider, m.shadow, x, y, 3.919, 1.67, 0.14)
      torus(slider, m.chrome, x, y, 3.877, 1.32, 0.185).name='N95 screw rim '+s+' '+Math.sign(y)
      const recess=new T.Path()
      for(let j=0;j<12;j++){
        const a=Math.PI*j/6,r=j%2?.409:.649
        if(!j)recess.moveTo(r,0)
        else recess.lineTo(r*Math.cos(a),r*Math.sin(a))
      }
      recess.closePath()
      plate(screw,m.steel,circle(0,0,1.183),[recess],-.131,.049,.047)
      disc(screw,m.graphite,0,0,-.051,.705,.079)
    }
  }

  // Both portrait photographs show a narrow black border around the
  // 2.6-inch panel. Move the entire aperture, preserving the active area.
  const screen = group(slider, 0, 9.29, 9.18)
  screen.userData.action = 'slide'
  cutOpening(body, screen, outline(0, 0, 41.49, 54.89, 1.53), 2.62)
  slab(screen, m.gap, 0, 0, 41.63, 55.05, 1.34, -2.83, -1.302, 0.105)
  panel(screen, map, 0, 0, -1.24, 39.62, 52.83, { bits: 8 })
  plate(screen, m.graphite, outline(0, 0, 41.65, 55.07, 1.37), [outline(0, 0, 39.88, 53.06, 0.45)], -1.481, -0.694, 0.086)
  plate(screen, m.gap, outline(0, 0, 40.98, 54.31, 1.31), [outline(0, 0, 40.019, 53.23, 0.56)], -0.771, -0.395, 0.058)
  plate(screen, m.bright, outline(0, 0, 41.67, 55.07, 1.65), [outline(0, 0, 41.04, 54.46, 1.56)], -0.71, 0.041, 0.104)
  // The rolled silver return consumes 0.104 mm on each side of the
  // nominal aperture. The clear lens rests on the black shelf inside.
  lens(screen,0,0,.12,40.794,54.214,1.48,.515)

  print(slider, nokiaMark('#292c31'), -15.36, 43.93, 9.192, 9.71, 1.68)
  print(slider, textMap('N95', '#404146'), -12.05, 41.81, 9.192, 4.11, 2.67)
  const receiver = group(slider, 0.12, 43.36, 9.18)
  receiver.scale.x=1.086
  cutOpening(body, receiver, outline(0, 0, 7.17, 2.14, 0.57), 1.02)
  plate(receiver, finish(0xb0aba0,.367,.59), outline(0, 0, 7.33, 2.28, 0.616),
    [outline(0, 0, 6.42, 1.85, 0.51)], -0.73, 0.074, 0.119)
  slab(receiver, m.gap, 0, 0, 7.12, 1.89, 0.55, -0.91, -0.502, 0.07)
  // The two photos show one diamond every 0.49–0.52 mm in both axes.
  // Cancel the slot's horizontal scale, then trim each diagonal short
  // of the rounded inner wall. Both layers touch without interpenetration.
  const meshBed=group(receiver)
  meshBed.scale.x=1/receiver.scale.x
  for (const direction of [-1,1]) {
    const bottom=direction>0 ? -.419 : -.502
    for(let i=-8;i<=8;i++) {
      const cx=i*.507
      // In the positive-slope family x=cx+y. Mirror for the other layer.
      const ends=[-1,1].map(sign=>{
        const d=sign*cx
        // Intersect a line with the inset rounded rectangle.
        let lo=-.972,hi=.972
        for(let k=0;k<14;k++){
          const y=.5*(lo+hi)
          if(Math.hypot(Math.max(0,d+y-3.22),Math.max(0,Math.abs(y)-.493))<.479)lo=y
          else hi=y
        }
        return lo
      })
      const offset=(ends[1]-ends[0])*.5
      const wire=slab(meshBed,m.steel,cx+offset,direction*offset,.102,
        (ends[0]+ends[1])*Math.SQRT2,.043,bottom,bottom+.083,.032,{steps:3})
      wire.rotation.z=-direction*Math.PI/4
      wire.name='N95 receiver wire'
    }
  }
  const sensor = group(slider, 7.54, 43.41, 9.18)
  sensor.scale.set(1.086,1.062,1)
  slab(sensor, m.shadow, 0, 0, 2.9, 3.01, 0.86, -0.19, 0.04, 0.104)
  slab(sensor, m.graphite, 0, 0, 2.36, 2.47, 0.72, 0, 0.07, 0.03)
  disc(sensor, finish(0x564232, 0.23, 0.46), 0, 0, 0.079, 0.922, 0.052)
  lens(sensor, 0, 0, 0.229, 2.61, 2.72, 0.81, 0.186)
  const selfie = group(slider, 14.14, 43.41, 9.18)
  selfie.scale.set(.934,.934,1)
  slab(selfie, m.chrome, 0, 0, 7.34, 7.57, 2.05, -0.21, 0.135, 0.157)
  slab(selfie, m.gap, 0, 0, 6.74, 6.97, 1.78, 0.086, 0.194, 0.053)
  disc(selfie, m.graphite, 0, 0, 0.195, 2.32, 0.055)
  torus(selfie, m.gap, 0, 0, 0.263, 1.808, 0.223)
  disc(selfie, m.optic, 0, 0, 0.288, 1.635, 0.203)
  disc(selfie, m.black, 0, 0, 0.391, 0.797, 0.08)
  disc(selfie, m.glint, -0.5, 0.651, 0.437, 0.189, 0.02)
  lens(selfie, 0, 0, 0.596, 6.79, 7.02, 1.89, 0.421)
}

function miniB(radius) {
  const w = 3.99 + radius,
    h = 1.92 + radius,
    neck = w - 0.53
  const p = new T.Path()
  p.moveTo(0, -h)
  p.lineTo(w - 0.52, -h)
  p.quadraticCurveTo(w, -h, w, -h + 0.52)
  p.lineTo(w, -0.51)
  p.bezierCurveTo(w, 0.05, neck, 0.12, neck, 0.49)
  p.lineTo(neck, h - 0.4)
  p.quadraticCurveTo(neck, h, neck - 0.4, h)
  p.lineTo(-neck + 0.4, h)
  p.quadraticCurveTo(-neck, h, -neck, h - 0.4)
  p.lineTo(-neck, 0.49)
  p.bezierCurveTo(-neck, 0.12, -w, 0.05, -w, -0.51)
  p.lineTo(-w, -h + 0.52)
  p.quadraticCurveTo(-w, -h, -w + 0.52, -h)
  p.lineTo(0, -h)
  return p
}

function connectors(base, shell, m) {
  const bottom = group(base, 0, -49.5, -2.36)
  bottom.rotation.x = Math.PI / 2
  bottom.userData.action = 'top'
  bottom.name = 'Mini-USB B and 2 mm charger'
  const body = outline(0, -0.034, 47.42, 10.68, 1.23, 5.12)
  const dc = outline(-16.95, -0.46, 4.44, 4.06, 0.73, 1.64)
  const usb = outline(-2.14, -0.46, 9.52, 5.36, 1.71)
  const mic = outline(-12.29, -1.05, 1.57, 2.81, 0.73)
  const strap = outline(12.41, -2.26, 3.32, 1.41, 0.32)
  cutOpening(shell, bottom, outline(-7.53, -0.61, 24.19, 5.83, 0.77), 5.62)
  cutOpening(shell, bottom, strap, 3.51)
  plate(bottom, m.shadow, outline(0, -0.047, 47.54, 10.85, 1.35, 5.22), [usb, dc, mic, strap], -2.14, -0.42, 0.117)
  const metalEnd=finish(0xd5d5d4,.281,.578)
  plate(bottom, metalEnd, body, [usb, dc, mic, strap], -1.77, 0, 0.164)
  plate(bottom, m.graphite, outline(-12.29,-1.05,1.59,2.88,.76),[outline(-12.29,-1.05,1.18,2.45,.57)],-3.42,-.269,.042)
  plate(bottom, m.graphite, outline(12.41,-2.26,3.59,1.48,.38),[outline(12.41,-2.26,3.06,1.08,.28)],-3.42,-.315,.064)
  slab(bottom,m.steel,12.41,-2.26,.51,1.49,.225,-2.215,-1.712,.161)
  const port = group(bottom, -2.14, -0.46, 0)
  plate(port, m.steel, outline(0, 0, 9.61, 5.58, 1.62), [miniB(0.131)], -1.96, -0.286, 0.071)
  plate(port, m.gap, miniB(0.068), [miniB(-0.296)], -5.23, -0.409, 0.052)
  plate(port, m.chrome, miniB(-0.02), [miniB(-0.257)], -3.96, -0.299, 0.061)
  plate(port, m.graphite, miniB(-0.19), [miniB(-0.41)], -5.28, -0.831, 0.037)
  slab(port, m.black, 0, 0, 8.39, 4.37, 0.76, -5.75, -5.111, 0.117)
  slab(port, m.gap, 0, 0.5, 4.93, 1.221, 0.165, -5.22, -0.933, 0.118)
  for (let i = -2; i <= 2; i++) {
    const x = 0.796 * i
    slab(port, m.black, x, 0.3, 0.449, 0.64, 0.09, -1.12, -0.909, 0.054)
    slab(port, m.gold, x, -0.103, 0.336, 0.157, 0.064, -4.61, -0.965, 0.065)
    slab(port, m.gold, x, 0.026, 0.302, 0.29, 0.08, -1.179, -0.902, 0.051)
  }
  slab(bottom, m.black, 12.41, -2.26, 4.31, 2.1, 0.77, -3.65, -3.31, 0.156)
  slab(bottom, m.black, -12.29, -1.05, 2.01, 3.03, 0.77, -3.65, -3.36, 0.123)
  const charge = group(bottom, -16.95, -0.46, -0.25)
  plate(charge, m.shadow, outline(0, 0, 4.45, 4.21, 0.73, 1.63), [circle(0, -0.13, 1.32)], -2.6, -0.03, 0.064)
  plate(charge, m.gap, circle(0, -0.13, 1.45), [circle(0, -0.13, 1.12)], -4.905, -0.046, 0.077)
  disc(charge, m.black, 0, -0.13, -4.97, 1.73, 0.28)
  disc(charge, m.chrome, 0, -0.13, -3.45, 0.22, 3.36)
  disc(charge, m.gold, 0, -0.13, -1.779, 0.166, 0.12)

  const top = group(base, 0, 49.5, -2.36)
  top.rotation.set(-Math.PI / 2, 0, Math.PI)
  plate(top, m.shadow, outline(0, -0.047, 47.54, 10.85, 1.35, 5.22), [], -2.11, -0.41, 0.155)
  plate(top, m.satin, body, [circle(0, 0, 3.47)], -1.82, 0, 0.17)
  torus(top, m.chrome, 0, 0, -0.06, 3.05, 0.33)
  disc(top, m.gap, 0, 0, -0.24, 2.84, 0.47)
  disc(top, m.graphite, 0, 0, -0.06, 2.39, 0.43)
  const power = canvasMap(164, 164, c => {
    c.strokeStyle = '#c9c6c6'
    c.lineWidth = 10
    c.lineCap = 'round'
    c.beginPath()
    c.arc(82, 89, 56, -0.33 * Math.PI, 1.33 * Math.PI)
    c.moveTo(82, 15)
    c.lineTo(82, 84)
    c.stroke()
  })
  print(top, power, 0, 0, 0.162, 3.18, 3.18)
}

function leftEdge(side, shell, m) {
  const jack = group(side, 0, 18.01)
  jack.name = '3.5 mm audio / TV out'
  jack.userData.action = 'jack'
  // Flatten only the surround so its front lip stays below the tray.
  // Leave the circular bore and contact stack in the unscaled frame.
  const surround = group(jack)
  surround.scale.x = 0.85
  cutOpening(shell, surround, outline(0, 0, 10.27, 10.27, 5.13), 6)
  // A moulded chamfer in the coloured side panel leads to a black,
  // square rubber insert and the actual round bore.
  form(
    surround,
    m.plum,
    0,
    0,
    11.02,
    11.02,
    5.51,
    [
      [-2.67, 0],
      [-0.52, 0],
      [-0.087, 0.16],
      [0.016, 0.31],
      [0.032, 0.49],
      [0.01, 0.65],
      [-0.23, 1.02],
      [-0.56, 1.37],
      [-0.807, 1.73, { radius: 4.46 }],
      [-0.829, 1.98, { radius: 4.36 }],
      [-2.29, 1.98, { radius: 4.36 }],
    ],
    { steps: 20, exponent: 2, hole: true },
  )
  plate(jack, m.plum, outline(0, 0, 8.22, 8.22, 3.5), [outline(0, 0, 6.8, 6.8, 2.59)], -2.5, -0.91, 0.13)
  plate(jack, m.gap, outline(0, 0, 6.73, 6.73, 2.52), [circle(0, 0, 1.913)], -5.8, -1.02, 0.11)
  torus(jack, m.graphite, 0, 0, -1.053, 1.958, 0.17)
  const bore = new T.CylinderGeometry(1.786, 1.786, 7.56, 48, 1, true).rotateX(Math.PI / 2)
  mesh(jack, bore, new T.MeshBasicMaterial({ color: 0x050407, side: T.BackSide }), 0, 0, -4.96)
  disc(jack, m.black, 0, 0, -8.74, 1.896, 0.12)
  for (const [a, depth] of [
    [2.62, 1.93],
    [5.23, 3.1],
    [5.91, 5.03],
  ]) {
    const contact = group(jack, 0, 0, -depth)
    contact.rotation.z = a
    slab(contact, m.gold, 1.745, 0, 0.131, 0.593, 0.064, -1.51, 0.13, 0.05)
  }
  slab(side, m.gap, -0.21, -0.94, 4.39, 10.65, 0.81, -0.69, 0.01, 0.187)
  slab(side, m.optic, -0.21, -0.94, 4.02, 10.22, 0.68, -0.11, 0.088, 0.082)
  const card = group(side, 0.18, -28.61)
  slab(card, m.gap, -0.72, -2.29, 9.16, 13.24, 0.72, -0.75, -0.033, 0.16)
  slab(card, m.gap, 0.15, 0, 6.84, 18.28, 0.72, -0.36, 0.02, 0.136)
  slab(card, m.plum, 0.15, 0, 6.36, 17.78, 0.64, -0.19, 0.203, 0.173)
  slab(card, m.edge, 0.7, 0.73, 3.966, 2.71, 0.21, 0.199, 0.37, 0.081)
  const sd = canvasMap(180, 160, c => {
    c.strokeStyle = '#1a121c'
    c.lineWidth = 9
    c.stroke(new Path2D('M38 22H106L144 60V136H38Z M58 25V44M73 25V44M88 25V44'))
  })
  print(card, sd, 0.7, 0.73, 0.38, 3.21, 2.93, Math.PI / 2, 0.63)
}

function rightEdge(side, m) {
  // At grazing angles the plated buttons catch a dark reflection
  // across the flats. The blue transfer stays on the outside of it.
  const button=finish(0xdee1e4,.19,.842)
  button.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 ray=reflect(-eye,normal);
      float bank=smoothstep(.44,.89,abs(ray.y)+.09*abs(ray.x));
      float rim=1.-smoothstep(.016,.078,abs(ray.z-.42));
      outgoingLight=outgoingLight*(.82-.753*bank)+vec3(.86,.91,1.)*.23*rim;
      vec3 excess=max(vec3(0.),outgoingLight-.55);
      outgoingLight-=excess-excess/(1.+2.65*excess);
      #include <opaque_fragment>`)
  }
  button.customProgramCacheKey=()=>'n95-side-buttons'
  // The rocker is nearer the display than the speaker. In both the
  // rear view and the close side photograph the two centre lines are
  // offset by about three millimetres across the cheek.
  const rocker = group(side, -1.61, 14.2)
  rocker.name='N95 volume rocker'
  slab(rocker, m.gap, 0, 0, 5.45, 14.19, 1.48, -0.75, 0.068, 0.28)
  slab(rocker,button,0,0,4.91,13.49,1.19,-.44,.528,.36)
  const arrow=canvasMap(102,104,c=>{
    c.fillStyle='#89caf8'
    c.fill(new Path2D('M50 5Q53 1 56 6L98 88Q100 96 92 96H9Q2 96 5 88Z'))
  })
  for (const s of [-1, 1]) {
    const y=s*4.27
    slab(rocker,button,0,y,3.94,3.938,.802,.48,.61,.054)
    print(rocker,arrow,0,y,.622,1.474,1.281,s<0 ? Math.PI : 0)
  }
  const camera = group(side, 0, -34)
  camera.userData.action = 'adapter'
  // A shallow shoulder surrounds both keys. The two black gaskets
  // remain below the rolled lip of the coloured side panel.
  plate(camera,m.plum,outline(0,6.91,8.313,29.77,2.329),[
    outline(0,0,6.922,13.861,2.044),
    outline(0,15.3,4.552,10.663,1.446),
  ],-.227,.169,.133)
  slab(camera, m.gap, 0, 0, 6.58, 13.52, 1.91, -0.26, 0.009, 0.12)
  slab(camera, m.chrome, 0, 0, 6.14, 13.03, 1.77, -0.29, 0.722, 0.441)
  slab(camera, button, 0, 0, 5.11, 12.11, 1.45, 0.571, 0.761, 0.08)
  slab(camera, m.gap, 0, 15.3, 4.21, 10.33, 1.27, -0.28, 0.154, 0.146)
  slab(camera, button, 0, 15.3, 3.82, 9.87, 1.16, -0.08, 0.52, 0.26)
  const shutter = canvasMap(248, 183, c => {
    c.fillStyle = '#80b7df'
    c.beginPath()
    c.roundRect(10, 45, 230, 125, 22)
    c.roundRect(72, 12, 102, 49, 12)
    c.fill()
    c.globalCompositeOperation = 'destination-out'
    c.beginPath()
    c.arc(124, 103, 42, 0, Math.PI * 2)
    c.fill()
  })
  print(camera, shutter, 0, 0, .77, 3.37, 2.397, -Math.PI / 2, .97)
  const review = canvasMap(200, 125, c => {
    c.strokeStyle=c.fillStyle='#84c3f4'
    c.lineWidth = 13
    c.strokeRect(8, 7, 184, 110)
    c.fill(new Path2D('M29 27L103 62L29 97Z'))
    c.fillRect(115,7,75,110)
    c.globalCompositeOperation='destination-out'
    c.fillRect(123,21,22,33)
    c.fillRect(150,65,26,32)
  })
  print(camera, review, 0, 15.3, .531, 4.78, 2.324, -Math.PI / 2,.97)
}

export function housing(base, m) {
  // The N95's deep side cheeks taper continuously towards the back.
  const shell = form(
    base,
    m.plum,
    0,
    0,
    53,
    97.18,
    [3.63, 2.41],
    [
      [-9.41, 0, { width: 40.5, height: 94.6 }],
      [-9.3, 0, { width: 42.5, height: 95.9 }],
      [-9.03, 0, { width: 44.5, height: 96.3 }],
      [-8.62, 0, { width: 46.25, height: 96.77 }],
      [-7.91, 0, { width: 47.66 }],
      [-6.89, 0, { width: 48.63 }],
      [-5.41, 0, { width: 49.4 }],
      [2.79, 0],
      [3.33, 0.098],
      [3.59, 0.35],
      [3.68, 0.77],
    ],
    { steps: 12, bow: 0.24 },
  )
  cutOpening(shell, group(base, 0, 0, 3.75), outline(0, 0, 49.16, 100.54, 2.67), 1.12)
  slab(base, m.shadow, 0, 0, 49.4, 98.79, 2.71, 2.58, 3.056, 0.21, { bow: 0.33 })
  slab(base, m.pearl, 0, 0, 49.2, 98.67, 2.52, 2.81, 3.183, 0.177, { bow: 0.33 })
  // The warm silver tray is visible in the side opening. Shade it
  // under the lid and expose it progressively as either end slides out.
  const tray=finish(0xeeeae1,.315,.33)
  const travel={value:0}
  tray.onBeforeCompile=shader=>{
    shader.uniforms.slideOffset=travel
    shader.vertexShader='varying vec2 trayXY;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\ntrayXY=position.xy;')
    shader.fragmentShader='varying vec2 trayXY; uniform float slideOffset;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec2 p=abs(trayXY-vec2(0.,slideOffset));
        float bow=.92*pow(p.x/24.175,2.);
        vec2 corner=p-vec2(24.175,48.86-bow)+2.28;
        float d=length(max(corner,0.))+min(0.,max(corner.x,corner.y))-2.28;
        outgoingLight*=mix(.064,1.,smoothstep(-.31,1.62,d));
        #include <opaque_fragment>`)
  }
  slab(base,tray,0,0,48.69,98.42,2.49,3.117,3.205,.033,{bow:.33}).name='N95 tray beneath slider'
  // Moulded return at the foot, below the last row of keys.
  const foot = {curve: x => 0.00226*x*x, steps:16}
  slab(base, m.shadow, 0, -47.54, 45.87, 1.773, 0.65, 3.17, 3.25, 0.03, foot)
  slab(base, m.bright, 0, -47.54, 45.41, 1.46, 0.56, 3.22, 3.42, 0.093, foot)
  // The carriage spans only the part common to both directions of slide.
  for (const s of [-1, 1]) {
    // The underside of the moving plate lies at z=3.94 across both
    // runners. Stop their crowns 0.05 mm short of this surface.
    slab(base, m.graphite, 17.56 * s, 8.3, 2.77, 51.7, 0.82, 3.17, 3.771, 0.16)
    slab(base, m.chrome, 17.56 * s, 8.3, 1.38, 51.2, 0.62, 3.499, 3.89, 0.19).name='N95 runner '+s
  }
  connectors(base, shell, m)
  for (const s of [-1, 1]) {
    const side = group(base, 25.442 * s, 0, -2.01)
    side.rotation.y = s * (Math.PI / 2 + 0.216)
    const speaker = group(side, s>0 ? 1.41 : 0, 31.91, 0.074)
    speaker.name='N95 stereo outlet '+s
    const holes = []
    for (let i = -1; i <= 1; i++) for (let j = 0; j < 4; j++) holes.push(circle(i * 1.78, (j - 1.5) * 1.85, 0.484))
    cutOpening(shell,speaker,outline(0,0,5.94,8.32,1.028),.817)
    slab(speaker,m.black,0,0,5.97,8.39,1.031,-.864,-.462,.111).name='N95 speaker cloth'
    const meshMetal=finish(0x626365,.278,.772)
    plate(speaker,meshMetal,outline(0,0,5.63,7.98,.928),holes,-.518,-.128,.063)
      .name='N95 stereo screen'
    // Shallow rolled border above the perforated plate. The lip
    // clears all three columns of holes, including the corner holes.
    plate(speaker,m.graphite,outline(0,0,5.776,8.173,.983),
      [outline(0,0,5.21,7.592,.814)],-.144,-.029,.037)
      .name='N95 stereo lip'
    if (s === -1) leftEdge(side, shell, m)
    else rightEdge(side, m)
  }
  return travel
}
