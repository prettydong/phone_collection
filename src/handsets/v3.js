import * as T from 'three'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { group, mesh, finish, form, slab, disc, torus, canvasMap, print } from '../parts.js'
import { outline, cutOpening, plate, circle } from '../openings.js'
import { usb, miniB } from '../ports.js'
import { lens, panel } from '../handset.js'
import { keyboard } from './v3-keys.js'
import { polished } from './moto-kit.js'
import { cameraLens } from './compact-optics.js'
import { box, dialClock, icon, ramp, spot, text } from '../screens.js'

// All dimensions in mm, with the hinge axis at the local origin.
// The two surfaces of the cover use separate coordinate systems so both
// displays and the outer badge read upright in their respective positions.
const PI = Math.PI
const rake = .238
const displayY = 35.21, displayZ = -1.665
const finishes = [
  { name: '刀锋银', color: '#d1d5da', shell: '#dcdbd8', edge: '#bfc1c2', cap: '#d8d7d3' },
  { name: '曜石黑', color: '#303139', shell: '#333539', edge: '#1d2025', cap: '#323234' },
  { name: '玫瑰粉', color: '#e33384', shell: '#ee448a', edge: '#b82062', cap: '#d42f71' },
]

// Silver and anodised pink respond differently under the softboxes.
// Compress the brightest channel and scale RGB together so the rose
// finish keeps its hue when the back of the flip faces the light.
function satinHighlights(material,dyedOnly=false) {
  const applyFinish=material.onBeforeCompile
  const key=material.customProgramCacheKey()+(dyedOnly?'-razr-edge':'-razr-satin')
  material.onBeforeCompile=shader=>{
    applyFinish(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float minimum=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
      float chroma=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))-minimum;
      float pale=${dyedOnly?'0.':'smoothstep(.43,.626,minimum)'};
      float dyed=smoothstep(.144,.37,chroma);
      float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      float excess=max(0.,peak-mix(.562,.646,dyed));
      float shoulder=excess/(1.+mix(2.32,3.47,dyed)*excess);
      outgoingLight*=1.-max(pale,dyed)*(excess-shoulder)/max(peak,.001);
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey=()=>key
  return material
}

function materials() {
  const m = {
    shell: polished(finish(0xffffff, .357, .574), .232, .198, .484, .175),
    edge: polished(finish(0xffffff, .263, .72), .35, .193),
    cap: polished(finish(0xffffff, .345, .433), .225, .197, .486, .05),
    nav: polished(finish(0xc0bfba, .453, .47), .132, .179),
    satin: polished(finish(0xd8d9d7, .37, .52), .265, .228),
    steel: polished(finish(0x818893, .38, .72), .26, .145),
    chrome: polished(finish(0xe0e4e8, .19, .82), .48, .205),
    mirror: polished(finish(0xe8e3d8, .18, .91), .387, .154),
    graphite: finish(0x55585e, .34, .52),
    shadow: finish(0x272930, .47),
    deep: new T.MeshBasicMaterial({ color: 0x080b13 }),
    ink: finish(0x101319, .265, .47),
  }
  // Isotropic bead blasting in the alloy, separate from the radial
  // brushing on the key foil. A spatial hash prevents line artefacts.
  const applySatin = m.shell.onBeforeCompile
  m.shell.onBeforeCompile = shader => {
    applySatin(shader)
    shader.fragmentShader = shader.fragmentShader.replace(
      'float sparkle=fract(52.982*fract(n*.0398))-.5;', `
      vec3 p=fract(floor(motoPoint*8.1)*vec3(.1137,.1837,.1217));
      p+=dot(p,p.xzy+23.09);
      float sparkle=(fract((p.x+p.z)*p.y)-.5)*(1.-smoothstep(1.2,4.5,length(fwidth(motoPoint))*8.1));`)
  }
  m.shell.customProgramCacheKey=()=> 'v3-satin'
  for(const mat of [m.shell,m.cap,m.nav])satinHighlights(mat)
  satinHighlights(m.edge,true)
  // The broad satin side of the base diffuses the narrow light strips
  // more than the plated keys. Leave the flat faces unchanged.
  m.flank=m.shell.clone()
  m.flank.color=m.shell.color
  m.flank.onBeforeCompile=shader=>{
    m.shell.onBeforeCompile(shader)
    shader.fragmentShader=shader.fragmentShader.replace('float brush=motoFinish.z;',`
      float flank=smoothstep(23.8,25.76,abs(motoPoint.x));
      lamp=mix(lamp,.26+.221*abs(upper),.72*flank);
      float brush=motoFinish.z*(1.-.59*flank);`)
  }
  m.rocker=satinHighlights(polished(finish(0xc0beb9,.262,.72),.305,.183,.493,.017))
  m.paint = f => {
    for (const id of ['shell', 'edge', 'cap']) m[id].color.set(f[id])
  }
  m.paint(finishes[0])
  return m
}

function badge(parent, m, x, y, z, r, bright = false) {
  const p = group(parent, x, y, z)
  if(bright)disc(p,m.satin,0,0,0,r,.067)
  else{
    // Thirty fine horizontal flutes across the badge. The crests
    // reflect the light separately as the hinge orbits the viewer.
    mesh(p,new T.CylinderGeometry(r,r,.068,120).rotateX(PI/2),m.steel,0,0,-.019)
    const guide=new T.BufferGeometry()
    const rows=360,position=[],index=[],color=[]
    for(let i=0;i<=rows;i++){
      const y=(r-.043)*(2*i/rows-1)
      const half=Math.sqrt(Math.max(0,(r-.043)**2-y*y))
      const pattern=Math.cos(2*PI*30*i/rows)
      const depth=.028+.013*pattern
      position.push(-half,y,depth,half,y,depth)
      const level=.794+.206*pattern
      for(let k=0;k<6;k++)color.push(level)
      const a=i*2
      if(i<rows)index.push(a,a+1,a+2,a+1,a+3,a+2)
    }
    guide.setAttribute('position',new T.Float32BufferAttribute(position,3))
    guide.setAttribute('color',new T.Float32BufferAttribute(color,3))
    guide.setIndex(index)
    guide.computeVertexNormals()
    mesh(p,guide,finish(0xc9c9c5,.432,.195,{vertexColors:true}),0,0,0).name='V3 fluted badge'
    const wing=new T.Path()
    wing.moveTo(-.659*r,-.468*r)
    wing.lineTo(-.31*r,.689*r)
    wing.quadraticCurveTo(-.297*r,.736*r,-.281*r,.69*r)
    wing.lineTo(0,-.191*r)
    wing.lineTo(.281*r,.69*r)
    wing.quadraticCurveTo(.297*r,.736*r,.31*r,.689*r)
    wing.lineTo(.659*r,-.468*r)
    wing.lineTo(.607*r,-.468*r)
    wing.bezierCurveTo(.479*r,-.017*r,.183*r,.10*r,0,-.282*r)
    wing.bezierCurveTo(-.183*r,.10*r,-.479*r,-.017*r,-.607*r,-.468*r)
    wing.closePath()
    plate(p,finish(0xe1e3dc,.346,.214),wing,[],.004,.066,.022).name='V3 raised wings'
  }
  torus(p, m.chrome, 0, 0, .017, r - .048, .05)
  if(!bright)return
  const bat = new T.Shape()
  bat.moveTo(-.84 * r, -.53 * r)
  bat.lineTo(-.424 * r, .783 * r)
  bat.lineTo(0, -.241 * r)
  bat.lineTo(.424 * r, .783 * r)
  bat.lineTo(.84 * r, -.53 * r)
  bat.bezierCurveTo(.58 * r, .17 * r, .36 * r, .21 * r, 0, -.46 * r)
  bat.bezierCurveTo(-.36 * r, .21 * r, -.58 * r, .17 * r, -.84 * r, -.53 * r)
  mesh(p, new T.ShapeGeometry(bat), m.steel, 0, 0, .042)
}

