import * as T from 'three'
import { group, finish, form, slab, disc, torus, print, canvasMap, nokiaMark } from './parts.js'
import { addDisplay } from './display.js'
import { addKeyboard, addNavigation, addMediaKeys, satinLight } from './keys.js'
import { buildBack, addSideControls, addTrack } from './back.js'
import { addPorts, addSliderScrews } from './ports.js'
import { cutOpening, outline, plate } from './openings.js'

export const travel = 38.95

export const finishes = [
  { name: '经典红', color: '#ed101c', edge: '#b80813' },
  { name: '石墨黑', color: '#34383e', edge: '#17191c' },
  { name: '冰川蓝', color: '#257fbd', edge: '#1d5383' },
]

function materials() {
  const m = {
    white: satinLight(finish(0xf5f5f2, .31, .04),.928,.491),
    pearl: finish(0xd9dbdc, .35, .16),
    silver: satinLight(finish(0xc4c4bf, .39, .39),.859,1.875),
    frost: finish(0xc4c8cc, .44, .27),
    graphite: finish(0x363b42, .34, .38),
    gap: finish(0x191c21, .53),
    matte: finish(0x93989d, .5, .38),
    shadow: finish(0x787b7f, .54),
    chrome: finish(0xe2e7ec, .2, .83),
    steel: finish(0xc8cdd3, .33, .68),
    bezel: finish(0x0b0d11, .205, .26),
    glass: finish(0x07090e, .165, .76),
    accent: finish(0xffffff, .612),
    darkAccent: finish(0xffffff, .48),
  }
  // A continuous stripe around each half avoids seams where the soft grips
  // turn the corner onto the long edges.
  const stripe = canvasMap(8, 4096, () => {})
  stripe.anisotropy = 1
  // The moulded red grip and the glossy white shell share the same
  // continuous mesh. Match the roughness transition to the colour map.
  const polymer = canvasMap(8,1024,(c,w,h)=>{
    c.fillStyle='#515151'
    c.fillRect(0,0,w,h)
    c.fillStyle='#bababa'
    c.fillRect(0,(.5-32.42/92.4)*h,w,49.14/92.4*h)
  })
  polymer.colorSpace=T.NoColorSpace
  m.case = finish(0xffffff, 1, .02, { map: stripe, roughnessMap:polymer })
  m.case.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 mouldPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nmouldPoint=position;')
    shader.fragmentShader='varying vec3 mouldPoint;\n'+shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      float rubber=smoothstep(.52,.66,roughnessFactor);
      vec3 pt=mouldPoint*12.4;
      vec3 cell=fract(floor(pt)*vec3(.1037,.1131,.1317));
      cell+=dot(cell,cell.zxy+31.73);
      float pits=fract((cell.x+cell.y)*cell.z)-.5;
      float micro=pits*(1.-smoothstep(.7,2.6,length(fwidth(pt))));
      roughnessFactor=mix(.271, .736+.107*micro,rubber);
      diffuseColor.rgb*=mix(1.,.894+.165*micro,rubber);`)
      .replace('#include <opaque_fragment>',`
      float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      outgoingLight/=1.+max(0.,peak-.273)*mix(.436,.166,rubber);
      vec3 r=reflect(-normalize(vViewPosition),normal);
      float floorLight=1.-smoothstep(.068,.58,abs(r.y+.305));
      outgoingLight+=diffuseColor.rgb*(.248*floorLight+.052)*(1.-rubber);
      #include <opaque_fragment>`)
  }
  m.paint = ({ color, edge }) => {
    m.accent.color.set(color)
    m.darkAccent.color.set(edge)
    const { width, height } = stripe.image
    const ctx = stripe.image.getContext('2d')
    const line = y => Math.round((.5 - y / 92.4) * height)
    const plastic = ctx.createLinearGradient(0, 0, 0, height)
    for (const [f, stop] of [[0, '#e3e5e9'], [.09, '#f5f5f4'], [.36, '#fcfcfb'], [.73, '#f4f5f4'], [.95, '#edeff1'], [1, '#d5d7dc']]) plastic.addColorStop(f, stop)
    ctx.fillStyle = plastic
    ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = '#a9a9a6'
    ctx.fillRect(0, line(32.55), width, line(-16.85) - line(32.55))
    ctx.fillStyle = color
    ctx.fillRect(0, line(32.42), width, line(-16.72) - line(32.42))
    const tint = ctx.createLinearGradient(0, line(32.42), 0, line(-16.72))
    tint.addColorStop(0, '#45021021')
    tint.addColorStop(.2, '#ffb68b08')
    tint.addColorStop(.56, '#00000000')
    tint.addColorStop(1, '#0802191c')
    ctx.fillStyle = tint
    ctx.fillRect(0, line(32.42), width, line(-16.72) - line(32.42))
    stripe.needsUpdate = true
  }
  m.paint(finishes[0])
  return m
}

