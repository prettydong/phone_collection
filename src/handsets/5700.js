import * as T from 'three'
import { canvasMap, disc, finish, form, group, nokiaMark, print, slab, torus } from '../parts.js'
import { circle, cutOpening, outline, plate } from '../openings.js'
import { panel, lens } from '../handset.js'
import { cameraLens } from './compact-optics.js'
import { shellVent } from './shell-vents.js'
import { polish } from './nseries-finish.js'
import { controls, media, numbers } from './5700-keys.js'
import { bottom, sidePorts } from './5700-ports.js'
import { display, library } from './5700-screen.js'

const finishes = [
  { name: '活力红', color: '#e02235', edge: '#891326' },
  { name: '炭黑色', color: '#323338', edge: '#15161a' },
  { name: '橄榄灰', color: '#75776f', edge: '#373b33' },
]

function silverPanel() {
  const surface=polish(finish(0xcacccd,.268,.56,{envMapIntensity:1.71}),.59,.027)
  const cards=surface.onBeforeCompile
  surface.onBeforeCompile=shader=>{
    cards(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      // The brushed finish lies across the long axis of the keypad.
      float grooves=localFinish.y*10.8;
      float fibres=fract(sin(floor(grooves)*17.73)*5271.)-.5;
      float scatter=1.-smoothstep(.41,1.5,abs(fwidth(grooves)));
      float stripLight=1.-smoothstep(.032,.298,abs(reflected.y-.079+reflected.x*.086));
      float brightRim=1.-smoothstep(.041,.186,abs(abs(reflected.y)-.58));
      outgoingLight*=.796+.379*stripLight+.153*fibres*scatter;
      outgoingLight+=vec3(.114*brightRim);
      float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      outgoingLight/=1.+max(0.,peak-.181)*.951;
      #include <opaque_fragment>`)
  }
  surface.customProgramCacheKey=()=>'5700-satin'
  return surface
}

function materials() {
  return {
    white: new T.MeshPhysicalMaterial({
      color: 0xf4f3ed, roughness: .278, clearcoat: .54, clearcoatRoughness: .125,
    }),
    pearl: finish(0xdadce0, .31, .17),
    satin: silverPanel(),
    steel: finish(0xb2b4b8, .32, .72),
    chrome: polish(finish(0xe4e7eb, .143, .874, {envMapIntensity:1.84}),1.27,.011),
    gold: finish(0xeaba65, .37, .74),
    shadow: finish(0x979999, .51),
    graphite: finish(0x313438, .35, .27),
    gap: finish(0x101116, .58),
    glass: finish(0x070b13, .153, .53),
    accent: finish(0xe02235, .513, .017),
    dark: finish(0x891326, .53),
  }
}

// Sample the shell perpendicular to its long axis. Both sides of each joint
// terminate in a real flat section, so the axial pivot never opens a gap.
function mould(parent, material, profile) {
  // Round the transition between adjacent stations while retaining the
  // end planes needed by the swivel and the white top cap.
  let stations = profile.map(([y, inset, thickness = 17.04, radius = 5.75]) => [y, inset, thickness, radius])
  for (let pass = 0; pass < 2; pass++) {
    stations = stations.flatMap((p, i) =>
      i === 0 || i === stations.length - 1 ? [p] :
        [-1, 1].map(s => p.map((v, j) => .79 * v + .21 * stations[i + s][j])))
  }
  const body = form(parent, material, 0, 0, 50.5, 17.04, 5.75,
    stations.map(([y, inset, thickness, radius]) =>
      [y, 0, { width: 50.5 - 2 * inset, height: thickness, radius }]),
    { steps: 20, exponent: 2.49 })
  body.rotation.x = -Math.PI / 2
  return body
}

function screen(root, shell, m, map) {
  const stack = group(root, 0, 16.22, 8.52)
  stack.name = 'S60 display and mask'
  stack.userData.action = 'slide'
  // Terminate under the switch plate, leaving the lower wall of the
  // body intact at the twist joint. No red shelf across the black lens.
  const top=24.67, bottom=-40.286
  cutOpening(shell,stack,outline(0,(top+bottom)/2,37.55,top-bottom,.18),2.44)
  const black = new T.MeshBasicMaterial({color: 0x040609})
  slab(stack, m.gap, 0, 0, 37.79, 49.49, .12, -2.63, -1.376, .104)
  panel(stack, map, 0, -.262, -1.314, 34.68, 46.24, {bits: 8})
  plate(stack, m.graphite, outline(0, 0, 37.67, 49.49, .14),
    [outline(0, -.262, 34.87, 46.43, .126)], -1.44, -1.273, .038)
  plate(stack, m.gap, outline(0, 0, 37.67, 49.49, .14),
    [outline(0, -.262, 35.85, 47.4, .18)], -1.31, -.556, .042)
  plate(stack, black, outline(0, 0, 37.58, 49.39, .16),
    [outline(0, -.262, 35.43, 46.99, .148)], -.615, -.468, .042)
  lens(stack, 0, 0, .012, 37.68, 49.41, .21)
  const mark = print(root, nokiaMark(), 21.23, 16.16, 8.535, 16.24, 2.49, -Math.PI / 2)
  // Follow the crown at the side of the rubber band, even edge-on.
  mark.geometry.dispose()
  mark.geometry = new T.PlaneGeometry(16.24, 2.49, 1, 16)
  const pos = mark.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = (mark.position.x + pos.getY(i) - 19.5) / 5.75
    pos.setZ(i, 5.75 * ((1 - u ** 2.49) ** (1 / 2.49) - 1))
  }
}

