import { standby, sample } from './n95-screen.js'
import * as T from 'three'
import { canvasMap, finish, group, print } from '../parts.js'
import { face, housing } from './n95-housing.js'
import { keypad, keypadY, navigation, media } from './n95-keys.js'
import { camera } from './n95-camera.js'

const finishes = [
  { name: '梅紫', color: '#583f57', edge: '#372937' },
  { name: '砂金', color: '#dfd5bf', edge: '#b8af9e', singleMark: true },
  { name: '石墨', color: '#41404a', edge: '#24242c' },
]
const travel = 30.12
const mediaTravel = 12.46

// Preserve the texture and engraving when polished keys reflect a
// whole light card. The light emitted through the lettering is separate.
function compressReflection(material){
  const prepare=material.onBeforeCompile
  const key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-n95-reflected-metal'
  material.onBeforeCompile=function(shader,renderer){
    prepare.call(this,shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 metalLight=max(outgoingLight-totalEmissiveRadiance,vec3(0.));
      float peak=max(metalLight.r,max(metalLight.g,metalLight.b));
      float high=max(peak-.502,0.);
      outgoingLight-=metalLight*(high-high/(1.+2.074*high))/max(peak,.001);
      #include <opaque_fragment>`)
  }
}

function createPhone(map) {
  const root = new T.Group()
  const base = group(root),
    slider = group(root)
  base.name = 'N95-1 • main housing'
  slider.name = 'N95-1 • two-way slide'
  const buttons = new Map(),
    navLights = []
  const m = {
    plum: finish(0xffffff, 0.463, 0.112),
    edge: finish(0xffffff, 0.491, 0.11),
    bright: finish(0xf3f3f1, 0.314, 0.43),
    satin: finish(0xe0e2e4, 0.385, 0.267),
    steel: finish(0xbfc4ca, 0.402, 0.412),
    pearl: finish(0xd1d3d4, 0.347, 0.35),
    chrome: finish(0xe3e6e9, 0.173, 0.87),
    shadow: finish(0x77777e, 0.45, 0.26),
    seam: finish(0x24202c, 0.475, 0.38),
    graphite: finish(0x343540, 0.366, 0.422),
    gap: finish(0x101017, 0.531, 0.14),
    black: new T.MeshBasicMaterial({ color: 0x020306 }),
    gold: finish(0xe4b96e, 0.309, 0.53),
    glint: finish(0x87afdb, 0.23, 0.42),
    optic: finish(0x101c2f, 0.155, 0.636),
  }
  // The pale sand finish has a broad pearlescent return. On a
  // landscape grip the back and the rolled side see opposite walls.
  m.plum.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float sand=smoothstep(.2,.49,diffuseColor.g);
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float card=smoothstep(.28,.97,-ray.y);
      outgoingLight*=1.-sand*.757*smoothstep(.26,.95,ray.y);
      outgoingLight+=sand*card*diffuseColor.rgb*.37;
      #include <opaque_fragment>`)
  }
  m.plum.customProgramCacheKey=()=>'n95-pearlescent-shell'
  function paint({ color, edge, singleMark = false }) {
    m.plum.color.set(color)
    m.edge.color.set(edge)
    m.setBatteryMark?.(singleMark)
  }
  paint(finishes[0])
  const trayOffset=housing(base, m)
  keypad(base, m, buttons)
  media(base, m, buttons)
  const playMedia = buttons.get('play')
  const shutter = camera(base, m)
  face(slider, m, map)
  navigation(slider, m, buttons, navLights)

  const playNav = buttons.get('play')
  for (const metal of [m.chrome,m.bright,playNav.material]) compressReflection(metal)
  for (const symbol of '123456789*0#') compressReflection(buttons.get('key:'+symbol).material)
  const shadow = canvasMap(480, 156, (ctx, w, h) => {
    const falloff = ctx.createLinearGradient(0, 0, 0, h)
    for (const [at, c] of [
      [0, '#090813dd'],
      [0.11, '#100e187a'],
      [0.24, '#0d0b193b'],
      [0.55, '#14132e12'],
      [1, '#100d2200'],
    ])
      falloff.addColorStop(at, c)
    ctx.fillStyle = falloff
    // Roll the contact shadow around the rounded ends of the lid.
    // The two trays share a mask; the media side flips it by 180°.
    for(let i=0;i<w;i++){
      const u=Math.abs(2*(i+.5)/w-1)
      ctx.save()
      ctx.globalAlpha=1-T.MathUtils.smoothstep(u,.87,1)
      ctx.translate(0,h*(.054-.142*u*u))
      ctx.fillRect(i,0,1,h)
      ctx.restore()
    }
  })
  const shades = [-1, 1].map(s => {
    const shade = print(slider, shadow, 0, s * 52.01, 3.825, 48.71, 7.64, s > 0 ? Math.PI : 0)
    shade.raycast = () => {}
    shade.renderOrder = 2
    return shade
  })
  function slide(value) {
    // The rocker and the transport strip share one playback action.
    const next = value < -0.5 ? playMedia : playNav
    const prev = buttons.get('play')
    if (prev !== next) {
      prev.key.position.z = 0
      if (prev.restColor) prev.material.color.copy(prev.restColor)
      buttons.set('play', next)
    }
    const gap = value * (value >= 0 ? travel : mediaTravel)
    trayOffset.value=gap
    slider.position.y = gap * 0.5
    base.position.y = -gap * 0.5
    for (const [i, shade] of shades.entries()) {
      const s = i * 2 - 1
      shade.visible = gap * s < -0.24
      shade.scale.y = Math.min(1, Math.abs(gap) / 7.64)
      shade.position.y = s * (48.31 + 3.82 * shade.scale.y)
    }
  }
  slide(1)
  return { root, buttons, navLights, slide, paint, ...shutter }
}

export const handset = {
  id: 'n95',
  brand: 'Nokia',
  model: 'N95',
  series: 'Nseries',
  accent: '#6c4065',
  pixels: [240, 320],
  finishes,
  createPhone,
  standby,
  sample,
  home: { pitch: -0.185, yaw: 0.456, roll: -0.211, zoom: 1.009 },
  states: [
    { value: 1, label: '数字键盘' },
    { value: 0, label: '合上滑盖', keypad: false, zoom: 1.206 },
    { value: -1, label: '影音键盘', keypad: false, roll: Math.PI / 2, yaw: 0.156 },
  ],
  views: {
    lcd: { y: 9.29, z: 7.94, width: 57, height: 74, open: 0 },
    keypad: { y: keypadY - travel / 2, z: 3.63, width: 59, height: 45, open: 1 },
    navigation: { y: -33.32, z: 9.86, width: 56, height: 44, open: 0 },
    top: { pitch: -1.483, y: -48.75, z: -0.84, width: 60, height: 36, open: 0, label: '底部接口' },
    jack: { yaw: 1.783, roll: Math.PI / 2, x: -25, y: 18.52, z: -2.14, width: 48, height: 38, open: 0, label: '耳机孔' },
    adapter: { yaw: Math.PI, y: 23.8, z: -10.87, width: 57, height: 53, open: 0, label: '镜头盖' },
  },
}