function label(value, angle, foil = false) {
  return canvasMap(960, 114, (c, w, h) => {
    c.setTransform(1, 0, angle, .94, w / 2, 88)
    c.font = '900 91px Arial, sans-serif'
    c.textAlign = 'center'
    const g = c.createLinearGradient(-w * .5, -56, w * .5, -20)
    for (const [k, color] of [[0, '#d4e8f2'], [.3, '#fbf7e1'], [.5, '#dfe7ff'], [.82, '#d3f4f7'], [1, '#f3deff']]) {
      g.addColorStop(k, color)
    }
    c.scale((w - 43) / c.measureText(value).width, 1)
    c.fillStyle = foil ? g : '#ededef'
    c.lineJoin = 'round'
    c.lineWidth = foil ? 8 : 1
    c.strokeStyle = c.fillStyle
    c.strokeText(value, 0, 0)
    c.fillText(value, 0, 0)
  })
}

function hinge(base, lid, m) {
  const rim=finish(0xc6c3c1,.144,.903)
  rim.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float d=ray.y-.278*ray.x;
      float card=1.-smoothstep(.026,.159+fwidth(d),abs(d-.245));
      float band=1.-smoothstep(.014,.101+fwidth(d),abs(d+.515));
      card=max(card,.84*band);
      float wall=smoothstep(-.215,.64,ray.x+.204*ray.y);
      outgoingLight=.214*outgoingLight/(1.+.426*outgoingLight)+vec3(.969,.954,.936)*(.021+.254*wall+.706*card);
      #include <opaque_fragment>`)
  }
  const pivot = group(lid)
  pivot.name = 'RAZR hinge spindle'
  pivot.rotation.y = PI / 2
  // The narrow axle enters the end bushings and stops short of their
  // solid shoulders. The outer sleeve ends before either bushing.
  disc(pivot, m.edge, 0, 0, 0, 4.58, 39.79).name='V3 axle'
  const barrel=satinHighlights(polished(finish(0xffffff,.267,.72),.327,.192,.685,.034))
  barrel.color=m.shell.color
  disc(pivot,barrel,0,0,0,4.716,39.61).name='V3 rotating barrel'
  for (const s of [-1, 1]) {
    const end = group(base, 20.02 * s)
    end.rotation.y = s * PI / 2
    const liner=[[4.646,-.194],[4.74,-.194],[4.74,.19],[4.646,.19],[4.646,-.194]]
    const bore=new T.LatheGeometry(liner.map(([r,z])=>new T.Vector2(r,z)),96)
    mesh(end,bore.rotateX(PI/2),m.shadow,0,0,0).name='V3 end bushing '+s
    // The outboard shoulder of the barrel rolls into its end cap.
    const section=[[0,.19],[4.844,.19],[4.884,.28],[4.884,3.17],
      [4.826,4.11],[4.651,4.79],[4.381,5.253],[4.056,5.57],[0,5.57]]
    const bearing=new T.LatheGeometry(section.map(([r,z])=>new T.Vector2(r,z)),96)
    mesh(end,bearing.rotateX(PI/2),m.shell,0,0,0).name='V3 end shoulder '+s
    disc(end, m.chrome, 0, 0, 5.62, 4.199, .63)
    torus(end, m.edge, 0, 0, 5.73, 4.083, .216)
    disc(end, m.steel, 0, 0, 5.964, 4.2, .22)
    torus(end, rim, 0, 0, 6.068, 3.775, .328)
    if (s === 1) {
      // Two D-shaped openings lie on either side of the transverse
      // bridge. Their dark metal backing is below the rolled end face.
      const slots=[]
      for(const k of [-1,1]){
        const aperture=new T.Path()
        aperture.moveTo(.473*k,-2.242)
        aperture.quadraticCurveTo(.473*k,-2.68,.941*k,-2.54)
        aperture.bezierCurveTo(3.393*k,-1.677,3.393*k,1.677,.941*k,2.54)
        aperture.quadraticCurveTo(.473*k,2.68,.473*k,2.242)
        aperture.closePath()
        slots.push(aperture)
      }
      const bush=polished(finish(0xc4aa72,.216,.675),.451,.103,.681,.422)
      form(end,bush,0,0,6.71,6.71,3.354,[
        [6.074,.09],[6.084,0],[6.097,.279],[6.133,1.15],[6.143,2.31]
      ],{exponent:2}).name='V3 hinge backing'
      plate(end,rim,circle(0,0,3.514),slots,6.144,6.276,.055).name='V3 hinge bridge'
    } else {
      disc(end, m.satin, 0, 0, 6.074, 3.516, .32)
      torus(end, m.chrome, 0, 0, 6.24, 2.68, .106)
      disc(end, rim, 0, 0, 6.263, 2.51, .16)
    }
    slab(base, m.edge, s * 22.985, -.85, 6.07, 7.16, 1.73, -5.9, -.56, .52).name='V3 hinge foot '+s
  }
  // Both fixed ledges end outside the barrel radius. Their mating
  // faces meet at -0.565 and the upper ledge clears the closed flip.
  slab(lid, m.satin, 0, 4.966, 15.31, 2.96, .82, -1.25, .257, .41).name='V3 moving bridge'
  slab(base, m.edge, 0, -5.67, 17.02, 1.77, .848, -1.54, -.565, .312).name='V3 fixed bridge'
  slab(base, m.satin, 0, -5.495, 14.96, 1.42, .677, -.565, -.313, .109).name='V3 bridge cap'
  disc(base, m.shadow, 15.43, -6.23, -.21, .52, .386)
}

