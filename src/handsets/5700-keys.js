import * as T from 'three'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { canvasMap, form, group, finish, print, slab, mesh } from '../parts.js'
import { keyMaps } from '../legends.js'
import { cutOpening, outline } from '../openings.js'

// The split between the two halves is horizontal. The four key rows are
// terraced, with the silver faces falling away towards the bottom of each row.
const first = -27.84
const pitch = 6.21
const padY = first - 1.5 * pitch
const ends = [.18, 3.21]
const profile = { exponent: 2.54, steps: 14 }
const bend = (x, y) => -.79 * (x / 18.7) ** 2 * (.5 - y / 25)

// The red/white unit in the reference has two rows of legends. Keep the
// same master digit outlines and compose both the ink and the light mask.
function legends(i) {
  const maps = keyMaps(i, 11.76, 5.56, '#fbfcff')
  // Taiwan keypad: the final three Zhuyin medials are under zero.
  // Hash carries the Chinese input mark above the shift arrow.
  if(i===10||i===11){
    for(const [kind,texture] of Object.entries(maps)){
      const source=texture.image
      const target=document.createElement('canvas')
      target.width=552;target.height=240
      const c=target.getContext('2d'),lit=kind==='emissiveMap'
      c.fillStyle=lit?'#000':'#fff'
      c.fillRect(0,0,552,240)
      c.fillStyle=c.strokeStyle=lit?'#fbfcff':'#363b4b'
      c.font='600 56px "PingFang TC", "Microsoft JhengHei", sans-serif'
      c.lineWidth=7
      if(i===10){
        c.drawImage(source,0,0,281,240,0,-22,281,240)
        c.drawImage(source,281,0,271,149,281,-9,271,149)
        c.stroke(new Path2D('M148 166V179H215V166'))
        c.fillText('ㄧㄨㄩ',232,198,161)
      }else{
        c.drawImage(source,0,0,192,240,0,0,192,240)
        c.drawImage(source,324,0,228,240,324,0,228,240)
        c.fillText('中',217,100)
        c.stroke(new Path2D('M215 150L240 127L266 150H255V175H226V150Z'))
      }
      texture.image=target
    }
    return maps
  }
  const phonetics = ['ㄅㄆㄇㄈ', 'ㄉㄊㄋㄌ', 'ㄍㄎㄏ', 'ㄐㄑㄒ', 'ㄓㄔㄕㄖ', 'ㄗㄘㄙ', 'ㄚㄛㄜㄝ', 'ㄞㄟㄠㄡ', 'ㄢㄣㄤㄥㄦ']
  if (!phonetics[i]) return maps
  const right = i % 3 === 2
  const split = right ? 357 : [220, 232, 0, 218, 232, 0, 204, 232][i]
  for (const [kind, texture] of Object.entries(maps)) {
    const source = texture.image
    const canvas = document.createElement('canvas')
    canvas.width = source.width
    canvas.height = source.height
    const c = canvas.getContext('2d')
    const lit = kind === 'emissiveMap'
    const d = right ? split : 0, a = right ? 0 : split
    const dw = right ? 552 - split : split, aw = 552 - dw
    c.fillStyle = lit ? '#000' : '#fff'
    c.fillRect(0, 0, 552, 240)
    c.drawImage(source, d, 0, dw, 240, d + (right ? 24 : -24), i === 4 ? 13 : 0, dw, 240)
    c.drawImage(source, a, 0, aw, 240, a + (right ? 12 : -12), 28 + (i === 4 ? 14 : 0), aw, 240)
    c.fillStyle = lit ? '#fbfcff' : '#363b4b'
    c.textAlign = 'center'
    c.font = '600 60px "PingFang TC", "Microsoft JhengHei", sans-serif'
    c.fillText(phonetics[i], right ? 224 : 326, 103, 247)
    texture.image = canvas
  }
  return maps
}

