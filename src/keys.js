import { group, finish, form, slab, disc, canvasMap } from './parts.js'
import { gripInk } from './grip-ink.js'
import { cutOpening, outline as slot } from './openings.js'
import { polish } from './handsets/nseries-finish.js'
import { keyMaps } from './legends.js'

// The three columns share each arched row boundary. The only large corner
// radii are at the four outside corners of the complete keypad.
const edges = [-20, -6.86, 6.86, 20]
const arch = x => .96 * (x / 20) ** 2

// Keep the satin silver distinct from adjacent white plastic when the
// whole face is aimed at a light card. Only compress reflected light:
// the translucent blue legend has its own emission and colour.
export function satinLight(mat, gain, knee) {
  const compile=mat.onBeforeCompile.bind(mat)
  const cache=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>cache+'-5300-reflectance'
  mat.onBeforeCompile=shader=>{
    compile(shader)
    shader.uniforms.reflectionGain5300={value:gain}
    shader.uniforms.reflectionKnee5300={value:knee}
    shader.fragmentShader='uniform float reflectionGain5300,reflectionKnee5300;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 reflected5300=max(vec3(0.),outgoingLight-totalEmissiveRadiance);
      float peak5300=max(max(reflected5300.r,reflected5300.g),reflected5300.b);
      float bevel5300=smoothstep(.042,.361,1.-abs(dot(normal,normalize(vViewPosition))));
      float response5300=reflectionGain5300/(1.+peak5300*reflectionKnee5300*mix(1.,.32,bevel5300));
      vec3 card5300=reflect(-normalize(vViewPosition),normal);
      float bright5300=1.-smoothstep(.13,.69,abs(card5300.y-.18*card5300.x+.345));
      float narrow5300=1.-smoothstep(.021,.184,abs(card5300.x-.314*card5300.y-.216));
      float bounce5300=.316*bright5300+.066*narrow5300+.027;
      float gloss5300=smoothstep(.011,.113,abs(card5300.y))*(1.-smoothstep(.096,.562,abs(card5300.y)));
      vec3 steel5300=reflected5300*response5300+diffuseColor.rgb*bounce5300;
      steel5300+=diffuseColor.rgb*.106*gloss5300*bevel5300;
      outgoingLight=steel5300+totalEmissiveRadiance;
      #include <opaque_fragment>`)
  }
  return mat
}

function locatorNotch(inset, y) {
  // The original 5 key has an open notch. Keep its outer arc inside
  // the straight portion of every bevel, including the last loft ring.
  const a = 2.762 + inset * .366
  const r = .489 + inset * .188
  const fillet = .221 + inset * .024
  const top = y + 1.103
  const left = []
  for (let i = 0; i <= 10; i++) {
    const angle = Math.PI / 2 * i / 10
    left.push([-a - fillet * (1 - Math.sin(angle)), y + fillet * (1 - Math.cos(angle))])
  }
  for (let i = 0; i <= 12; i++) {
    const angle = Math.PI / 2 * (1 - i / 12)
    left.push([-a + r * (1 - Math.sin(angle)), top - r * (1 - Math.cos(angle))])
  }
  return [...left, [0, top], ...left.reverse().map(([x, y]) => [-x, y])]
}