function internalScreen(lid, casing, m, map) {
  const face = group(lid)
  face.name = 'Inner LCD and mirrored surround'
  face.userData.action = 'slide'
  // At the lower corners the rubber stops lie just outside the glass.
  // The shell opening and the mirrored mask follow the same arcs.
  const cy=37.842,w=43.832,h=60.856,r=4.45
  // The top edge follows the receivers and dips under the round badge.
  // Use one set of samples for the mask, the cut and the clear moulding.
  const span=w/2-r,steps=72
  const arch=x=>1.684*(1-(x/span)**2)
  const notch=x=>1.765*(1-T.MathUtils.smoothstep(Math.abs(x),.976,4.181))
  const samples=Array.from({length:steps-1},(_,i)=>span*(1-2*(i+1)/steps))
  function outlineAt(d,convex=false){
    const path=outline(0,cy,w+2*d,h+2*d,r+d)
    const y=cy+h/2+d
    const points=[]
    for(const p of path.getPoints(16)){
      points.push(new T.Vector2(p.x,p.y+(p.y>cy?arch(p.x):0)))
      if(Math.abs(p.x-span)<1e-6&&Math.abs(p.y-y)<1e-6)
        for(const x of samples)points.push(new T.Vector2(x,y+arch(x)-(convex?0:notch(x))))
    }
    return new T.Path(points)
  }
  // cutOpening accepts convex loops. The small tab under the emblem
  // closes the remainder of the cut, flush with the front casting.
  cutOpening(casing,face,outlineAt(.078,true),2.5)
  const tongue=samples.filter(x=>Math.abs(x)<4.18)
  const arc=x=>cy+h/2+.078+arch(x)
  const tab=new T.Path([
    ...tongue.map(x=>new T.Vector2(x,arc(x))),
    ...tongue.reverse().map(x=>new T.Vector2(x,arc(x)-notch(x))),
  ])
  plate(face,m.shell,tab,[],-2.32,-.398,0)
  plate(face,m.ink,outlineAt(-.045),[],-2.43,-1.735,.178)
  const seat=finish(0x14141a,.528,.037)
  plate(face,seat,outlineAt(.141),
    [outline(0, displayY, 36.06, 44.97, .286)], -1.911, -.95, .117)
  const display=panel(face,map,0,displayY,displayZ,35.75,44.688)
  // Light from the driven LCD reaches this narrow inner return only.
  // Its dark surface recedes behind the mask with the backlight off.
  seat.onBeforeCompile=shader=>{
    shader.uniforms.idlePanel=display.material.uniforms.unpowered
    shader.fragmentShader='uniform vec4 idlePanel;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>', 'outgoingLight*=1.-.792*idlePanel.a;\n#include <opaque_fragment>')
  }
  // The smoked inner surround reflects less than the bright hinge cap.
  // Compress the brightest reflections so the raised foil stays legible.
  const bezel=polished(finish(0xb5b2ac,.238,.851),.19,.139,.775,.048)
  const applyMirror=bezel.onBeforeCompile
  bezel.onBeforeCompile=shader=>{
    applyMirror(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight/=1.+2.62*outgoingLight;
      #include <opaque_fragment>`)
  }
  bezel.customProgramCacheKey=()=> 'v3-smoked-bezel'
  plate(face, bezel, outlineAt(-.03),
    [outline(0, displayY, 41.34, 52.38, 2.08)], -1.09, -.716, .085)
  plate(face, m.ink, outline(0, displayY, 41.72, 52.77, 2.16),
    [outline(0, displayY, 36.61, 45.56, .31)], -1.201, -.724, .05)
  print(face, label('MOTOROLA', -.316, true), 0, 64.704, -.69, 23.08, 3.54)
  // form() supports a sampled concave lower edge. Turn the geometry
  // upright after triangulation so the optics retain their local axes.
  const cover=lens(face,0,cy,-.211,w,h,r,.454,{
    reflection:1.39,
    bottomEdge:(_,y)=>samples.map(x=>[-x,y]),
    curve:(x,y)=>y<0?notch(x)-arch(x):0
  })
  cover.geometry.rotateZ(PI)
  cover.material.fragmentShader=cover.material.fragmentShader.replace('float direct = studio(ray);',`
    float d = ray.y+.209-.391*ray.x;
    float coverStrip = smoothstep(-.003,.002,d)*(1.-smoothstep(.018,.094,d));
    float direct = studio(ray)+coverStrip*4.1*smoothstep(.81,.984,ray.z);`)
    .replace('float light = (direct + .53*ghost) * mix(.81,.44,clear)',`
      float diagonal=ray.x-.633*ray.y-.027;
      float band=1.-smoothstep(.002,.059+fwidth(diagonal),abs(diagonal));
      float light = (direct + .53*ghost + 1.43*band*smoothstep(.7,.97,ray.z))*.461`)
}

function earpiece(lid, face, m) {
  const c = group(lid, 0, 72.27)
  for (const s of [-1, 1]) {
    for (const [x, y, w, a] of [[8.47, -.368, 7.82, -.072], [15.93, -1.463, 5.026, -.213]]) {
      const slot = group(c, x * s, y, -.383)
      slot.rotation.z = s * a
      // The rolled metal lip meets the shell. Its opening continues
      // through the aluminium to the recessed bars and shadowed cloth.
      cutOpening(face,slot,outline(0,0,w+.294,1.756,.483),.666)
      for (const wall of slot.children) wall.material=m.shadow
      plate(slot,m.chrome,outline(0,0,w+.412,1.817,.539),
        [outline(0,0,w+.082,1.592,.431)],-.49,.044,.041)
      slab(slot,m.deep,0,0,w+.273,1.734,.478,-.714,-.464,.061).name='V3 receiver backing'
      for (let j = 0; j < w - .35; j += .42) {
        slab(slot, m.shadow, -w / 2 + j + .28, 0, .087, 1.323, .034, -.495, -.302, .014, { steps: 1 })
      }
    }
    for (const [x, y] of [[21.33, 69.57], [21.44, 7.36]]) {
      disc(lid, m.steel, s * x, y, -.342, 1.41, .287)
      torus(lid, m.chrome, s * x, y, -.212, 1.295, .075)
      disc(lid, m.cap, s * x, y, -.111, 1.191, .531)
    }
  }
  disc(c, m.edge, 0, 0, -.182, 3.73, .587)
  torus(c, m.chrome, 0, 0, .032, 3.32, .24)
  badge(c, m, 0, 0, .141, 3.14, true)
}

// Draw both bars on the physical LCD grids, with a shorter set of
// indicators when only 96 columns are available on the closed flip.
function indicators(c, width) {
  c.save()
  const small = width === 96, h = small ? 13 : 19
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#7198b9')
  g.addColorStop(.47, '#32456d')
  g.addColorStop(1, '#172542')
  c.fillStyle = g
  c.fillRect(0, 0, width, h)
  c.translate(0, small ? 0 : 3)
  c.fillStyle = c.strokeStyle = '#f5fbff'
  c.lineWidth = 1.3
  c.stroke(new Path2D('M5 11V2M2 2H8L5 6Z'))
  for (let i = 0; i < 5; i++) c.fillRect(8 + i * 3, 9 - i * 2, 2, 2 + i * 2)
  c.textAlign = 'left'
  c.font = 'bold 10px Arial, sans-serif'
  c.fillText('GPRS', 26, 10)
  const x = width - 19
  c.lineWidth = 1
  c.strokeRect(x + .5, 2.5, 15, 8)
  c.fillRect(x + 16, 5, 2, 3)
  c.fillStyle = '#83ec9c'
  for (let i = 0; i < 3; i++) c.fillRect(x + 2 + 4 * i, 4, 3, 5)
  c.translate(x - 19, 0)
  c.fillStyle = '#eef6ff'
  c.fill(new Path2D('M3 1H11V8H9V4H4V9H3Z M1 8H5V11H1ZM7 7H11V10H7Z'))
  c.restore()
}

