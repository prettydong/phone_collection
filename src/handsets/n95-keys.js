import { canvasMap, finish, form, group, slab, print } from '../parts.js'
import { cutOpening, outline } from '../openings.js'

// The numeric field is a continuous bank of low ridges with curved seams.
// Each cap gets its own copy of the printed and translucent legends.
const numerals = [
  'M23 0H73Q96 0 96 24V79Q96 100 73 100H23Q2 100 2 79V24Q2 0 23 0ZM30 18Q23 18 23 28V73Q23 82 31 82H67Q75 82 75 73V28Q75 18 67 18Z',
  'M17 36L51 0H74V100H52V26L31 50Z',
  'M4 0H73Q96 0 96 23V36Q96 54 79 57L31 66Q24 68 24 76V81H96V100H3V74Q3 54 22 50L69 41Q76 40 76 32V28Q76 19 68 19H4Z',
  'M4 0H70Q95 0 95 23V33Q95 46 85 50Q96 55 96 68V79Q96 100 70 100H4V81H66Q76 81 76 72V69Q76 59 66 59H33V41H66Q75 41 75 32V28Q75 19 66 19H4Z',
  'M2 54L59 0H81V55H98V74H81V100H60V74H2ZM26 55H60V23Z',
  'M5 0H94V18H25V40H72Q96 40 96 62V78Q96 100 73 100H4V81H67Q75 81 75 73V67Q75 58 67 58H5Z',
  'M95 0V18H32Q23 18 23 27V40H72Q96 40 96 64V78Q96 100 72 100H25Q2 100 2 76V26Q2 0 26 0ZM23 58V73Q23 82 32 82H67Q76 82 76 73V67Q76 58 67 58Z',
  'M3 0H96V18L41 100H15L72 19H3Z',
  'M26 0H71Q95 0 95 22V34Q95 44 85 49Q96 53 96 65V79Q96 100 73 100H25Q2 100 2 79V65Q2 53 13 49Q3 44 3 34V22Q3 0 26 0ZM31 18Q24 18 24 25V33Q24 41 32 41H66Q74 41 74 33V25Q74 18 66 18ZM31 58Q23 58 23 66V74Q23 82 31 82H67Q75 82 75 74V66Q75 58 67 58Z',
]
function mark(ctx, glyph, x, y, w, h = w) {
  ctx.save()
  ctx.translate(x - w / 2, y - h / 2)
  ctx.scale(w / 100, h / 100)
  ctx.fill(new Path2D(glyph), 'evenodd')
  ctx.restore()
}

