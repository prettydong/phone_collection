import * as T from 'three'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { canvasMap, disc, finish, form, group, nokiaMark, print, slab, torus } from '../parts.js'
import { circle, cutOpening, outline, plate } from '../openings.js'
import { abc, chassis, display, key, legend, socket, symbols } from './nseries-parts.js'
import { polish } from './nseries-finish.js'
import { mode } from './3310-screen.js'
import { acousticCloth } from './acoustic-cloth.js'

// The cyan Xpress-on cover reaches the blue channel limit well before
// its red and green channels. Preserve the ratio through the highlight.
const mouldedHighlights=/* glsl */`
  float blueShell=smoothstep(.15,.37,diffuseColor.b-diffuseColor.r);
  float bluePeak=max(outgoingLight.b,max(outgoingLight.r,outgoingLight.g));
  float excess=max(0.,bluePeak-.716);
  float rolled=excess/(1.+3.874*excess);
  outgoingLight*=1.-blueShell*(excess-rolled)/max(bluePeak,.001);
`

function waist(part) {
  const p = part.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const k = p.getY(i) / 56.5
    p.setX(i, p.getX(i) * (1 - (k > 0 ? 0.147 : 0.094) * k * k))
  }
  part.geometry.computeVertexNormals()
  return part
}

// Both the pearl key and the aperture follow the lower sweep of the LCD.
const naviY=-4.54
const naviBow=(x,y)=>(.017-.0093*y)*x*x
function naviOpening(){
  const pts=[]
  for(const curve of outline(0,0,18.35,5.32,1.162).curves) {
    if(curve.getLength()<.001)continue
    for(const p of curve.getPoints(16).slice(0,-1))
      pts.push(new T.Vector2(p.x,p.y+naviY+naviBow(p.x,p.y)))
  }
  // Offset the bent outline along its normals. Increasing the height
  // before bending would pinch the ends of the key during a press.
  const edge=pts.map((p,i)=>{
    const before=p.clone().sub(pts.at(i-1)).normalize()
    const along=pts[(i+1)%pts.length].clone().sub(p).normalize().add(before).normalize()
    return p.clone().addScaledVector(new T.Vector2(along.y,-along.x),.301)
  })
  return new T.Path([...edge,edge[0]])
}