function standby(c) {
  c.save()
  c.scale(240 / 176, 320 / 220)
  const blue='#213874'
  box(c,ramp(c,0,0,150,205,'#fbfaff','#9cc9ec','#e7effd','#6878ad'),0,0,176,220)
  c.lineWidth=1.35
  for(let i=0;i<35;i++){
    c.strokeStyle=i%3?'#abd7fca4':'#fff9'
    c.beginPath()
    c.moveTo(186,44+i*1.3)
    c.bezierCurveTo(26,56+i*.22,107,174-i*.34,-6,159+i*1.45)
    c.stroke()
  }
  indicators(c, 176)
  // Follow the home-key diagram in Motorola's GSM V3 guide: the
  // shortcuts form a cross below the service provider and date.
  text(c,'中国移动',5,35,14,blue,'left',700)
  text(c,'10/08/04',5,51,13,blue,'left',600)
  icon(c,0,88,89,26)
  icon(c,5,128,125,27)
  icon(c,1,88,162,27)
  box(c,'#21478166',36,115,25,24,5)
  box(c,ramp(c,35,114,58,136,'#e7f2fb','#5f9adb','#123360'),35,113,25,24,5)
  c.fillStyle='#fff'
  c.fill(new Path2D('M40 119L44 117L47 122L45 124Q48 128 51 128L53 126L57 130L55 133Q49 135 43 128Q38 122 40 119Z'))
  c.fill(new Path2D('M50 117H56V123L54 121L51 124L49 122L52 119Z'))
  spot(c,blue,88,125,15)
  spot(c,'#c8deed',88,125,13.8)
  spot(c,blue,88,125,4)
  for(let i=0;i<4;i++){
    c.save();c.translate(88,125);c.rotate(i*Math.PI/2)
    c.fillStyle=blue;c.fill(new Path2D('M0 -12L-2.8 -8H2.8Z'))
    c.restore()
  }
  dialClock(c,151,174,18.8,blue)
  box(c,ramp(c,0,196,0,220,'#efffff','#acc8f9','#6994d7'),0,196,176,24)
  text(c,'电话簿',5,213,13,blue,'left',600)
  text(c,'信息',171,213,13,blue,'right',600)
  c.fillStyle = '#2c426b'
  c.beginPath()
  c.roundRect(76, 198, 24, 21, 7)
  c.fill()
  c.fillStyle = '#f5fbff'
  for (let i = 0; i < 3; i++) c.fillRect(83, 204 + i * 4, 10, 2)
  c.restore()
}

function secondaryMap() {
  const map = canvasMap(80, 96, () => {})
  map.colorSpace = T.NoColorSpace
  const c = map.image.getContext('2d')
  let opened
  function setOpen(open) {
    if (opened === open) return
    opened = open
    map.needsUpdate = true
    c.save()
    c.setTransform(0, 1, -1, 0, 80, 0)
    if (open) {
      // Viewed from behind the open cover this screen is upside down.
      c.translate(48, 40)
      c.rotate(PI)
      const glow = c.createRadialGradient(-10, -18, 2, 0, 0, 62)
      glow.addColorStop(0, '#73defe')
      glow.addColorStop(.73, '#1047a0')
      glow.addColorStop(1, '#10214c')
      c.fillStyle = glow
      c.fillRect(-48, -40, 96, 80)
      c.fillStyle = '#ebf4ff'
      c.beginPath()
      c.arc(0, 0, 24, 0, PI * 2)
      c.fill()
      c.fillStyle = '#12478f'
      c.fill(new Path2D('M-20 13L-10 -18L0 6L10 -18L20 13Q10 -9 0 11Q-10 -9 -20 13Z'))
      c.restore()
      return
    }
    const sky = c.createLinearGradient(0, 0, 80, 68)
    const shades = ['#121626', '#445574', '#8895a0', '#17263a', '#081427']
    shades.forEach((v, i) => sky.addColorStop(i / 4, v))
    c.fillStyle = sky
    c.fillRect(0, 0, 96, 80)
    c.strokeStyle = '#c2d4ed70'
    c.lineWidth = 6
    c.stroke(new Path2D('M-5 5Q21 35 86 75M-4 34Q7 49 46 83'))
    indicators(c, 96)
    c.fillStyle = '#f5fbff'
    c.font = 'bold 10px Arial, sans-serif'
    c.fillText('中国移动', 4, 25)
    c.font = '24px Arial, sans-serif'
    c.shadowColor = '#000'
    c.shadowBlur = 1
    c.shadowOffsetY = 1
    c.textAlign = 'right'
    c.fillText('10:08', 92, 75)
    c.restore()
  }
  return { map, setOpen }
}

function outerWindow() {
  // The lower edge of the dark window follows the lower lip of the lid.
  const rim = new T.Path()
  rim.moveTo(-17.46, -43.79)
  rim.quadraticCurveTo(0, -46.06, 17.46, -43.79)
  rim.quadraticCurveTo(19.74, -43.49, 19.74, -41.26)
  rim.lineTo(19.74, -15.57)
  rim.quadraticCurveTo(19.74, -13.55, 17.72, -13.55)
  rim.lineTo(-17.72, -13.55)
  rim.quadraticCurveTo(-19.74, -13.55, -19.74, -15.57)
  rim.lineTo(-19.74, -41.26)
  rim.quadraticCurveTo(-19.74, -43.49, -17.46, -43.79)
  return rim
}

function exterior(lid, shell, m) {
  const outside = group(lid)
  outside.name = 'External display and VGA camera'
  outside.rotation.x = PI
  outside.userData.action = 'slide'
  cutOpening(shell, group(outside, 0, 0, 5.96), outerWindow(), 2.23)
  slab(outside, m.deep, 0, -29.25, 39.74, 31.6, 2.28, 3.64, 4.116, .17)
  // The external polarizer sits slightly below the centre of the dark
  // surround. The painted border is lighter than the idle pixel area.
  const centre=-29.706
  const surround=finish(0x27262a,.394,.253)
  plate(outside, surround, outerWindow(),
    [outline(0, centre, 20.81, 17.39, .26)], 4.039, 5.441, .089)
  const { map, setOpen } = secondaryMap()
  const lcd=panel(outside, map, 0, centre, 4.789, 20.45, 17.04, { bits: 4 })
  lcd.material.fragmentShader=lcd.material.fragmentShader.replace('#include <colorspace_fragment>',`
    gl_FragColor.rgb *= 1.-.68*unpowered.a;
    #include <colorspace_fragment>`)
  const window=lens(outside, 0, -29.25, 5.923, 39.41, 31.37, 2.036, .47, {
    reflection: 1.086, curve: (x, y) => 1.45 * (x / 19.74) ** 2 * (.5 - y / 31.37) ** 2,
  })
  window.material.fragmentShader=window.material.fragmentShader.replace(
    'float direct = studio(ray);',`
    float d=ray.x+.365*ray.y;
    float ceiling=1.-smoothstep(.013,.178,abs(d+.138));
    float direct=.54*studio(ray)+ceiling*1.92*smoothstep(.81,.944,ray.z);`)
  badge(outside, m, 0, -58.48, 5.94, 4.847)
  const vent = (x, y, w, h, back, material) => slab(outside, material, x, y, w, h, h / 2, back, back + .133, .05, { curve: u => .033 * u * u })
  vent(0, -68.22, 8.35, 1.81, 5.842, m.chrome)
  vent(0, -68.22, 7.72, 1.35, 5.917, m.shadow)

  const lensBase = group(outside, 0, -1.347)
  lensBase.userData.action = 'adapter'
  const p = new T.Path()
  p.moveTo(-6.697, -4.93)
  p.lineTo(6.697, -4.93)
  p.quadraticCurveTo(7.76, -4.93, 7.62, -3.72)
  p.lineTo(6.26, 3.42)
  p.quadraticCurveTo(6.11, 4.29, 5.24, 4.29)
  p.lineTo(-5.24, 4.29)
  p.quadraticCurveTo(-6.11, 4.29, -6.26, 3.42)
  p.lineTo(-7.62, -3.72)
  p.quadraticCurveTo(-7.76, -4.93, -6.697, -4.93)
  plate(lensBase, m.ink, p, [], 5.86, 6.029, .077)
  for (const [r, z, material] of [[2.27, 6.053, m.graphite], [2.16, 6.076, m.steel], [1.78, 6.103, m.shadow], [1.51, 6.118, m.deep]]) {
    disc(lensBase, material, 0, .297, z, r, .049)
  }
  torus(lensBase, m.steel, 0, .297, 6.135, 1.62, .063)
  torus(lensBase, m.graphite, 0, .297, 6.165, 2.121, .066)
  cameraLens(lensBase, 0, .297, 6.1425, 1.309, .067, {color:0x29303f, reflection:.94})
  print(lensBase, label('VGA ZOOM 4X', 0), 0, -3.431, 6.037, 9.21, 1.81)
  lens(lensBase, 0, .297, 6.421, 4.54, 4.54, 2.27, .19)
  return setOpen
}