function receiver(parent, m, body) {
  const backing=slab(parent, m.shadow, 0, 36.97, 37.65, 9.24, [6.96, .13], 9.76, 9.94, .06, { exponent: 2.38 })
  const brushed=finish(0xbdbeb8,.337,.588,{envMapIntensity:1.31})
  brushed.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float flag=smoothstep(.265,.782,ray.y-.16*ray.x);
      float crown=1.-smoothstep(.063,.265,abs(ray.y-.152));
      outgoingLight=outgoingLight*(.78+.085*crown-.651*flag)+diffuseColor.rgb*.019;
      #include <opaque_fragment>`)
  }
  const land=form(parent, brushed, 0, 36.94, 37.38, 9.13, [6.83, .1], [
    [9.82, .12], [9.95, 0], [10.03, .12], [10.06, .35], [10.07, .45],
  ], { exponent: 2.38 })
  // A single shallow, bright-lipped recess joins the two grille openings.
  const tray=group(parent,0,40.539,10.105)
  tray.name='5300 earpiece tray'
  const lip=[.185,.898]
  cutOpening(land,tray,outline(0,0,16.713,1.741,.17,.865),.315,m.shadow)
  const holes=[-6.165,6.165].map(x=>outline(x,.23,3.246,.927,.132,.462))
  for (const hole of holes){
    for(const surface of [backing,body])cutOpening(surface,tray,hole,1.031,m.gap)
  }
  plate(tray,m.silver,outline(0,0,16.746,1.769,.188,.867),holes,-.204,-.124,.025)
  form(parent,finish(0xbec0bd,.387,.211),0,40.539,16.97,1.821,lip,[
    [9.943,.038],[10.045,.008],[10.087,.087],[10.062,.155],[9.965,.202]
  ],{hole:true,steps:19})
  for(const x of [-6.165,6.165]){
    const well=group(tray,x,.23)
    slab(well,m.gap,0,0,3.391,1.073,[.144,.51],-1.067,-.605,.074).name='5300 receiver well'
    form(well,m.graphite,0,0,3.276,.962,[.14,.477],[
      [-.657,.036],[-.184,.008],[-.119,.051],[-.133,.084],[-.628,.102]
    ],{hole:true,exponent:2})
    for(let i=-5;i<=5;i++){
      const h=Math.abs(i)===5?.519:.72
      slab(well,m.graphite,i*.269,.015,.064,h,.032,-.626,-.46,.024,{steps:3})
    }
  }
}

// The front and both sides share the window edges at Y = 32.42 and -16.72.
// Only the rear shoulder rolls down to clear the camera and cover the feet.
function raiseGrip(part) {
  const g=part.geometry,p=g.attributes.position
  for(let i=0;i<p.count;i++) {
    const offset=1.858*T.MathUtils.smoothstep(-p.getZ(i),5.4,10.06)
    const x=p.getX(i),y=p.getY(i)+offset
    if(offset)g.attributes.uv.setY(i,g.attributes.uv.getY(i)+offset/92.4)
    const inset=T.MathUtils.smoothstep(Math.abs(x),19.46,23.82)
    // Feather the rubber down into the white shoulder. The colour
    // break is sharper than the change in the outside profile.
    const ends=T.MathUtils.smoothstep(y,-16.83,-14.72)*(1-T.MathUtils.smoothstep(y,30.28,32.55))
    p.setX(i,x+Math.sign(x)*.079*ends*inset)
  }
  g.computeVertexNormals()
}

function buildSlider(parent, m, map, logo,buttons) {
  const frame=slab(parent,m.white,0,0,47.1,91.3,10.65,1.78,3.01,.56,{bow:1.16})
  frame.name='5300 slider underside'
  const railTrim=finish(0xaaaead,.458,.237,{envMapIntensity:.879})
  slab(parent, railTrim, 0, 0, 47.65, 91.92, 11.08, 2.06, 3.27, .55, { bow: 1.13 })
  slab(parent, m.shadow, 0, 0, 47.77, 92, 11.23, 3.03, 3.36, .12, { bow: 1.13 })
  const body = form(parent, m.case, 0, 0, 48.2, 92.4, 11.4, [
    [3.23, .64], [3.25, .27], [3.42, .08], [3.81, 0], [5.4, .07],
    [6.6, .23], [7.48, .51], [8.25, .92], [8.87, 1.45], [9.29, 2.12],
    [9.59, 2.87], [9.76, 3.78], [9.84, 4.68], [9.86, 4.96],
  ], { steps: 18, sideSteps: 156, bow: 1.06, exponent: 2.35 })
  raiseGrip(body)
  body.userData.action = 'slide'
  addTrack(parent,m,frame,logo)
  addSliderScrews(parent, m)
  receiver(parent, m, body)
  addDisplay(parent, body, m, map)
  addMediaKeys(parent,m,body,buttons)
  // Pad printing wraps around the shoulder. Project the tiny mesh onto
  // the actual overmould so the decal cannot dip into the red grip.
  const name=print(parent,logo,20.997,7.88,0,16.27,2.59,-Math.PI/2,.843)
  name.material.color.set(0xe5e6e3)
  name.geometry.dispose()
  name.geometry=new T.PlaneGeometry(16.27,2.59,1,20)
  const ink=name.geometry.attributes.position
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,-1))
  body.updateWorldMatrix(true,false)
  for(let i=0;i<ink.count;i++){
    ray.ray.origin.set(name.position.x+ink.getY(i),name.position.y-ink.getX(i),13)
    const surface=ray.intersectObject(body,false)[0]
    ink.setZ(i,(surface?.point.z??9.671)+.012)
  }
  return addNavigation(parent,m,buttons,body)
}