export function numbers(rotor,m,buttons,housing) {
  const pad = group(rotor, 0, padY)
  const bed = (x, y) => -bend(x, y)
  const pocket=group(pad,0,0,8.66)
  cutOpening(housing,pocket,outline(0,0,37.93,25.041,.18,3.159),1.048,m.gap)
  // Stop this dark substrate just short of the rotating seam. The
  // printed caps and the channels above it keep their own contour.
  slab(pad,m.graphite,0,-.044,37.984,24.972,ends,7.36,7.83,.086,{...profile,curve:bed})
  slab(pad,m.gap,0,0,37.831,24.972,ends,7.706,7.909,.083,{...profile,curve:bed})
    .name='5700 keypad floor'
  for (const [i, letter] of [...'123456789*0#'].entries()) {
    const row = Math.floor(i / 3), col = i % 3 - 1
    const x = col * 12.415, y = pitch * (1.5 - row)
    const key = group(pad, x, y)
    key.name = 'Dial ' + letter
    key.userData.action = 'key:' + letter
    const material = finish(0xbec1c6, .312, .426, {
      envMapIntensity: 1.39,
      ...legends(i), emissive: 0xffffff, emissiveIntensity: 0,
    })
    // A narrow smoke-coloured wall surrounds the white light guide.
    // Without this return the grey key and white light reach exactly
    // the same intensity at some point during the fade.
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 lacquer=max(vec3(0.),outgoingLight-totalEmissiveRadiance);
        float peak=max(lacquer.r,max(lacquer.g,lacquer.b));
        lacquer/=1.+.994*max(0.,peak-.192);
        vec2 d=vec2(4.25/552.,4.14/240.);
        float hole=texture2D(emissiveMap,vEmissiveMapUv).r;
        float border=max(max(texture2D(emissiveMap,vEmissiveMapUv+vec2(d.x,0.)).r,
                             texture2D(emissiveMap,vEmissiveMapUv-vec2(d.x,0.)).r),
                         max(texture2D(emissiveMap,vEmissiveMapUv+vec2(0.,d.y)).r,
                             texture2D(emissiveMap,vEmissiveMapUv-vec2(0.,d.y)).r));
        float outline=smoothstep(.018,.53,border)*(1.-smoothstep(.12,.91,hole));
        float power=smoothstep(.015,.34,emissive.r);
        vec3 die=totalEmissiveRadiance*vec3(.974,1.006,1.046);
        vec2 rim=(.5-abs(vMapUv-.5))*vec2(12.26,6.);
        float edgeShade=(1.-.098*power*(1.-smoothstep(.06,.39,hole)))*
          (.54+.46*smoothstep(.016,.266,min(rim.x,rim.y)));
        float side=1.-smoothstep(.093,.55,abs(normal.x-.18));
        lacquer*=.887+.126*side;
        outgoingLight=mix(lacquer*edgeShade+die,vec3(.029,.041,.058),outline*mix(.19,.88,power));
        #include <opaque_fragment>`)
    }
    const corner = [.34, .34, i === 9 ? 2.95 : .34, i === 11 ? 2.95 : .34]
    const curve = (u, v) => row === 3 ? bed(x + u, y + v) * (.5 - v / pitch) : 0
    const cap = form(key, material, 0, 0, 12.26, pitch - .21, corner, [
      [8.36, .045], [8.59, 0], [8.74, .035], [8.86, .106], [8.925, .20],
      [8.978, .3], [9.012, .5], [9.035, 1.15], [9.046, 1.89],
    ], { ...profile, curve })
    cap.rotation.x = .067
    cap.position.y = .597
    if (letter === '5') {
      form(key, finish(0xaaa9a3,.286,.53), 0, -2.574, 4.18, .772, .372, [
        [8.68, 0], [8.86, .05], [8.988, .134], [9.05, .237], [9.08, .315],
      ])
    }
    buttons.set(key.userData.action, { key, material, until: 0, depth: .175 })
  }
}