function keymat(h, parent) {
  const { m } = h
  // Light passes through the legend while the silver skin reflects
  // the room. The locating dots belong to the casing below the key.
  const green=0x36b52a
  const ivory = new T.MeshPhysicalMaterial({
    color:0xe1e0d9,roughness:.29,metalness:.094,ior:1.446,
    clearcoat:.474,clearcoatRoughness:.201,sheen:.225,sheenColor:0xfff5df,sheenRoughness:.71
  })
  polish(ivory, .535, .12)
  for(const x of [-1.44,1.44])
    form(parent,m.casing,x,-33.26,.733,.733,.366,[
      [9.071,.061],[9.156,.005],[9.236,.027],[9.313,.092],
      [9.36,.163],[9.397,.276],[9.409,.347],
    ],{steps:9,exponent:2}).name='3310 tactile dot'
  const label = '#101019'
  for (let i = 0; i < 12; i++) {
    const s = (i % 3) - 1,
      row = Math.floor(i / 3)
    const x = s * (13.94 - 0.175 * row),
      y = -29.3 - 7.92 * (row-1) + Math.abs(s) * 2.23
    const angle = s * (0.388 - 0.012 * row)
    const w = s ? 9.38 : 9.9,
      height = s ? 5.17 : 5.55
    const pill = group(parent, x, y)
    pill.rotation.z = angle
    const mat = polish(ivory.clone(), .765, .129, 1.058)
    mat.emissive.set(green)
    mat.emissiveIntensity = 0
    const cap = key(h, pill, 'key:' + symbols[i], 0, 0, mat, 0.182)
    // The outboard end is rounder and fuller. The lower lip of the
    // middle column comes to a softer point than its upper edge.
    const oval = { exponent: 2.06, steps: 16, curve: x => (s ? -0.029 : 0.036) * x * x }
    const bean = (part, width) => {
      const p = part.geometry.attributes.position
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k), y = p.getY(k)
        p.setXY(k, x * width / height * (1 + 0.023 * y), y * (1 + s * 0.056 * x))
      }
      part.geometry.computeVertexNormals()
      return part
    }
    bean(slab(pill, m.joint, 0, 0, height + 0.76, height + 0.76, 3.18, 8.11, 9.187, 0.166, oval), w - 0.46)
    const dome = bean(form(
      cap,
      mat,
      0,
      0,
      height,
      height,
      2.933,
      [
        [9.411, 0.097],
        [9.493, 0],
        [9.697, 0.116],
        [10.081, 0.44],
        [10.326, 0.95],
        [10.457, 1.37],
        [10.512, 1.872],
      ],
      oval,
    ), w)
    // Project pad printing onto the formed dome. The numbers and the
    // backlight mask share UVs, even where the outboard end rolls away.
    const {position, uv} = dome.geometry.attributes
    for(let k=0;k<position.count;k++) {
      uv.setXY(k,.5+position.getX(k)/10.8,.5+position.getY(k)/6.4)
    }
    const cols = abc[i]
    const align = s === 1 ? -1 : 1
    mat.map = canvasMap(540,320,(c,W,H)=>{
      c.fillStyle = '#fff'
      c.fillRect(0,0,W,H)
      c.translate(W/2,H/2)
      c.scale(50,50)
      c.fillStyle = c.strokeStyle = label
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      function at(u,v) {
        c.save()
        c.translate(u,-v)
        c.rotate(angle)
      }
      function type(str,weight,w,h) {
        c.font = weight+' 146px Arial, sans-serif'
        c.scale(.927*w/c.measureText(str).width,h/180)
        c.fillText(str,0,6.3)
        c.restore()
      }
      at(-align * (s ? 2.12 : 1.83),s ? .03 : .25)
      if(i===9){
        c.lineWidth=.279
        c.lineCap='round'
        c.stroke(new Path2D('M-1.066 0H1.066M-.533-.923L.533.923M-.533.923L.533-.923'))
        c.restore()
      }else type(symbols[i],700,i===0?1.38:i===11?2.581:2.2,i===11?2.89:3.37)
      if(i===0 || i>=10){
        at(align*1.58,-.43)
        c.scale((i===0?3.62:i===10?2.64:2.072)/210,(i===11?1.636:2.01)/156)
        c.translate(-105,-78)
        c.lineWidth=14
        if(i===0){
          for(const x of [55,154]){
            c.beginPath()
            c.arc(x,78,41,0,2*Math.PI)
            c.stroke()
          }
          c.stroke(new Path2D('M55 119H154'))
        } else {
          c.stroke(new Path2D(i===10?'M20 56V95H190V56':'M6 74L105 19L204 74H166V135H44V74Z'))
        }
        c.restore()
      } else {
        at(align*1.36,-.36)
        type(cols,600,Math.min(4.86,i===4?3.18:1.37*cols.length),i===9?2.8:2.3)
      }
    })
    // The print map has dark glyphs on white. Invert its coverage
    // before emission, reusing the exact UVs and mip level of the ink.
    const applyCap=mat.onBeforeCompile
    mat.onBeforeCompile=shader=>{
      applyCap(shader)
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        float legend=1.-texture2D(map,vMapUv).g;
        totalEmissiveRadiance*=legend;`).replace('#include <opaque_fragment>',`
        // Only the coated part of the dome gives a strong pearl reflection.
        vec3 pearl=outgoingLight-totalEmissiveRadiance;
        outgoingLight=totalEmissiveRadiance+pearl*(1.-.79*smoothstep(.44,.98,legend));
        #include <opaque_fragment>`)
    }
    mat.customProgramCacheKey=()=> '3310-legend'
    mat.userData.lowLightRadiance='totalEmissiveRadiance*1.52'
  }
  const nav = group(parent, 0, naviY)
  // Only the keypad shares the light guide. Keep the silver battery
  // plate on its own non-emissive finish.
  const silver=polish(m.silver.clone(),.587,.067,.941)
  silver.roughness=.31
  silver.envMapIntensity=.728
  const applySilver=silver.onBeforeCompile
  silver.onBeforeCompile=shader=>{
    applySilver(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 keyLight=outgoingLight-totalEmissiveRadiance;
      float peak=max(keyLight.r,max(keyLight.g,keyLight.b));
      float excess=max(0.,peak-.573);
      keyLight*=1.-(excess-excess/(1.+2.92*excess))/max(.001,peak);
      outgoingLight=keyLight+totalEmissiveRadiance;
      #include <opaque_fragment>`)
  }
  silver.customProgramCacheKey=()=> '3310-silver-key'
  function illuminate(mark) {
    const ink=mark.material
    mark.material=finish(label,.713,0,{
      map:ink.map,emissive:green,emissiveIntensity:0,emissiveMap:ink.map,
      transparent:true,depthWrite:false
    })
    mark.material.userData.lowLightRadiance='totalEmissiveRadiance*1.26'
    h.navLights.push(mark.material)
    ink.dispose()
  }
  const soft = key(h, nav, 'play')
  const pearl=polish(ivory.clone(),.752,.041,1.052,.028)
  pearl.color.set(0xd5d4ce)
  pearl.roughness=.267
  pearl.clearcoat=.52
  pearl.clearcoatRoughness=.182
  // The liner ends below the skirt even at the end of the stroke.
  plate(parent,m.joint,naviOpening(),[],8.971,9.192,.036).name='3310 Navi seat'
  form(
    soft,
    pearl,
    0,
    0,
    18.35,
    5.32,
    1.162,
    [
      [9.376, 0.264],
      [9.611, 0],
      [10.06, .236, {radius:1.249}],
      [10.386, .762, {radius:1.731}],
      [10.569, 1.49, {radius:2.305}],
      [10.621, 2.06, {radius:2.554}],
    ],
    { curve:naviBow,steps:15 },
  ).name='3310 Navi key'
  const blue = finish(0x12a6df, 0.32, 0.139, { emissive: green, emissiveIntensity: 0 })
  blue.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight=mix(outgoingLight,totalEmissiveRadiance,.88*smoothstep(0.,.39,emissive.g));
      #include <opaque_fragment>`)
  }
  slab(soft,blue,0,-.08,8.182,.962,.478,10.437,10.653,.096,{curve:x=>.017*x*x})
    .name='3310 Navi light guide'
  h.navLights.push(blue)
  // Both key wells follow the outside sweep of the trim. The long rocker
  // widens at the lower end, where its inner edge is almost vertical.
  const sideKey = (id, path) => {
    const well = plate(parent, m.joint, path, [], 8.09, 9.75, 0.8)
    // Flatten the joint bevel so the dark seam still clears the raised trim.
    well.scale.z = 0.43
    well.position.z = 9.75 - 0.86 * well.scale.z
    const node = key(h, parent, id)
    const side=plate(node, silver, path, [], 9.29, 10.347, 0.482)
    side.name = '3310 key ' + id
    // Rounded silver paint follows the key's lower shoulder.
    const n=side.geometry.attributes.normal
    const p=side.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      if(n.getZ(i)<.97)continue
      const x=p.getX(i), y=p.getY(i)
      const offset = id==='clear'? .63*(x+12.24)-.78*(y+7.84) : -.52*(x-8.95)+.85*(y+9.1)
      n.setXYZ(i, n.getX(i)+.046*offset*(id==='clear'?.63:-.52),n.getY(i)+.046*offset*(id==='clear'?-.78:.85), n.getZ(i))
    }
    side.geometry.normalizeNormals()
    return node
  }
  const clear = new T.Path()
  clear.moveTo(-15.89, -5.68)
  clear.quadraticCurveTo(-13.89, -9.17, -10.83, -11.54)
  clear.quadraticCurveTo(-10.47, -11.82, -10.21, -11.46)
  clear.lineTo(-8.08, -8.22)
  clear.quadraticCurveTo(-7.86, -7.85, -8.25, -7.66)
  clear.quadraticCurveTo(-11.37, -6.19, -13.73, -4.24)
  clear.quadraticCurveTo(-14.03, -3.99, -14.46, -4.21)
  clear.quadraticCurveTo(-15.1, -4.48, -15.8, -5.03)
  clear.quadraticCurveTo(-16.11, -5.29, -15.89, -5.68)
  illuminate(legend(sideKey('clear',clear),'C',-12.24,-7.84,10.356,2.05,4.12,'#fff',600,-.53))
  const rocker = new T.Path()
  rocker.moveTo(4.11, -14.72)
  rocker.bezierCurveTo(9.14, -13.63, 13.23, -10.19, 15.79, -5.8)
  rocker.quadraticCurveTo(16.07, -5.38, 15.63, -5.1)
  rocker.quadraticCurveTo(14.68, -4.47, 13.61, -4.24)
  rocker.quadraticCurveTo(13.21, -4.14, 12.9, -4.39)
  rocker.quadraticCurveTo(8.71, -7.97, 3.06, -8.98)
  rocker.quadraticCurveTo(2.55, -9.06, 2.64, -9.59)
  rocker.lineTo(3.46, -14.27)
  rocker.quadraticCurveTo(3.55, -14.83, 4.11, -14.72)
  const sign = canvasMap(410, 141, c => {
    c.fillStyle = '#fff'
    c.fill(new Path2D('M13 62Q40 71 56 89Q72 69 99 57Q89 98 56 135Q21 99 13 62ZM310 91Q320 51 355 12Q386 43 398 92Q370 74 355 58Q338 74 310 91Z'))
  })
  illuminate(print(sideKey('next',rocker),sign,9.34,-9.8,10.36,11.62,2.69,.57))
}

