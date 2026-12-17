import { Box3, MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { createScene } from './studio.js'
import { makeLCD } from './lcd.js'
import { disposePhone } from './dispose.js'
import { references } from './references.js'
import { dimReflections } from './key-lighting.js'
import { makeTable } from './table-light.js'

import {polarizers, setPanelPower} from './polarizer.js'
export {polarizers}

export function comparisonData(spec,shot){
  const data={state:shot.open,photoKey:shot.key}
  if(shot.key==='5300_0')return {...data,song:"Spider's Web.mp3",track:33,count:42,
    progress:173/240,playing:true,duration:240,sample:true}
  if(spec.id==='5700'&&shot.open===0){
    return {...data,song:'Blue Current',playing:false,progress:0}
  }
  return {...data,sample:!shot.publication}
}

// Frame only the visible assembly. Hidden adapters, hit targets and unused
// mechanisms must not change the apparent size of the model.
function visibleBounds(root) {
  root.updateMatrixWorld(true)
  const bounds = new Box3(), v = new Vector3()
  root.traverseVisible(node => {
    if (!node.isMesh || !node.material.visible) return
    const p = node.geometry.attributes.position
    for (let i=0; i<p.count; i++) bounds.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(node.matrixWorld))
  })
  return bounds
}

export function createComparison(getCurrent, invalidate) {
  const el = id => document.getElementById(id)
  const dialog = el('comparison'), tabs = el('photo-tabs')
  const image = el('photo-original'), pane = el('photo-pane')
  const canvas = el('compare-stage'), solo = el('original-only')
  const power = el('compare-power')
  const desk = el('compare-table')
  let table,showTable=true
  const paintButton=el('model-finish')
  let originalFinish,shownFinish,chosenFinish
  const split = el('compare-split'), divider=el('compare-divider')
  let wiping=false, fraction=.5
  const camera = new PerspectiveCamera(15,1,1,4000)
  // A second view is created only on request. Its pose never changes the
  // interactive handset behind the dialog, including a user's close-up.
  let studio, model, lcd, active, shot, size, single, zoom, dx, dy, restoreLight
  let pitch, yaw, roll
  const clamp = MathUtils.clamp
  const zoomStep = 1.35

  function draw() {
    if (!dialog.open || !shot || !size || !image.complete || !image.naturalWidth) return
    const [cx,cy,w,h] = single ? [.5,.5,1,1] : shot.rect
    // Some original contact sheets show the landscape phone vertically.
    // Frame a quarter-turned view without changing the underlying photo.
    const turn = single ? 0 : shot.turn || 0
    const iw = turn ? image.naturalHeight : image.naturalWidth
    const ih = turn ? image.naturalWidth : image.naturalHeight
    dialog.toggleAttribute('data-wide',!!active.wide||iw*w>ih*h*1.12)
    const width = pane.clientWidth, height = pane.clientHeight
    if (!width || !height) return
    if(wiping)divider.style.height=height+'px'
    const fit = Math.min(width/(iw*w),height/(ih*h)) * (single ? 1 : .91)
    const px = iw*fit, py = ih*fit
    const tx = dx*width, ty = dy*height
    image.style.width = (image.naturalWidth*fit*zoom)+'px'
    image.style.height = (image.naturalHeight*fit*zoom)+'px'
    image.style.transform = 'translate('+ (tx+(.5-cx)*px*zoom) +'px,'+(ty+(.5-cy)*py*zoom)+'px) rotate('+turn+'deg)'
    if (single) return

    const mw = canvas.clientWidth, mh = canvas.clientHeight
    if (!mw || !mh) return
    const renderer = studio.renderer
    if (canvas.width !== Math.floor(mw*renderer.getPixelRatio()) || canvas.height !== Math.floor(mh*renderer.getPixelRatio())) {
      renderer.setSize(mw,mh,false)
    }
    // At fractional DPR, setViewport rounds but setRenderTarget(null)
    // floors the backing dimensions. Bind the actual drawable extent on
    // every frame, including the first one after the shadow maps.
    const ratio=renderer.getPixelRatio()
    renderer.setViewport(0,0,canvas.width/ratio,canvas.height/ratio)
    // The 7280 photograph crops the ends and the AURA gear shot
    // shows only the top of the rear plate. Match their framing.
    const crop = shot.subject || {scale:1, x:0, y:0}
    // A macro reference can occupy only the centre of a wide phone
    // viewport. Keep both columns framed on the same area when panning.
    if (shot.key==='7280_tag') {
      const inset = (mw - px*zoom) / 2
      canvas.style.clipPath = 'inset(0 '+Math.max(0,inset-tx)+'px 0 '+Math.max(0,inset+tx)+'px)'
    } else canvas.style.clipPath = ''
    const density = Math.min(px*w/size.x, py*h/size.y) * crop.scale
    // Keep the photograph's perspective when a wide shot is displayed
    // in a narrow column or switches to a full-width comparison. Legacy
    // views were matched in a 507 x 621 CSS-pixel viewport.
    const referenceFit=.91*Math.min(507/(iw*w),621/(ih*h))
    const focal=shot.focalPx??(621/(2*referenceFit*Math.tan((shot.fov??15)*Math.PI/360)))
    camera.fov=360/Math.PI*Math.atan(mh/(2*fit*focal))
    camera.position.z = mh / (2*density*Math.tan(camera.fov*Math.PI/360)) + size.z*.27
    // At full-handset scale a 1..4000 frustum loses the few microns
    // separating pad-printed labels from keycaps. Keep the complete orbit
    // inside a tight interval around the actual visible assembly.
    const reach = size.length() + model.root.position.length()
    camera.near = Math.max(1, camera.position.z - reach)
    camera.far = camera.position.z + reach
    camera.zoom = zoom
    camera.setViewOffset(mw,mh,-tx - crop.x*size.x*density*zoom,-ty - crop.y*size.y*density*zoom,mw,mh)
    camera.updateProjectionMatrix()
    model.root.rotation.set(pitch,yaw,roll,'ZXY')
    if(table){
      const rx=px*zoom/width,ry=py*zoom/height
      table.draw(showTable,.5+dx-cx*rx,.5+dy-cy*ry,rx,ry)
    }
    renderer.render(studio.scene,camera)
  }

  function magnify(factor) {
    const previous = zoom
    zoom = clamp(zoom*factor,1,5)
    dx = clamp(dx*zoom/previous,-(zoom-1)*.5,(zoom-1)*.5)
    dy = clamp(dy*zoom/previous,-(zoom-1)*.5,(zoom-1)*.5)
    el('compare-out').disabled = zoom <= 1
    el('compare-in').disabled = zoom >= 5
    el('compare-zoom').value = Math.round(zoom*100)+'%'
    draw()
  }

  function reset() {
    const angles = shot.rotation.map(MathUtils.degToRad)
    pitch = angles[0]
    yaw = angles[1]
    roll = angles[2]
    dx = dy = 0
    zoom = 1
    moveDivider(.5)
    magnify(1)
  }

  function moveDivider(x) {
    fraction=clamp(x,0,1)
    dialog.style.setProperty('--split-pos',100*fraction+'%')
    divider.setAttribute('aria-valuenow',String(Math.round(100*fraction)))
  }
  function wipeAt(e) {
    const rect=pane.getBoundingClientRect()
    moveDivider((e.clientX-rect.left)/rect.width)
  }
  divider.onpointerdown=e=>{
    if(e.button!==0)return
    divider.setPointerCapture(e.pointerId)
    wipeAt(e)
  }
  divider.onpointermove=e=>{if(divider.hasPointerCapture(e.pointerId))wipeAt(e)}
  divider.onkeydown=e=>{
    if(e.key==='Home')moveDivider(0)
    else if(e.key==='End')moveDivider(1)
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight')moveDivider(fraction+(e.key==='ArrowLeft'?-.02:.02))
    else return
    e.preventDefault()
    e.stopPropagation()
  }
  function layout() {
    dialog.toggleAttribute('data-single',single)
    dialog.toggleAttribute('data-split',wiping)
    divider.hidden=!wiping
    split.setAttribute('aria-pressed',String(wiping))
    split.title=wiping?'返回并排对比':'拖动分界线对比'
    split.setAttribute('aria-label',split.title)
    split.querySelector('span').textContent=wiping?'并排对比':'划线对比'
    // Product sheets can show multiple angles in one photograph.
    image.style.clipPath = single ? '' : shot.clip ?? ''
    solo.setAttribute('aria-pressed', single)
    solo.textContent = single ? '并排对比' : '只看原图'
    el('compare-instructions').textContent = single
      ? '可用滚轮或加减按钮放大，再拖动查看细节。'
      : wiping ? '左侧为原图，右侧为 3D 模型。拖动分界线对照，放大后拖动画面同步平移。'
      : (shot.note ? shot.note+' ' : '') + '拖动模型可旋转，放大后拖动原图可同步平移。'
    reset()
  }

  function screenPower(on) {
    const supported=setPanelPower(model.root,active.id,on,shot.key)
    model.root.traverse(node=>{
      const reflection=node.material?.uniforms?.ambientReturn
      if(reflection)reflection.value=shot.ambient??1
    })
    if(shot.key==='8800_press'||shot.key==='5300_0')model.sampleLight?.(on?1:0)
    if (active.id === 'v3') {
      // In the closed / unlit sample the EL foil and LCD go dark together.
      for (const led of model.navLights) led.emissiveIntensity = on ? .88 : 0
    }
    power.hidden = !supported || !(shot.key in polarizers) || shot.key==='7280_tag'
    power.textContent = on ? '息屏' : '亮屏'
    power.setAttribute('aria-pressed',String(on))
    power.title = on ? '让对比模型息屏' : '点亮对比模型的屏幕'
  }
  power.onclick = () => {
    screenPower(power.getAttribute('aria-pressed') !== 'true')
    draw()
  }
  function tableButton(){
    desk.hidden=!table
    desk.setAttribute('aria-pressed',String(showTable))
    desk.title=showTable?'隐藏模拟桌面和投影':'显示模拟桌面和投影'
    desk.setAttribute('aria-label',desk.title)
  }
  desk.onclick=()=>{
    showTable=!showTable
    tableButton()
    draw()
  }

  function showFinish(finish){
    shownFinish=finish
    model.paint(finish)
    paintButton.textContent=finish.name
    paintButton.style.setProperty('--swatch',finish.color)
    paintButton.setAttribute('aria-label','对比配色为'+finish.name+'，点击切换')
    paintButton.title='切换对比模型配色，当前为'+finish.name
  }
  paintButton.onclick=()=>{
    const colours=active.finishes
    chosenFinish=colours[(colours.indexOf(shownFinish)+1)%colours.length]
    showFinish(chosenFinish)
    draw()
  }
  function choose(item) {
    table?.dispose()
    table=null
    restoreLight?.()
    restoreLight=null
    shot = item
    // An alternate reference can show a different production finish.
    // Once a colour has been picked inside the dialog, keep it across
    // viewpoints. The main handset is a separate instance.
    const photoFinish=originalFinish===active.finishes[0]?active.finishes[item.finish]:null
    showFinish(chosenFinish??photoFinish??originalFinish)
    for (const b of tabs.children) b.setAttribute('aria-pressed', b.textContent === shot.label)
    el('photo-error').hidden = true
    el('photo-label').textContent = shot.product ? '原机产品图' : '真机实拍'
    image.hidden = false
    image.alt = active.brand+' '+active.model+' · '+shot.label
    if (image.getAttribute('src') !== shot.url) {
      image.style.visibility = 'hidden'
      image.src = shot.url
    }
    const by = el('credit-page'), license = el('credit-license')
    by.textContent = (shot.product || shot.publication) ? shot.author : shot.author + ' · Wikimedia Commons'
    by.title = shot.title || '查看资料来源'
    by.href = shot.page
    license.hidden = !shot.license
    license.textContent = shot.license === 'Public domain' ? '公有领域' : shot.license || ''
    license.href = shot.licenseUrl || shot.page
    el('credit-original').href = shot.full
    el('design-note').hidden = shot.key !== '7280_tag'

    const root = model.root
    root.position.set(0,0,0)
    root.rotation.set(...shot.rotation.map(MathUtils.degToRad),'ZXY')
    lcd.draw(comparisonData(active,shot))
    model.slide(shot.open)
    model.glow?.(active.light ?? 0)
    model.samplePose?.(shot.key)
    if(shot.ambient!==undefined)restoreLight=dimReflections(root,shot.ambient)
    model.tick?.(1)
    screenPower(!(shot.key in polarizers))
    const bounds = visibleBounds(root)
    size = bounds.getSize(new Vector3())
    root.position.copy(bounds.getCenter(new Vector3())).negate()
    if(shot.table)table=makeTable(root,studio)
    tableButton()
    layout()
  }

  function open() {
    const { spec, state, finish } = getCurrent()
    active = spec
    const list = references[spec.id]
    single = false
    wiping=new URLSearchParams(location.search).get('split')==='1'
    el('compare-title').textContent = spec.brand+' '+spec.model
    originalFinish=finish
    chosenFinish=null
    dialog.toggleAttribute('data-wide',!!spec.wide)
    tabs.replaceChildren()
    tabs.hidden = list.length < 2
    for (const item of list) {
      const tab = document.createElement('button')
      tab.textContent = item.label
      tab.dataset.key = item.key
      tab.onclick = () => choose(item)
      tabs.append(tab)
    }
    studio ??= createScene(canvas)
    studio.renderer.setPixelRatio(Math.max(1.5,Math.min(2,window.devicePixelRatio)))
    lcd = makeLCD(spec)
    model = spec.createPhone(lcd.map)
    for (const led of model.navLights) led.emissiveIntensity = spec.light ? .88 : 0
    for (const b of model.buttons.values()) if (b.material) b.material.emissiveIntensity = spec.light ? .72 : 0
    studio.scene.add(model.root)
    dialog.showModal()
    choose(list.find(item => item.detail && '#'+item.detail===location.hash) ?? list.find(item => item.open===state) ?? list[0])
  }

  const pointers = new Map()
  function distance() {
    const [a,b] = pointers.values()
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  for (const area of [pane,canvas]) {
    area.addEventListener('wheel', event => {
      event.preventDefault()
      magnify(Math.exp(-event.deltaY*(event.ctrlKey ? .009 : .0018)))
    },{passive:false})
    area.onpointerdown = e => {
      if (e.button !== 0) return
      area.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    }
    area.onpointermove = e => {
      const point = pointers.get(e.pointerId)
      if (!point) return
      const before = pointers.size === 2 ? distance() : 0
      const x = e.clientX-point.x, y = e.clientY-point.y
      point.x=e.clientX
      point.y=e.clientY
      if (pointers.size===2 && before>3) return magnify(distance()/before)
      if (wiping&&zoom===1) return wipeAt(e)
      if (area===canvas&&!wiping) {
        const k = Math.PI/Math.max(170,area.clientWidth*.75)
        pitch = clamp(pitch+y*k,-1.55,1.55)
        yaw += x*k
      } else {
        const limit = (zoom-1)*.5
        dx = clamp(dx+x/area.clientWidth,-limit,limit)
        dy = clamp(dy+y/area.clientHeight,-limit,limit)
      }
      draw()
    }
    area.onlostpointercapture = e => pointers.delete(e.pointerId)
    area.ondblclick = reset
  }

  el('photo-compare').onclick = open
  el('close-compare').onclick = () => dialog.close()
  el('compare-in').onclick = () => magnify(zoomStep)
  el('compare-out').onclick = () => magnify(1/zoomStep)
  el('compare-reset').onclick = reset
  split.onclick = () => { single=false;wiping=!wiping;layout() }
  solo.onclick = () => { wiping=false;single = !single; layout() }
  image.onload = () => { image.style.visibility = 'visible'; draw() }
  image.onerror = () => { image.hidden=true; el('photo-error').hidden=false }
  new ResizeObserver(draw).observe(pane)
  dialog.onkeydown = event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if(wiping && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){
      moveDivider(fraction+(['ArrowLeft','ArrowDown'].includes(event.key)?-.025:.025))
      event.preventDefault()
      return
    }
    switch(event.key) {
      case '+': case '=': magnify(zoomStep); break
      case '-': magnify(1/zoomStep); break
      case 'Home': reset(); break
      case 'ArrowLeft': yaw-=.18; draw(); break
      case 'ArrowRight': yaw+=.18; draw(); break
      default: return
    }
    event.preventDefault()
  }
  dialog.onclick = e => {
    const b = dialog.getBoundingClientRect()
    if (e.target===dialog && (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)) dialog.close()
  }
  dialog.onclose = () => {
    if (dialog.open || !model) return
    pointers.clear()
    table?.dispose()
    table=null
    restoreLight?.()
    restoreLight=null
    disposePhone(model,lcd)
    studio.renderer.renderLists.dispose()
    image.removeAttribute('src')
    model = lcd = size = shot = null
    invalidate()
  }
  return dialog
}