function icon(kind, glow) {
  return canvasMap(236, 236, (ctx, w, h) => {
    ctx.scale(w / 10, h / 10)
    ctx.fillStyle = glow ? '#000' : '#fff'
    if (kind === 'play' || glow) ctx.fillRect(0, 0, 10, 10)
    const relief=ctx.createLinearGradient(0,3.3,0,6.66)
    relief.addColorStop(0,'#f7f8f9')
    relief.addColorStop(.39,'#66696c')
    relief.addColorStop(.66,'#333639')
    relief.addColorStop(.95,'#e3e6e9')
    ctx.fillStyle = glow ? '#fff' : kind==='play'?'#33363b':relief
    if (!glow) {
      ctx.shadowColor = '#ffffff'
      ctx.shadowOffsetY = 8
      ctx.shadowBlur = 2
    }
    if (kind === 'play') {
      ctx.fill(new Path2D('M2.9 2.08 L5 3.38 L2.9 4.69Z M5.41 2.09H6.04V4.68H5.41Z M6.46 2.09H7.11V4.68H6.46Z'))
      const camera = new Path2D('M3.32 6.15H4.06V5.77H5.04V6.15H6.68V8.2H3.32Z')
      camera.moveTo(5.78, 7.1)
      camera.arc(5.10, 7.1, .68, 0, Math.PI * 2)
      ctx.fill(camera, 'evenodd')
    } else {
      if (kind === 'prev') {
        ctx.translate(10, 10)
        ctx.rotate(Math.PI)
      }
      ctx.fill(new Path2D('M2.56 3.65L4.45 5L2.56 6.35Z M4.55 3.65L6.44 5L4.55 6.35Z M6.63 3.67H7.23V6.33H6.63Z'))
    }
  })
}

const navShape = { exponent: 2.53, steps: 18 }

export function media(rotor, m, buttons,housing) {
  const pad = group(rotor, 0, padY)
  pad.rotation.y = Math.PI
  const mediaEnds = [.18, 5.64]
  const backing=slab(pad,m.graphite,0,.228,37.47,24.408,mediaEnds,7.6,8.55,.17,{...profile,curve:(x,y)=>-bend(x,y)})
  const panel=slab(pad,m.satin,0,.297,37.09,24.186,mediaEnds,8.27,8.68,.135,{...profile,curve:(x,y)=>-bend(x,y)})
  panel.name='5700 flexible media plate'
  // Match the squircle of the moving centre key in all three layers.
  const seat=group(pad,0,.797,8.741)
  const path=new T.Path()
  for(let i=0;i<=64;i++){
    const t=i*Math.PI/32,p=v=>Math.sign(v)*Math.abs(v)**(2/2.53)
    path[i?'lineTo':'moveTo'](6.115*p(Math.cos(t)),5.847*p(Math.sin(t)))
  }
  for(const layer of [panel,backing,housing])cutOpening(layer,seat,path,.893,m.graphite)
  slab(seat,m.gap,0,0,12.36,11.83,5.84,-.933,-.482,.087,navShape).name='5700 media switch seat'
  slab(pad,m.graphite,0,9.537,.3,5.77,.05,8.58,8.7,.04)
  slab(pad,m.chrome,.144,9.537,.093,5.78,.045,8.64,8.73,.04)
  for (const [i, action] of ['prev', 'play', 'next'].entries()) {
    const x = (i - 1) * 11.46
    const middle = i === 1
    const y = middle ? .797 : 3.28
    const key = group(pad, x, y)
    key.name = 'Media ' + action
    key.userData.action = action
    const paint = middle ? 0xdeddd7 : 0xb6b9bc
    const material = finish(paint, .293, middle ? .351 : .377, {
      map: icon(action, false), emissiveMap: icon(action, true), emissive: 0xffffff, emissiveIntensity: 0,
      transparent: !middle, depthWrite: middle,
    })
    if (middle) {
      material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 bounce=outgoingLight-totalEmissiveRadiance;
          vec3 ray=reflect(-normalize(vViewPosition),normal);
          float lamp=1.-smoothstep(.018,.251,abs(ray.y-.27*ray.x+.416));
          float hot=max(bounce.r,max(bounce.g,bounce.b));
          outgoingLight=bounce*(.894+.301*lamp)/(1.+1.033*max(0.,hot-.429))+totalEmissiveRadiance;
          #include <opaque_fragment>`)
      }
      slab(key, m.chrome, 0, 0, 11.94, 11.37, 5.66, 8.49, 8.75, .10, navShape)
      slab(key, m.graphite, 0, 0, 11.55, 11.13, 5.52, 8.63, 8.785, .055, navShape)
      form(key, material, 0, 0, 11.29, 10.93, 5.41, [
        [8.6, 0], [8.85, .052], [9.01, .14], [9.066, .28], [9.085, .44],
      ], navShape)
    } else {
      // These symbols ride on a single flexible face, not two opaque
      // plungers buried in the unbroken metal panel.
      const mark=mesh(key,new T.PlaneGeometry(9.85,9.85),material,0,0,8.696)
      mark.name='5700 media legend'
    }
    buttons.set(action, { key, material, until: 0, depth: middle ? .144 : .014 })
  }
  // Local flex under the two etched skip marks. Only the illuminated
  // face moves. Hold the rest of the membrane in the surrounding lip.
  const old=panel.geometry
  panel.geometry=new TessellateModifier(1.534,9).modify(old)
  old.dispose()
  const p=panel.geometry.attributes.position
  const moving=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i)+panel.position.y,z=p.getZ(i)
    const d=Math.hypot(Math.abs(x)-11.46,y-3.28)
    if(d<5.312&&z>8.6)moving.push([i,z,x<0?'prev':'next',1-T.MathUtils.smoothstep(d,3.048,5.312)])
  }
  let l=0,r=0
  return ()=>{
    const left=buttons.get('prev').key.position.z,right=buttons.get('next').key.position.z
    if(l===left&&r===right)return false
    l=left;r=right
    for(const [index,z,id,factor]of moving)p.setZ(index,z+factor*(id==='prev'?l:r))
    p.needsUpdate=true
    return false
  }
}

