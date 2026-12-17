import * as T from 'three'
import { canvasMap, disc, finish, group, nokiaMark, print, slab, torus } from '../parts.js'
import { circle, outline, plate } from '../openings.js'
import { lens } from '../handset.js'
import { cameraLens } from './compact-optics.js'

const axis = 23.8

function battery(back, m) {
  function contour(inset) {
    const radius = 18.59 + inset,
      shoulder = 10.37 - inset
    const x0 = 21.59 - inset
    const a = Math.asin((axis - shoulder) / radius)
    const chord = radius * Math.cos(a)
    const p = new T.Path()
    p.moveTo(0, -46.39 + inset)
    p.lineTo(x0, -46.03 + inset)
    p.lineTo(x0, shoulder - 2.27)
    p.quadraticCurveTo(x0, shoulder, x0 - 2.27, shoulder)
    p.lineTo(chord, shoulder)
    p.absarc(0, axis, radius, -a, -Math.PI + a, true)
    p.lineTo(-x0 + 2.27, shoulder)
    p.quadraticCurveTo(-x0, shoulder, -x0, shoulder - 2.27)
    p.lineTo(-x0, -46.03 + inset)
    p.lineTo(0, -46.39 + inset)
    return p
  }
  plate(back, m.seam, contour(0), [], -0.64, 0.071, 0.029)
  plate(back, m.plum, contour(0.31), [], -0.25, 0.195, 0.111)
  slab(back, m.edge, 0, -42.58, 10.36, 4.59, 1.38, 0.09, 0.368, 0.123)
  slab(back, m.gap, 0, -42.58, 9.49, 4.02, 1.1, 0.31, 0.41, 0.043)
  slab(back, m.chrome, 0, -42.58, 8.8, 3.31, 0.82, 0.37, 0.971, 0.254)
  const badge = group(back, 0, -16.93, 0.204)
  badge.rotation.z = Math.PI / 2
  const wordmark=print(badge,nokiaMark('#f6f5f3'),0,1.735,0,19.22,3.47)
  // Both lines finish at the same point. The tall initial N is
  // almost as high as the block lettering of the upper signature.
  const sub = canvasMap(480, 148, (ctx, w, h) => {
    ctx.fillStyle = '#efefef'
    ctx.font = '166px Arial, sans-serif'
    ctx.fillText('Nseries', 4, h-14, w-8)
  })
  const series=print(badge,sub,4.062,-2.042,0,11.466,3.67)
  series.name='N95 series mark'
  wordmark.name='N95 battery mark'
  // The photographed sand cover and a separate loose cover carry a
  // centred single wordmark. Other finishes retain both lines.
  m.setBatteryMark=single=>{
    wordmark.position.y=single ? 0 : 1.735
    series.visible=!single
  }
}

function inscription() {
  return canvasMap(1024, 1024, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2)
    ctx.fillStyle = '#353532'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    // On the first N95 the engraving stops well short of both corners
    // of the flash bezel, covering roughly 240 degrees of the disc.
    ctx.font = '500 72px Arial, sans-serif'
    const words = 'Carl Zeiss Optics  Tessar 2.8/5.6  Autofocus  5 Megapixel'
    const r = 440
    const length = [...words].reduce((sum, c) => sum + ctx.measureText(c).width + 5, 0)
    let angle = -1.168 * Math.PI
    for (const c of words) {
      const delta = ((ctx.measureText(c).width + 5) / length) * 1.351 * Math.PI
      ctx.save()
      ctx.rotate(angle + delta / 2)
      ctx.fillText(c, 0, -r)
      ctx.restore()
      angle += delta
    }
  })
}