function grille(w, h) {
  return canvasMap(w, h, ctx => {
    ctx.fillStyle = '#2d3032'
    ctx.fillRect(0, 0, w, h)
    for (let y = 0; y <= h; y += 7) {
      for (let x = (y % 14 ? 5 : 0); x <= w; x += 10) {
        ctx.fillStyle = '#c1c1bd'
        ctx.fillRect(x - 2, y - 4, 4, 4)
        ctx.fillStyle = '#757575'
        ctx.fillRect(x - 4, y - 2, 8, 2)
        ctx.fillStyle = '#050507'
        ctx.fillRect(x - 2, y, 4, 3)
      }
    }
  })
}

function speaker(parent, shell, m, side, y) {
  const face = group(parent, side * 25.25, y)
  face.rotation.y = side * Math.PI / 2
  const mat = finish(0xc8c8c3, .724, .04, { map: grille(254, 37) })
  const rim=finish(0xb4b4b2,.528,.048)
  for (let i = -1; i <= 1; i++) {
    const slot = group(face, 0, i * 2.65)
    shellVent(shell,slot,5.73,1.02,.47,rim,mat,.531,'5700 speaker cloth')
  }
}

function receiver(root, shell, m) {
  const cap = group(root, 0, 45.36)
  const radii = [5.95, .058]
  const seat=slab(cap, m.graphite, 0, 0, 37.95, 8.76, radii, 7.32, 8.57, .18, { exponent: 2.5 })
  const face=slab(cap, polish(finish(0xc3c6c9,.292,.49,{envMapIntensity:1.72}),.48,.031), 0, -.03, 37.54, 8.44, radii, 8.22, 8.725, .176, { exponent: 2.5 })
  const ear=group(cap,0,3.146,8.726)
  // Keep the red moulding behind the dark return between the silver
  // panel and the lens, including when viewed from below the panel.
  slab(cap,m.graphite,0,-4.349,37.826,.272,.083,8.221,8.58,.053).name='5700 receiver lower return'
  // The small, milky window beside the grille is the light sensor.
  // The camera for video calls rotates with the lower half.
  const eye=group(ear,11.03,.017)
  eye.name='5700 ambient light sensor'
  const bezel=finish(0x8f9696,.318,.468,{side:T.DoubleSide})
  const liner=finish(0x2c2d32,.48,.132,{side:T.DoubleSide})
  for(const part of [shell,seat,face]){
    cutOpening(part,ear,outline(0,0,12.91,1.837,.163,.881),1.052,liner)
    cutOpening(part,eye,outline(0,0,2.065,1.607,.219,.785),.923,bezel)
  }
  slab(ear,m.gap,0,0,13.028,1.934,[.138,.832],-1.098,-.72,.051).name='5700 receiver bed'
  plate(ear,m.steel,outline(0,0,13.015,1.981,.194,.888),
    [outline(0,0,12.568,1.584,.103,.758)],-.462,.025,.037)
  // Staggered openings in a thin grille, recessed behind the rolled lip.
  const holes=[]
  for(let j=-1;j<=1;j++)for(let i=-13;i<=13;i++){
    const x=(i+(j===0?.25:-.25))*.471
    if(Math.abs(x)>(j<0?5.78:5.99))continue
    holes.push(new T.Path(circle(x,.42*j,.176).getPoints(6)))
  }
  const mesh=plate(ear,finish(0xd1d3ce,.284,.539,{envMapIntensity:1.65}),outline(0,0,12.706,1.726,.17,.8),
    holes,-.36,-.214,.012)
  mesh.name='5700 receiver grille'
  mesh.userData.samples=holes.map(path=>path.getPoints()[0].toArray()).map(([x,y])=>[x-.176,y])
  slab(eye,m.graphite,0,0,2.125,1.66,[.204,.81],-.944,-.531,.064)
  const guide=finish(0xb0b9b5,.287,.232,{envMapIntensity:1.241})
  slab(eye,guide,0,0,1.921,1.486,[.174,.73],-.531,-.163,.17)
  lens(eye,0,0,-.045,1.978,1.535,[.198,.747],.104,{reflection:.91})
  speaker(root, shell, m, -1, 46.18)
  const power = group(root, 0, 54.01)
  power.rotation.x = -Math.PI / 2
  slab(power, m.shadow, 0, 0, 7.16, 5.93, 1.64, -.56, .116, .17)
  slab(power, m.white, 0, 0, 6.79, 5.63, 1.47, -.02, .22, .117)
  torus(power, m.pearl, 0, 0, .219, 1.73, .176)
  slab(power, m.pearl, 0, 0, .41, 1.58, .204, .195, .379, .08)
}