function face(h, frame, map, shell) {
  const { m } = h
  // The central tongue meets the two key wells. Tuck the rest of the
  // trim behind their upper edges so each key borders the blue shell.
  const outer = new T.Path()
  outer.moveTo(0, -15.8)
  // Leave a cutout for each full key shoulder, not just the visible top.
  outer.quadraticCurveTo(1.44,-15.8,2.827,-15.41)
  outer.lineTo(1.894,-9.657)
  outer.quadraticCurveTo(1.72,-8.51,2.951,-8.263)
  outer.quadraticCurveTo(8.247,-7.319,12.431,-3.798)
  outer.quadraticCurveTo(13.11,-3.29,13.81,-3.52)
  outer.quadraticCurveTo(15.278,-3.921,16.55,-4.908)
  outer.bezierCurveTo(20.45, 1.97, 21.67, 9.46, 21.55, 17.81)
  outer.bezierCurveTo(21.43, 34.4, 19.69, 48.98, 16.86, 51.6)
  outer.quadraticCurveTo(15.61, 52.77, 13.23, 53.04)
  outer.quadraticCurveTo(0, 55.934, -13.23, 53.04)
  outer.quadraticCurveTo(-15.61, 52.77, -16.86, 51.6)
  outer.bezierCurveTo(-19.69, 48.98, -21.43, 34.4, -21.55, 17.81)
  outer.bezierCurveTo(-21.67, 9.46, -20.45, 1.97, -16.55, -4.727)
  outer.quadraticCurveTo(-15.614,-3.762,-14.72,-3.491)
  outer.quadraticCurveTo(-13.925,-3.176,-13.257,-3.661)
  outer.quadraticCurveTo(-10.968,-5.548,-7.92,-6.985)
  outer.quadraticCurveTo(-6.89,-7.517,-7.458,-8.633)
  outer.lineTo(-9.923,-12.456)
  outer.quadraticCurveTo(-5.89, -15.8, 0, -15.8)
  const inner = new T.Path()
  inner.moveTo(0, -1.15)
  inner.quadraticCurveTo(6, -1.15, 10.61, -2.03)
  inner.bezierCurveTo(18.98, 1.46, 19.91, 6.37, 19.56, 17.55)
  inner.quadraticCurveTo(19.32, 33.17, 16.06, 47.86)
  inner.quadraticCurveTo(15.42, 51.12, 12.54, 51.58)
  inner.quadraticCurveTo(0, 55.529, -12.54, 51.58)
  inner.quadraticCurveTo(-15.42, 51.12, -16.06, 47.86)
  inner.quadraticCurveTo(-19.32, 33.17, -19.56, 17.55)
  inner.bezierCurveTo(-19.91, 6.37, -18.98, 1.46, -10.61, -2.03)
  inner.quadraticCurveTo(-6, -1.15, 0, -1.15)
  // Roll the trim into the same waist as the shell. Its upper shoulders
  // used to stand more than 2 mm proud when viewed from the back.
  const band = plate(frame, m.stripe, outer, [inner,naviOpening()], 5.26, 9.55, 0.155)
  band.name='3310 ivory insert'
  const { position: p, normal: n } = band.geometry.attributes
  const normal = new T.Vector3()
  function shoulderDrop(x,y) {
    const u=Math.abs(x)/(1-.147*(Math.max(0,y)/56.5)**2)
    return .118*Math.max(0,u-19.72)**2
      +.007*T.MathUtils.smoothstep(y,45,52)*Math.max(0,Math.abs(x)-11.32)**2
      +.089*Math.max(0,y-52.44)**2
  }
  for (let i = 0; i < p.count; i++) {
    const x=p.getX(i),y=p.getY(i),drop=shoulderDrop(x,y)
    p.setZ(i,p.getZ(i)-drop)
    normal.fromBufferAttribute(n, i)
    normal.x+=normal.z*(shoulderDrop(x+.01,y)-drop)*100
    normal.y+=normal.z*(shoulderDrop(x,y+.01)-drop)*100
    normal.normalize()
    n.setXYZ(i, normal.x, normal.y, normal.z)
  }
  // The five perforations share a shallow recessed vertical groove.
  const pocket=outline(0,44.87,3.238,15.81,1.57,1.201)
  // Light scatters more widely from the textured insert than from
  // the smoother stripe. Both inherit the colour of the fitted cover.
  const front=m.casing.clone()
  front.color=m.casing.color
  front.onBeforeCompile=shader=>{
    m.casing.onBeforeCompile(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float shoulder=smoothstep(21.,39.,localFinish.y);
      float dark=1.-smoothstep(.119,.374,diffuseColor.b);
      float crownLight=1.-smoothstep(.017,.312,abs(reflected.y-.401+.24*reflected.x));
      outgoingLight+=shoulder*(.007+.053*dark+.044*crownLight)*vec3(.75,.845,1.)*(1.+metal*detail*.485);
      #include <opaque_fragment>`)
  }
  front.customProgramCacheKey=()=> '3310-receiver-inlay'
  const inset=plate(frame,front,inner,[pocket],6.613,9.437,.159)
  // Tuck the receiver end under the rolled upper edge of the inlay.
  const crown=inset.geometry.attributes.position
  for(let i=0;i<crown.count;i++){
    const y=crown.getY(i)
    crown.setZ(i,crown.getZ(i)-.089*Math.max(0,y-52.44)**2)
  }
  inset.geometry.computeVertexNormals()
  const sign = group(frame, 0, 32.75, 9.44)
  slab(sign, m.seam, 0, 0, 14.88, 3.637, 0.51, -0.245, 0.162, 0.135)
  slab(sign, m.graphite, 0, 0, 14.483, 3.234, 0.371, 0.116, 0.219, 0.045)
  print(sign, nokiaMark(), 0, 0, 0.231, 12.754, 2.261)
  const port = group(frame, 0, 45.28, 9.438)
  port.userData.action = 'jack'
  const apertures = Array.from({length:5},(_, i) => outline(0, (i - 2) * 3.014, 2.212, 1.204, .602))
  cutOpening(shell,port,outline(0,-.41,3.146,15.76,1.52,1.166),1.38)
  plate(port,m.casing,outline(0,-.41,3.216,15.808,1.56,1.197),apertures,-.774,-.31,.123)
  for (let i = -2; i <= 2; i++) {
    const y = i * 3.014
    slab(port, m.hole, 0, y, 2.42, 1.72, 0.85, -1.439, -.726, .084)
  }
  // Sink the whole optical stack into the case. The STN face still
  // clears the blue support and retains its gap under the clear window.
  const screen = group(frame, 0, 13.84, -.317)
  screen.userData.action = 'slide'
  // The front moulding rolls up to the perimeter of the lens, hiding
  // the black side of the display stack. Keep its aperture, reflector,
  // and air gap unchanged.
  form(screen,m.casing,0,0,36.956,24.926,2.809,[
    [9.716,.032],[9.864,.139],[10.286,.536],[10.579,.84],
    [10.685,1.028],[10.664,1.16],[10.518,1.216],[9.741,1.216],
  ],{hole:true,exponent:2,steps:15}).name='3310 lens shoulder'
  slab(screen, m.joint, 0, 0, 34.97, 24.85, 2.22, 9.38, 9.754, 0.17, { bow: 0.67 })
  slab(screen, m.graphite, 0, 0, 34.52, 24.32, 1.94, 9.65, 9.801, 0.072, { bow: 0.63 })
  const pixels = display(screen, m, map, 0, 0, 11.049, 32.58, 20.51, { kind: 'stn', reflection: 1.61, depth:.422, border: 0.84, radius: 1.49, frame: m.black })
  // A slightly recessed cell under the clear window leaves the
  // stepped inner reveal visible when viewed from below or one side.
  pixels.position.z-=.032
  const window=pixels.parent.children.find(p=>p.material?.uniforms?.reflectionGain)
  window.material.fragmentShader=window.material.fragmentShader.replace('float direct = studio(ray);',`
    float d=ray.y-.311+.316*ray.x;
    float highlight=1.-smoothstep(.006,.086,abs(d));
    float direct=studio(ray)+highlight*3.5*smoothstep(.49,.92,ray.z);`)
    .replace('edgeLight * mix(1., .23, rib)','edgeLight * mix(.54, .16, rib)')
  // A tinted window over the passive matrix leaves the backlight visible.
  pixels.material.onBeforeCompile = shader => {
    // A weak displaced shadow on the reflector adds weight to the STN
    // dots at an angle, fading out when the green guide is illuminated.
    shader.fragmentShader = shader.fragmentShader.replace('1.-grid*.72','1.-grid*.502')
      .replace('#include <colorspace_fragment>', `
      vec2 shift=(vec2(-.19,.24)+.73*e.xy)/resolution;
      vec2 behind=p+shift;
      float mark=1.-textureGrad(pixels,vec2(behind.y,1.-behind.x),dFdx(sampleUV),dFdy(sampleUV)).r;
      // The reflector remains visible with no electrical drive. The
      // shadow of the driven dots and the lamp must both disappear.
      float powered=1.-unpowered.a;
      gl_FragColor.rgb*=1.-.217*mark*code.r*(1.-light)*smoothstep(.32,.82,e.z)*powered;
      gl_FragColor.rgb*=mix(vec3(.365,.364,.401),vec3(.98),light*powered);
      #include <colorspace_fragment>`)
  }
  h.glow = value => {
    pixels.material.uniforms.light.value = value
  }
  keymat(h, frame)
}

function removable(h, frame) {
  const { m } = h
  const back = group(frame)
  back.rotation.y = Math.PI
  const plastic = finish(0xd6d3ce, 0.56)
  const terminals = [-2.272, 2.062, 4.359, 8.683]
  const core=waist(slab(back, plastic, 0, 0, 46.75, 111.73, 7.96, 0.13, 3.83, 1.67, { bow: 1.46, sideSteps: 20 }))
  slab(back, m.silver, 0, 39.43, 39.17, 24.25, [6.34, 1.42], 3.58, 5.064, 0.674, { bow: 1.61 })
  print(back, nokiaMark('#918f8a'), 0, 36.08, 5.078, 14.02, 2.263)
  slab(back, m.seam, 0, 1.31, 40.67, 52.92, 2.82, 3.78, 4.302, 0.226)
  slab(back, plastic, 0, 1.31, 39.78, 51.75, 2, 4, 4.455, 0.19)
  for (const side of [-1,1]) {
    slab(back, m.white, side*20.71, 1.31, 2.42, 50.56, 1.03, 3.52, 6.54, .409)
    // The latches interrupt the thin white rails, leaving a dark slit
    // at the outside instead of dark tiles on the tops of the rails.
    for (const y of [-16.8,1.191,18.992])
      slab(back,m.seam,side*21.68,y,.564,4.99,.258,3.62,5.971,.182)
  }
  // The circles on the real label show battery polarity. Preserve
  // representative bars and omit the original serial number and IMEI.
  const tag=canvasMap(840,920,c=>{
    c.fillStyle='#eae8de'
    c.beginPath()
    c.roundRect(0,0,840,920,50)
    c.fill()
    c.globalCompositeOperation='destination-out'
    c.fill(new Path2D('M0 554L168 643V920H0Z'))
    c.globalCompositeOperation='source-over'
    c.fillStyle=c.strokeStyle='#29272a'
    c.lineWidth=5
    for(const x of [82,758]){
      c.beginPath()
      c.arc(x,65,27,0,2*Math.PI)
      c.stroke()
      c.fillRect(x-2.5,45,5,40)
      if(x<420)c.fillRect(x-20,62.5,40,5)
    }
    c.translate(0,920)
    c.rotate(-Math.PI/2)
    c.font='bold 46px Arial'
    c.fillText('NOKIA',372,92)
    c.font='bold 31px Arial'
    c.fillText('MOBILE PHONES',523,92)
    c.font='28px Arial'
    c.fillText('Type NHM-5NX    Model 3310',352,148)
    c.fillText('DISPLAY MODEL',456,203)
    c.font='bold 89px Arial'
    c.fillText('CE 168',456,347)
    c.fill(new Path2D('M84 309H197V362H84L59 335Z'))
    c.fillStyle='#eae8de'
    c.fill(new Path2D('M97 335L121 319V329H171V341H121V351Z'))
    c.fillStyle='#29272a'
    for(const [start,line,len] of [[114,426,141],[67,610,155]])
      for(let i=0;i<len;i++)
        c.fillRect(start+i*5.14,line,1.3+((i*7)%23)%4,91)
    c.font='bold 34px monospace'
    c.fillText('Code: 0000000',94,562)
    c.fillText('N O K I A    3 3 1 0',112,767)
  })
  print(back,tag,0,-1.205,4.47,37.04,42.36)
  const test=slab(back,m.graphite,-14.865,-10.93,6.47,6.49,1.61,4.23,4.53,.145)
  const p=test.geometry.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)-.407*p.getX(i))
  test.geometry.computeVertexNormals()
  for(const x of [-1,1])for(const y of [-1,1])
    disc(back,m.gold,-14.865+x*1.138,-10.93+y*1.153-x*.524,4.558,.951,.137)
  // A sprung SIM socket with two banks of three domed contacts.
  slab(back,m.graphite,0,-35.96,8.344,13.37,.374,3.79,4.73,.151)
  for(const side of [-1,1])for(const x of [-2.563,0,2.563]){
    const y=-35.96+side*3.783
    slab(back,m.black,x,y,2.192,4.912,.42,4.526,4.819,.1)
    slab(back,m.gold,x,y,1.101,3.605,.243,4.727,4.958,.109)
    form(back,m.gold,x,y,1.668,2.497,.816,[
      [4.89,.063],[4.975,0],[5.084,.059],[5.183,.19],[5.255,.432],[5.281,.659],
    ],{steps:10,exponent:2})
  }
  // Two curved moulded stops flank the contact block. The real SIM
  // clip has a short raised rib and a narrower folded centre tongue.
  const stop=new T.Path()
  stop.moveTo(7.161,-31.34)
  stop.bezierCurveTo(3.993,-33.57,4.018,-38.67,7.161,-40.58)
  stop.lineTo(14.329,-40.58)
  stop.quadraticCurveTo(13.087,-36.008,14.329,-31.34)
  stop.closePath()
  for(const side of [-1,1]){
    const jaw=plate(back,plastic,stop,[],3.567,4.351,.183)
    jaw.scale.x=side
  }
  slab(back,m.black,3.144,24.609,15.92,4.274,.895,4.126,4.79,.267)
  for(const [i,x] of terminals.entries())
    slab(back,m.gold,x,24.6,.92,3.81,.45,4.52,5.329,.328).name='Battery spring '+i

  // The lower clip is a single formed strip with rounded pressure
  // points at both ends. No exposed screw heads in this compartment.
  const clip=new T.Path()
  clip.moveTo(-14.52,-48.83)
  clip.lineTo(-9.66,-44.496)
  clip.lineTo(9.66,-44.496)
  clip.lineTo(14.52,-48.83)
  clip.bezierCurveTo(16.39,-51.03,13.38,-54.28,11.02,-52.09)
  clip.lineTo(7.18,-47.223)
  clip.lineTo(-7.18,-47.223)
  clip.lineTo(-11.02,-52.09)
  clip.bezierCurveTo(-13.38,-54.28,-16.39,-51.03,-14.52,-48.83)
  plate(back,finish(0x938674,.341,.547),clip,[],3.61,4.286,.137)
  for(const x of [-12.94,12.94])
    slab(back,m.white,x,-50.497,3.646,3.646,1.81,4.123,4.993,.406)
  slab(back,m.metal,0,-45.82,13.192,1.116,.517,4.181,4.579,.187)
  const tongue=new T.Path()
  tongue.moveTo(-3.865,-47.053)
  tongue.quadraticCurveTo(-2.788,-47.461,-2.304,-52.77)
  tongue.lineTo(2.304,-52.77)
  tongue.quadraticCurveTo(2.788,-47.461,3.865,-47.053)
  tongue.closePath()
  const retainer=plate(back,finish(0x88837b,.387,.53),tongue,[],3.729,4.286,.071)
  const flat=retainer.geometry
  retainer.geometry=new TessellateModifier(.568,9).modify(flat)
  flat.dispose()
  const {position:strip,normal:stripNormal}=retainer.geometry.attributes
  for(let i=0;i<strip.count;i++){
    const t=T.MathUtils.clamp((-strip.getY(i)-47.15)/5.68,0,1)
    strip.setZ(i,strip.getZ(i)+.542*Math.sin(Math.PI*t))
    stripNormal.setY(i,stripNormal.getY(i)+stripNormal.getZ(i)*.542*Math.PI*Math.cos(Math.PI*t)/5.68)
  }
  retainer.geometry.normalizeNormals()

  // The back cover carries a fine moulded grain. Avoid the hard
  // reflections that belong on the small clear window on the front.
  const rearPlastic=finish(0xffffff,.334,.109)
  rearPlastic.color=m.casing.color
  rearPlastic.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 rearPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      rearPoint=position;`)
    shader.fragmentShader='varying vec3 rearPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      const float frequency=12.75;
      vec3 p=fract(floor(rearPoint*frequency)*vec3(.1031,.1327,.1627));
      p+=dot(p,p.zxy+27.217);
      float grit=fract((p.x+p.y)*p.z)-.5;
      float fade=1.-smoothstep(1.6,5.7,length(fwidth(rearPoint))*frequency);
      // A broad softbox only catches the roll into the end walls.
      // Keep the large gripping area free from a mirror-like stripe.
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float shoulder=smoothstep(.445,.673,ray.y)*(1.-smoothstep(.704,.899,ray.y));
      float edge=1.-smoothstep(.006,.071+fwidth(ray.x),abs(ray.x+.745-.068*ray.y));
      float sheenStrip=.129*shoulder*(1.-smoothstep(.21,.89,abs(ray.x)))+.031*edge;
      outgoingLight=(outgoingLight+vec3(.91,.937,1.)*sheenStrip)*(1.+.488*grit*fade);
      ${mouldedHighlights}
      #include <opaque_fragment>`)
  }
  const cover = group(back)
  cover.userData.action = 'slide'
  const coverSkin=waist(
    form(
      cover,
      rearPlastic,
      0,
      0,
      47.88,
      112.36,
      8.12,
      [
        // Return across the underside first. This concave section leaves
        // room for the battery, contact springs and rails inside the lid.
        [8.904, 5.216],
        [8.859, 4.194],
        [8.182, 3.012],
        [7.051, 1.923],
        [6.218, 1.54],
        [4.83, 1.026],
        [1.032, .714],
        [.685, .624],
        [0.62, 0.344],
        [0.86, 0.082],
        [1.443, 0.008],
        [4.906, 0.36],
        [6.93, 1.22],
        [8.23, 2.56],
        [9.143, 4.56],
        [9.667, 7.14],
        [9.739, 8.012],
      ],
      { steps: 16, sideSteps: 20, bow: 2.03 },
    ),
  )
  const padHeight = 5.329
  const batterySurface = 3.45
  const inside = group(cover, 0, 0, padHeight + batterySurface)
  inside.name = 'Battery seated against four spring contacts'
  inside.rotation.y = Math.PI
  waist(slab(inside, m.graphite, 0, 1.363, 37.2, 98.274, 6.11, -.413, .097, .211, { bow: 1.965, sideSteps: 20 }))
  slab(inside, m.joint, 0, 2.1, 38.81, 52.16, 2.326, 0.068, 0.49, 0.2)
  const pack = group(inside)
  pack.name = 'Removable battery'
  slab(pack,plastic,0,2.06,37.62,50.74,1.644,.26,3.196,.414)
  // The two middle terminals share a rectangular reveal. The thin
  // insulating side rails stay below the four contact surfaces.
  const pockets=[[-terminals[0],1.93],[-(terminals[1]+terminals[2])*.5,4.256],[-terminals[3],1.93]]
  plate(pack,finish(0xe2e0d7,.517),outline(0,2.06,34.161,50.445,1.137),
    pockets.map(([x,w])=>outline(x,24.6,w,4.117,.189)),3.143,3.349,.065)
  for(const [x,w] of pockets)
    slab(pack,m.joint,x,24.6,w,4.122,.183,3.177,3.247,.022)
  const label=canvasMap(1170,392,c=>{
    c.fillStyle='#f2f1eb'
    c.fillRect(0,0,1170,392)
    c.fillStyle='#363633'
    c.font='900 68px Arial';c.fillText('NOKIA',31,122,241)
    c.font='italic bold 37px Arial';c.fillText('BMC-3',83,170);c.fillText('3.6V',99,212)
    c.font='33px Arial';c.textAlign='center'
    c.fillText('RECHARGEABLE  NI-MH  BATTERY',688,112)
    c.fillText('DISPLAY MODEL',688,166)
    c.fillText('NOKIA  3310',688,208)
    for(let i=0;i<141;i++)c.fillRect(267+i*5.76,252,1.31+((i*43)%13)%4,71)
    c.font='27px monospace';c.fillText('BMC-3    0 0 0 0 0 0 0 0 0',654,362)
  })
  const decal=print(pack,label,0,.511,3.362,43.395,14.54,-Math.PI/2)
  decal.material.dispose()
  decal.material=finish(0xffffff,.527,.018,{map:label})
  for(const s of [-1,1]){
    const mark=canvasMap(94,94,c=>{
      c.strokeStyle=c.fillStyle='#434341'
      c.lineWidth=5
      c.beginPath();c.arc(47,47,40,0,2*Math.PI);c.stroke()
      c.fillRect(44,16,6,62)
      if(s<0)c.fillRect(16,44,62,6)
    })
    print(pack,mark,9.91*s,20.104,3.363,2.49,2.49)
  }
  for (let i = 0; i < 4; i++) slab(pack, m.gold, -terminals[i], 24.6, 1.321, 3.381, 0.109, 3.21, batterySurface, 0.117).name = 'Battery pad ' + i
  for (const s of [-1, 1])
    for (let i = -1; i <= 1; i++) slab(inside, m.seam, s * 19.14, 2.1 + i * 17.34, .88, 5.194, .33, 0.268, 1.895, 0.557)
  slab(inside, m.white, 0, -45.324, 10.65, 13.77, [2.45, 3.45], 0.02, 2.036, 0.639)
  for (const x of [-2.71, 2.71]) disc(inside, m.seam, x, -41.92, 2.117, 1.33, 0.3)

  const outer = group(cover)
  // The rear nameplate has a fine rolled rim and a low arched upper
  // edge. Keep the dark insert inside the rim instead of on top of it.
  const nameplate = {curve:x=>-.0046*x*x, steps:14}
  slab(outer,m.joint,0,36.43,18.67,6.92,1.78,9.46,9.795,.188,nameplate)
  slab(outer,m.metal,0,36.43,18.35,6.58,1.68,9.57,9.862,.133,nameplate)
  slab(outer,finish(0x393736,.31,.352),0,36.43,17.91,6.10,1.4,9.745,9.88,.067,nameplate)
  print(outer,nokiaMark(),0,36.34,9.896,15.24,2.85)
  const crown=waist(
    form(
      outer,
      rearPlastic,
      0,
      -8.94,
      39.89,
      77.47,
      [10.95, 6.24],
      [
        [8.924, 0.73],
        [8.956, 0.077],
        [9.757, 0.474],
        [10.054, 1.49],
        [10.382, 3.18],
        [10.553, 5.58],
        // Sample the taper towards the catch before closing the face.
        // A single triangle fan here pinches the reflection into a V.
        ...Array.from({length:9},(_,i)=>[10.56,5.81+.198*i,{height:74-3.89*i}]),
      ],
      { bow: 1.318, sideSteps: 16 },
    ),
  )
  // Blend the raised thumb area back into the lid above the catch.
  const relief=crown.geometry.attributes.position
  for(let i=0;i<relief.count;i++) {
    const y=-relief.getY(i)
    const t=T.MathUtils.smootherstep(y,14.15,33.2)
    const z=relief.getZ(i)
    relief.setZ(i,z-t*Math.max(0,z-9.727)-.306*T.MathUtils.smootherstep(y,32,38))
  }
  crown.geometry.computeVertexNormals()
  // Recess the release button into the curved skirt. A flat block at
  // the original height projected past the case in the socket view.
  const recess=group(outer,0,-50.554,10)
  const opening=outline(0,0,15.076,4.037,1.82,1.15)
  // The top edge of the release arches gently into the blue cover.
  // Follow the same arc in the aperture, backing and moulded button.
  const top=opening.curves.findIndex(c=>c.isLineCurve&&c.v1.x>c.v2.x)
  const {v1,v2}=opening.curves[top]
  const rise=.612
  opening.curves[top]=new T.QuadraticBezierCurve(v1,new T.Vector2(0,v1.y+2*(rise+.041)),v2)
  cutOpening(coverSkin,recess,opening,1.929)
  for(const part of recess.children)part.material=m.joint
  const arch=(x,y)=>rise*Math.max(0,1-(x/5.718)**2)*T.MathUtils.smoothstep(y,-1.45,1.72)
  slab(outer,m.joint,0,-50.554,15.135,4.101,[1.826,1.16],7.904,8.277,.126,{curve:arch})
  const release=slab(outer,polish(finish(0xe0ded5,.299,.184),.535,.082),0,-50.554,
    14.447,3.505,[1.513,1.032],8.092,9.219,.272,{steps:16,sideSteps:12,curve:arch})
  release.name='3310 battery release'
  const latch=release.geometry.attributes.position
  for(let i=0;i<latch.count;i++){
    const x=latch.getX(i),y=latch.getY(i),z=latch.getZ(i)
    const roll=.273*y-.032*y*y-.00361*x*x
    latch.setZ(i,z+roll*T.MathUtils.smoothstep(z,8.282,8.909))
  }
  release.geometry.computeVertexNormals()
  // Pull away first, then turn the detached cover over so both sides
  // can be examined together. The latch and contact pad stay attached.
  h.slide = value => {
    const t = 1 - value,
      spread = T.MathUtils.smootherstep(t, 0.23, 0.79)
    frame.position.x = -25.63 * spread
    const lift = Math.sin(Math.PI * t)
    // Lift the cover before unseating the contact pads. Nest the pack
    // inside the detached lid for the final exploded view.
    pack.position.z = 16.84 * lift * (1 - T.MathUtils.smootherstep(t, .109, .226))
    cover.position.set(-51.26 * spread, -4.2 * lift * spread, 16.84 * lift)
    cover.rotation.y = Math.PI * T.MathUtils.smootherstep(t, 0.69, 1)
  }
  return {core,cover,coverSkin}
}

