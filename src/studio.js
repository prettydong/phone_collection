import * as T from 'three'

// A small HDR studio made from softboxes with dark flags in between. The strip
// reflections give polished rims definition as the viewer turns the handset.
function studioMap(renderer) {
  const w = 512, h = 256
  const data = new Uint16Array(w * h * 4)
  const half = T.DataUtils.toHalfFloat
  const cards = [
    [-1.23, .62, .31, .61, 3], [.98, .09, .14, 1.08, 2.5],
    [.56, 1.09, .91, .11, 3.65], [2.1, .25, .49, .62, 3.6],
    [-2.52, .06, .15, .86, 1.7], [-.38, -.87, 1.3, .16, 1.15],
    // Narrow edge strips keep the polished rims legible on silver phones.
    [-.6, .39, .035, .61, .57], [1.63, -.11, .048, .72, 1.35],
  ]
  for (let y = 0; y < h; y++) {
    const lat = (y / h - .5) * Math.PI
    for (let x = 0; x < w; x++) {
      const lng = Math.atan2(Math.cos((x / w - .5) * 2 * Math.PI), Math.sin((x / w - .5) * 2 * Math.PI))
      const slope = Math.sin(lat - .19*Math.sin(lng))
      // The large overhead diffuser and a dark horizon are reflected in
      // glossy plastics. A weak warm floor bounce separates bead-blasted metal.
      let light = .079 + .157 * slope + .349 * slope**2
        + .177 * Math.exp(-((slope-.20)**2)/.037 - (lng*lng)/.55)
      for (const [cx, cy, rx, ry, power] of cards) {
        const dx = Math.abs((lng - cx) / rx), dy = Math.abs((lat - cy) / ry)
        if (dx < 1 && dy < 1) light += power * (1 - dx ** 10) * (1 - dy ** 10)
      }
      const p = 4 * (x + y * w)
      data[p] = half(light * (.987 - .049*slope))
      data[p + 1] = half(light)
      data[p + 2] = half(light * (1.017 + .035*slope))
      data[p + 3] = half(1)
    }
  }
  const hdr = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType)
  hdr.mapping = T.EquirectangularReflectionMapping
  hdr.needsUpdate = true
  const pmrem = new T.PMREMGenerator(renderer)
  const target = pmrem.fromEquirectangular(hdr)
  hdr.dispose()
  pmrem.dispose()
  return target.texture
}

export function createScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new T.Scene()
  scene.environment = studioMap(renderer)
  scene.environmentIntensity = .45
  function light(x, y, z, intensity, color) {
    const lamp = new T.DirectionalLight(color, intensity)
    lamp.position.set(x, y, z)
    scene.add(lamp)
  }
  light(1, 9, 6, .78, 0xfff9f1)
  light(6, 3, 5, 1.42, 0xf5faff)
  light(-2, 1, -4, .51, 0xe4edff)
  scene.add(new T.HemisphereLight(0xfffdfc, 0xe2edff, .45))

  return {scene, renderer}
}

export function createStudio(canvas) {
  const { scene, renderer } = createScene(canvas)
  const camera = new T.PerspectiveCamera(25, 1, 42, 900)

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    const controls = document.querySelector('.dock:not([hidden])')
    const dock = controls.getBoundingClientRect()
    const header = document.querySelector('header').getBoundingClientRect()
    const clearance = Math.min(46, height * .047)
    const insetLens = controls.id === 'lcd-details' && (width <= 1100 || width / height <= 1.5)
    const strip = document.querySelector('#collection').getBoundingClientRect()
    const tabs = (width <= 740 || height <= 480) && strip.height > 0
    const top = tabs ? strip.bottom + clearance * .5 : width <= 550 || insetLens
      ? header.bottom + clearance * .78 : height * .073
    const bottom = dock.top - clearance
    const available = Math.max(100, bottom - top)
    // Leave both polished ends of the window clear of the header and dock.
    camera.userData.lensScale = height / (available + clearance * .54)
    const center = (top + bottom) / 2
    const sideInset = tabs || !strip.width ? 0 : strip.right + 16
    // Leave the original optical centre intact whenever the handset fits.
    // On wide phones and tall viewports, use the space between both columns.
    const story = document.querySelector('#story-body')?.getBoundingClientRect()
    const docked = story?.width && !matchMedia('(max-width: 879px), (max-height: 540px)').matches
    const right = docked ? story.left - 22 : width - sideInset
    const worldHeight = Math.max(133.8 * height / available, 89 * height / width,
      docked ? 94 * height / (right - sideInset) : 0)
    const halfPhone = (document.body.hasAttribute('data-wide-phone') ? 76 : 47) * height / worldHeight
    const shift = docked ? Math.max(0, Math.min(width / 2 + halfPhone - right,
      (width - right - sideInset) / 2)) : 0
    const freeWidth = 2 * Math.min(width / 2 - shift - sideInset, right - width / 2 + shift)
    camera.userData.freeWidth = Math.min(width * .90, freeWidth) * worldHeight / height
    camera.position.z = worldHeight / (2 * Math.tan(camera.fov * Math.PI / 360))
    camera.near = Math.max(24,camera.position.z - 250)
    camera.far = camera.position.z + 250
    camera.setViewOffset(width, height, shift, height / 2 - center, width, height)
    document.querySelector('#shadow').style.left = 'calc(48.5% - ' + shift + 'px)'
    document.querySelector('#shadow').style.top = (center + 69.81 * height / worldHeight) + 'px'
    renderer.setPixelRatio(Math.min(2.5, Math.max(1.5, window.devicePixelRatio)))
    renderer.setSize(width, height, false)
    camera.updateProjectionMatrix()
  }
  resize()
  return { scene, camera, resize, draw: () => renderer.render(scene, camera) }
}