export function addKeyboard(parent, m) {
  // Read the four rows from the fully open photograph. Keep the
  // bottom row nearly stationary as the row pitch increases.
  const pitch = 7.33
  const bed = group(parent, 0, -23.1, 0)
  const buttons = new Map()
  const channels = finish(0x11131b, .68)
  // The channel darkens the last fraction of a millimetre of the
  // skirt. The crown still reflects light separately above it.
  const satin = satinLight(finish(0x9fa29f, .374, .39, {envMapIntensity:1.16}),.751,1.66)
  satin.defines={USE_UV:''}
  const skirt=satin.onBeforeCompile
  satin.onBeforeCompile=shader=>{
    skirt(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 ends5300=(.5-abs(vUv-.5))*vec2(13.,7.1);
      float seam5300=min(ends5300.x,ends5300.y);
      outgoingLight*=.33+.67*smoothstep(.023,.263,seam5300);
      #include <opaque_fragment>`)
  }
  satin.customProgramCacheKey=()=>'5300-key-skirt'
  slab(bed,m.matte,0,.428,40.694,4*pitch+1.46,2.528,.713,.881,.035)
  slab(bed,channels,0,0,40.334,4*pitch+.353,2.75,.818,.914,.031,{curve:arch})
    .name='5300 keypad floor'
  // The light guide reads cyan near the outer LEDs and blue between
  // columns. Both the halo and stencil follow each moulded cap.
  const spread=['#198aff','#1269ff','#136dff','#27baff','#206eff','#258bff',
    '#218dff','#125eff','#279bff','#2699ff','#136aff','#23baff']
  for (let i = 0; i < 12; i++) {
    const col = i % 3, row = Math.floor(i / 3)
    const x = (edges[col] + edges[col + 1]) / 2
    const key = group(bed, x, (1.5 - row) * pitch, 0)
    const symbol = '123456789*0#'[i]
    key.name = 'Key ' + symbol
    key.userData.action = 'key:' + symbol
    const corner = [i === 2, i === 0, i === 9, i === 11].map(outside => outside ? 2.53 : .113)
    const curve = u => arch(x + u)
    const width = edges[col + 1] - edges[col] - .236
    slab(key, satin, 0, 0, width, pitch-.236, corner, 1.104, 1.39, .084, { curve })

    const w = col === 1 ? 11.81 : 11.37, h = 5.196
    const material = finish(0xb4b6ae, .238, .421, {
      ...keyMaps(i,w,h,spread[i],15), emissive: 0xffffff, emissiveIntensity: 0,
    })
    satinLight(material,.776,1.52)
    const metal=material.onBeforeCompile
    material.onBeforeCompile=shader=>{
      metal(shader)
      shader.uniforms.columnX={value:x}
      shader.fragmentShader='uniform float columnX;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float roll=smoothstep(.035,.39,length(normal.xy)*(1.-normal.z));
        vec3 r=reflect(-normalize(vViewPosition),normal);
        float left=1.-smoothstep(.047,.425,abs(r.x-.27*r.y+.751));
        float card=1.-smoothstep(.025,.965,abs(.032*columnX+r.x-.18*r.y+.411));
        float border=smoothstep(.304,.477,max(abs(vMapUv.x-.5),abs(vMapUv.y-.5)));
        float ink=smoothstep(.02,.48,totalEmissiveRadiance.b);
        vec3 paint=outgoingLight-totalEmissiveRadiance;
        paint*=.731+.715*card-.341*border-.192*roll;
        paint+=vec3(1.,1.,.983)*(.898*left*border+.151*roll*max(0.,-normal.x));
        vec3 emit=totalEmissiveRadiance*vec3(1.,1.43,1.78);
        emit+=vec3(.035,.045,.311)*smoothstep(.005,.193,totalEmissiveRadiance.b);
        emit+=vec3(.002,.012,.14)*smoothstep(.001,.058,totalEmissiveRadiance.b);
        outgoingLight=paint*(1.-.346*ink)+emit;
        #include <opaque_fragment>`)
    }
    material.customProgramCacheKey=()=>'5300-blue-key'
    // The legend follows the moulding all the way to the beveled edge.
    const crown=form(key, material, 0, 0, w, h, 2.29, [
      [1.381, 0], [1.416, .061], [1.492, .143], [1.568, .269],
      [1.627, .461], [1.668, .723], [1.689, .968], [1.704, 1.211],
    ], { curve, exponent: 2.5, steps: 14, bottomEdge: i === 4 ? locatorNotch : null })
    crown.userData.mouldHeight=h
    buttons.set(key.userData.action, { key, material, until: 0 })
  }
  return buttons
}

function stripKey(parent,m,x,y,color,lightColor,buttons,panel){
  const opening=group(parent,x,y,10.15)
  cutOpening(panel,opening,slot(0,0,6.548,2.086,.948),.25,m.graphite)
  opening.name='5300 strip opening'
  const strip=group(parent,x,y)
  const id=x>0?(y<0?'exit':'clear'):y>0?'prev':'play'
  strip.userData.action=id
  strip.userData.symbian=x<0 ? (y>0?'LSK':'CALL') : (y>0?'RSK':'END')
  strip.userData.pressKey='strip-'+id
  buttons.set(strip.userData.pressKey,{key:strip,depth:.071})
  // In raking light the bright edge is the bevel of the shallow pad.
  // The colour extends almost to the bevel, with no separate white rail.
  const shoulder=finish(0x878d8b,.264,.668,{envMapIntensity:1.15})
  shoulder.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r=reflect(-normalize(vViewPosition),normal);
      float flash=1.-smoothstep(.019,.295,abs(r.x-.17*r.y+.893));
      outgoingLight=outgoingLight*.69+vec3(.669*flash);
      #include <opaque_fragment>`)
  }
  form(strip,shoulder,0,0,6.332,1.895,.852,[
    [10.081,.04],[10.143,0],[10.207,.091],[10.279,.289],[10.298,.386],
  ])
  const insert = finish(color, .24, .193, { emissive: lightColor, emissiveIntensity: 0 })
  satinLight(insert,.773,1.37)
  slab(strip,insert,0,0,5.433,.991,.468,10.245,10.307,.027)
  if (x > 0 && y < 0) {
    slab(strip,m.white,1.633,0,1.241,.32,.152,10.294,10.317,.011)
  }
  return insert
}