function selectKey(pad, m, x, y, tint, action, navLights, face, buttons) {
  const seat=group(pad,x,y,8.744)
  cutOpening(face,seat,outline(0,0,7.469,3.014,1.462),.426,m.gap)
  const key = group(pad, x, y)
  key.userData.action = action
  const press='selector-'+(x<0?'left-':'right-')+(y>0?'upper':'lower')
  key.userData.symbian = x < 0 ? (y > 0 ? 'LSK' : 'CALL') : (y > 0 ? 'RSK' : 'END')
  key.userData.pressKey=press
  buttons.set(press,{key,depth:.086})
  const satin=finish(0xb7babf,.29,.631,{envMapIntensity:1.419})
  form(key,satin,0,0,7.29,2.816,1.38,[
    [8.719,.014],[8.792,0],[8.916,.071],[9.056,.233],[9.126,.38],[9.144,.473],
  ])
  slab(key,m.graphite,0,0,5.74,1.261,.613,9.081,9.16,.038)
  const emitter=y>0?0x347ad7:x<0?0x20e16a:0xe51326
  const lit = finish(tint, .25, .13, { emissive: emitter, emissiveIntensity: 0 })
  slab(key,lit,0,0,5.523,1.119,.541,9.137,9.175,.017)
  navLights.push(lit)
  return key
}