function trim(root, m, shell) {
  const volume = group(root, -25.25, 20.67)
  volume.rotation.y = -Math.PI / 2
  for (const s of [-1, 1]) {
    const row = group(volume, 1.79, s * 5.94)
    form(row,m.accent,0,0,2.027,5.961,.968,[
      [-.31,.073],[-.039,0],[.049,.04],[.124,.153],[.271,.185],
      [.386,.244],[.469,.352],[.494,.494],[.501,.601],
    ],{exponent:2.31,steps:16})
    slab(row, m.pearl, -4.45, 0, 2.62, .54, .211, -.219, .046, .06)
    if (s > 0) slab(row, m.pearl, -4.45, 0, .54, 2.62, .211, -.219, .053, .06)
  }
  const back = group(root, 0, 8.14, -8.52)
  back.rotation.y = Math.PI
  // The joint follows the battery door down the two long rolled edges.
  for (const s of [-1, 1]) {
    const seam = group(back, s * 21.56, 0, -.132)
    seam.rotation.y = s * .195
    slab(seam, m.dark, 0, 0, .245, 65.14, .076, -.21, .077, .06)
    slab(seam, m.accent, s * .112, 0, .156, 65.14, .069, -.13, .082, .062)
  }
  // The stamp is cut into the red moulding. Its opposing edges change
  // brightness with the light instead of casting two fixed painted lines.
  const logo=nokiaMark('#151515')
  const relief=canvasMap(1160,440,(c,w,h)=>{
    c.fillStyle='#ededed';c.fillRect(0,0,w,h)
    c.filter='blur(1.5px)'
    c.drawImage(logo.image,46,70,1068,168)
    c.font='600 154px Arial'
    c.textAlign='center'
    c.fillStyle='#151515'
    c.fillText('XpressMusic',580,374,870)
  })
  logo.dispose()
  relief.colorSpace=T.NoColorSpace
  const cover=m.accent.clone()
  cover.color=m.accent.color
  cover.bumpMap=relief
  cover.bumpScale=.104
  cover.onBeforeCompile=shader=>{
    // Z is the long axis before the housing is rotated into place.
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vBumpMapUv=vec2(.5)+(vec2(position.z-8.41,position.x)/vec2(29.,11.));
      if(position.y<0.)vBumpMapUv=vec2(0.);
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 stepUV=max(fwidth(vBumpMapUv)*.51,vec2(.00235,.0062));
      float stamp=texture2D(bumpMap,vBumpMapUv).r;
      float flank=texture2D(bumpMap,vBumpMapUv+stepUV).r-texture2D(bumpMap,vBumpMapUv-stepUV).r;
      outgoingLight=outgoingLight*(.857+.153*stamp+.34*flank)+vec3(.058)*max(0.,flank);
      #include <opaque_fragment>`)
  }
  shell.material=cover
}

