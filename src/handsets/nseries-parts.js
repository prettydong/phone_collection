// Shared stock for the 3310, 7280, 7610 and 8800. Shell geometry and key
// placement stay model-specific. All dimensions below are millimetres.
import * as T from 'three'
import { group, slab, mesh, disc, torus, finish, canvasMap, print } from '../parts.js'
import { circle, outline, plate } from '../openings.js'
import { panel, lens } from '../handset.js'

export function chassis() {
  const root = new T.Group()
  const m = {
    casing: finish(0xffffff, 0.375, 0.13),
    stripe: finish(0xffffff, 0.32, 0.22),
    black: finish(0x101117, 0.28, 0.24),
    glossy: finish(0x0a0b10, 0.17, 0.51),
    graphite: finish(0x292d36, 0.425, 0.21),
    joint: finish(0x17181e, 0.61, 0.02),
    hole: new T.MeshBasicMaterial({ color: 0x020305 }),
    seam: finish(0x47484f, 0.39, 0.32),
    metal: finish(0xabb0b7, 0.38, 0.51),
    silver: finish(0xd0d2d3, 0.334, 0.3),
    rim: finish(0xe4e8f1, 0.182, 0.85),
    white: finish(0xefefed, 0.318, 0.082),
    gold: finish(0xe4b66e, 0.327, 0.57),
    optic: finish(0x141835, 0.143, 0.555),
    glint: finish(0x7391d5, 0.23, 0.4),
  }
  function paint({ color, stripe }) {
    m.casing.color.set(color)
    m.stripe.color.set(stripe || color)
  }
  return { root, m, buttons: new Map(), navLights: [], paint, slide() {} }
}

export function key(h, parent, id, x = 0, y = 0, material = null, depth = 0.136) {
  const node = group(parent, x, y)
  node.name = id
  node.userData.action = id
  if (id) h.buttons.set(id, { key: node, material, depth, until: 0 })
  return node
}

export function legend(parent, label, x, y, z, w, height, color = '#fff', weight = 600, angle = 0) {
  const map = canvasMap(384, 180, (c, W, H) => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = weight + ' 146px Arial, sans-serif'
    c.fillStyle = color
    c.translate(W / 2, H * 0.535)
    c.scale((W - 28) / c.measureText(label).width, 1)
    c.fillText(label, 0, 0)
  })
  return print(parent, map, x, y, z, w, height, angle)
}

export function lit(h, label, glow = 0xa6ddff) {
  const mat = finish(0xffffff, 0.47, 0.01, {
    map: label.material.map,
    transparent: true,
    depthWrite: false,
    emissive: glow,
    emissiveIntensity: 0,
  })
  label.material.dispose()
  label.material = mat
  h.navLights.push(mat)
  return label
}

export function jewel(parent, m, x, y, z, r = 4) {
  const bezel = group(parent, x, y, z)
  disc(bezel, m.black, 0, 0, 0.03, r, 0.26)
  torus(bezel, m.rim, 0, 0, 0.17, r * 0.931, r * 0.058)
  for (const f of [0.81, 0.69, 0.57]) torus(bezel, m.graphite, 0, 0, 0.165, r * f, r * 0.041)
  disc(bezel, m.optic, 0, 0, 0.229, r * 0.491, 0.111)
  disc(bezel, m.hole, 0, 0, 0.292, r * 0.253, 0.059)
  disc(bezel, m.glint, -r * 0.21, r * 0.24, 0.338, r * 0.104, 0.048)
  disc(bezel, m.white, -r * 0.078, r * 0.32, 0.342, r * 0.048, 0.032)
  return bezel
}

// Charger's centre pin and the contact springs of the neighbouring AV
// jack are recessed. The caller supplies the cutout in its own shell.
export function socket(frame, m, x, y, r, pin = false) {
  const plug = group(frame, x, y)
  plate(plug, m.graphite, circle(0, 0, r + 0.675), [circle(0, 0, r + 0.018)], -3.78, 0.042, 0.067)
  torus(plug, m.black, 0, 0, 0.059, r + 0.037, 0.089)
  const tube = new T.CylinderGeometry(r, r, 4.23, 48, 1, true).rotateX(Math.PI / 2)
  mesh(plug, tube, new T.MeshBasicMaterial({ side: T.BackSide, color: 0x050407 }), 0, 0, -2.15)
  disc(plug, m.hole, 0, 0, -4.28, r + 0.12, 0.129)
  if (pin) {
    disc(plug, m.rim, 0, 0, -2.76, r * 0.183, 3.126)
    disc(plug, m.gold, 0, 0, -1.18, r * 0.156, 0.156)
  } else
    for (const [angle, z] of [
      [1.37, -0.61],
      [3.6, -1.04],
      [5.56, -2.2],
    ]) {
      const spring = group(plug, 0, 0, z)
      spring.rotation.z = angle
      slab(spring, m.gold, r - 0.035, 0, 0.11, 0.423, 0.04, -1.21, 0.105, 0.038)
    }
}

