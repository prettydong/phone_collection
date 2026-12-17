import * as T from 'three'
import { finish, group, mesh, slab, disc, torus, canvasMap } from './parts.js'
import { outline, circle, plate, cutOpening } from './openings.js'

const black = finish(0x101116, .66)
const rubber = finish(0x26272c, .51)
const bright = finish(0xf2eee5, .26, .76)
const nickel = finish(0xada494, .32, .63)
const contact = finish(0xe0ad52, .33, .67)
const deep = new T.MeshBasicMaterial({ color: 0x030407 })

// Dimensions in mm. Looking at the top edge with the display above the sockets.
const usbX = -1.10, dcX = 8.36, row = -.20
export function miniB(inset) {
  const w = 4.03 - inset, narrow = 3.5 - inset
  const h = 1.89 - inset, radius = .48 - .32 * inset
  const p = new T.Path()
  p.moveTo(usbX - w + radius, row - h)
  p.lineTo(usbX + w - radius, row - h)
  p.quadraticCurveTo(usbX + w, row - h, usbX + w, row - h + radius)
  p.lineTo(usbX + w, row - .43)
  p.bezierCurveTo(usbX + w, row - .08, usbX + narrow, row + .12, usbX + narrow, row + .48)
  p.lineTo(usbX + narrow, row + h - radius)
  p.quadraticCurveTo(usbX + narrow, row + h, usbX + narrow - radius, row + h)
  p.lineTo(usbX - narrow + radius, row + h)
  p.quadraticCurveTo(usbX - narrow, row + h, usbX - narrow, row + h - radius)
  p.lineTo(usbX - narrow, row + .48)
  p.bezierCurveTo(usbX - narrow, row + .12, usbX - w, row - .08, usbX - w, row - .43)
  p.lineTo(usbX - w, row - h + radius)
  p.quadraticCurveTo(usbX - w, row - h, usbX - w + radius, row - h)
  return p
}

export function usb(top, m, recessed5300 = false) {
  const port = group(top)
  port.name = 'Mini-USB Type B'
  if (recessed5300) {
    // The 5300 has a pale stamped bezel set back from the moulding,
    // followed by darker folded walls. Retain the 0.8 mm contact pitch.
    const inner = finish(0x56544f, .447, .63)
    const rim = finish(0xe4ddcc, .342, .49)
    const bronze = finish(0x90724a, .423, .594)
    const carrier = finish(0x141519, .471)
    plate(port, m.graphite, miniB(-.177), [miniB(.028)], -4.65, -.163, .022)
    plate(port, inner, miniB(.024), [miniB(.277)], -4.62, -.284, .034)
    plate(port, rim, miniB(-.021), [miniB(.291)], -.517, -.229, .042)
    plate(port, black, miniB(.229), [miniB(.39)], -4.60, -.619, .022)
    plate(port, deep, miniB(0), [], -4.82, -4.55, 0)
    const tongue = group(port, usbX, row + .594, -1.393)
    slab(tongue, carrier, 0, .057, 4.54, 1.04, .136, -3.236, -.096, .057)
    slab(tongue, black, 0, -.165, 4.42, .679, .089, -3.214, -.018, .038)
    for (let i = -2; i <= 2; i++) {
      const pin = group(tongue, i * .80, -.28, 0)
      pin.name = '5300 Mini-B terminal'
      slab(pin, deep, 0, 0, .383, .48, .051, -.21, -.007, .019)
      slab(pin, bronze, 0, -.242, .225, .091, .036, -2.83, .012, .025)
      slab(pin, bronze, 0, -.14, .225, .188, .043, -.073, .021, .026)
    }
    for (const side of [-1, 1]) {
      const tab = group(port, usbX + side * 2.54, row - 1.431, -2.92)
      tab.rotation.x = .093
      slab(tab, inner, 0, 0, .475, .116, .055, -1.32, .84, .04)
    }
    return
  }
  // The stamped shell has a bright rolled lip and darker recessed inner walls.
  plate(port, m.graphite, miniB(-.14), [miniB(.08)], -4.65, -.24, .025)
  plate(port, nickel, miniB(.04), [miniB(.24)], -4.62, -.22, .027)
  plate(port, bright, miniB(.035), [miniB(.28)], -.45, -.09, .047)
  plate(port, black, miniB(.21), [miniB(.37)], -4.60, -.57, .023)
  plate(port, deep, miniB(0), [], -4.82, -4.55, 0)
  const tongue = group(port, usbX, row + .49, -.85)
  slab(tongue, rubber, 0, .06, 4.69, 1.1, .16, -3.95, -.17, .074)
  slab(tongue, black, 0, -.17, 4.53, .70, .1, -3.92, -.05, .045)
  for (let i = -2; i <= 2; i++) {
    const pin = group(tongue, i * .80, -.28, 0)
    pin.name='5300 Mini-B terminal'
    slab(pin, deep, 0, 0, .46, .53, .06, -.23, -.03, .022)
    slab(pin, contact, 0, -.26, .32, .13, .046, -3.42, .016, .045)
    slab(pin, contact, 0, -.13, .31, .27, .056, -.10, .021, .04)
  }
  for (const side of [-1, 1]) {
    const tab = group(port, usbX + side * 2.54, row - 1.45, -2.66)
    tab.rotation.x = .093
    slab(tab, nickel, 0, 0, .61, .13, .061, -1.34, 1.19, .05)
  }
}