function powerKey(frame,shell,m,{core,cover,coverSkin}){
  // The button bridges the mould split, and stays on the chassis
  // when the rear cover lifts away. Each shell carries its own return.
  const top=group(frame,0,56.16,-.185)
  top.rotation.x=-Math.PI/2
  top.userData.action='jack'
  top.name='3310 power seat'
  const rearCut=group(cover,0,56.16,.185)
  rearCut.rotation.y=Math.PI
  rearCut.rotateX(-Math.PI/2)
  const widen=x=>1+.491*(1-(x/10.69)**2)
  const points=[]
  for(const curve of outline(0,0,21.38,4.327,2.14).curves){
    for(const v of curve.getPoints(16).slice(0,-1))
      points.push(new T.Vector2(v.x,v.y*widen(v.x)))
  }
  const aperture=new T.Path([...points,points[0]])
  cutOpening(shell,top,aperture,1.981,m.joint)
  cutOpening(core,top,aperture,1.974,m.joint)
  cutOpening(coverSkin,rearCut,aperture,1.053,m.joint)
  const crown=(x,y)=>.443-.00479*x*x-.054*y
  function arch(part) {
    const old=part.geometry
    part.geometry=new TessellateModifier(1.11,7).modify(old)
    old.dispose()
    const {position,normal}=part.geometry.attributes
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i)*widen(x)
      position.setY(i,y)
      position.setZ(i,position.getZ(i)+crown(x,y))
      normal.setXY(i,normal.getX(i)+.00958*x*normal.getZ(i),
        normal.getY(i)/widen(x)+.054*normal.getZ(i))
    }
    part.geometry.normalizeNormals()
    return part
  }
  // Close the reveal behind the moving return. Its exposed edge sits
  // deeper than the rear wall even where the case curves away.
  arch(slab(top,m.joint,0,0,21.88,4.836,2.218,-2.988,-2.41,.092))
    .name='3310 recessed switch floor'
  // Leave the moving rear return clear of the backing as well as the cap.
  arch(slab(top,m.joint,0,0,21.14,4.121,2.035,-2.524,-.897,.108)).name='3310 power backing'
  const rubber=finish(0x222123,.552,.019)
  arch(form(top,rubber,0,0,20.994,3.958,1.936,[
    [-1.359,.135],[-.802,.021],[-.411,0],[-.218,.057],[-.069,.184],
    [-.018,.324],[0,.576],[0,.748],
  ],{exponent:2,steps:14})).name='3310 rubber power key'
  // The on/off mark is embossed near the right end, viewed with the
  // screen upwards. Its short vertical stroke lies inside the circle.
  const icon=group(top,-6.297,.118,crown(-6.297,.118))
  icon.rotation.set(-.054,-.06,0)
  torus(icon,rubber,0,0,.015,1.337,.112)
  slab(icon,rubber,0,0,.341,1.528,.164,-.085,.133,.089)
}