function symbol(left) {
  return canvasMap(180, 230, ctx => {
    ctx.fillStyle = ctx.strokeStyle = '#fff'
    ctx.lineWidth = 25
    if (left) {
      // S60 menu emblem.
      ctx.lineWidth = 18
      ctx.stroke(new Path2D('M42 115C24 111 11 88 18 49Q25 17 79 31M124 106C184 118 165 208 104 205'))
      ctx.fill(new Path2D('M95 28L144 24L153 76L106 83Z'))
      ctx.beginPath()
      ctx.arc(53, 175, 37, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.stroke(new Path2D('M158 41H90Q23 41 23 111V126Q23 190 90 190H158'))
    }
  })
}

export function controls(root, m, buttons, navLights) {
  const pad = group(root, 0, -16.466)
  const seam = finish(0x808182, .42, .38)
  // Keep the original end by the rotating keyboard, but tuck the
  // upper edges of both plates below the window's rolled edge.
  slab(pad,m.gap,0,-.092,37.92,16.026,.12,8.18,8.59,.045).name='5700 switch backing'
  const face=slab(pad,m.satin,0,-.038,37.61,15.974,.13,8.36,8.744,.15)
  slab(pad,m.gap,0,7.379,37.461,1.18,.062,7.758,8.18,.042).name='5700 display ledge'
  face.name='5700 navigation face'
  for (const sign of [-1, 1]) {
    const left = sign < 0
    const x = sign * 12.57
    // The selector seam meets the joystick recess. A shadowed cut
    // and one rolled edge give it depth without a raised chrome rail.
    const groove=group(pad,sign*12.043,.071,8.744)
    cutOpening(face,groove,outline(0,0,10.914,.457,.217),.136,m.graphite)
    slab(groove,seam,0,0,10.91,.459,.211,-.158,-.092,.024)
    slab(groove,m.steel,0,-.146,10.78,.114,.055,-.094,-.018,.026)
    selectKey(pad,m,x,4.03,0x0b518d,left?'play':'clear',navLights,face,buttons)
    selectKey(pad,m,x,-3.73,left?0x099047:0xcf0b17,left?'play':'exit',navLights,face,buttons)
    const side = group(pad, sign * 21.24, 0, 8.374)
    side.rotation.y = sign * .176
    side.userData.action = left ? 'play' : 'clear'
    side.userData.symbian = left ? 'MENU' : 'CLEAR'
    slab(side, m.dark, 0, 2.39, 1.69, 5.91, .81, -.41, .118, .19)
    slab(side, m.white, 0, 2.39, 1.26, 5.38, .596, -.02, .38, .24)
    print(side, symbol(left), 0, -3.08, .046, left ? 2.41 : 2.56, left ? 3.49 : 3.31)
  }
  const joystick = group(pad, 0, .2)
  const collar = finish(0xe4e3df, .214, .169, {
    map: canvasMap(256, 256, c => {
      const shadow = c.createRadialGradient(124, 141, 48, 128, 128, 132)
      shadow.addColorStop(0, '#35363d')
      shadow.addColorStop(.39, '#949698')
      shadow.addColorStop(.79, '#fff')
      shadow.addColorStop(1, '#e7e7ea')
      c.fillStyle = shadow
      c.fillRect(0, 0, 256, 256)
    }),
  })
  joystick.userData.action = 'play'
  joystick.userData.symbian = 2.95
  slab(joystick, m.chrome, 0, 0, 13.49, 12.83, 6.39, 8.56, 8.794, .109, navShape)
  slab(joystick,m.gap,0,0,12.97,12.38,6.15,8.72,8.87,.071,navShape).name='5700 OK floor'
  form(joystick, collar, 0, 0, 12.25, 11.79, 5.86, [
    [8.805,.05],[8.978,.061],[9.069,.166],[9.09,.364],
    [9.062,.9],[8.99,1.63],[8.943,2.39],[8.886,2.53],[8.78,2.58],
  ], { ...navShape, hole: true })
  const stick=group(joystick)
  stick.userData.action='play'
  stick.userData.pressKey='confirm'
  buttons.set('confirm',{key:stick,depth:.112})
  slab(stick,m.graphite,0,0,6.475,6.245,3.078,9.036,9.251,.088,navShape)
  const edge=finish(0xd9d9d7,.157,.879,{envMapIntensity:1.58})
  edge.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float card=1.-smoothstep(.028,.19,abs(ray.x+.18*ray.y-.585));
      float lamp=1.-smoothstep(.045,.34,abs(ray.y-.31*ray.x+.515));
      outgoingLight=outgoingLight*.72+vec3(.516*card+.234*lamp);
      #include <opaque_fragment>`)
  }
  form(stick,edge,0,0,6.353,6.127,3.04,[
    [9.12,.236],[9.28,0],[10.18,.055],[10.446,.158],[10.582,.32],[10.602,.54],
  ], navShape)
  slab(stick,seam,0,0,5.48,5.18,2.57,10.51,10.628,.05,navShape)
  form(stick,finish(0xb1b4b3,.223,.641,{envMapIntensity:1.55}),0,0,5.14,4.81,2.395,[
    [10.578, .018], [10.656, 0], [10.707, .12], [10.724, .26], [10.693, .77], [10.641, 1.49],
  ], navShape)
}