function camera(rotor, shell, m) {
  const side = group(rotor, -24.824, -40.86)
  side.rotation.y = -Math.PI / 2
  side.rotateX(.05)
  side.name = '2 MP camera and LED'
  side.userData.action = 'adapter'
  const edge = { exponent: 2.81, steps: 16 }
  cutOpening(shell, side, outline(0, 0, 11.16, 11.04, 3.88), 1.01)
  form(side, m.steel, 0, 0, 11.44, 11.33, 3.84, [
    [-1.22, .22], [-.5, .06], [-.25, 0], [.01, .042], [.135, .177], [.17, .33], [.179, .49],
  ], edge)
  slab(side, m.chrome, 0, 0, 8.63, 8.47, 2.89, .079, .241, .071, edge)
  slab(side, m.glass, 0, 0, 8.1, 7.97, 2.77, .08, .26, .086, edge)
  disc(side, m.graphite, 0, 0, .29, 3.07, .089)
  for (const [r, z] of [[2.92, .337], [2.48, .348], [1.4, .368]]) {
    torus(side, m.gap, 0, 0, z, r, .066)
  }
  cameraLens(side,0,0,.3345,1.294,.103,{color:0x182132,pupil:.49,reflection:.767})
  // Seat the lens on its perimeter, leaving the aperture over the optic.
  plate(side,m.gap,outline(0,0,8.03,7.91,2.7),[circle(0,0,3.308)],.215,.477,.033)
  lens(side, 0, 0, .616, 7.91, 7.78, 2.74, .139, {reflection:1.719})
  const flash = group(side, 0, 9.64)
  slab(flash, m.pearl, 0, 0, 6.126, 6.48, 1.91, -.56, .12, .23, edge)
  slab(flash, m.pearl, 0, 0, 5.68, 6.07, 1.75, -.05, .158, .095, edge)
  const emitter = finish(0xd9cca6, .36, .18)
  slab(flash, emitter, 0, 0, 3.16, 3.48, .54, .144, .178, .012)
  for (let i = 1; i <= 8; i++) {
    torus(flash, i < 6 ? emitter : m.pearl, 0, 0, .178, i * .32, .056)
  }
  plate(flash,m.satin,outline(0,0,5.65,5.97,1.64),[circle(0,0,2.622)],.109,.257,.021)
  lens(flash, 0, 0, .482, 5.5, 5.86, 1.59, .225, {reflection:1.931})
  speaker(rotor, shell, m, 1, -36.57)
}

function pivot(root, rotor, housing, m) {
  // Raised contact rails on the rotating half and a captive centre pin.
  const joint = group(root, 0, -24.63)
  joint.rotation.x = Math.PI / 2
  slab(joint, m.dark, 0, 0, 48.95, 15.72, 4.89, -.36, .014, .17).name='5700 pivot seat'
  disc(joint, m.graphite, 0, 0, .042, 6.55, .73).name='5700 fixed pin'
  torus(joint, m.steel, 0, 0, .092, 6.53, .14).name='5700 pin collar'
  const rails = group(rotor, 0, -24.81)
  rails.rotation.x = -Math.PI / 2
  const carrier=slab(rails, m.shadow, 0, 0, 48.43, 15.72, 4.78, -.66, .048, .16)
  const facing=slab(rails, m.white, 0, 0, 47.78, 15.13, 4.61, -.51, .083, .14)
  // The fixed pin enters a blind, round socket in the moving end.
  // Bore each layer to the same depth and use one continuous lining.
  const pocket=group(rails,0,0,.29)
  const bore=new T.Path(circle(0,0,6.78).getPoints(32))
  cutOpening(housing,pocket,bore,.649,null)
  cutOpening(carrier,pocket,bore,.649,null)
  cutOpening(facing,pocket,bore,.649,m.graphite)
  pocket.children.at(-1).name='5700 socket wall'
  disc(pocket,m.gap,0,0,-.693,6.78,.11).name='5700 socket floor'
  for (const s of [-1, 1]) {
    for (const x of [14.1, 17.43]) {
      slab(rails, m.pearl, s * x, 0, 2.56, 12.07, 1.23, -.09, .135, .109, {curve: v => -.05 * v * v})
    }
    slab(joint, m.gap, s * 21.34, 0, 1.28, 2.06, .39, -.31, .056, .13)
    slab(joint, m.steel, s * 21.34, 0, .93, 1.79, .35, -.06, .076, .055)
  }
}