function flip(lid, m, map) {
  const top = (x, y) => -3.77 * (x / 26.05) ** 2 * Math.max(0, .5 + y / 76.4) ** 3
  const end = { curve: top, steps: 16 }
  const skin = form(lid, m.shell, 0, 40.27, 52.08, 76.42, [8.34, 7.42], [
    [-5.94, 4.14], [-5.935, 3.6], [-5.864, 2.76], [-5.6, 1.64],
    [-5.15, .81], [-4.62, .302], [-3.93, .052], [-3.74, 0], [-2.68, 0],
    [-2.51, .058], [-2.44, .16], [-2.43, .32],
  ].map(([z, inset]) => {
    // Wrap the aluminium shoulders around the barrel. The inside edge
    // stops at the pivot, while the outer skin overlaps the spindle.
    const reach = Math.min(1, Math.max(0, (-z - 2.43) / 2.12)) * (6.09 + inset * .946)
    return [z, inset, { height: 76.42 + reach, y: -reach / 2 }]
  }), {
    ...end,
    // Sample the straight span between the 7.42 mm hinge corners.
    // The shoulder is a continuous part of the lid, including its roll
    // over the camera and the join with the two ends of the barrel.
    bottomEdge: (_,y)=>Array.from({length:95},(_,i)=>[18.62*((i+1)/48-1),y]),
    curve: (x,y) => top(x,y) + 2.91 * (x / 26.05) ** 2 * Math.max(0, -y / 41.48) ** 3,
  })
  const shoulder=skin.geometry.attributes.position
  for(let i=0;i<shoulder.count;i++){
    const x=shoulder.getX(i),y=shoulder.getY(i),d=-shoulder.getZ(i)
    const width=1-T.MathUtils.smoothstep(Math.abs(x),5.56,9.096)
    const roll=T.MathUtils.smoothstep(d,2.74,4.51)*(1-.62*T.MathUtils.smoothstep(d,4.76,6))
    shoulder.setY(i,y-1.637*width*roll*T.MathUtils.smoothstep(-y,30,39))
  }
  skin.geometry.computeVertexNormals()
  const joint=slab(lid, m.graphite, 0, 40.49, 51.98, 75.7, [8.41, 2.07], -2.53, -2.23, .086, end)
  const front = form(lid, m.shell, 0, 40.83, 52.08, 75.1, [8.35, 1.85], [
    [-2.32, .2], [-2.27, .036], [-2.18, 0], [-1.65, .021],
    [-1.26, .217], [-.915, .6], [-.577, 1.38], [-.457, 1.847],
    [-.404, 2.43], [-.398, 3.045],
  ], end)
  for (const s of [-1, 1]) {
    const controls = group(lid, s * 26, 0, -3.35)
    controls.rotation.y = s * PI / 2
    // A long recessed slot interrupts the lid seam on both sides.
    // Both side photos place its centre about 58 mm from the pivot.
    const port=group(controls,-s*.614,57.919)
    for(const layer of [skin,joint,front])
      cutOpening(layer,port,outline(0,0,1.065,11.413,.52),.871,m.shadow)
    slab(port,m.deep,0,0,1.145,11.567,.559,-1.07,-.715,.057).name='V3 lid slot '+s
    slab(port,m.graphite,.11*s,0,.642,10.651,.297,-.758,-.661,.038)
    // The two long controls start and finish level with one another in
    // both photographs. Only the volume rocker has a transverse notch.
    for (const [cy, h, action] of s < 0 ? [[19.56, 18.27, ''], [41.95, 9.85, 'play']] : [[19.56, 18.11, '']]) {
      const key=group(controls,0,cy)
      const cut=outline(0,0,2.334,h+.411,1.155)
      for(const layer of [skin,joint,front])cutOpening(layer,key,cut,.928,m.shadow)
      slab(key,m.shadow,0,0,2.373,h+.465,1.174,-1.081,-.143,.121)
      const volume=s<0 && h>18
      const button=form(key,m.rocker,0,0,2.086,h,1.032,[
        [-.306,.093],[-.125,.017],[.071,0],[.275,.043],[.454,.173],
        [.543,.394],[.596,.696],[.608,1.042],
      ],{steps:12,exponent:2,sideSteps:volume?108:48})
      // On each side the lower edge is straight while the polished
      // outer shoulder rolls down to meet the ends of the slot.
      const surface=button.geometry.attributes.position
      for(let i=0;i<surface.count;i++){
        const x=surface.getX(i),y=surface.getY(i),z=surface.getZ(i)
        const t=Math.abs(2*y/h),shoulder=T.MathUtils.smoothstep(x*s,-.911,.86)
        const cap=T.MathUtils.smoothstep(z,-.239,.407)
        surface.setX(i,x-s*shoulder*(.607*t**4-.072)*cap)
        surface.setZ(i,z+(.104-.332*t**4-.107*x*x)*cap)
      }
      button.geometry.computeVertexNormals()
      button.userData.action=action
      if(volume){
        // A transverse valley pressed into a single rocker. The sides
        // stay continuous where they enter the gasket.
        button.name='V3 volume rocker'
        const p=button.geometry.attributes.position
        for(let i=0;i<p.count;i++){
          const z=p.getZ(i)
          const notch=1-T.MathUtils.smoothstep(Math.abs(p.getY(i)),.781,1.261)
          p.setZ(i,z-.209*notch*T.MathUtils.smoothstep(z,.054,.533))
        }
        button.geometry.computeVertexNormals()
      }
    }
  }
  internalScreen(lid, front, m, map)
  earpiece(lid, front, m)
  return exterior(lid, skin, m)
}