function legends(index, glowing) {
  const col = index % 3
  const digit = '123456789*0#'[index]
  return canvasMap(512, 252, (c, w, h) => {
    const dark = glowing ? '#ffffff' : '#0f1016'
    // The pressed silver foil curls down into the dark row channels.
    const foil = c.createLinearGradient(0, 0, 0, h)
    for (const [stop, color] of [[0, '#a4a3a0'], [0.08, '#e5e3df'], [0.32, '#ffffff'], [0.58, '#f5f4f0'], [0.84, '#c6c4c2'], [1, '#adaba9']])
      foil.addColorStop(stop, color)
    c.fillStyle = glowing ? '#000' : foil
    c.fillRect(0, 0, w, h)
    c.fillStyle = dark
    c.translate(w / 2, h / 2)
    const side = col === 2 ? -1 : 1
    const shift = (1 - col) * 8
    const x = shift - 70 * side
    const alt = shift + 46 * side
    const y = index === 10 ? 16 : -3
    if (digit === '*') {
      c.save()
      c.translate(x, y)
      for (let i = 0; i < 3; i++) {
        c.rotate(Math.PI / 3)
        c.fillRect(-7, -35, 14, 70)
      }
      c.restore()
      mark(c, 'M38 0H62V38H100V62H62V100H38V62H0V38H38Z', alt - 14, y + 14, 45)
    } else if (digit === '#') {
      mark(c, 'M21 0H39V22H61V0H79V22H100V41H79V59H100V78H79V100H61V78H39V100H21V78H0V59H21V41H0V22H21ZM39 41V59H61V41Z', x, y, 67, 78)
      mark(c, 'M0 50L50 0L100 50H78V100H22V50ZM28 44H39V84H61V44H72L50 23Z', alt + 13, y + 17, 50)
    } else {
      if (digit === '9') c.rotate(Math.PI)
      mark(c, numerals[digit === '9' ? 6 : +digit], digit === '9' ? -x : x, digit === '9' ? -y : y, 64, 77)
      if (digit === '9') c.rotate(Math.PI)
      if (index === 0) {
        mark(
          c,
          'M0 28Q0 0 20 0Q40 0 40 28V75H61V28Q61 0 80 0Q100 0 100 28V100H0ZM12 35V75H28V35Q28 20 20 20Q12 20 12 35ZM73 35V75H88V35Q88 20 80 20Q73 20 73 35Z',
          alt - 11,
          13,
          68,
          38,
        )
      } else if (index === 10) {
        mark(c, 'M0 0H8V46H92V0H100V100H0Z', alt - 11, 52, 75, 17)
        c.fillStyle = glowing ? '#f3fbff' : '#096c9f'
        mark(
          c,
          'M39 1Q0 10 0 50Q0 102 50 102Q100 102 100 50Q100 12 65 1Q88 19 83 46Q77 78 41 77L57 37H36L20 62Q1 37 39 1ZM49 4Q64 3 60 17Q58 30 45 30Q31 30 35 16Q38 5 49 4Z',
          alt - 10,
          -21,
          98,
          67,
        )
      } else {
        c.font = 'bold 57px "Arial", sans-serif'
        c.textAlign = 'center'
        c.fillText(['', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz'][index], alt, 29, 137)
      }
    }
  })
}

const arch = x => 0.00252 * x * x
// Dark-room exposure for the blue stencils. Boost only the transmitted
// light, leaving the foil and all unlit numerals under the room lighting.
const blueInDimLight = 'min(vec3(.36,.73,.99),totalEmissiveRadiance*vec3(2.5,4.44,3.02))'
export const keypadY = -33.98
export function keypad(base, m, buttons) {
  const bed = group(base, 0, keypadY, 0)
  bed.name='N95 numeric key tray'
  // In the open photograph, the two inner rows are about 55 pixels
  // tall, with a little extra foil on the first and last rows.
  const width = 12.98, pitch = 5.69, endPitch = 6.39
  const halfWidth = 1.5 * width + 0.2
  slab(bed, m.gap, 0, 0, 2 * halfWidth, 2 * (pitch+endPitch) + 0.33, [0.24, 3.56], 2.93, 3.24, 0.09, { curve: arch })
  for (const s of [-1, 1]) {
    // The first row's division extends right to the edge of the tray.
    const span = 24.32 - halfWidth + 0.16
    const x = (24.32 - span / 2) * s
    slab(bed, m.seam, x, pitch, span, 0.17, 0.035, 3.02, 3.21, 0.04, { curve: u => arch(x + u) })
  }
  for (let i = 0; i < 12; i++) {
    const row = Math.floor(i / 3),
      col = i % 3
    const terminal = row === 0 || row === 3
    const x = (col - 1) * width,
      y = Math.sign(1.5-row) * (terminal ? pitch + endPitch/2 : pitch/2)
    const key = group(bed, x, y)
    key.userData.action = 'key:' + '123456789*0#'[i]
    key.name = 'Ridge ' + key.userData.action
    const material = finish(0xfffdf7, 0.265, 0.346, {
      map: legends(i, false),
      emissiveMap: legends(i, true),
      emissive: 0x315f99,
      emissiveIntensity: 0,
    })
    material.userData.lowLightRadiance = blueInDimLight
    // The ink cuts the travelling highlight on each stamped ridge.
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 reflected=reflect(-normalize(vViewPosition),normal);
        float ridge=1.-smoothstep(.025,.203,abs(reflected.y-.12-.13*reflected.x));
        float ink=1.-smoothstep(.04,.35,diffuseColor.r);
        outgoingLight-=ink*.66*reflectedLight.directSpecular;
        outgoingLight+=diffuseColor.rgb*.182*ridge*ridge;
        #include <opaque_fragment>`)
    }
    material.customProgramCacheKey=()=>'n95-foil'
    const corner = [0.22, 0.22, i === 9 ? 3.2 : 0.22, i === 11 ? 3.2 : 0.22]
    const w = width - 0.293,
      h = (terminal ? endPitch : pitch) - 0.232
    // Narrowing the crown in Y produces one crest per row. UVs stay on
    // the key as it moves, including the two tactile dots at 5.
    const cap = form(
      key,
      material,
      0,
      0,
      w,
      h,
      corner,
      [
        [3.382, 0.07],
        [3.394, 0],
        [3.404, 0.033],
        [3.414, 0.081],
        [3.42, 0.15],
        [3.427, 0.25],
        [3.43, 0.37],
        [3.43, 0.57],
        [3.43, 0.94],
        [3.43, 1.56],
        [3.43, 2.18],
        [3.43, h*.469],
      ],
      { curve: u => arch(u + x), steps: 9 },
    )
    // Add the transverse moulded ridge after bevelling to avoid facets
    // radiating from the four corners of a rectangular key.
    const vertices = cap.geometry.attributes.position
    const { uv, normal } = cap.geometry.attributes
    for (let j = 0; j < vertices.count; j++) {
      const t = 2 * uv.getY(j) - 1
      const px = x + vertices.getX(j)
      const crest = 1 - t * t
      const end = 1 - 0.55 * (px / halfWidth) ** 14
      const z = vertices.getZ(j)
      if (z < 3.383) continue
      vertices.setZ(j, z + 0.372 * crest * end)
      // Carry the original bevel normals through the same displacement.
      const dy = (-0.372 * 4 * t * end) / h
      const dx = (-0.372 * 0.55 * 14 * (px / halfWidth) ** 13 * crest) / halfWidth - 0.00504 * px * dy
      const nz = normal.getZ(j)
      const nx = normal.getX(j) - nz * dx,
        ny = normal.getY(j) - nz * dy
      const len = Math.hypot(nx, ny, nz)
      normal.setXYZ(j, nx / len, ny / len, nz / len)
    }
    if (i === 4)
      for (const s of [-1, 1]) {
        const dot = s * (width / 2 - 1.2)
        slab(key, m.graphite, dot, arch(dot), 0.57, 1.53, 0.26, 3.53, 3.816, 0.075)
        slab(key, m.bright, dot, arch(dot), 0.41, 1.34, 0.19, 3.76, 3.889, 0.06)
      }
    buttons.set(key.userData.action, { key, material, until: 0, depth: 0.116 })
  }
}

export function media(base, m, buttons) {
  // Offset the whole tray; the input handler resets every moving key's
  // local z to zero when it is released or changes function.
  const panel = group(base, 0, 42.65, -.05)
  panel.name='N95 media strip'
  form(panel,m.chrome,0,0,41.42,11.36,2.61,[
    [3.1,.05],[3.31,0],[3.438,.137],[3.459,.29],[3.41,.464],[3.15,.497]
  ],{hole:true,steps:16})
  slab(panel, m.seam, 0, 0, 40.21, 10.22, 2.26, 3.02, 3.233, 0.09)
  const glyphs = {
    prev: 'M20 26H32V74H20ZM35 50L60 26V50L84 26V74L60 50V74Z',
    stop: 'M25 25H75V75H25Z',
    play: 'M14 25L48 50L14 75ZM55 25H65V75H55ZM74 25H84V75H74Z',
    next: 'M68 26H80V74H68ZM65 50L40 26V50L16 26V74L40 50V74Z',
  }
  for (const [i, id] of ['prev', 'stop', 'play', 'next'].entries()) {
    // Recess the strip to clear the two screws under the sliding half.
    const key = group(panel, (i - 1.5) * 9.88)
    key.userData.action = id
    const material = finish(0x08090e, 0.24, 0.16, { emissive: 0x111b2a, emissiveIntensity: 0 })
    const l = i === 0 ? 2.56 : 0.07,
      r = i === 3 ? 2.56 : 0.07
    slab(key, material, 0, 0, 9.872, 9.81, [r, l, l, r], 3.13, 3.682, 0.078)
    const map = canvasMap(256, 256, c => {
      c.fillStyle = '#f6fcff'
      mark(c, glyphs[id], 128, 128, 256)
    })
    print(key, map, 0, 0, 3.687, 5.65, 5.65, -Math.PI / 2)
    buttons.set(id, { key, material, until: 0 })
  }
}

function icon(parent, x, y, z, w, h, path, color, emit, lights, lowLight) {
  const stencil = canvasMap(240, 240, c => {
    c.fillStyle = '#fff'
    mark(c, path, 120, 120, 240)
  })
  const sign = print(parent, stencil, x, y, z, w, h)
  const mat = finish(color, 0.4, 0, { map: stencil, emissive: emit, emissiveIntensity: 0, transparent: true, depthWrite: false })
  if (lowLight) mat.userData.lowLightRadiance = lowLight
  sign.material.dispose()
  sign.material = mat
  lights.push(mat)
  return sign
}

// The outer chrome surround is split into the two selection keys, two
// call keys, and the narrow rocker carrying the pencil and C legends.
export function navigation(slider, m, buttons, lights) {
  const nav = group(slider, 0, -35.19, 0)
  nav.userData.symbian = ({x,y}) => {
    if (Math.abs(x) > 15.5) return x < 0 ? (y > 0 ? 'LSK' : 'CALL') : (y > 0 ? 'RSK' : 'END')
    if (x < -7) return 'MENU'
    if (x > 7) return y < -5.6 ? 'CLEAR' : 'OK'
  }
  // Almost straight above the selection keys, with a deeper bow below C.
  const low = (x, y) => (0.00143 - 0.000126 * y) * x * x
  slab(nav, m.shadow, 0, -0.65, 42.7, 19.37, 4.14, 8.77, 9.26, 0.21, { curve: low })
  slab(nav, m.bright, 0, -0.65, 42.42, 19.07, 4.06, 9.03, 9.34, 0.115, { curve: low })
  slab(nav, m.gap, 0, -0.65, 41.92, 18.72, 3.89, 9.19, 9.36, 0.073, { curve: low })
  const polished = finish(0xf9f6ed, 0.105, 0.932)
  // Reflect a dark studio horizon between two strips. The curved
  // return and the centre cap pick up a moving sliver of white.
  polished.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float horizon=ray.y+.16*ray.x;
      float strip=1.-smoothstep(.018,.094,abs(horizon-.24));
      float sweep=1.-smoothstep(.01,.17,abs(ray.x+.44*ray.y-.56));
      float bank=smoothstep(.14,.64,abs(horizon));
      float shoulder=1.-smoothstep(.018,.143,abs(ray.x+.285+.19*ray.y));
      // A low, narrow studio card travels across the front-facing
      // chrome strip too. The recessed black lettering stays unlit.
      float ribbon=1.-smoothstep(.008,.062,abs(horizon+.057));
      float edge=1.-smoothstep(.004,.026,abs(horizon-.046));
      vec3 studio=vec3(1.,.968,.923)*(.013+.68*strip+.57*sweep+.045*bank+.397*shoulder);
      studio+=vec3(.88,.944,1.)*(.352*ribbon+.28*edge)*smoothstep(.68,.976,ray.z);
      outgoingLight=outgoingLight*.153+studio;
      #include <opaque_fragment>`)
  }
  polished.customProgramCacheKey=()=>'n95-navigation-chrome'
  // Continuous contours carry the crown and its reflections around both
  // corners. Offset the aperture to leave a narrow ledge under the rocker.
  const inner = { width: 32.55, height: 13.84, radius: 2.76, y: 0.7 }
  const bezel=form(nav, polished, 0, -0.65, 41.47, 18.28, 3.94, [
    [9.25, 0.08],
    [9.46, 0],
    [9.63, 0.08],
    [9.76, 0.29],
    [9.8, 0.59],
    [9.89, 0, { width: 37, height: 15.98, radius: 3.29, y: 0.35 }],
    [9.78, -0.47, inner],
    [9.7, -0.22, inner],
    [9.59, -0.04, inner],
    [9.29, 0, inner],
  ], { hole: true, curve: low, sideSteps: 12, steps: 14 })

  // Both soft keys and the narrow chrome surround must clear the
  // four-way pad all the way down. Keep the black common tray intact.
  const well=group(nav,0,.02,10.02)
  const opening=outline(0,0,14.754,14.754,3.802)
  cutOpening(bezel,well,opening,.829,m.gap)
  const dark = 0x090d13
  const pad = finish(0xf5f1e6, 0.337, 0.238)
  for (const s of [-1, 1]) {
    const x = s * 18.36
    slab(nav, m.seam, x, -0.56, 4.91, 0.29, 0.084, 9.28, 9.91, 0.05)
    slab(nav, m.seam, s * 13.38, -7.74, 0.31, 3.31, 0.06, 9.24, 9.91, 0.08)
    const top = group(nav, x, 3.86)
    const bottom = group(nav, x, -4.92)
    top.scale.x = bottom.scale.x = -s
    icon(top, 0, 0, 9.9, 2.05, 4.64, 'M0 100V29Q0 0 60 0H100V9H67Q22 9 22 31V100Z', 0x2278ad, 0x18b6ff, lights)
    icon(
      bottom,
      0,
      0,
      9.9,
      2.49,
      4.75,
      'M0 0H28V69Q28 87 67 87H100V100H60Q0 100 0 71Z' + (s > 0 ? 'M54 20H78V67H54Z' : ''),
      s < 0 ? 0x158857 : 0xbd3145,
      s < 0 ? 0x20ff99 : 0xff2036,
      lights,
    )
    if (s > 0) {
      // A thin transparent pick region keeps the whole C and end-call
      // areas operable even when their printed stroke is very small.
      for (const [id, dx, dy, w, h] of [
        ['clear', 8, -7.76, 10.5, 3.56],
        ['exit', 18, -5.27, 5.52, 8.47],
        ['clear', 18, 4, 5.53, 8.56],
      ]) {
        const region = slab(nav, m.gap.clone(), dx, dy, w, h, 0.9, 9.85, 9.9, 0.01)
        region.material.visible = false
        region.userData.action = id
      }
    }
    const side = slab(
      nav,
      pad,
      s * 10.02,
      0.05,
      11.78,
      13.18,
      s < 0 ? [0.8, 2.38, 2.38, 0.8] : [2.38, 0.8, 0.8, 2.38],
      9.28,
      9.904,
      0.238,
      { curve: (u, v) => low(u + s * 10.02, v) },
    )
    cutOpening(side,well,opening,.829,m.gap)
    if (s > 0) side.userData.action = 'play'
  }
  icon(
    nav,
    9.55,
    -8.08,
    9.9,
    1.37,
    1.77,
    'M100 0V15H31Q16 15 16 33V66Q16 85 31 85H100V100H30Q0 100 0 68V31Q0 0 30 0Z',
    dark,
    0xe4f9ff,
    lights,
  )
  icon(
    nav,
    -9.36,
    -8.08,
    9.9,
    2.09,
    1.75,
    'M1 24L25 0L83 56L96 98L54 84L0 30ZM12 27L61 74L75 60L25 11ZM68 78L84 85L79 67Z',
    dark,
    0xe4f9ff,
    lights,
  )
  icon(
    nav,
    -11.44,
    0.39,
    9.915,
    2.72,
    3.64,
    'M14 54L3 25Q-2 0 23 0L48 6V15L29 11Q13 10 20 27L28 49ZM50 19H85V43H50ZM59 26V36H76V26ZM31 56C53 56 53 83 31 83C9 83 9 56 31 56ZM86 46L97 75Q102 100 77 100L52 94V85L71 89Q87 90 80 73L72 51Z',
    0x0b649d,
    0x176ea8,
    lights,
    blueInDimLight,
  )
  icon(
    nav,
    11.36,
    0.44,
    9.915,
    3.24,
    2.82,
    'M32 18L50 0L68 18L63 24L50 11L37 24ZM76 37L82 31L100 50L82 69L76 63L89 50ZM32 82L37 76L50 89L63 76L68 82L50 100ZM0 50L18 31L24 37L11 50L24 63L18 69Z',
    dark,
    // A nearly white emitter vanished against the pale rocker when
    // tilted. Match the cool through-lit numerals on the keypad.
    0x254e7b,
    lights,
    // The broken diamond has less luminous area than the menu emblem.
    'min(vec3(.31,.69,.95),totalEmissiveRadiance*vec3(2.5,7.42,4.55))',
  ).userData.action = 'play'

  const dpad = group(nav, 0, 0.02)
  dpad.userData.action = 'play'
  dpad.userData.symbian = 3.35
  const material = finish(0xf8f5ec, 0.292, 0.327)
  const round = { exponent: 2.28, steps: 14 }
  slab(dpad, m.gap, 0, 0, 14.49, 14.49, 3.98, 9.535, 9.955, 0.168, round)
  form(
    dpad,
    material,
    0,
    0,
    13.66,
    13.66,
    3.62,
    [
      [9.629, 0.22],
      [9.88, 0],
      [10.18, 0.094],
      [10.352, 0.21],
      [10.425, 0.42],
      [10.433, 0.68],
      [10.386, 1.45],
      [10.203, 2.67, { radius: 5.02 }],
      [10.158, 3.38, { radius: 5.29 }],
      [10.124, 3.5, { radius: 5.34 }],
      [9.71, 3.53, { radius: 5.34 }],
    ],
    { ...round, hole: true },
  )
  slab(dpad, m.gap, 0, 0, 7.09, 7.09, 1.94, 9.56, 10.12, 0.14, round)
  const select=form(
    dpad,
    polished,
    0,
    0,
    6.21,
    6.21,
    1.68,
    [
      [9.93, 0.07],
      [10.26, 0],
      [10.42, 0.11],
      [10.592, 0.41],
      [10.704, 0.82],
      [10.799, 1.53],
      [10.845, 2.29],
    ],
    round,
  )
  // The central key is turned separately from the surrounding four-way
  // pad. Let it catch a narrow moving rim even from straight ahead.
  const {position,normal}=select.geometry.attributes
  for(let i=0;i<position.count;i++){
    if(position.getZ(i)<10.65) continue
    normal.setXYZ(i,position.getX(i)*.099,position.getY(i)*.093,1)
  }
  select.geometry.normalizeNormals()
  for (let i = 0; i < 4; i++) {
    const sign = group(dpad)
    sign.rotation.z = (Math.PI * i) / 2
    slab(sign, m.gap, 0, 4.9, 1.96, 0.439, 0.197, 10.142, 10.393, 0.068)
  }
  buttons.set('play', { key: dpad, material, until: 0 })
}