// Lined open bore. The contact springs sit inside the wall, below the mouth.
export function bore(parent, radius, length, audio) {
  const wall = new T.CylinderGeometry(radius, radius, length, 72, 1, true)
  wall.rotateX(Math.PI / 2)
  // Attenuate the light as it enters the socket.
  const material = new T.MeshBasicMaterial({
    side: T.BackSide,
    map: canvasMap(8, 256, (ctx, w, h) => {
      const fade = ctx.createLinearGradient(0, 0, 0, h)
      fade.addColorStop(0, '#16161b')
      fade.addColorStop(.16, '#08090b')
      fade.addColorStop(.57, '#030306')
      fade.addColorStop(1, '#010103')
      ctx.fillStyle = fade
      ctx.fillRect(0, 0, w, h)
    }),
  })
  const sleeve=mesh(parent, wall, material, 0, 0, -length / 2)
  sleeve.name = 'Socket bore'
  disc(parent, deep, 0, 0, -length, radius + .06, .08)
  const springs=[]
  for (const [angle, dz] of (audio ? [[2.55, .72], [5.4, 1.84], [3.8, 3.55]] : [[.2, 1.04]])) {
    const spring = group(parent, 0, 0, -dz)
    spring.rotation.z = angle
    spring.rotation.y = .026
    const finger=slab(spring, contact, radius - .036, 0, .109, .38, .05, -.98, .21, .052)
    springs.push({finger,dz})
  }
  return springs
}

function chargingJack(top) {
  const dc = group(top, dcX, row, -.27)
  dc.name = 'Nokia DC'
  plate(dc, rubber, outline(0, 0, 4.13, 3.76, .1, .45), [circle(-.43, 0, 1.12)], -3.76, 0, .041)
  const socket = group(dc, -.43, 0, 0)
  torus(socket, black, 0, 0, -.016, 1.095, .066)
  const lining = finish(0x61594c, .493, .637)
  const springs = bore(socket, 1.04, 4.2, false)
  springs[0].finger.material = lining
  disc(socket, lining, 0, 0, -3.048, .145, 2.193)
  disc(socket, finish(0x876d42, .461, .576), 0, 0, -1.952, .119, .068)
}