// The parting line runs down the middle until the lower key rows.
// There it turns towards the back. Move both edges by the same amount
// before cutting the socket aperture, leaving the main board in place.
function lowerShell(frame,cover,coverSkin) {
  const shift=(x,y)=>2.161*T.MathUtils.smoothstep(-y,8.54,21.4)*T.MathUtils.smoothstep(Math.abs(x),15,20)
  for(const [part,side] of [[frame,-1],[coverSkin,1]]){
    const p=part.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const k=1-T.MathUtils.smoothstep(z,.674*side,5.657)
      p.setZ(i,z+side*k*shift(x,y))
    }
    part.geometry.computeVertexNormals()
  }
  // Roll the release, its pocket and the outer skin together. The
  // lower SIM contact block and battery terminals stay on their datum.
  cover.updateWorldMatrix(true,true)
  const inverse=cover.matrixWorld.clone().invert()
  const point=new T.Vector3(),n=new T.Vector3()
  const roll=(y,z)=>1.435*T.MathUtils.smoothstep(-y,24.79,55.25)*T.MathUtils.smoothstep(z,5.323,8.237)
  cover.traverse(part=>{
    if(!part.isMesh)return
    const local=inverse.clone().multiply(part.matrixWorld),back=local.clone().invert()
    const raw=part.geometry
    const bounds=new T.Box3().setFromBufferAttribute(raw.attributes.position).applyMatrix4(local)
    if(bounds.max.z<5.323||bounds.min.y>-24.79)return
    if(bounds.max.y-bounds.min.y>16){
      // Subdivide long triangles on the compound bend so the skirt
      // doesn't lift through the thumb panel above it.
      part.geometry=new TessellateModifier(4.46,9).modify(raw.scale(.0625,1,.125)).scale(16,1,8)
      raw.dispose()
    }
    const {position:p,normal}=part.geometry.attributes
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i).applyMatrix4(local)
      const {y,z}=point,d=roll(y,z)
      if(d<=0)continue
      point.z-=d
      point.applyMatrix4(back)
      p.setXYZ(i,point.x,point.y,point.z)
      n.fromBufferAttribute(normal,i).transformDirection(local)
      n.z/=1.-(roll(y,z+.001)-d)*1000
      n.y+=n.z*(roll(y+.001,z)-d)*1000
      n.transformDirection(back)
      normal.setXYZ(i,n.x,n.y,n.z)
    }
    part.geometry.computeBoundingSphere()
    part.geometry.computeBoundingBox()
    for(const a of [p,normal])a.needsUpdate=true
  })
  if(!coverSkin.geometry.index){
    const points=coverSkin.geometry.attributes.position
    coverSkin.geometry.setIndex(Array.from({length:points.count},(_,i)=>i))
  }
}

