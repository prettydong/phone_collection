import * as T from 'three'
import { group, mesh, finish, slab, disc, torus, canvasMap } from '../parts.js'
import { turned } from './moto-kit.js'
import { cutOpening, plate } from '../openings.js'

const width = 43.2, height = 59.4
const navigationY = 18.65
const pitch = 7.31
const firstRow = 33.31
const roundBottom = (x, y) => 2.36 * (x / 21.6) ** 2 * Math.max(0, -y / height + .5) ** 6

// A cut stencil needs bridges across its enclosed counters. All marks use
// the same mm coordinates for the blue phosphor, brushed face and relief.
const numerals = [
  'M-.984 1.084Q-1.126 .712-1.126-.136Q-1.126-1.576 0-1.576Q.52-1.576 .846-1.231M.984-1.084Q1.126-.712 1.126.136Q1.126 1.576 0 1.576Q-.52 1.576-.846 1.231',
  'M-1 -1.57H.34V1.86',
  'M-1.16 -.88Q-.96 -1.65 .06 -1.65Q1.12 -1.65 1.12 -.65Q1.12 -.21 .4 .45L-.82 1.6H1.39',
  'M-1.13 -1.6H.93L-.06 -.18Q1.24 -.19 1.24 .76Q1.24 1.68 .06 1.68Q-.93 1.68 -1.18 1.08',
  'M.76 -1.81V1.87M.37 -1.6L-1.28 .7H.34M.96 .7H1.46',
  'M1.14 -1.61H-.89L-1.01 -.13C.46 -.58 1.21 -.14 1.21 .74S-.13 2.11 -1.26 1.13',
  'M.79 -1.77Q-1.29 -.64 -1.21 .76Q-1.19 1.69 -.04 1.69Q1.2 1.69 1.2 .58Q1.2 -.48 -.43 -.44',
  'M-1.36 -1.6H1.1L-.74 1.84',
  'M.657-1.48Q.375-1.63 0-1.63Q-1.08-1.63-1.08-.817Q-1.08-.109-.113-.044M.821-1.361Q1.082-1.116 1.082-.817Q1.082-.114.113-.044M-.113-.044Q-1.1.035-1.1.803Q-1.1 1.122-.846 1.357M.113-.044Q1.1.035 1.1.803Q1.1 1.626 0 1.626Q-.367 1.626-.68 1.487',
  'M-.79 1.77Q1.29 .64 1.21 -.76Q1.19 -1.69 .04 -1.69Q-1.2 -1.69 -1.2 -.58Q-1.2 .48 .43 .44',
  'M-1.62 0H1.62M-.86 -1.46L.86 1.46M.86 -1.46L-.86 1.46',
  'M-1.513-.779H1.578M-1.718.784H1.381M-.377-1.284L-1.071 1.284M1.069-1.284L.367 1.284',
].map(s => new Path2D(s))