function speaker(base, m, rear = null) {
  const rack = group(base, 0, rear ? -86.04 : -73.47, rear ? -7.797 : -1.243)
  if (rear) rack.rotation.y = PI
  if (!rear) {
    // Crown the mouthpiece itself, then bore the seven slots through it.
    // The shoulders continue under the rolled sides of the keypad surround.
    const curve = x => 2.55 * (x / 21.6) ** 2
    const surface = new T.PlaneGeometry(45.6, 9.64, 48, 24)
    const grille = mesh(rack, surface, m.shell, 0, 0, 0)
    const { position } = surface.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i)
      const shoulder = T.MathUtils.smoothstep(Math.abs(x), 19.4, 22.8)
      const z = 1.02 - .84 * (y / 4.82) ** 2
      position.setXYZ(i, x, y + curve(x) - shoulder * Math.max(0, y - 2.9),
        T.MathUtils.lerp(z, .85, shoulder))
    }
    surface.computeVertexNormals()
    slab(rack, m.shell, 0, .22, 45.89, 10.73, 2.8, -.32, .14, .114, { curve })
    // The hairline follows the curved top edge, fading into each shoulder.
    const seam = []
    for (let i = -46; i <= 46; i++) {
      const x = i * .46
      const shoulder = T.MathUtils.smoothstep(Math.abs(x), 19.4, 22.8)
      seam.push(new T.Vector3(x, 4.86 + curve(x) - shoulder * 1.92, .16 + .64 * shoulder))
    }
    mesh(rack, new T.TubeGeometry(new T.CatmullRomCurve3(seam), 96, .071, 6), m.graphite, 0, 0, 0)
    for (let i = -3; i <= 3; i++) {
      cutOpening(grille, rack, outline(i * 2.41, 0, .94, 4.18, .46), -.24)
    }
    slab(rack, m.deep, 0, 0, 18.72, 6.55, 1.73, -.13, .25, .063)
  }
  for (let i = -3; i <= 3; i++) {
    if (rear) {
      // The silver lip rolls into the grille. The cloth and its ribs
      // sit entirely below the rear surface, including at the two ends.
      const x=2.41*i
      cutOpening(rear,rack,outline(x,0,1.354,5.399,.663),.644,null)
      form(rack,m.cap,x,0,1.391,5.434,.688,[
        [-.56,.008],[-.075,0],[.012,.01],[.028,.025],
        [.018,.07],[-.043,.139],[-.177,.197],[-.399,.223],[-.55,.229],
      ],{hole:true,steps:13,exponent:2})
      slab(rack,m.deep,x,0,1.056,5.077,.509,-.616,-.49,.042).name='V3 rear grille cloth'
    }
    for (let j = -4; j <= 4; j++) {
      slab(rack, m.shadow, 2.41 * i, j * .486, .764, rear ? .093 : .156, .062,
        rear ? -.551 : .055, rear ? -.469 : .287, .028, { steps: 1 })
    }
  }
}

// The two side rails climb from the keyboard ledge to the arched
// landing. The inner edge narrows only where the lid corners turn in.
function chinRails(base,m) {
  const line=new T.Path()
  line.moveTo(4.018,-3.412)
  line.lineTo(58.726,-3.412)
  line.bezierCurveTo(64.325,-3.412,69.178,-.816,76.084,4.672)
  line.lineTo(76.016,5.047)
  line.bezierCurveTo(69.889,1.042,65.513,-1.222,58.02,-1.222)
  line.lineTo(4.018,-1.222)
  line.closePath()
  const axis=new T.Matrix4().makeBasis(new T.Vector3(0,-1,0),
    new T.Vector3(0,0,1),new T.Vector3(-1,0,0))
  const side=new T.Path()
  side.moveTo(65.766,-1.811)
  side.lineTo(78.788,-1.811)
  side.lineTo(78.788,4.576)
  side.lineTo(76.084,4.576)
  side.bezierCurveTo(71.628,1.036,68.038,-.822,65.766,-1.811)
  const endX=u=>26.404-.006*Math.max(0,u-67)**2
  const alloy=satinHighlights(polished(finish(0xffffff,.312,.691),.31,.127,.643,.051))
  alloy.color=m.edge.color
  const reflect=alloy.onBeforeCompile
  alloy.onBeforeCompile=shader=>{
    reflect(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Follow the radius around the chin instead of projecting a
      // horizontal stripe straight across the rising part of the rail.
      float u=max(0.,-motoPoint.y-58.82);
      float height=motoPoint.z+3.412-.0271*u*u;
      float band=1.-smoothstep(.09,.81,abs(height+.353*ray.y-1.45));
      outgoingLight*=.57+.48*smoothstep(.28,1.611,height);
      outgoingLight+=vec3(.159,.149,.143)*band;
      #include <opaque_fragment>`)
  }
  alloy.customProgramCacheKey=()=> 'v3-side-rail'
  for(const [path,material,name] of [[line,alloy,'rail'],[side,m.cap,'shoulder']]){
    const rail=plate(base,material,path,[],0,.347,.067)
    const raw=rail.geometry
    rail.geometry=new TessellateModifier(.442,15).modify(raw.scale(1,.52,.5)).scale(1,1/.52,2)
    raw.dispose()
    const p=rail.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const t=T.MathUtils.clamp((p.getZ(i)+rail.position.z)/.347,0,1)
      const x=p.getX(i),y=p.getY(i)
      const inner=26.119-.058*Math.max(0,x-68)**2-.447*(1-T.MathUtils.smoothstep(y,-1.297,-.433))
      const outer=path===line?endX(x):26.221-.0066*Math.max(0,x-68)**2
        -.018*Math.max(0,y-1)**2-.114*Math.max(0,x-76)**2
      p.setZ(i,T.MathUtils.lerp(inner,outer,t))
    }
    rail.geometry.applyMatrix4(axis)
    rail.geometry.computeVertexNormals()
    rail.position.z=0
    rail.name='V3 left side '+name
    const right=rail.clone()
    right.name='V3 right side '+name
    right.scale.x=-1
    base.add(right)
  }
  const joints=line.curves.slice(0,2).flatMap((curve,i)=>curve.getPoints(36).slice(i))
  for(const s of [-1,1]){
    const curve=new T.CatmullRomCurve3(joints.map(p=>new T.Vector3(s*(endX(p.x)-.036),-p.x,p.y+.018)))
    mesh(base,new T.TubeGeometry(curve,96,.059,8,false),m.shadow,0,0,0)
  }
}