// The connector moulding stays on the chassis when the rear shell
// lifts away. Its lower return sits inside a matching cut in that lid.
function bottomMoulding(foot,shell,{core,cover,coverSkin},m) {
  foot.name='3310 connector assembly'
  coverSkin.name='3310 rear shell'
  const opening=outline(0,-1.39,42.184,10.492,2.964,2.833)
  const rear=group(cover,0,-56.383,-3.328)
  rear.quaternion.copy(foot.quaternion).premultiply(
    new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI))
  cutOpening(shell,foot,opening,7.77,m.joint)
  cutOpening(core,foot,opening,7.77,null)
  cutOpening(coverSkin,rear,opening,7.77,m.joint)
  const plastic=finish(0xd3d1c9,.431,.028)
  const step=new T.Path()
  step.moveTo(13.519,-5.789)
  step.bezierCurveTo(20.14,-5.789,20.836,-4.904,20.836,-2.361)
  step.lineTo(20.836,.895)
  step.quadraticCurveTo(20.81,1.343,20.303,1.396)
  step.lineTo(18.048,1.396)
  step.lineTo(18.048,3.175)
  step.quadraticCurveTo(18.048,3.581,17.518,3.581)
  step.lineTo(13.519,3.581)
  step.closePath()
  const shoulder=new T.Path()
  shoulder.moveTo(18.386,1.731)
  shoulder.lineTo(20.631,1.731)
  shoulder.quadraticCurveTo(20.325,3.374,18.386,3.578)
  shoulder.closePath()
  // Follow the roll of the waist. A shallow thumb recess falls
  // between the narrow upper shoulder and the end of each return.
  const depth=(x,y)=>{
    const side=Math.max(0,x-13.43)
    const rise=T.MathUtils.smoothstep(y,-.149,3.637)
    const dip=T.MathUtils.smoothstep(x,17.583,18.69)*T.MathUtils.smoothstep(y,-2.58,-.625)
    return -.964-.039*side-.067*side*side-.912*rise-.681*dip
  }
  const modifier=new TessellateModifier(.655,10)
  for(const s of [-1,1])for(const cap of [false,true]){
    const cheek=plate(foot,cap?m.casing:plastic,cap?shoulder:step,[],-2.064,0,cap?.103:.143)
    const raw=cheek.geometry
    cheek.geometry=modifier.modify(raw)
    raw.dispose()
    const {position:p,normal:n}=cheek.geometry.attributes
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),d=depth(x,y)
      p.setZ(i,p.getZ(i)+d)
      n.setXY(i,n.getX(i)-n.getZ(i)*(depth(x+.01,y)-d)*100,
        n.getY(i)-n.getZ(i)*(depth(x,y+.01)-d)*100)
    }
    cheek.geometry.normalizeNormals()
    cheek.scale.x=s
    cheek.name='3310 connector '+(cap?'shoulder ':'return ')+s
  }
  slab(foot,plastic,0,-4.987,26.354,1.919,.237,-4.22,-.982,.124,
    {curve:x=>.109*(x/13.177)**2}).name='3310 lower catch'
  slab(foot,finish(0x999791,.515),0,-3.66,26.406,.873,.27,-3.05,-1.349,.15)
  slab(foot,m.hole,0,-1.39,42.104,10.435,2.99,-7.91,-7.49,.073)
}