function topPanel(base, shell, m) {
  const top = group(base, 0, 46.01, -3.45)
  top.rotation.set(-Math.PI / 2, 0, Math.PI)
  top.name = 'Top connector panel'
  top.userData.action = 'top'
  cutOpening(shell, top, outline(0, 0, 28.42, 6.09, .08, 2.53), 2.65)
  const panel = group(top)
  const holes = [miniB(-.186), outline(dcX, row, 4.42, 3.97, .13, .56), circle(-11.03, .08, 2.167)]
  plate(panel, m.shadow, outline(0, -.01, 29.1, 5.94, .12, 2.7), holes, -2.76, -.47, .04)
  const recessedTrim=finish(0xe4e3dc,.467,.09,{envMapIntensity:.88})
  plate(panel, recessedTrim, outline(0, .06, 27.94, 5.68, .09, 2.34), holes, -1.33, -.15, .077)
  usb(panel, m, true)
  chargingJack(panel)
  const power = group(panel, -11.03, .08, -.13)
  power.name = '5300 recessed power button'
  // Low-contrast matte plastic. The vertical symbol is pressed into
  // the button, with its floor below the face rather than printed on it.
  const matte = finish(0xedece6, .596, .024)
  const deboss = finish(0xdbdad5, .525, .041)
  slab(power, deboss, 2.61, 0, .067, 5.618, .03, -.082, .013, .011, {sideSteps:18})
  disc(power, deboss, 0, 0, -.685, 2.128, 1.317)
  torus(power, m.pearl, 0, 0, -.029, 2.002, .074)
  plate(power, matte, circle(0, 0, 1.897), [outline(0, 0, .491, 2.441, .244)], -.099, .046, .037)
    .name = '5300 switch face'
  slab(power, deboss, 0, 0, .514, 2.47, .254, -.082, -.006, .025).name = '5300 switch mark'

  // Match the gentle bow across the end of the phone, including the
  // stamped metal rim and button, before placing the release latch.
  panel.updateMatrixWorld(true)
  panel.traverse(part => {
    if (!part.isMesh) return
    const local = panel.matrixWorld.clone().invert().multiply(part.matrixWorld)
    const point = new T.Vector3()
    const pos = part.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const { x, y } = point.fromBufferAttribute(pos, i).applyMatrix4(local)
      pos.setZ(i, pos.getZ(i) + .163 - .00227 * x * x - .019 * y * y + .051 * y)
    }
  })

  // The small white latch follows the slope of the battery cover.
  const latch = group(top, 0, -4.77, -1.02)
  latch.rotation.x = .634
  slab(latch, m.shadow, 0, 0, 13.57, 1.94, .95, -.67, .043, .18)
  slab(latch, m.white, 0, 0, 13.15, 1.74, .82, -.47, .147, .21)
  slab(latch, m.pearl, 0, .45, 7.26, .48, .22, .14, .18, .019)

  const eyelet = group(base, 21.02, 42.35, -2.99)
  eyelet.rotation.set(-Math.PI / 2, 0, -Math.PI / 4, 'ZXY')
  eyelet.name = '5300 lanyard recess'
  cutOpening(shell, eyelet, outline(0, 0, 4.268, 5.086, .977, .293), 3.214)
  const lining = finish(0xb2ada3, .667, .019, { side: T.DoubleSide })
  lining.onBeforeCompile = shader => {
    shader.vertexShader = 'varying float recessDepth;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nrecessDepth=-position.z;')
    shader.fragmentShader = 'varying float recessDepth;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        outgoingLight*=1.-.942*smoothstep(.65,3.14,recessDepth);
        #include <opaque_fragment>`)
  }
  eyelet.children[0].material = lining
  slab(eyelet, m.gap, 0, 0, 4.371, 5.191, [.976,.301], -3.314, -3.064, .073)
    .name = '5300 lanyard floor'
  // The bridge has two anchored feet. The opening continues under
  // the white return, connecting the two sides of the U-shaped slot.
  const bridge = group(eyelet, .176, -.234, 0)
  bridge.name = '5300 lanyard bridge'
  slab(bridge, m.white, 0, 0, 2.047, 4.361, [.766,.311], -1.736, -.418, .337)
  for (const side of [-1, 1]) {
    slab(bridge, m.white, 0, side * 1.694, 1.914, .897, .317, -3.181, -1.254, .171)
  }
}