// Recessed optical stack. Two leaves slide into the mask independently,
// linked to the ribbed sector on the outside of the rear camera dial.
export function camera(base, m) {
  const back = group(base, 0, 0, -9.41)
  back.rotation.y = Math.PI
  battery(back, m)
  const cam = group(back, 0, axis)
  cam.userData.action = 'shutter'
  cam.name = 'Carl Zeiss Tessar · manual lens cover'
  // Extruded front faces use XY millimetres for UVs. Align the lathe
  // marks on both rims, leaving the lens and the lettering untouched.
  const turning = canvasMap(768, 768, (c, w) => {
    c.translate(w / 2, w / 2)
    const sheen = c.createConicGradient(0.35, 0, 0)
    for (let i = 0; i <= 8; i++)
      sheen.addColorStop(i / 8, ['#d2d2d4', '#ffffff', '#e8e8e7', '#bcbdbd'][i % 4])
    c.fillStyle = sheen
    c.fillRect(-w / 2, -w / 2, w, w)
    for (let r = 118; r < w / 2; r += 1.9) {
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.strokeStyle = 'rgba(37,35,31,' + (0.055 + 0.04 * Math.sin(r * 7)) + ')'
      c.stroke()
    }
  })
  turning.repeat.setScalar(1 / 32)
  turning.offset.setScalar(0.5)
  const brushed = finish(0xfffcf4, 0.305, 0.405, { map: turning })
  // A large warm light card is reflected in the face of the turned
  // aluminium. Keep this separate from the engraving and the optics.
  brushed.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r=reflect(-normalize(vViewPosition),normal);
      float card=smoothstep(.14,.91,abs(r.y+.16*r.x));
      float strip=1.-smoothstep(.008,.185,abs(r.x-.25*r.z+.074));
      outgoingLight+=diffuseColor.rgb*vec3(1.,.963,.896)*(.071+.39*card+.114*strip);
      vec3 excess=max(vec3(0.),outgoingLight-.68);
      outgoingLight-=excess-excess/(1.+3.8*excess);
      #include <opaque_fragment>`)
  }
  brushed.customProgramCacheKey=()=>'n95-camera-dial'
  const blade = finish(0x292c32, 0.519, 0.23)
  disc(cam, m.edge, 0, 0, 0.071, 17.77, 0.638)
  torus(cam, m.edge, 0, 0, 0.223, 17.05, 0.708)
  disc(cam, m.gap, 0, 0, 0.578, 16.692, 0.693)
  disc(cam, m.chrome, 0, 0, 0.928, 16.26, 0.49)
  disc(cam, m.seam, 0, 0, 1.17, 16.096, 0.28)
  plate(cam, brushed, circle(0, 0, 15.83), [circle(0, 0, 12.46)], 1.24, 1.767, 0.173).name='N95 outer camera ring'
  torus(cam, m.chrome, 0, 0, 1.69, 15.715, 0.102)

  const dial = group(cam)
  const start = 2.367,
    end = 3.184
  const arc = new T.Path()
  arc.absarc(0, 0, 15.765, start, end)
  arc.absarc(0, 0, 12.783, end, start, true)
  arc.closePath()
  const track = new T.Path()
  track.absarc(0, 0, 15.88, start - 0.08, end + 0.743)
  track.absarc(0, 0, 12.691, end + 0.743, start - 0.08, true)
  track.closePath()
  plate(cam, m.steel, track, [], 1.65, 1.795, 0.057).name='N95 shutter track'
  plate(dial, m.steel, arc, [], 1.817, 1.973, 0.061).name='N95 shutter slider'
  for (let i = 0; i < 10; i++) {
    const rib = group(dial)
    rib.rotation.z = start + 0.034 + (i * (end - start - 0.068)) / 9
    slab(rib, m.chrome, 14.264, 0, 2.91, 0.574, 0.169, 1.921, 2.273, 0.15)
  }

  const glass = group(cam, 0, 0, 1.313)
  slab(glass, m.gap, 0, 0, 12.5, 12.5, 3.13, -0.16, 0.071, 0.099)
  for (const [r, z] of [
    [4.84, 0.047],
    [4.09, 0.081],
    [3.62, 0.114],
    [3.23, 0.132],
  ]) {
    torus(glass, m.graphite, 0, 0, z, r, 0.136)
  }
  // The front element stays under the sliding blades. A second
  // protective plate above them would defeat the exposed shutter.
  disc(glass,m.black,0,0,.076,3.073,.046)
  cameraLens(glass,0,0,.099,3.064,.149,{color:0x142135,pupil:.552,reflection:.7})
  // The leaves overlap in depth at rest. Rounded outer corners retract
  // beneath the rotating ring without leaving the rectangular aperture.
  const upperBlade=blade.clone()
  upperBlade.onBeforeCompile=shader=>{
    // The narrow shadow belongs to the leading edge, and moves away
    // with it. Do not draw a fixed line across the exposed optics.
    shader.vertexShader='varying float edgeDistance;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nedgeDistance=position.y+3.015;')
    shader.fragmentShader='varying float edgeDistance;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float aa=.5*min(fwidth(edgeDistance),.19);
        outgoingLight*=.083+.917*smoothstep(.054-aa,.105+aa,edgeDistance);
        #include <opaque_fragment>`)
  }
  const leaves = [
    slab(cam, blade, 0, 0, 11.84, 6.03, [0.08, 2.845], 1.59, 1.657, 0.03, {exponent:2,steps:16}),
    slab(cam, upperBlade, 0, 0, 11.84, 6.03, [2.845, 0.08], 1.663, 1.743, 0.036, {exponent:2,steps:16}),
  ]
  leaves[0].name='N95 lower shutter blade'
  leaves[1].name='N95 upper shutter blade'
  plate(cam, m.gap, outline(0, 0, 12.56, 12.58, 2.98), [outline(0, 0, 11.13, 11.22, 2.32)], 1.765, 1.892, 0.04).name='N95 shutter mask'
  plate(cam, brushed, circle(0, 0, 12.063), [outline(0, 0, 12.05, 12.12, 2.84)], 1.754, 1.951, 0.094)
  plate(cam, m.chrome, outline(0, 0, 12.443, 12.513, 3.015), [outline(0, 0, 11.541, 11.652, 2.55)], 1.829, 2.047, 0.062)
  print(cam, inscription(), 0, 0, 1.958, 23.42, 23.42)
  const flash = group(cam, 10.64, 0)
  slab(flash, m.gap, 0, 0, 8.06, 7.754, 1.851, 1.63, 1.998, 0.148)
  slab(flash, m.chrome, 0, 0, 7.66, 7.374, 1.754, 1.921, 2.104, 0.079)
  slab(flash, brushed, 0, 0, 6.553, 6.156, 1.636, 1.98, 2.145, 0.077)
  // The clear diffuser rests on the stepped rim, above the LED.
  slab(flash, m.steel, 0, 0, 5.344, 5.154, 1.441, 2.117, 2.158, 0.018)
  plate(flash, m.shadow, outline(0,0,5.862,5.701,1.612), [circle(0,0,2.264)], 2.126, 2.298, .042)
  disc(flash,m.bright,0,0,2.167,2.243,.039)
  const phosphor=canvasMap(128,128,c=>{
    const g=c.createRadialGradient(64,64,7,64,64,64)
    g.addColorStop(0,'#fff2a2')
    g.addColorStop(.61,'#f5df79')
    g.addColorStop(1,'#b7a875')
    c.fillStyle=g
    c.fillRect(0,0,128,128)
  })
  disc(flash,finish(0xffffff,.422,.068,{map:phosphor}),0,0,2.222,1.824,.093)
  lens(flash,0,0,2.454,5.532,5.406,1.463,.156,{reflection:1.83})

  let target = 0,
    open = 0
  function adjust() {
    dial.rotation.z = open * 0.681
    // Retract past the 5.61 mm half-window, stopping before the rounded
    // tips can contact the underside of the surrounding metal ring.
    const offset=2.996+open*5.66
    leaves[0].position.y = -offset
    leaves[1].position.y = offset
  }
  adjust()
  return {
    // On the rear reference, the ridged sector sits to the left of
    // the centreline. Set both values so repeated tab selections do
    // not toggle the shutter or leave a transition pending.
    samplePose(shotKey) {
      target = open = shotKey === 'n95_back' ? 1 : 0
      adjust()
    },
    action(id) {
      if (id === 'shutter') target = 1 - target
    },
    tick(dt) {
      if (open === target) return false
      open = T.MathUtils.damp(open, target, 14.3, dt)
      if (Math.abs(open - target) < 0.001) open = target
      adjust()
      return target !== open
    },
  }
}