function engrave(c, layer) {
  const alum = layer === 'face', light = layer === 'glow'
  const paints = alum
    ? ['#959b87', '#f6edba', '#395f56', '#53952d', '#a63e0b']
    : light
      ? ['#268abe', '#66c6f6', '#209ac4', '#00cd76', '#ff3121']
      : ['#eaeaea', '#424242', '#494949', '#494949', '#494949']
  c.lineJoin = c.lineCap = 'round'
  const paint = index => { c.fillStyle = c.strokeStyle = paints[index] }
  function line(path, weight, color = 0) {
    const p = typeof path === 'string' ? new Path2D(path) : path
    if (alum) {
      c.strokeStyle = color ? '#1d2931cf' : '#152537ee'
      c.lineWidth = weight + (color===1 ? .209 : color ? .115 : .174)
      c.stroke(p)
    }
    if (!color && light) {
      c.strokeStyle = '#044b90'
      c.lineWidth = weight + .066
      c.stroke(p)
    }
    paint(color)
    c.lineWidth = weight - (light && !color ? .134 : 0)
    c.stroke(p)
    if (!color && alum) {
      // The translucent ridge is paler down the centre and darker
      // where the etched aluminium sides shadow its shoulders.
      c.lineWidth = weight * .526
      c.strokeStyle = '#f5f6dd43'
      c.stroke(p)
    }
    if (!color && light) {
      c.lineWidth = .23
      c.strokeStyle = '#79ebff54'
      c.stroke(p)
    }
  }
  function dot(x, y, r, color = 1) {
    paint(color)
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  function at(x, y, draw) {
    c.save()
    c.translate(x, y)
    draw()
    c.restore()
  }
  line('M-18.7 2.44V6Q-18.7 7.95 -16.72 7.95H-9Q-7.83 7.95 -7.22 6.78L-5.85 3.05Q-5.45 1.86 -4.25 1.86H4.25Q5.45 1.86 5.85 3.05L7.22 6.78Q7.83 7.95 9 7.95H16.72Q18.7 7.95 18.7 6V2.44', .621)
  for (const s of [-1, 1]) {
    dot(12.6 * s, 3.82, .59)
    c.save()
    c.scale(s, 1)
    line('M10.48 10H16.7Q18.76 10 18.76 11.95V25.4Q18.76 27.39 16.7 27.39H10.5M10.59 18.65H18.76', .647)
    c.restore()
  }
  for (let i = 0; i < 4; i++) {
    at(0, firstRow-3.7 + i * pitch, () => {
      line('M-18.72 4.48V1.95Q-18.72 0 -16.8 0H-9.72Q-7.82 0 -7.2 1.51L-5.83 5.02Q-5.31 6.29 -4.14 6.29H4.14Q5.38 6.29 5.83 5.02L7.2 1.51Q7.82 0 9.72 0H16.8Q18.72 0 18.72 1.95V4.48', .634)
    })
  }

  c.lineCap = 'butt'
  line('M-1.9 5.16H1.9', .76, 1)
  line('M13.96 12.39H12.59L13.99 14.08M14.36 12.39H15.74L14.33 14.08M12.28 12.88V15.69Q12.28 16.14 12.74 16.14H13.94M16.02 12.88V15.69Q16.02 16.14 15.56 16.14H14.36', .363, 2)
  at(-14.15, 14.27, () => {
    // Half-turn symmetry leaves metal bridges across every closed cell.
    for(let half=0;half<2;half++){
      line('M.95-1.78Q1.87-1.25 1.96-.54M.95 1.78Q1.87 1.25 1.96.54M1.97-.25Q2.12.8 1.34.8H-.21',.293,2)
      line('M-.86.53Q-.87-2.04 0-2.04Q.83-2.04.72.52M1.27-.81H1.74',.271,2)
      c.rotate(Math.PI)
    }
  })
  for (const s of [-1, 1]) {
    const color = s < 0 ? 3 : 4
    at(14.45 * s, 22.88, () => {
      c.scale(.931,.946)
      if (s < 0) c.rotate(-Math.PI / 2)
      line('M-1.81 .29A1.86 1.86 0 0 0 1.81 .29', .462, color)
      line('M-1.97 -.25Q-1.78 -2.02 0 -2.02Q1.78 -2.02 1.97 -.25', .921, color)
      if (s < 0) dot(0, 0, .512, 3)
      else line('M0 -.96V.88', .562, 4)
    })
  }

  const legends = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ', '', '', '']
  for (let i = 0; i < 12; i++) {
    const col = i % 3, row = Math.floor(i / 3)
    const x = col === 0 ? -16.03 : col === 1 ? 0 : 16.03
    const y = firstRow + row * pitch - (col === 1 ? .68 : 0)
    at(x, y, () => {
      const d = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0, 11][i]
      line(numerals[d], d < 10 ? .599 : .49, 1)
      paint(1)
      c.font = 'bold 1.83px Arial, sans-serif'
      c.textAlign = col === 2 ? 'right' : 'left'
      // A narrow shadow in the etched edge keeps small letters apart
      // from the aluminium reflection when viewed across the lit foil.
      const letters=[legends[i],col===2?-1.9:1.86,-.18,col===1?3.63:5.69]
      if(alum) {
        c.strokeStyle='#142735da'
        c.lineWidth=.189
        c.strokeText(...letters)
      }
      c.fillText(...letters)
      if (d === 1) {
        line('M1.43 -.32H2.55', .35, 1)
        c.font = 'bold 2px Arial, sans-serif'
        c.fillText('@', 3, -.04)
      }
      if (d === 10) line('M2.42 .14V.68H4V.14', .32, 1)
      if (d === 0) line('M1.82 -.65H3.24M2.53 -1.36V.06M4.38 .21V-1.22M3.94 -.72L4.38 -1.22L4.82 -.72', .28, 1)
      if (d === 11) line('M-3.94-.876H-3.164V-.433H-2.74V.296H-3.42V.727H-3.94ZM-4.228-.647V.343M-3.386 1.008H-2.453M-2.318-.274V.527', .205, 1)
    })
  }
}