// Two small recesses in the end of the moving slider.
export function addSliderScrews(parent, m) {
  const top = group(parent, 0, 0, 0)
  top.rotation.x = -Math.PI / 2
  for (const x of [-17.41, 17.41]) {
    const head = group(top, x, -2.69, 44.52)
    head.rotation.y = Math.sign(x) * .46
    disc(head, m.shadow, 0, 0, .12, .585, .32)
    torus(head, m.steel, 0, 0, .27, .454, .087)
    disc(head, m.graphite, 0, 0, .27, .383, .081)
    disc(head, m.matte, 0, 0, .30, .307, .07)
    slab(head, m.gap, 0, 0, .38, .094, .042, .33, .354, .011)
  }
}

function adapterBody(jack, m) {
  // AD-50 elbow, with the 3.5 mm socket facing the top of the handset.
  const adapter = group(jack)
  adapter.name = 'AD-50'
  adapter.userData.action = 'adapter'
  const plug = group(adapter, 0, 0, -.89)
  plug.name='Headset plug'
  disc(plug, bright, 0, 0, -4.83, 1.2, 10.46).name='AD-50 shaft'
  for (const z of [-7.32, -4.42]) disc(plug, rubber, 0, 0, z, 1.218, .47).name='AD-50 insulator'
  disc(plug, bright, 0, 0, .304, 1.63, .322).name='Plug shoulder'
  // One rounded moulding, from the shoulder washer to the elbow.
  const neck = new T.LatheGeometry([
    [1.565,.453],[1.682,.466],[1.793,.494],[1.868,.567],[1.891,.673],
    [1.904,1.104],[1.944,1.18],[2.331,1.235],[2.471,1.292],
    [2.564,1.414],[2.612,1.581],[2.638,2.792],[2.736,3.456],[2.74,4.98],
  ].map(p=>new T.Vector2(...p)),96).rotateX(Math.PI/2)
  mesh(plug,neck,m.white,0,0,0).name='AD-50 moulded neck'
  const grip = group(adapter, 0, 0, 6.46)
  grip.rotation.z = Math.PI / 2
  const sections = [
    [0, -3.83], [3.2, -3.83], [3.92, -3.7], [4.22, -3.42], [4.39, -2.8],
    [4.47, 0], [4.45, 4], [4.37, 12], [4.26, 19.6], [4.19, 21.46],
    [4.1, 21.9], [3.91, 22.2], [3.68, 22.31], [2.88, 22.31], [2.81, 22.19],
    [2.81, 21.95],
  ]
  // The grip is moulded into the barrel. A second tapered sleeve would
  // intersect this varying-radius profile, forming false transverse bars.
  const body=new T.LatheGeometry(sections.map(p => new T.Vector2(...p)),128)
  const {position,uv}=body.attributes
  for(let i=0;i<position.count;i++)
    uv.setY(i,(position.getY(i)+3.83)/26.14)
  const texture=(relief)=>canvasMap(1024,1024,(c,w,h)=>{
    c.scale(w/(2*Math.PI*4.4),h/26.14)
    c.fillStyle=relief?'#808080':'#f3f2ed'
    c.fillRect(0,0,28,26.14)
    for(const u of [.25,.75]){
      c.save()
      c.translate(u*2*Math.PI*4.4,22.31-10.28)
      c.beginPath()
      c.ellipse(0,0,2.48,7.48,0,0,2*Math.PI)
      c.fillStyle=relief?'#666':'#e0e0da'
      c.fill()
      c.strokeStyle=relief?'#474747':'#d3d4ce'
      c.lineWidth=.076
      c.stroke()
      c.clip()
      // Staggered, gently rounded pips on the two thumb pads.
      for(let row=-17;row<=17;row++){
        for(let j=-5;j<=5;j++){
          const x=(j+(row&1)*.5)*.514,y=row*.441
          if((x/2.39)**2+(y/7.36)**2>.967)continue
          const ink=c.createRadialGradient(x,y,0,x,y,.193)
          ink.addColorStop(0,relief?'#eeeeee':'#f4f3ee')
          ink.addColorStop(.63,relief?'#c4c4c4':'#edeee9')
          ink.addColorStop(1,relief?'#666':'#dadcd8')
          c.fillStyle=ink
          c.fillRect(x-.195,y-.195,.39,.39)
        }
      }
      c.restore()
    }
  })
  const height=texture(true)
  height.colorSpace=T.NoColorSpace
  const polymer=new T.MeshPhysicalMaterial({
    color:0xffffff,roughness:.313,metalness:.031,map:texture(false),bumpMap:height,bumpScale:.072,
    clearcoat:.419,clearcoatRoughness:.187,clearcoatRoughnessMap:height,
  })
  polymer.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      outgoingLight/=1.+.651*max(0.,peak-.491);
      #include <opaque_fragment>`)
  }
  mesh(grip,body,polymer,0,0,0).name='AD-50 moulded barrel'
  const parting=finish(0xcac9c2,.519,.03)
  for(const side of [1,-1]){
    const seam = new T.LatheGeometry(
      sections.slice(2, 11).map(([r, y]) => new T.Vector2(r + .007, y)), 3,
      (side === 1 ? 0 : Math.PI) - .0115, .023)
    mesh(grip, seam, parting, 0, 0, 0)
  }
  const mouth = group(grip, 0, 22.91, 0)
  mouth.rotation.x = -Math.PI / 2
  const socketLip=new T.LatheGeometry([
    [2.05,-1.23],[2.05,-.29],[1.877,-.144],[1.877,-.076],[1.919,-.019],[2.025,.004],
    [2.73,.008],[2.831,-.011],[2.906,-.076],[2.951,-.176],
    [2.936,-.593],[2.87,-.708],[2.87,-1.23],[2.05,-1.23],
  ].reverse().map(v=>new T.Vector2(...v)),144)
  socketLip.rotateX(Math.PI/2)
  const ferrule=finish(0xd3cabb,.162,.872,{envMapIntensity:1.74})
  ferrule.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float roll=ray.x+.24*ray.y;
      float flag=1.-smoothstep(.017,.206,abs(roll+.22));
      float strip=1.-smoothstep(.027,.142,abs(roll-.41));
      float floorCard=1.-smoothstep(.037,.273,abs(ray.y-.17));
      outgoingLight=(outgoingLight+vec3(.983,.955,.901)*(.127+.66*strip+.23*floorCard))*(1.-.71*flag);
      #include <opaque_fragment>`)
  }
  mesh(mouth,socketLip,ferrule,0,0,0).name='AD-50 rolled ferrule'
  plate(mouth, black, circle(0, 0, 2.16), [circle(0, 0, 1.79)], -1.47, -.08, .034)
  const brass=finish(0x836035,.417,.638)
  for(const {finger} of bore(mouth, 1.75, 14.75, true))finger.material=brass
  return adapter
}