function createPhone(map) {
  const h = chassis(),
    { root, m } = h
  m.casing.roughness = 0.407
  m.casing.metalness = 0.12
  m.stripe.metalness = 0.105
  m.stripe.roughness = .358
  polish(m.casing, 0.174, 0.28)
  // The injection-moulded case has a broader, coarser stipple than
  // the smooth ivory inlay. Band-limit it at the silhouette.
  const finishCase = m.casing.onBeforeCompile
  m.casing.onBeforeCompile = shader => {
    finishCase(shader)
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float frequency=mix(5.43,12.31,1.-smoothstep(-53.,-44.,localFinish.y));
      vec3 cell = floor(localFinish * frequency);
      vec3 noise = fract(cell * vec3(.1031,.1030,.0973));
      noise += dot(noise,noise.zyx+31.32);
      float grain = fract((noise.x+noise.z)*noise.y)-.5;
      float fade = 1. - smoothstep(.97,3.3,length(fwidth(localFinish))*frequency);
      outgoingLight *= 1. + grain * fade * .227;
      ${mouldedHighlights}
      #include <opaque_fragment>`)
  }
  m.casing.customProgramCacheKey = () => '3310-shell-grain'
  polish(m.stripe, 0.28, 0.12)
  m.silver.roughness=.293
  m.silver.metalness=.497
  polish(m.silver, .71, .134)
  const frame = group(root)
  const shell = waist(
    form(
      frame,
      m.casing,
      0,
      0,
      48,
      113,
      8.13,
      [
        [-0.622, 0.431],
        [-0.449, 0.142],
        [0.056, 0],
        [2.894, 0.136],
        [5.982, 0.859],
        [7.73, 1.923],
        [8.66, 3.384],
        [9.033, 4.35],
        [9.139, 5.203],
      ],
      { bow: 2.19, steps: 16, sideSteps: 20 },
    ),
  )
  const rear=removable(h,frame)
  lowerShell(shell,rear.cover,rear.coverSkin)
  powerKey(frame,shell,m,rear)
  const foot = group(frame, 0, -56.383, 3.328)
  foot.rotation.x = Math.PI / 2
  foot.userData.action = 'top'
  // Viewed with the keys above the sockets, two exposed plated strips
  // separate the round charger from the smaller headset jack.
  const contacts=[-4.791,-1.94]
  const audioX=2.269,micX=8.159
  bottomMoulding(foot,shell,rear,m)
  const insertMaterial=finish(0xb2b1a7,.497,.137)
  insertMaterial.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 connectorPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nconnectorPoint=position;')
    shader.fragmentShader='varying vec3 connectorPoint;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float distanceToMic=length(connectorPoint.xy-vec2(8.159,-.071));
        float inner=1.-smoothstep(.663,.808,distanceToMic);
        float shade=1.-smoothstep(2.57,3.121,connectorPoint.z);
        outgoingLight*=mix(1.,.017,inner*shade);
        #include <opaque_fragment>`)
  }
  const micHole=new T.Path(circle(micX,-.071,.773).getPoints(56))
  const insert=plate(
    foot,
    insertMaterial,
    outline(0, .132, 26.54, 6.912, .298),
    [circle(-8.8,0,2.063),...contacts.map(x=>outline(x,.077,2.137,4.864,.16)),
      circle(audioX,0,1.57),micHole],
    -4.29,
    -1.068,
    .101,
  )
  insert.name='3310 connector insert'
  // The casing rolls towards the front and rear at both ends of
  // the insert. Keep the sockets and exposed contacts on their datum.
  const raw=insert.geometry
  insert.geometry=new TessellateModifier(.83,16).modify(raw.scale(1,.5,.125)).scale(1,2,8)
  raw.dispose()
  const pos=insert.geometry.attributes.position,norm=insert.geometry.attributes.normal
  const lip=(x,y)=>T.MathUtils.smoothstep(Math.abs(x),11.28,13.354)
    *(.232-.05*(y+.434)-.178*Math.max(0,y+.434))
    -.273*T.MathUtils.smoothstep(y,2.525,3.568)
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), y=pos.getY(i), d=lip(x,y)
    pos.setZ(i,pos.getZ(i)+d)
    norm.setXY(i,norm.getX(i)-norm.getZ(i)*(lip(x+.01,y)-d)*100,
      norm.getY(i)-norm.getZ(i)*(lip(x,y+.01)-d)*100)
  }
  insert.geometry.normalizeNormals()
  const plating=finish(0xe1b566,.213,.712,{envMapIntensity:1.43})
  plating.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float stripe=1.-smoothstep(.023,.198+fwidth(ray.y),abs(abs(ray.y)-.694));
      outgoingLight+=vec3(.464,.361,.198)*stripe*smoothstep(.15,.74,ray.z);
      #include <opaque_fragment>`)
  }
  // Extrude the folded section across the width of the strip. The
  // front is continuous, with a short return into the recess at each end.
  const fold=new T.Path()
  fold.moveTo(-1.969,-1.693)
  fold.lineTo(1.969,-1.693)
  fold.lineTo(1.969,-1.373)
  fold.quadraticCurveTo(1.948,-1.094,1.671,-1.151)
  fold.lineTo(1.441,-1.23)
  fold.lineTo(-1.441,-1.23)
  fold.lineTo(-1.671,-1.151)
  fold.quadraticCurveTo(-1.948,-1.094,-1.969,-1.373)
  fold.closePath()
  for(const [i,x] of contacts.entries()){
    slab(foot,m.joint,x,.077,2.148,4.902,.16,-4.36,-1.543,.064)
    const pad=plate(foot,plating,fold,[],-.888,.888,.038)
    pad.quaternion.setFromAxisAngle(new T.Vector3(1,1,1).normalize(),2*Math.PI/3)
    pad.position.set(x+pad.position.z,.077,0)
    pad.scale.x=1.132
    pad.name='3310 exposed strip '+i
  }
  const bores = group(foot, 0, 0, -1.178)
  const contact=finish(0x886e47,.453,.592,{envMapIntensity:.632})
  socket(bores, {...m,rim:contact,gold:contact}, -8.8, 0, 1.798, true)
  for(const pin of bores.children[0].children){
    if(pin.material!==contact)continue
    pin.scale.x=pin.scale.y=.862
  }
  socket(bores, m, audioX, 0, 1.332)
  disc(bores,acousticCloth(),micX,-.071,-1.486,.985,.363).name='3310 microphone cloth'
  face(h, frame, map, shell)
  return h
}