function texture(layer) {
  const result = canvasMap(1080, 1485, (c, w, h) => {
    if (layer === 'face') {
      // Radial brushing on the original foil is centred on the d-pad.
      const g = c.createConicGradient(0, w / 2, navigationY * 25)
      for (let i = 0; i <= 180; i++) {
        const t = i * Math.PI / 90
        const v = Math.round(172 + 12 * Math.sin(6 * t - .7) + 11 * Math.cos(10 * t))
        g.addColorStop(i / 180, 'rgb(' + (v + 3) + ',' + (v + 3) + ',' + (v + 5) + ')')
      }
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      for (let i = 1; i < 1350; i++) {
        c.strokeStyle = i % 2 ? '#eeeefa26' : '#362e2c20'
        c.beginPath()
        c.arc(w / 2, navigationY * 25, i, 0, Math.PI * 2)
        c.stroke()
      }
    } else {
      c.fillStyle = layer === 'glow' ? '#000' : '#878787'
      c.fillRect(0, 0, w, h)
    }
    if (layer === 'glow') {
      c.shadowColor = '#008dccaf'
      c.shadowBlur = 9
    }
    c.scale(25, 25)
    c.translate(width / 2, 0)
    engrave(c, layer)
  })
  if (layer === 'height') result.colorSpace = T.NoColorSpace
  return result
}