// The phone's three leaves land on separate sleeve, ring and tip bands.
// Only the 5300 seat has a moving plug. The generic open sockets and the
// adapter's 3.5 mm female end keep their original spring geometry.
function fitHeadsetContacts(adapter,springs) {
  const shaft=adapter.getObjectByName('AD-50 shaft')
  const bands=adapter.getObjectsByProperty('name','AD-50 insulator')
  const {radialSegments}=shaft.geometry.parameters
  const pitch=2*Math.PI/radialSegments
  const tip=shaft.position.z-shaft.geometry.parameters.height/2
  const apothem=part=>part.geometry.parameters.radiusTop*Math.cos(pitch/2)
  const travel=springs.map(({finger},i)=>{
    finger.name=['5300 sleeve spring','5300 ring spring','5300 tip spring'][i]
    const mount=finger.parent
    // Align the pressing edge with an actual flat of the polygonal shaft.
    // Tilt around the local tangent before rotating to the bore azimuth.
    const angle=(Math.floor(mount.rotation.z/pitch)+.5)*pitch
    const tilt=mount.rotation.y,c=Math.cos(tilt),s=Math.sin(tilt)
    mount.rotation.set(0,tilt,angle,'ZYX')
    mount.position.z=-[.72,5.47,8.44][i]
    const p=finger.geometry.attributes.position
    let edge=Infinity,lo=Infinity,hi=-Infinity
    for(let j=0;j<p.count;j++){
      edge=Math.min(edge,p.getX(j)*c+p.getZ(j)*s)
      const z=mount.position.z-p.getX(j)*s+p.getZ(j)*c
      lo=Math.min(lo,z)
      hi=Math.max(hi,z)
    }
    const rest=finger.position.x, seat=(apothem(shaft)-edge)/c
    const steps=bands.map(band=>{
      const half=band.geometry.parameters.height/2
      return {lo:lo-band.position.z-half,hi:hi-band.position.z+half,
        clear:(apothem(band)+.014-edge)/c}
    })
    const smooth=T.MathUtils.smoothstep
    return distance=>{
      // Clear the leading end before it reaches the leaf. Each raised
      // insulating band then lifts the leaf only for its own passage.
      let x=T.MathUtils.lerp(seat,rest,smooth(distance,hi-tip+.016,hi-tip+.476))
      for(const band of steps){
        const lift=smooth(distance,band.lo-.258,band.lo-.015)*
          (1-smooth(distance,band.hi+.015,band.hi+.258))
        x=T.MathUtils.lerp(x,band.clear,lift)
      }
      finger.position.x=x
    }
  })
  adapter.userData.seat=distance=>{
    adapter.position.z=distance
    for(const move of travel)move(distance)
  }
}