function chin(base, m) {
  // The rolled lower lip receives the arched nose of the flip with a
  // narrow clearance. Its thickness varies from the inner shelf to the end.
  const bend = (x, y) => (3.76 - .018 * y) * (x / 26.5) ** 2
  const rim = { curve: bend, steps: 13 }
  const step = (z, inset, height) => [z, inset, { height, y: (height - 14.1) / 2 }]
  const shell = form(base, m.cap, 0, -86.74, 52.55, 14.1, [1.43, 4.23], [
    step(-3.63, .33, 26.5), step(-3.53, .12, 26.21), step(-3.36, .04, 25.76),
    step(-1.91, .012, 23), step(-1.45, .026, 17.9), step(-1.24, .037, 15.54),
    step(-.68, .051, 14.23), [.32, .086], [1.42, .124], [4.93, .342],
    [5.38, .463], [5.64, .644], [5.768, .935], [5.811, 1.332], [5.813, 1.79],
  ], rim)
  const normals=shell.geometry.attributes.normal
  const points=shell.geometry.attributes.position
  for(let i=0;i<points.count;i++){
    const face=T.MathUtils.smoothstep(points.getZ(i),4.62,5.768)
    const x=points.getX(i), y=points.getY(i)-bend(x,points.getY(i))
    const bow=.349*face*(1-(x/26.5)**2)*(1-(y/7.61)**2)
    points.setZ(i,points.getZ(i)+Math.max(0,bow))
    normals.setY(i,normals.getY(i)+.0135*y*face*normals.getZ(i))
  }
  shell.geometry.normalizeNormals()
  // The silver landing follows the closed lid. Only the narrow joint
  // between it and the cap exposes the gasket.
  // Triangulate these concave strips along both rails. A fan from
  // the centre would bridge the arc and intrude into the closed lid.
  const nose = (width,radius) => ({
    curve: x => 3.7 * (x / 26.5) ** 2,
    bottomEdge:(_,y)=>Array.from({length:15},(_,i)=>[(width/2-radius)*(i-7)/8,y])
  })
  // Roll both edges into the sidewall below the USB socket. The
  // landing must not project through the lower corner in profile.
  const seal=slab(base,m.shadow,0,-79.75,50.31,.65,.31,3.64,5.265,.096,nose(50.31,.31))
  // The middle of the rolled strip catches light. Both long edges
  // sit in shadow, against the gasket and under the lip of the flip.
  const landing=satinHighlights(polished(finish(0xffffff,.259,.73),.322,.159),true)
  landing.color=m.edge.color
  m.lipExposure={value:0}
  const applyFinish=landing.onBeforeCompile
  landing.onBeforeCompile=shader=>{
    applyFinish(shader)
    shader.uniforms.lipExposure=m.lipExposure
    shader.fragmentShader='uniform float lipExposure;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float y=motoPoint.y-3.7*pow(abs(motoPoint.x)/26.5,2.);
      float seam=.18+.82*smoothstep(-.613,-.173,y);
      float lid=1.-.74*smoothstep(.177,.596,y);
      outgoingLight*=seam*mix(lid,1.,lipExposure);
      #include <opaque_fragment>`)
  }
  landing.customProgramCacheKey=()=> 'v3-landing'
  // Retain the lower edge against the chin, widening the visible landing
  // only towards the rolled nose of the lid.
  const sill=slab(base,landing,0,-79.286,50.52,1.26,.474,-.71,5.434,.189,nose(50.52,.474))
  sill.name='V3 arched landing'
  for(const part of [seal,sill]){
    const p=part.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const edge=T.MathUtils.smoothstep(Math.abs(p.getX(i)),21.55,25.22)
      const rise=T.MathUtils.smoothstep(p.getZ(i),3.18,5.44)
      p.setZ(i,p.getZ(i)-.652*rise*edge)
    }
    part.geometry.computeVertexNormals()
  }
  speaker(base, m)
  disc(base, m.deep, 21.94, -65.86, -1.049, .614, .184)
  return shell
}

function connector(base, body, back, lip, m) {
  const port = group(base, -26.214, -70.9, -4.5)
  port.name = 'Left Mini-USB accessory socket'
  port.userData.action = 'top'
  port.rotation.y = -PI / 2
  port.rotateZ(PI / 2)
  const outer = outline(0, 0, 9.48, 5.034, .786)
  for (const part of [body, back, lip]) cutOpening(part, port, outer, 5.11)
  const frame = group(port, 1.10, .20, -.052)
  plate(frame, m.graphite, outline(-1.10, -.20, 9.396, 4.934, .738), [miniB(-.19)], -5.18, -.048, .049)
  // The narrow dark reveal follows the silver flange even where the
  // curved sidewall rolls in toward the rear speaker panel.
  plate(frame, m.shadow, outline(-1.10, -.20, 9.442, 4.993, .782), [miniB(-.32)], -.226, .059, .023)
  plate(frame, m.shell, outline(-1.10, -.20, 9.148, 4.681, .686), [miniB(-.28)], -.102, .116, .047)
  usb(frame, m)
  // Match the three slopes of the sidewall as it rolls into the back.
  // Ease only the outer ends of the folded walls into this profile.
  // The actual mating surfaces and the five contacts remain straight.
  const refine = new TessellateModifier(.245, 9)
  frame.traverse(part => {
    if (part.geometry?.type !== 'ExtrudeGeometry') return
    const source = part.geometry
    if (part.position.z + source.parameters.options.depth < -3.65) return
    const geometry = refine.modify(source.scale(.02, 1, .025)).scale(50, 1, 40)
    const { position, normal } = geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i) + frame.position.y
      const z = position.getZ(i)
      const t = T.MathUtils.smoothstep(z + part.position.z, -3.65, -.64)
      const drop = .204 * Math.max(y, 0) + .218 * Math.max(y-1.6, 0) + .743 * Math.max(y-2.05, 0)
      const slope = (y > 0 ? .204 : 0) + (y > 1.6 ? .218 : 0) + (y > 2.05 ? .743 : 0)
      position.setZ(i, z - t * drop)
      normal.setY(i, normal.getY(i) + normal.getZ(i) * t * slope)
    }
    geometry.normalizeNormals()
    part.geometry = geometry
    source.dispose()
  })
}

function keyTray(base, m) {
  const curve = (x, y) => 3.79 * (x / 26.05) ** 2 * Math.max(0, .5 - y / 75.4) ** 3
  // The lower shell turns up around the recessed keypad. Keep the top
  // of the thin stop just below the inner face of the folded display.
  form(base, m.flank, 0, -41.01, 52.52, 75.4, [3.16, 7.46], [
    [-1.82, .331], [-1.33, .349], [-.861, .462], [-.472, .796],
    [-.226, 1.26], [-.092, 1.947], [-.08, 2.44], [-.108, 2.89],
    [-.334, 3.32], [-.87, 3.789], [-1.234, 3.97], [-1.463, 4.04],
  ].map(([z, inset]) => [z, inset, { height: 75.4 + 1.617 * inset }]),
  { curve, hole: true, steps: 15 })
  form(base, m.edge, 0, -41.01, 48.43, 74.66, [1.48, 5.42], [
    [-.182, .03], [.074, .025], [.149, .12], [.151, .3],
    [.133, .447], [-.031, .548], [-.203, .562],
  ], { curve, hole: true })
}