function createPhone(map) {
  const root = new T.Group(), rotor = group(root)
  const m = materials(), buttons = new Map(), navLights = []
  const shell = mould(root, m.accent, [
    [-24.56,.263,16.47],[-24.47,.111,16.808],[-24.22,.061,16.956],
    [-22.68,0],[39.11,0],[40.72,.039,16.983],[40.95,.061,16.936],[41.04,.126,16.81],
  ])
  const cap = mould(root, m.white, [
    [41.04,.126,16.81],[41.235,.059,16.938],[42.01,.019],[45.75,.154,16.97],
    [47.84, .487, 16.84], [49.57, 1.25, 16.43], [50.97, 2.45, 15.79],
    [52.04, 4.29, 14.91], [52.89, 7.63, 13.55], [53.54, 12.65, 11.53],
    [53.95, 17.96, 8.42, 4.18], [54.10, 22.22, 3.95, 1.93],
  ])
  rotor.name = 'Twist keypad / camera / player'
  rotor.userData.action = 'slide'
  const base = mould(rotor, m.white, [
    [-54.1, 21.3, 4.22, 2.06], [-54.01, 18.42, 8.56, 4.18],
    [-53.73, 13.77, 11.38], [-53.10, 8.41, 13.79], [-52.31, 5.09, 15.17],
    [-51.16, 3.21, 16.01], [-49.37, 1.66, 16.57], [-47.33, .89, 16.87],
    [-43.11,.429,16.98],[-35.86,.138],[-26.86,.027],[-25.22,.074,16.945],
    [-24.94,.174,16.73],[-24.82,.463,16.193],
  ])
  screen(root, shell, m, map)
  receiver(root, cap, m)
  trim(root,m,shell)
  controls(root, m, buttons, navLights)
  pivot(root, rotor, base, m)
  numbers(rotor,m,buttons,base)
  const tick=media(rotor, m, buttons,base)
  camera(rotor, base, m)
  bottom(rotor, base, m)
  const focus = sidePorts(root, shell, m)
  function paint({color, edge}) {
    m.accent.color.set(color)
    m.dark.color.set(edge)
  }
  function slide(value) {
    rotor.rotation.y = Math.PI * (1 - value)
  }
  function samplePose(key){
    for(const light of navLights)light.emissiveIntensity=key==='5700_3'?.748:0
  }
  return { root, slide, paint, focus, buttons, navLights, samplePose, tick }
}

export const handset = {
  id: '5700', brand: 'Nokia', model: '5700', series: 'XpressMusic',
  accent: '#d71e32', finishes, pixels: [240, 320],
  home: { pitch: -.155, yaw: .434, roll: -.201, zoom: 1.195 },
  states: [
    { value: 1, label: '数字键盘' },
    { value: .5, label: '自拍镜头', keypad: false },
    { value: 0, label: '音乐按键', keypad: false },
  ],
  views: {
    lcd: { y: 16.22, z: 7.2, width: 52.7, height: 58, open: 1 },
    keypad: { y: -33, z: 8.52, width: 55, height: 50, open: 1 },
    navigation: { y: -16.41, z: 9.2, width: 55, height: 41, open: 1 },
    top: { pitch: -.086, yaw: -1.46, roll: -Math.PI / 2, x: 24.65, y: 5.25, z: .19, width: 58, height: 34, open: 1, label: '侧面接口' },
    jack: { pitch: -1.52, yaw: .105, x: -2.26, y: -54, z: 0, width: 38, height: 36, open: 1, label: '2.5 mm 耳机孔' },
    adapter: { pitch: -.285, yaw: .295, x: 0, y: -36.48, z: 23.65, width: 39, height: 52, open: .5, label: '旋转镜头' },
  },
  standby: library,
  mode(c, data) { display(c, data, this) },
  createPhone,
}