function headsetJack(base, shell, m) {
  const jack = group(base, -23.80, 36.30, -3.22)
  // Seen from the music-key side, the top of the handset points left.
  jack.rotation.set(0, -Math.PI / 2, -Math.PI / 2)
  jack.name = '2.5 mm headset'
  jack.userData.action = 'jack'
  cutOpening(shell, jack, outline(0, .06, 6.12, 5.28, .11, 1.12), 2.55)
  const socket = group(jack, 0, 0, -.89)
  plate(socket, m.shadow, outline(0, 0, 7.28, 5.98, .2, 1.26), [circle(0, 0, 1.58)], -2.2, -.53, .06)
  plate(socket, rubber, outline(0, .03, 5.86, 4.88, .12, .89), [circle(0, 0, 1.36)], -1.28, 0, .078)
  const burnished=finish(0x514c45,.31,.676)
  torus(socket, burnished, 0, 0, -.02, 1.393, .119).name='Headset retaining lip'
  const springs=bore(socket, 1.255, 11.5, true)
  // The two metal cheeks in the rectangular black surround are separate arcs.
  const cheeks=finish(0xc2ac89,.367,.523,{envMapIntensity:1.29})
  for (const side of [0, Math.PI]) {
    const arc = new T.Shape()
    const half=.531, mid=2.022, r=.222
    const endX=mid*Math.cos(half),endY=mid*Math.sin(half)
    arc.absarc(0, 0, mid+r, -half, half)
    arc.absarc(endX,endY,r,half,half+Math.PI)
    arc.absarc(0, 0, mid-r, half, -half, true)
    arc.absarc(endX,-endY,r,Math.PI-half,2*Math.PI-half)
    arc.closePath()
    plate(socket, cheeks, arc, [], -.059, .088, .042).rotation.z = side
  }
  const adapter=adapterBody(jack,m)
  fitHeadsetContacts(adapter,springs)
  return adapter
}

export function addPorts(base, shell, m) {
  topPanel(base, shell, m)
  return headsetJack(base, shell, m)
}
