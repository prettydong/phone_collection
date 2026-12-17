import { Euler, Quaternion, MathUtils, Raycaster, Vector2, Vector3 } from 'three'
import { dimReflections } from './key-lighting.js'
import { setPanelPower } from './polarizer.js'

const defaults = { pitch: -.195, yaw: .535, roll: -.224, zoom: 1, turn: 0, tilt: 0, closeup: 0, keys: 0, x: 0, y: 0, z: 0, adapter: 0, fit: 1 }
const clamp = MathUtils.clamp
const radians = Math.PI / 180

// Draw on demand. When idle neither the GPU nor the UI needs a continuous loop.
export function viewer(canvas, studio, activate, onState) {
  const comparison = document.querySelector('#comparison')
  const spin = document.querySelector('#spin')
  const slide = document.querySelector('#slide')
  const shadow = document.querySelector('#shadow')
  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)')
  const inspect = document.querySelector('#inspect')
  const details = document.querySelector('#details')
  const lcdView = document.querySelector('#lcd-view')
  const lcdDetails = document.querySelector('#lcd-details')
  const angleReading = document.querySelector('#lcd-angle')
  const angleButtons = lcdDetails.querySelectorAll('[data-angle]')
  const power = document.querySelector('#lcd-power')
  let screenOn = true
  const keyView = document.querySelector('#key-view')
  const keyDetails = document.querySelector('#key-details')
  const light = document.querySelector('#key-light')
  const dim = document.querySelector('#dim-studio')
  const presets = document.querySelectorAll('[data-view]')
  const controls = document.querySelector('#controls')
  const pivot = new Vector3()
  const angles = new Euler(0, 0, 0, 'YXZ')
  const offset = new Quaternion()
  let view = '', saved
  let phone, home, views, states, handset
  const target = {}, current = {}
  const modeFor = value => states.find(mode => mode.value === value)
  const nextMode = () => states[(states.indexOf(modeFor(target.open)) + 1) % states.length]
  function syncSlide() {
    const mode = modeFor(target.open)
    slide.hidden = slide.nextElementSibling.hidden = states.length < 2
    slide.classList.toggle('closed', mode !== states[0])
    slide.querySelector('span').textContent = nextMode().label
    slide.title = nextMode().label + '（空格键）'
    onState(target.open)
  }
  const pointers = new Map()
  let spinning = false, dragged = false, distance, frame, lastFrame = 0

  function invalidate() {
    if (!frame) frame = requestAnimationFrame(render)
  }
  function render(time) {
    frame = null
    if (comparison.open) return
    const dt = Math.min(.05, (time - lastFrame) * .001)
    lastFrame = time
    if (spinning) target.yaw += dt * .56
    const smoothing = prefersReduced.matches ? 1 : 1 - Math.exp(-dt * (pointers.size ? 36 : 12.5))
    for (const k in target) {
      const delta = target[k] - current[k]
      if (Math.abs(delta) < .00035) current[k] = target[k]
      else {
        current[k] += smoothing * delta
        invalidate()
      }
    }
    if (spinning) invalidate()
    const { pitch, yaw, roll, open, zoom, closeup, adapter } = current
    canvas.toggleAttribute('data-magnified', zoom > 1.16 && closeup > .9)
    phone.slide(open)
    if (phone.focus?.(view, dt)) invalidate()
    if (animateKeys(dt, time)) invalidate()
    if (phone.tick?.(dt)) invalidate()
    if (phone.adapter) {
      phone.adapter.visible = adapter > .02
      phone.adapter.userData.seat((1 - adapter) * 19)
    }
    phone.root.rotation.set(pitch, yaw, roll, 'ZXY')
    // In a macro view the model may be lying on its side. Keep the drag
    // axes aligned to the display and rotate about the selected detail.
    angles.set(current.tilt, current.turn, 0)
    phone.root.quaternion.premultiply(offset.setFromEuler(angles))
    if (view === 'lcd') {
      const degrees = Math.acos(clamp(Math.cos(current.tilt) * Math.cos(current.turn), -1, 1)) / radians
      const label = Math.round(degrees) + '°'
      if (label !== angleReading.textContent) angleReading.textContent = label
    }
    // On portrait screens the extra vertical space can fit the controls
    // above the keypad too. Keep the selected rows clear of the header.
    const camera = studio.camera
    const field = 2 * camera.position.z * Math.tan(camera.fov * radians / 2)
    // A sideways dual slider must clear both edges, even on portrait phones.
    // Keep manual zoom independent from the adjustment for its natural width.
    const horizontal = handset.states.some(s => Math.abs(s.roll) > 1)
      ? MathUtils.smoothstep(Math.abs(Math.sin(roll)), .25, .998) * (1 - closeup) : 0
    const wideFit = Math.min(1.38 / home.zoom, camera.userData.freeWidth / (114 * home.zoom))
    const maxWidth = modeFor(target.open)?.width ?? handset.wide?.width
    const wideScale = maxWidth ? Math.min(current.fit, camera.userData.freeWidth / (maxWidth * home.zoom * 1.04)) : current.fit
    const scale = handset.wide ? MathUtils.lerp(wideScale, 1, closeup) : MathUtils.lerp(current.fit, wideFit, horizontal)
    phone.root.scale.setScalar(scale)
    const detailField = Math.max(current.width / camera.aspect, current.height,
      view === 'lcd' ? current.height * .875 * camera.userData.lensScale : 0)
    const portraitOffset = handset.backlight === false ? 0 : current.keys * clamp((detailField - 54) * .175, 0, 13) / zoom
    pivot.set(current.x, current.y + portraitOffset, current.z)
    phone.root.position.copy(pivot).applyQuaternion(phone.root.quaternion).multiplyScalar(-scale)

    camera.zoom = zoom * field / MathUtils.lerp(field, detailField, closeup)
    camera.updateProjectionMatrix()
    const baseOffset = handset.wide ? (handset.wide.height / 2 + 8) * scale * zoom - 69.81 : horizontal * (32 * scale * zoom - 69.81)
    const floor = baseOffset * canvas.clientHeight / field
    shadow.style.transform = 'translateY(' + floor + 'px) scale(' + (zoom / home.zoom * (1 - (current.fit - 1) * .36)) + ')'
    shadow.style.opacity = (1 - closeup) * clamp(1.2 - Math.abs(zoom / home.zoom - 1) * 3 - Math.abs(Math.sin(pitch)) * .7, 0, 1)
    studio.draw()
  }
  let held, autoOff, glow = 0
  let restoreRoom=null
  function setRoom(dark) {
    if(dark===!!restoreRoom)return
    if(dark){
      restoreRoom=dimReflections(phone.root)
      clearTimeout(autoOff)
      autoOff=null
      illuminate(true)
    }else{
      restoreRoom()
      restoreRoom=null
    }
    document.body.toggleAttribute('data-dim',dark)
    dim.setAttribute('aria-pressed',String(dark))
    dim.title=dark?'恢复环境光':'调暗环境光'
    dim.setAttribute('aria-label',dim.title)
    invalidate()
  }
  dim.onclick=()=>setRoom(!restoreRoom)
  function illuminate(on) {
    light.setAttribute('aria-pressed', on)
    invalidate()
  }
  light.onclick = () => {
    clearTimeout(autoOff)
    autoOff = null
    illuminate(light.getAttribute('aria-pressed') !== 'true')
  }
  function wakeKeys() {
    if (!autoOff && light.getAttribute('aria-pressed') === 'true') return
    illuminate(true)
    clearTimeout(autoOff)
    autoOff = setTimeout(() => {
      autoOff = null
      illuminate(false)
    }, 5000)
  }
  function depress(id) {
    held = phone.buttons.get(id)
    if (!held) return
    held.until = performance.now() + 115
    wakeKeys()
    invalidate()
  }
  function release() {
    if (held) invalidate()
    held = null
  }
  function animateKeys(dt, now) {
    const goal = light.getAttribute('aria-pressed') === 'true' ? 1 : 0
    glow = MathUtils.damp(glow, goal, goal ? 24 : 6, dt)
    if (Math.abs(glow - goal) < .002) glow = goal
    let pending = glow !== goal
    phone.glow?.(glow)
    for (const led of phone.navLights) led.emissiveIntensity = glow * .88
    for (const button of phone.buttons.values()) {
      const down = button === held || now < button.until
      const depth = down ? -(button.depth ?? .135) : 0
      const pos = button.key.position
      pos.z = MathUtils.damp(pos.z, depth, 45, dt)
      if (Math.abs(pos.z - depth) < .001) pos.z = depth
      if (pos.z !== depth || (down && button !== held)) pending = true
      if (button.material) {
        button.material.emissiveIntensity = glow * (down ? 1.15 : .72)
        button.restColor ??= button.material.color.clone()
        button.material.color.copy(button.restColor).multiplyScalar(1 + pos.z * 1.4)
      }
    }
    return pending
  }
  function rotate(on) {
    spinning = on
    spin.setAttribute('aria-pressed', on)
    spin.querySelector('span').textContent = on ? '停止旋转' : '自动旋转'
    invalidate()
  }
  function selectView(name) {
    const browse = name === 'gallery'
    const compare = name === 'compare' || name.startsWith('compare-')
    const photo = name.startsWith('compare-') ? handset.id + '_' + name.slice(8) : ''
    if (!Object.hasOwn(views, name)) name = ''
    if (!view && name) saved = { ...target }
    rotate(false)
    const keyboard = name === 'keypad' || name === 'navigation'
    if(!keyboard)setRoom(false)
    if (name) {
      const { pitch = 0, yaw = 0, roll = 0, x = 0, y = 0, z = 0, width, height, open = states[0].value } = views[name]
      Object.assign(target, { ...defaults, pitch, yaw, roll, x, y, z, width, height, open,
        closeup: 1, keys: keyboard ? 1 : 0, adapter: name === 'adapter' ? 1 : 0,
      })
    } else if (view) {
      Object.assign(target, saved)
    }
    if(!screenOn && name!=='lcd')screenPower(true)
    view = name
    document.body.toggleAttribute('data-detail', !!name)
    syncSlide()
    for (const k of ['yaw', 'roll']) {
      current[k] -= Math.round((current[k] - target[k]) / (2 * Math.PI)) * 2 * Math.PI
    }
    lcdView.hidden = !!view
    lcdDetails.hidden = view !== 'lcd'
    if (view === 'lcd') setAngle('front')
    keyView.hidden = !!view
    details.hidden = !view || keyboard || view === 'lcd'
    keyDetails.hidden = !keyboard
    controls.hidden = !!view
    inspect.setAttribute('aria-pressed', !!view)
    inspect.querySelector('span').textContent = view ? '返回整机' : '细节特写'
    inspect.title = view ? '返回整机（Esc）' : '查看机身细节'
    inspect.setAttribute('aria-label', inspect.querySelector('span').textContent)
    for (const button of presets) {
      button.setAttribute('aria-pressed', button.dataset.view === view)
    }
    if (location.hash.slice(1) !== view) {
      const next = new URL(location.href)
      next.hash = view
      history.replaceState(null, '', next)
    }
    studio.resize()
    if (browse && !document.querySelector('#gallery').open) document.querySelector('#open-gallery').click()
    if (compare) {
      if (!comparison.open) document.querySelector('#photo-compare').click()
      if (photo) Array.from(document.querySelectorAll('#photo-tabs button')).find(b=>b.dataset.key===photo)?.click()
    }
    invalidate()
  }
  function setAngle(name) {
    for (const button of angleButtons) button.setAttribute('aria-pressed', button.dataset.angle === name)
    if (!name) return
    target.turn = name === 'side' ? 60 * radians : 0
    target.tilt = (name === 'above' ? 56 : name === 'below' ? -51 : 0) * radians
    invalidate()
  }
  for (const button of angleButtons) button.onclick = () => setAngle(button.dataset.angle)
  function screenPower(on){
    screenOn=on
    setPanelPower(phone.root,handset.id,on)
    power.textContent=on?'息屏':'亮屏'
    power.title=on?'查看息屏时的反光':'点亮屏幕'
    invalidate()
  }
  power.onclick=()=>screenPower(!screenOn)
  lcdView.onclick = () => selectView('lcd')
  keyView.onclick = () => selectView('keypad')
  inspect.onclick = () => selectView(view ? '' : 'top')
  for (const button of presets) {
    button.onclick = () => selectView(button.dataset.view)
  }
  window.addEventListener('hashchange', () => selectView(location.hash.slice(1)))
  function load(model, spec) {
    setRoom(false)
    clearTimeout(autoOff)
    held = autoOff = saved = null
    pointers.clear()
    handset = spec
    phone = model
    if(!screenOn)screenPower(true)
    dim.hidden=spec.backlight===false
    views = spec.views
    states = spec.states
    glow = spec.light ?? 0
    illuminate(!!glow)
    view = ''
    home = { ...defaults, ...spec.home }
    Object.assign(target, home, { width: 57, height: 34, open: states[0].value, fit: states[0].zoom ?? 1 })
    for (const button of presets) {
      const preset = views[button.dataset.view]
      button.hidden = !preset
      if (button.previousElementSibling?.tagName === 'I') button.previousElementSibling.hidden = !preset
      const label = preset?.label || (button.dataset.view === 'keypad' ? '数字键' : '导航键')
      button.querySelector('span').textContent = button.title = label
    }
    selectView(location.hash.slice(1))
    if(!dim.hidden&&(view==='keypad'||view==='navigation')&&new URLSearchParams(location.search).get('night')==='1'){
      setRoom(true)
    }
    Object.assign(current, target)
  }
  function reset() {
    if (view) selectView('')
    rotate(false)
    current.yaw -= Math.round(current.yaw / (Math.PI * 2)) * Math.PI * 2
    const mode = modeFor(target.open)
    Object.assign(target, home, { fit: mode?.zoom ?? 1, pitch: mode?.pitch ?? home.pitch, roll: mode?.roll ?? home.roll, yaw: mode?.yaw ?? home.yaw })
    invalidate()
  }
  function toggleSlide() {
    if (view) return
    const next = nextMode()
    if (handset.states.some(state=>state.display==='dial')) activate('exit')
    if (next.yaw !== undefined) {
      current.yaw -= Math.round((current.yaw - next.yaw) / (Math.PI * 2)) * Math.PI * 2
    }
    if (next.pitch != null || modeFor(target.open)?.pitch != null) target.pitch = next.pitch ?? home.pitch
    if (next.roll != null || modeFor(target.open)?.roll != null) target.roll = next.roll ?? home.roll
    if (next.yaw != null || modeFor(target.open)?.yaw != null) target.yaw = next.yaw ?? home.yaw
    target.open = next.value
    target.fit = next.zoom ?? 1
    if (next.keypad !== false) wakeKeys()
    syncSlide()
    invalidate()
  }
  const ray = new Raycaster()
  const pointer = new Vector2()
  function pick(x, y) {
    pointer.set(2 * x / canvas.clientWidth - 1, 1 - 2 * y / canvas.clientHeight)
    ray.setFromCamera(pointer, studio.camera)
    return ray.intersectObject(phone.root, true).find(hit => {
      for (let n = hit.object; n; n = n.parent) if (!n.visible) return false
      return true
    })
  }
  function hit(x, y) {
    return resolveHit(pick(x, y))
  }
  function resolveHit(first, forPress = false) {
    let node = first?.object
    if (!node) return null
    // The collection may bind several controls to the same music action.
    // Resolve their physical positions first when a guest OS owns the keys.
    if (!forPress && document.body.hasAttribute('data-emulating') &&
        (!view || view === 'navigation' || view === 'keypad')) {
      for (let n = node; n; n = n.parent) {
        const scan = n.userData.symbian
        if (!scan) continue
        const local = n.worldToLocal(first.point.clone())
        if (typeof scan === 'number') {
          if (Math.hypot(local.x, local.y) < scan) return 'sym:OK'
          return 'sym:' + (Math.abs(local.x) > Math.abs(local.y)
            ? local.x > 0 ? 'RIGHT' : 'LEFT' : local.y > 0 ? 'UP' : 'DOWN')
        }
        const key = typeof scan === 'function' ? scan(local) : scan
        if (key) return 'sym:' + key
      }
    }
    while (node && !node.userData.action) node = node.parent
    const action = node?.userData.action
    const id = typeof action === 'function' ? action(first.uv, target.open) : action
    // Several physical keys can issue one player command. Their plungers
    // still have independent travel. Release uses the original command.
    if(forPress && node?.userData.pressKey &&
       (!view || view==='keypad' || view==='navigation')) return node.userData.pressKey
    if (id === 'home') return id
    if ((view === 'keypad' || view === 'navigation') && id?.startsWith('dial-')) return id
    if (view === 'keypad' && id?.startsWith('key:')) return id
    if ((view === 'keypad' || view === 'navigation') && ['play', 'stop', 'prev', 'next', 'exit', 'clear'].includes(id)) return id
    if (view && !Object.hasOwn(views, id) && id !== 'shutter') return ''
    return id || ''
  }

  function separation() {
    const [a, b] = pointers.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  function zoomBy(factor) {
    target.zoom = clamp(target.zoom * factor, .6, view === 'lcd' ? 5 : 2.15)
    invalidate()
  }
  function orbit(dx, dy) {
    rotate(false)
    if (view) {
      if (view === 'lcd') setAngle(null)
      target.turn = clamp(target.turn + dx, -1.43, 1.43)
      target.tilt = clamp(target.tilt + dy, -1.43, 1.43)
    } else {
      target.yaw += dx
      target.pitch = clamp(target.pitch + dy, -1.55, 1.55)
      target.roll = modeFor(target.open)?.roll ?? 0
    }
    invalidate()
  }
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    const first = pointers.size ? null : pick(e.clientX, e.clientY)
    if (!pointers.size) depress(resolveHit(first, true))
    else release()
    const pt = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }
    pointers.set(e.pointerId, pt)
    if (first && document.body.hasAttribute('data-emulating')) {
      const id = resolveHit(first)
      // Allow a drag to start, then send directions without waiting for
      // pointerup. Confirmation and other actions still require a click.
      if (/^sym:(LEFT|RIGHT|UP|DOWN)$/.test(id)) {
        setTimeout(() => {
          if (pointers.get(e.pointerId) !== pt || dragged || !document.body.hasAttribute('data-emulating')) return
          pt.sent = true
          activate(id)
        }, 24)
      }
    }
    dragged = pointers.size > 1
    if (dragged) distance = separation()
  })
  canvas.addEventListener('pointermove', e => {
    const pt = pointers.get(e.pointerId)
    if (!pt) {
      if (!pointers.size && e.pointerType === 'mouse') canvas.toggleAttribute('data-hot', !!hit(e.clientX, e.clientY))
      return
    }
    const deltaX = e.clientX - pt.x, deltaY = e.clientY - pt.y
    pt.x = e.clientX
    pt.y = e.clientY
    if (pointers.size > 1) {
      const dist = separation()
      if (distance > 4 && dist > 4) zoomBy(dist / distance)
      distance = dist
    } else {
      if (Math.hypot(pt.x - pt.x0, pt.y - pt.y0) > 4) dragged = true
      if (dragged) {
        release()
        const speed = Math.PI / Math.min(canvas.clientHeight * .49, canvas.clientWidth * .77)
        orbit(deltaX * speed, deltaY * speed)
      }
    }
  })
  canvas.addEventListener('pointerup', e => {
    release()
    const pt = pointers.get(e.pointerId)
    if (!pointers.delete(e.pointerId) || dragged || pt.sent) return
    const id = hit(e.clientX, e.clientY)
    if (Object.hasOwn(views, id)) selectView(id)
    else if (id === 'home' && document.body.hasAttribute('data-emulating')) activate('home')
    else if (id === 'home') {
      if (view) selectView('')
      if (target.open !== states[0].value) toggleSlide()
      activate('exit')
    } else if (id === 'slide') toggleSlide()
    else if (id) activate(id)
  })
  canvas.addEventListener('lostpointercapture', e => {
    pointers.delete(e.pointerId)
    release()
  })
  canvas.addEventListener('dblclick', e => { if (hit(e.clientX, e.clientY) === null) reset() })
  canvas.addEventListener('wheel', e => {
    e.preventDefault()
    zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? .009 : .00125)))
  }, { passive: false })
  window.addEventListener('keydown', e => {
    if (comparison.open || document.querySelector('#gallery').open) return
    if (e.metaKey || e.altKey || e.ctrlKey || e.target.closest('button') && [' ', 'Enter'].includes(e.key)) return
    const d = 12 * radians
    switch (e.key) {
      case 'ArrowUp': orbit(0, -d); break
      case 'ArrowDown': orbit(0, d); break
      case 'ArrowLeft': orbit(-d, 0); break
      case 'ArrowRight': orbit(d, 0); break
      case ' ': if (!e.repeat) toggleSlide(); break
      case '=': case '+': zoomBy(1.1); break
      case '-': zoomBy(1 / 1.1); break
      case 'Home': reset(); break
      case 'Escape':
        if (document.querySelector('#tips').getClientRects().length || document.fullscreenElement) return
        if (view) selectView('')
        else activate('exit')
        return
      case 'Backspace': activate('clear'); break
      default:
        if (handset.alpha && /^[a-z]$/i.test(e.key) && modeFor(target.open)?.keypad !== false) {
          const letter = 'key:' + e.key.toUpperCase()
          depress(letter)
          activate(letter)
          break
        }
        if (handset.noDial || !/^[0-9*#]$/.test(e.key) || modeFor(target.open)?.keypad === false) return
        depress('key:' + e.key)
        activate('key:' + e.key)
    }
    e.preventDefault()
  })
  window.addEventListener('keyup', e => {
    if (/^[0-9*#a-z]$/i.test(e.key)) release()
  })
  window.addEventListener('blur', release)
  document.querySelector('#reset').onclick = reset
  slide.onclick = toggleSlide
  spin.onclick = () => rotate(!spinning)
  window.addEventListener('resize', () => { studio.resize(); invalidate() })
  function presentLCD() {
    // A moving model already has a frame queued. For a stationary handset
    // submit the updated texture in this paint, without another RAF delay.
    if (!frame && screenOn && !comparison.open && !document.hidden) studio.draw()
  }
  return { invalidate, load, presentLCD, selectView }
}