function dpad(base, m, buttons, light, contact, navLights) {
  const nav = group(base, 0, -8 - navigationY)
  const button = group(nav)
  button.userData.action = 'play'
  buttons.set('play', { key: button, depth: .093 })
  const ring=(material,profile)=>{
    const g=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),128)
    return mesh(nav,g.rotateX(Math.PI/2),material,0,0,0)
  }
  // Let the centre button carry its EL ring into a shallow pocket.
  // Retain the higher platform under the fixed directional ring.
  ring(m.shadow,[[0,-1.045],[10.14,-1.045],[10.14,-.815],
    [4.386,-.815],[4.336,-.887],[0,-.887]]).name='V3 centre seat'
  // The EL guide sits below the rolled rim, following its inner edge.
  torus(nav,m.chrome,0,0,-.814,10.05,.071)
  ring(light,[[9.449,-.86],[9.985,-.86],[9.985,-.809],[9.94,-.753],
    [9.879,-.731],[9.598,-.731],[9.47,-.76],[9.449,-.86]])
  const alloy=finish(0xc2c1b9,.392,.572)
  alloy.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 padCoord;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\npadCoord=position.xy;')
    shader.fragmentShader='varying vec2 padCoord;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec3 ray=reflect(-normalize(vViewPosition),normal);
        float radius=length(padCoord);
        float alignment=dot(padCoord/radius,normalize(ray.xy+vec2(.18,.214)));
        float brush=cos(radius*38.)*(1.-smoothstep(1.,3.14,38.*fwidth(radius)));
        outgoingLight=outgoingLight/(1.+.54*outgoingLight)
          +vec3(.98,.96,.89)*(.054+.119*alignment*alignment+.021*brush);
        #include <opaque_fragment>`)
  }
  const rim=ring(alloy,[[4.384,-.839],[9.469,-.839],[9.463,-.722],[9.241,-.674],
    [8.61,-.628],[7.81,-.59],[6.66,-.567],[5.571,-.59],[4.619,-.65],
    [4.384,-.704],[4.384,-.839]])
  rim.name='V3 navigation rim'
  rim.userData.action='play'
  torus(nav,m.chrome,0,0,-.684,9.347,.072)
  const insert=light.clone()
  insert.color.set(0xe1dfbe)
  navLights.push(insert)
  for (let i = 0; i < 4; i++) {
    const arrow = group(nav)
    arrow.rotation.z = Math.PI * i / 2
    arrow.userData.action = ['play', 'prev', 'play', 'next'][i]
    if (i % 2) {
      const sector = new T.RingGeometry(4.33, 9.45, 24, 1, Math.PI / 4, Math.PI / 2)
      mesh(arrow, sector, contact, 0, 0, -.538)
    }
    // The EL insert sits in a darker, slightly larger triangular cut.
    const well = new T.Path()
    well.moveTo(0,7.562)
    well.lineTo(-.892,5.996)
    well.lineTo(.892,5.996)
    well.closePath()
    const seat=group(arrow,0,0,-.489)
    cutOpening(rim,seat,well,.339,m.shadow)
    plate(arrow,m.shadow,well,[],-.836,-.691,.022)
    const path = new T.Shape()
    path.moveTo(0, 7.435)
    path.lineTo(-.782, 6.065)
    path.lineTo(.782, 6.065)
    path.closePath()
    plate(arrow,insert,path,[],-.751,-.646,.039)
  }
  disc(button, m.chrome, 0, 0, -.532, 4.28, .165)
  torus(button, m.shadow, 0, 0, -.534, 4.18, .13)
  torus(button, light, 0, 0, -.54, 3.88, .214)
  const centre=turned(button,m,0,0,-.415,3.64,.151)
  centre.material.roughness=.414
  centre.material.envMapIntensity=.739
  const brushed=centre.material.onBeforeCompile
  centre.material.onBeforeCompile=shader=>{
    brushed(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight=outgoingLight/(1.+.661*outgoingLight)+vec3(.058);
      #include <opaque_fragment>`)
  }
  centre.material.customProgramCacheKey=()=> 'v3-centre-key'
  disc(button, light, 0, 0, -.258, .89, .08)
  torus(button, m.chrome, 0, 0, -.242, .93, .082)
}