export const handset = {
  id: '3310',
  brand: 'Nokia',
  model: '3310',
  series: 'Classic',
  pixels: [84, 48],
  accent: '#355483',
  createPhone,
  standby: mode,
  mode,
  controlIcon: 'turn',
  detailIcons: ['screen', 'turn'],
  hint: '点击屏幕拆开后盖和电池，输入数字可点亮绿色单色屏。',
  finishes: [
    { name: '深海蓝', color: '#24365c', stripe: '#eeeae0' },
    { name: '冰川蓝', color: '#84cada', stripe: '#1b365e' },
    { name: '炭灰', color: '#383b44', stripe: '#c0c5c6' },
  ],
  home: { pitch: -0.138, yaw: 0.366, roll: -0.167, zoom: 1.119 },
  states: [
    { value: 1, label: '装回后盖', yaw: 0.366, roll: -0.167 },
    { value: 0, label: '拆开后盖', yaw: Math.PI - 0.057, roll: 0, zoom: 0.82, keypad: false },
  ],
  views: {
    lcd: { y: 13.84, z: 10, width: 49, height: 38 },
    keypad: { y: -33.56, z: 10.33, width: 54, height: 52 },
    navigation: { y: -6, z: 10.324, width: 52, height: 39 },
    top: { pitch: -1.499, y: -54, z: 2.46, width: 46, height: 33, label: '底部接口' },
    jack: { pitch: 0.47, y: 44, z: 8.46, width: 46, height: 39, label: '听筒' },
    adapter: { yaw: Math.PI, x: -25.63, y: -2, z: -5.76, width: 55, height: 64, label: '电池仓', open: 0 },
  },
}