export function addNavigation(parent, m, buttons, housing) {
  const pad = group(parent, 0, -25.98, 0)
  const lights = []
  const outline = [.12, 6.55]
  const profile = { exponent: 2.54, curve: (x, y) => .51 * (x / 18.7) ** 2 * (.5 - y / 19.4) }
  // End just short of the clear moulding. The hidden ledge below
  // supports the seam without putting a solid strip through the lens.
  slab(pad,m.shadow,0,-.66,37.62,19.60,outline,9.81,9.97,.069,profile).name='5300 switch backing'
  slab(pad,m.gap,0,9.173,37.19,.568,.064,9.477,9.607,.026).name='5300 display ledge'
  const panel = polish(m.silver.clone(),.52,.027,.966)
  panel.metalness=.527
  panel.roughness=.279
  panel.envMapIntensity=1.45
  satinLight(panel,.871,1.895)
  // Bake the short contact shadows onto the satin faceplate.
  panel.map = canvasMap(746, 388, (ctx, w, h) => {
    const light = ctx.createLinearGradient(0, 0, w * .35, h)
    light.addColorStop(0, '#e9eaed')
    light.addColorStop(.18, '#f8f9fc')
    light.addColorStop(.67, '#ffffff')
    light.addColorStop(1, '#eef1f2')
    ctx.fillStyle = light
    ctx.fillRect(0, 0, w, h)
    ctx.translate(w / 2, h / 2 - 10.6)
    ctx.fillStyle = '#17172388'
    ctx.filter = 'blur(11px)'
    ctx.beginPath()
    ctx.roundRect(-165, -153, 330, 316, 135)
    ctx.fill()
    ctx.filter = 'blur(4px)'
    for (const x of [-256, 256]) {
      for (const y of [-96, 96]) {
        ctx.beginPath()
        ctx.roundRect(x - 67, y - 15, 134, 37, 17)
        ctx.fill()
      }
    }
  })
  const face=slab(pad,panel,0,-.53,37.32,19.42,outline,9.92,10.15,.11,profile)
  face.name='5300 navigation face'
  const groove=finish(0x505558,.366,.448)
  for (const s of [-1, 1]) {
    const x = s * 12.8
    const split=group(pad,x,0,10.15)
    cutOpening(face,split,slot(0,0,9.18,.333,.157),.129,groove)
    slab(split,groove,0,0,9.18,.333,.157,-.139,-.074,.023)
    slab(split,m.steel,0,-.109,9.06,.074,.034,-.088,-.035,.012)
    lights.push(stripKey(pad,m,x,4.81,0x4896c3,0x67c4ff,buttons,face))
    lights.push(stripKey(pad,m,x,-4.81,s<0?0x20895b:0xc32d38,s<0?0x50edbb:0xff394e,buttons,face))
  }
  for (const y of [-4.81, 4.81]) {
    const hitArea = slab(pad, m.pearl.clone(), 13.08, y, 9.06, 6.2, 1, 10.584, 10.608, .01)
    hitArea.material.visible = false
    hitArea.userData.action = y < 0 ? 'exit' : 'clear'
    hitArea.userData.symbian = y < 0 ? 'END' : 'RSK'
    hitArea.userData.pressKey='strip-'+hitArea.userData.action
  }
  // The small mouth beside the end-call strip follows the tangent
  // of the silver corner. It opens into the white case below it.
  const mouth=group(pad,18.658,-6.584,9.98)
  mouth.rotation.z=-.335
  const liner=finish(0x343535,.614)
  cutOpening(housing,mouth,slot(0,0,.798,1.411,.297),.997,liner)
  form(mouth,liner,0,0,.916,1.512,.374,[
    [-.981,.006],[-.203,.002],[-.146,.022],[-.137,.072],[-.193,.128],[-.945,.159],
  ],{hole:true,exponent:2})
  slab(mouth,m.gap,0,0,.937,1.53,.377,-1.037,-.89,.048).name='5300 microphone bed'
  const squircle = { exponent: 2.57, steps: 22 }
  slab(pad,m.steel,0,0,16.041,15.17,7.54,10.12,10.304,.077,squircle)
  const spill=finish(0x111a27,.365,.21,{emissive:0x1f4cac,emissiveIntensity:0})
  spill.name='5300 rocker light guide'
  lights.push(spill)
  slab(pad,spill,0,0,15.786,14.923,7.415,10.227,10.405,.072,squircle)
  const rocker = group(pad)
  rocker.userData.action = 'play'
  rocker.userData.symbian = 3.5
  // Dished ring, high at the outer ridge, rolling down around the OK key.
  form(rocker, m.white, 0, 0, 15.29, 14.39, 7.17, [
    [10.38, .34], [10.61, .06], [10.81, 0], [11.04, .091], [11.18, .23],
    [11.29, .52], [11.32, .85], [11.26, 1.36], [11.12, 2.15], [10.99, 3.18],
    [10.94, 3.78], [10.89, 3.977], [10.69, 4.063], [10.35, 4.082],
  ], { ...squircle, hole: true })
  slab(rocker,m.gap,0,0,7.12,6.32,3.12,10.369,10.46,.027,squircle).name='5300 OK floor'
  const click=group(rocker)
  click.name='5300 OK plunger'
  click.userData.action='play'
  click.userData.pressKey='confirm'
  buttons.set('confirm',{key:click,depth:.127})
  slab(click,m.chrome,0,0,6.19,5.83,2.88,10.65,11.11,.20,squircle)
  const center = m.frost.clone()
  satinLight(center,.864,1.367)
  center.map = canvasMap(256, 256, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(45, 0, 205, h)
    gradient.addColorStop(0, '#c2c4c7')
    gradient.addColorStop(.5, '#eceeef')
    gradient.addColorStop(1, '#ffffff')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w, h)
  })
  form(click, center, 0, 0, 5.98, 5.64, 2.8, [
    [10.87, .25], [11.03, 0], [11.16, .11], [11.24, .24], [11.28, .53], [11.30, 1.1],
  ], squircle)
  return lights
}