export function keyboard(base, m) {
  const buttons = new Map(), patches = []
  const foil = finish(0xffffff, .288, .807, {
    map: texture('face'), bumpMap: texture('height'), bumpScale: .11,
    emissive: 0xffffff, emissiveMap: texture('glow'), vertexColors: true,
  })
  // The brushed sheet catches a pair of broad highlights. Project the
  // half-vector into the foil so the highlights turn with the handset.
  foil.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 grainAxis;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', `#include <project_vertex>
      vec3 halfDir = normalize(-mvPosition.xyz) + vec3(.82,.27,.51);
      grainAxis = vec2(dot(halfDir,modelViewMatrix[0].xyz),dot(halfDir,modelViewMatrix[1].xyz));`)
    // The pale diffuser is visible through the cuts even with the EL
    // driver off. Use the relief map to separate it from the metal, so
    // turning the sheet away from a softbox doesn't darken the numbers.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      float relief = texture2D(bumpMap, vBumpMapUv).r;
      float insertMask = smoothstep(.018,.245,abs(relief-135./255.));
      float elPower = smoothstep(.0,.88,emissive.b);
      float ridge = smoothstep(.574,.81,relief)*(1.-elPower);
      metalnessFactor *= 1.-.98*insertMask;
      roughnessFactor = mix(roughnessFactor,.63-.273*ridge,insertMask);
      diffuseColor.rgb *= 1.-.81*insertMask*elPower;`)
    shader.fragmentShader = 'varying vec2 grainAxis;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
      vec2 radius = (vMapUv - vec2(.5,.686)) * vec2(43.2,59.4);
      float alignment = abs(dot(normalize(radius),normalize(grainAxis)));
      float spread = smoothstep(.38,.999,alignment);
      float strength = smoothstep(.16,.37,diffuseColor.r)*(1.-smoothstep(.57,.69,diffuseColor.r));
      vec3 metal = outgoingLight - totalEmissiveRadiance;
      metal /= 1. + .36*metal*(1.-insertMask);
      metal *= mix(.421 + .702*spread,1.05,insertMask);
      metal += vec3(.99,.97,.92)*strength*(.021+.337*spread*spread+.133*smoothstep(.962,.998,alignment))*(1.-insertMask);
      float peak=max(0.,max(max(metal.r,metal.g),metal.b)-.151);
      metal/=1.+peak*mix(1.344,2.16,elPower)*(1.-insertMask);
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float strip=1.-smoothstep(.021,.159+fwidth(ray.y),abs(ray.y+.172*ray.x-.465));
      metal+=vec3(.117,.123,.134)*ridge*strip;
      outgoingLight = metal + totalEmissiveRadiance;
      #include <opaque_fragment>`)
  }
  const light = finish(0xb9bda1, .365, .10, { emissive: 0x3c9cbe })
  const navLights = [foil, light]
  const y = -8 - height / 2
  slab(base, m.shadow, 0, y, 43.96, 60.23, 2.62, -1.42, -1.153, .126, { curve: roundBottom })
  slab(base, m.satin, 0, y, 43.44, 59.72, 2.39, -1.24, -1.085, .057, { curve: roundBottom })
  const geo = new T.PlaneGeometry(width, height, 86, 118)
  const surface = mesh(base, geo, foil, 0, y, -.954)
  surface.name = 'Backlit etched foil'
  const pos = geo.attributes.position, colors = new T.BufferAttribute(new Float32Array(pos.count * 3).fill(1), 3)
  geo.setAttribute('color', colors)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), py = pos.getY(i)
    const r = 2.36, dx = Math.abs(x) - width / 2 + r, dy = Math.abs(py) - height / 2 + r
    const k = dx > 0 && dy > 0 ? Math.max(0, 1 - r / Math.hypot(dx, dy)) : 0
    const px = x - k * dx * Math.sign(x)
    const ry = py - k * dy * Math.sign(py)
    pos.setXY(i, px, ry + roundBottom(px, ry))
  }
  // Invisible contact areas pick a key. Its travel bends the continuous
  // metal skin into a shallow dish, preserving uninterrupted cut lines.
  const contact = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  function keyArea(id, x, d, w, h) {
    const key = group(base, x, -8 - d)
    key.userData.action = id
    mesh(key, new T.PlaneGeometry(w, h), contact, 0, 0, -.779)
    const indices = []
    for (let i = 0; i < pos.count; i++) {
      const t = Math.hypot((pos.getX(i) - x) / (.5 * w), (pos.getY(i) + d - height / 2) / (.5 * h))
      if (t < 1) indices.push([i, (1 - t * t) ** 2])
    }
    buttons.set(id, { key, depth: .106 })
    patches.push({ key, indices, z: 0 })
  }
  for (let i = 0; i < 12; i++) {
    const x = (i % 3 - 1) * 13.9
    const d = firstRow - .2 + pitch * Math.floor(i / 3) - (x ? 0 : .54)
    keyArea('key:' + '123456789*0#'[i], x, d, 13.83, pitch)
  }
  keyArea('clear', 14.38, 4.51, 13, 7.4)
  keyArea('exit', 15.29, 23.1, 10.38, 8.71)
  dpad(base, m, buttons, light, contact, navLights)
  function tick() {
    let dirty = false
    for (const p of patches) {
      if (p.z === p.key.position.z) continue
      dirty = true
      p.z = p.key.position.z
      for (const [i, weight] of p.indices) {
        const dz = weight * p.z
        pos.setZ(i, dz)
        colors.setXYZ(i, 1 + 4 * dz, 1 + 4 * dz, 1 + 4 * dz)
      }
    }
    if (dirty) {
      pos.needsUpdate = colors.needsUpdate = true
      geo.computeVertexNormals()
    }
    return dirty
  }
  return { buttons, navLights, tick }
}