function buildBase(parent, m, logo) {
  const shell = form(parent, m.case, 0, 0, 47.8, 92.4, 10.9, [
    [-10.15, 6.55], [-10.14, 6.23], [-10.06, 4.97], [-9.85, 3.72],
    [-9.41, 2.53], [-8.79, 1.68], [-8, 1.08], [-6.92, .61],
    [-5.4, .28], [-3.2, .05], [-1.16, 0], [-.66, .13], [-.5, .42], [-.49, .72],
  ], { bow: 1.25, steps: 18, sideSteps: 156, exponent: 2.27 })
  // The two halves carry their own overmould. In the straight rear
  // photograph the grip runs from y=644 to 929 over a 537 px back.
  raiseGrip(shell)
  slab(parent, m.shadow, 0, 0, 47.5, 92, 10.84, -.66, -.28, .16, { bow: 1.24 })
  const upper=slab(parent,m.white,0,0,47.68,92.08,10.84,-.4,.94,.59,{bow:1.24})
  // The satin key tray rolls up into a single continuous perimeter lip.
  const silver=form(parent, m.silver, 0, 0, 47.08, 91.5, 10.4, [
    [.71, .05], [.92, .09], [1.17, .34], [1.35, .66], [1.44, 1.07],
    [1.43, 1.48], [1.33, 1.94], [1.192, 2.52], [1.15, 2.98], [1.149, 3.14],
  ], { bow: 1.01, steps: 18, exponent: 2.36 })
  // Leave a common cavity beneath the moving keys. Both mouldings
  // must be pierced or a hidden surface obstructs the bottom stroke.
  const pocket=group(parent,0,-22.641,1.55)
  for(const part of [silver,upper])
    cutOpening(part,pocket,outline(0,0,40.616,30.723,2.641),.811,m.gap)
  // Carriage plates stay within the common area throughout the slide.
  slab(parent,m.graphite,0,17.5,41.8,40,6.5,1.1,1.426,.14).name='5300 carriage'
  for(const sign of [-1,1]){
    // The two runners flank the round rail. Both stop well before 1/3.
    const guide=group(parent,sign*17.356,17.5)
    slab(guide,m.steel,0,0,2.263,40.1,.666,1.21,1.494,.119).name='5300 guide floor'
    for(const flank of [-1,1]){
      slab(guide,m.steel,flank*.831,0,.379,39.85,.171,1.412,1.683,.092)
        .name='5300 guide side'
    }
  }
  const buttons = addKeyboard(parent, m)
  buildBack(parent, m, logo, shell)
  addSideControls(parent,m,shell,buttons)
  return { adapter: addPorts(parent, shell, m), buttons }
}

export function createPhone(map) {
  const root = new T.Group()
  const base = group(root), slider = group(root)
  const m = materials(), logo = nokiaMark()
  const { adapter, buttons } = buildBase(base, m, logo)
  adapter.visible = false
  const navLights = buildSlider(slider,m,map,logo,buttons)
  // This shadow travels over the keys along with the front cover.
  const shadow = canvasMap(480, 180, (ctx, w, h) => {
    ctx.beginPath()
    ctx.roundRect(11, -160, 458, 280, 103)
    ctx.fillStyle = '#070916'
    for (const [blur, opacity] of [[25, .29], [11, .36], [4, .27]]) {
      ctx.filter = 'blur(' + blur + 'px)'
      ctx.globalAlpha = opacity
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'destination-in'
    ctx.filter = 'none'
    ctx.globalAlpha = 1
    const sides = ctx.createLinearGradient(0, 0, w, 0)
    for (const [at, color] of [[0, '#0000'], [.083, '#000'], [.917, '#000'], [1, '#0000']]) sides.addColorStop(at, color)
    ctx.fillStyle = sides
    ctx.fillRect(0, 0, w, h)
  })
  const shade = print(slider, shadow, 0, -43.12, 1.745, 47.3, 18)
  shade.raycast = () => {}
  shade.renderOrder = 2
  function slide(fraction) {
    const delta = travel * fraction / 2
    base.position.y = -delta
    slider.position.y = delta
    shade.scale.y = Math.min(fraction * 5.5, 1)
    shade.position.y = -46.12 + 3 * shade.scale.y
    shade.material.opacity = Math.min(fraction * 4, 1)
    shade.visible = fraction > .04
  }
  slide(1)
  function sampleLight(level){
    for(const light of navLights)light.emissiveIntensity=level*(light.name==='5300 rocker light guide'?.53:.039)
    for(const b of buttons.values())if(b.material)b.material.emissiveIntensity=level*.72
  }
  return { root, slide, adapter, buttons, navLights, paint: m.paint, sampleLight }
}