// Native LCD sampling for early reflective, single-colour panels and
// emissive OLEDs. They have different off-axis behaviour from a TFT.
function customDisplay(parent, map, w, h, kind) {
  const material = new T.ShaderMaterial({
    uniforms: {
      pixels: { value: map },
      resolution: { value: new T.Vector2(map.image.height, map.image.width) },
      mono: { value: kind === 'stn' },
      light: { value: 0 },
      unpowered: { value:new T.Vector4(0,0,0,0) },
    },
    vertexShader: `
      varying vec2 p;
      varying vec3 eye;
      void main() {
        vec4 mv=modelViewMatrix*vec4(position,1.);
        eye=-mv.xyz*mat3(modelViewMatrix);
        p=uv;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform sampler2D pixels;
      uniform vec2 resolution;
      uniform bool mono;
      uniform float light;
      uniform vec4 unpowered;
      varying vec2 p;
      varying vec3 eye;
      void main(){
        vec3 e=normalize(eye);
        vec2 xy=p*resolution;
        vec2 cell=fract(xy)-.5;
        vec2 footprint=max(fwidth(xy),vec2(.001));
        vec2 blend=sign(cell)*max(vec2(0.),.5-(.5-abs(cell))/min(footprint,vec2(1.)));
        vec2 uv=(floor(xy)+.5+blend)/resolution;
        vec2 sampleUV=vec2(p.y,1.-p.x);
        vec3 code=textureGrad(pixels,vec2(uv.y,1.-uv.x),dFdx(sampleUV),dFdy(sampleUV)).rgb;
        vec2 edges=smoothstep(.414-.5*footprint,.414+.5*footprint,abs(cell));
        float grid=max(edges.x,edges.y)*(1.-smoothstep(.28,.84,max(footprint.x,footprint.y)));
        vec3 color;
        if(mono) {
          vec3 polarizer=mix(vec3(.389,.506,.277),vec3(.629,.954,.228),light);
          float contrast=smoothstep(.12,.88,e.z+.27*e.y);
          float ink=(1.-code.r)*contrast*(1.-grid*.72);
          color=mix(polarizer,vec3(.006,.014,.023),ink);
          color*=.91+.07*e.z+.08*light*cos(p.x*12.);
        } else {
          color=pow(code,vec3(2.2))*(1.-.285*grid)*mix(vec3(.36,.61,.82),vec3(1.),smoothstep(.05,.76,e.z));
        }
        // A reflective STN keeps a pale backing when drive and lamp
        // are off. The OLED behind dark glass returns only stray light.
        float tilt=1.-clamp(e.z,0.,1.);
        float sky=smoothstep(-.34,.48,.71*e.y+.61*(p.y-.5)-.21*(p.x-.5));
        vec3 idle=unpowered.rgb*(.83+.31*sky);
        if(mono) idle*=1.-.32*tilt+.085*e.y;
        else idle+=vec3(.07,.083,.097)*pow(tilt,3.);
        gl_FragColor=vec4(mix(color,idle,unpowered.a),1.);
        #include <colorspace_fragment>
      }`,
    toneMapped: false,
  })
  return mesh(parent, new T.PlaneGeometry(w, h), material, 0, 0, -1.17)
}

export function display(
  parent,
  m,
  map,
  x,
  y,
  z,
  w,
  h,
  { border = 1.36, radius = 1.27, frame = m.black, kind = 'tft', cover = true, depth = 0.465, bits = 6, reflection = 1 } = {},
) {
  const g = group(parent, x, y, z)
  g.name = 'Display, air gap and protective window'
  g.userData.action = 'slide'
  const width = w + 2 * border,
    height = h + 2 * border
  slab(g, m.joint, 0, 0, width, height, radius, -2.54, -1.22, 0.14)
  const pixels = kind === 'tft' ? panel(g, map, 0, 0, -1.17, w, h, { bits }) : customDisplay(g, map, w, h, kind)
  plate(
    g,
    m.graphite,
    outline(0, 0, width - 0.12, height - 0.12, radius),
    [outline(0, 0, w + 0.19, h + 0.19, 0.32)],
    -1.35,
    -depth - 0.14,
    0.046,
  )
  plate(g, frame, outline(0, 0, width, height, radius), [outline(0, 0, w + 0.42, h + 0.42, 0.43)], -depth - 0.29, -depth, 0.057)
  if (cover) lens(g, 0, 0, 0, width + 0.13, height + 0.13, radius, depth, {reflection})
  return pixels
}

export const symbols = '123456789*0#'
export const abc = ['', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz', '+', '_', '⇧']