function body(base, m) {
  const curve = (x, y) => 3.81 * (x / 26.43) ** 2 * Math.max(0, .5 - y / 93) ** 3
  const part = form(base, m.flank, 0, -46.83, 52.62, 93.76, [3.05, 4.23], [
    [-7.125, 2.91], [-6.983, 1.41], [-6.46, .74], [-5.89, .328],
    [-4.5, .027], [-3.74, .015], [-3.36, 0], [-2.51, .06], [-1.9, .22],
    [-1.57, .52], [-1.376, 1.07], [-1.29, 1.97], [-1.283, 2.76],
  ], { curve, steps: 17 })
  const back = group(base)
  back.rotation.y = PI
  const arch = x => 2.58 * (x / 26.28) ** 2
  slab(back, m.graphite, 0, -52.54, 50.13, .382, .18, 6.443, 7.544, .149, { curve: arch })
  form(back, m.flank, 0, -25.68, 52.28, 53.58, [4.21, .64], [
    [5.48, .739], [5.81, .38], [6.14, .28], [6.53, .46], [6.87, .775],
    [7.32, 1.565], [7.622, 2.79], [7.714, 4.28], [7.748, 5.982],
  ].map(([z, inset]) => [z, inset, { height: 53.58 + inset, y: -inset / 2 }]),
  { curve: (x, y) => arch(x) * (.5 - y / 53.58), steps: 15 })
  const rearFinish=satinHighlights(polished(finish(0xffffff,.389,.497),.198,.166,.568,.013))
  rearFinish.color=m.cap.color
  const speakerBack = form(back, rearFinish, 0, -73.24, 52.48, 41.26, [.54, 4.22], [
    [5.325, .256], [6.10, .26], [6.58, .471], [7.026, .993],
    [7.53, 2.09], [7.793, 3.38], [7.825, 4.25],
  ].map(([z, inset]) => [z, inset, { height: 41.26 + inset, y: inset / 2 }]),
  { curve: (x, y) => arch(x) * (1.24 - .48 * y / 41.26), steps: 15 })
  badge(back, m, 0, -23.82, 7.767, 4.98)
  slab(back, m.steel, 0, -4.88, 16.02, 2.1, 1.02, 7.42, 7.89, .222)
  slab(back, m.chrome, 0, -4.88, 14.39, 1.73, .805, 7.815, 8.104, .096)
  const foot=group(back,-18.64,-78.994,7.825)
  cutOpening(speakerBack,foot,new T.Path(circle(0,0,2.863).getPoints(48)),.551,m.shadow)
  disc(foot,m.shadow,0,0,-.311,2.945,.445)
  form(foot,finish(0x88837b,.514,.058),0,0,5.452,5.452,2.726,[
    [-.271,.164],[-.126,0],[.017,.011],[.082,.083],[.118,.193],
    [.143,.438],[.167,1.035],[.18,1.885],[.182,2.319],
  ],{steps:18,exponent:2})
  speaker(base, m, speakerBack)
  keyTray(base, m)
  const lip = chin(base, m)
  connector(base, part, speakerBack, lip, m)
  chinRails(base,m)
  // The end curves in from both faces. Start beyond the landing and
  // socket and keep the central loudspeaker and rubber stop seated.
  for(const panel of [part,lip,speakerBack]){
    const rear=panel===speakerBack
    if(panel===lip||rear){
      // Both the chin and the speaker cover need samples across the
      // roll. A large centre fan projects an X into the brushed finish.
      const raw=panel.geometry
      const refined=new TessellateModifier(rear?1.162:.803,11)
      const sx=rear?.125:.25
      panel.geometry=refined.modify(raw.scale(sx,1,.125)).scale(1/sx,1,8)
      raw.dispose()
    }
    const {position:p,normal:n}=panel.geometry.attributes
    // Roll the free end inwards on all three layers. Start beyond the
    // last speaker slot and follow the bend out to the corner radii.
    const end=(x,d)=>1.371*T.MathUtils.smoothstep(d+3.73*(x/26.5)**2,89.27,93.71)
    const drop=(x,d,z)=>{
      if(panel===lip){
        const fraction=T.MathUtils.clamp((d+3.76*(x/26.5)**2-80.7)/13.27,0,1)
        return 1.294*fraction*fraction*T.MathUtils.smoothstep(z,1.092,5.461)
      }
      const side=T.MathUtils.smoothstep(Math.abs(x),10.4,18.3)
      const k=T.MathUtils.smoothstep(d,T.MathUtils.lerp(88.82,81.95,side),92.16)
      const roll=T.MathUtils.smoothstep(Math.abs(z),2.13,5.49)
      return Math.sign(z)*k*roll*(rear?1.292:1.049)
    }
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),d=-(p.getY(i)+panel.position.y),z=p.getZ(i)
      if(d<(panel===lip?76.91:81.95))continue
      const loss=drop(x,d,z),trim=end(x,d)
      const nz=n.getZ(i)/(1.-100*(drop(x,d,z+.01)-loss))
      const ny=(n.getY(i)-nz*100*(drop(x,d+.01,z)-loss))/(1.-100*(end(x,d+.01)-trim))
      const nx=n.getX(i)+nz*100*(drop(x+.01,d,z)-loss)-ny*100*(end(x+.01,d)-trim)
      p.setXYZ(i,p.getX(i),p.getY(i)+trim,z-loss)
      n.setXYZ(i,nx,ny,nz)
    }
    panel.geometry.normalizeNormals()
  }
}

function createPhone(map) {
  const root = new T.Group()
  const assembly = group(root), lid = group(assembly), m = materials()
  assembly.name = 'Motorola RAZR V3'
  lid.name = 'Flip'
  lid.userData.action = 'slide'
  body(assembly, m)
  const setOpen = flip(lid, m, map)
  hinge(assembly, lid, m)
  const keys = keyboard(assembly, m)
  function slide(t) {
    const a = PI + (rake - PI) * t
    lid.rotation.x = a
    m.lipExposure.value=T.MathUtils.smoothstep(t,0,.071)
    setOpen(t > .24)
    // Re-centre the assembly as its projected length changes. The pivot
    // itself stays rigidly attached to both spindle bearings.
    assembly.position.set(0, 44.18 - 36.4 * t, .78 - 8.65 * t - 23.5 * Math.sin(t * PI))
  }
  slide(1)
  return { root, slide, paint: m.paint, ...keys }
}

export const handset = {
  id: 'v3', brand: 'Motorola', model: 'V3', series: 'RAZR',
  accent: '#167aae', pixels: [176, 220], light: 1,
  home: { pitch: -.12, yaw: .353, roll: -.193, zoom: .756 },
  states: [
    { value: 1, label: '打开翻盖' },
    { value: 0, label: '合上翻盖', keypad: false, zoom: 1.615 },
  ],
  views: {
    lcd: {
      pitch: -rake, y: 11.08 + displayY * Math.cos(rake) - displayZ * Math.sin(rake),
      z: -7.87 + displayY * Math.sin(rake) + displayZ * Math.cos(rake),
      width: 54.7, height: 87, open: 1,
    },
    keypad: { y: -40.76, z: -8.83, width: 58, height: 58, open: 1 },
    navigation: { y: -14.86, z: -8.48, width: 56.7, height: 52, open: 1 },
    top: { label: 'Mini-USB', open: 0, x: -26.45, y: -26.72, z: -3.72, yaw: PI / 2, roll: -PI / 2, width: 32.6, height: 25.4 },
    jack: { label: '外屏', open: 0, y: 14.93, z: 5.58, width: 58.2, height: 92 },
    adapter: { label: '镜头与转轴', open: 0, y: 42.91, z: 6.91, pitch: .378, yaw: .292, width: 58.3, height: 37.5 },
  },
  finishes, createPhone, standby,
}