function mediaMark(id) {
  return canvasMap(200, 146, (ctx, w, h) => {
    ctx.fillStyle = '#fff'
    if (id === 'prev') {
      ctx.translate(w, h)
      ctx.rotate(Math.PI)
    }
    if (id === 'play') {
      ctx.fill(new Path2D('M6 6L99 73L6 140Z M116 9H144V137H116Z M166 9H194V137H166Z'))
    } else {
      ctx.fill(new Path2D('M2 3L82 73L2 143Z M82 3L162 73L82 143Z M169 6H196V140H169Z'))
    }
  })
}

export function addMediaKeys(parent, m, body, buttons) {
  for (const [i, id] of ['prev', 'play', 'next'].entries()) {
    const key = group(parent, -21.04, 7.36 + (1 - i) * 17.7, 9.61)
    key.userData.action = id
    key.userData.pressKey='grip-'+id
    gripInk(key,body,mediaMark(id),3.462,2.235,-Math.PI/2)
    const edge = group(parent, -24.19, key.position.y, 4.912)
    edge.rotation.y = -Math.PI / 2
    edge.userData.action = id
    edge.userData.pressKey=key.userData.pressKey
    cutOpening(body,edge,slot(0,0,1.875,5.913,.881),.733,m.darkAccent)
    slab(edge,m.darkAccent,0,0,1.94,5.99,.892,-.763,-.491,.068)
    const cap=group(edge)
    buttons.set(edge.userData.pressKey,{key:cap,depth:.127})
    slab(cap, m.darkAccent, 0, 0, 1.691, 5.725, .799, -.28, .206, .157)
    slab(cap, m.accent, 0, 0, 1.576, 5.501, .758, -.198, .534, .284)
  }
}
