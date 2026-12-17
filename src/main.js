import { createComparison } from './compare.js'
import { disposePhone } from './dispose.js'
import { createGallery } from './gallery.js'
import { setIcons } from './icons.js'
import { collection } from './collection.js'
import { createStudio } from './studio.js'
import { makeLCD } from './lcd.js'
import { viewer } from './viewer.js'
import { createStory } from './phone-story.js'
import { createSymbian } from './symbian.js'
import { createPlayer } from './music.js'

const canvas = document.querySelector('#stage')
const studio = createStudio(canvas)
const gallery = createGallery(select)
let active, display, phone, state, selectedFinish
const player = createPlayer()
const { invalidate, load, presentLCD, selectView } = viewer(canvas, studio, activate, value => {
  state = value
  updateLCD()
})
const comparison = createComparison(() => ({spec:active, state, finish:selectedFinish}), invalidate)
const playButton = document.querySelector('#play')
let screen = 'home', number = '', timer
const symbian = createSymbian(updateLCD)
const showStory = createStory(selectView, () => {
  studio.resize()
  invalidate()
})

function updateLCD(liveFrame = false) {
  clearTimeout(timer)
  if (symbian.source) {
    if (active.id === '7280') phone.input?.('exit')
    phone.displaying?.('symbian', '')
    display.drawFrame(symbian.source, state)
    return liveFrame ? presentLCD() : invalidate()
  }
  const camera = active.id === '5700' && state === .5
  const media = active.states.find(s=>s.value===state)?.display === 'music' || active.id === '5700' && state === 0 || active.id === 'n95' && state === -1
  phone.displaying?.(screen,number)
  if (camera) display.draw({ camera, state })
  else if (screen === 'music' || media) {
    display.draw({ ...player.status(), state })
    if (player.playing) timer = setTimeout(updateLCD, 83)
  } else display.draw({ number, state, dial: active.states.find(s=>s.value===state)?.display === 'dial' })
  invalidate()
}

function activate(id, musicButton = false) {
  if (symbian.source && id.startsWith('dial-') && active.id === '7280') {
    id = {'dial-prev':'prev', 'dial-next':'next', 'dial-enter':'play'}[id] ?? id
  }
  id = phone.input?.(id) ?? id
  if (!musicButton && symbian.input(id)) return invalidate()
  if (!id) return invalidate()
  if (id.startsWith('key:')) {
    screen = 'dial'
    number = (number + id.slice(4)).slice(active.alpha ? -54 : -12)
  } else if (id === 'exit' || id === 'clear') {
    number = id === 'clear' ? number.slice(0, -1) : ''
    if (!number) screen = 'home'
  } else if (['play', 'stop', 'prev', 'next'].includes(id)) {
    screen = 'music'
    number = ''
    player.control(id)
    playButton.classList.toggle('playing', player.playing)
    playButton.title = player.playing ? '暂停音乐' : '播放音乐'
    playButton.setAttribute('aria-label', playButton.title)
  } else phone.action?.(id)
  updateLCD()
}

for (const button of document.querySelectorAll('.transport button')) {
  button.onclick = () => activate(button.id, true)
}

const fullscreen = document.querySelector('#fullscreen')
if (!document.fullscreenEnabled) fullscreen.hidden = true
fullscreen.onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen()
}
document.addEventListener('fullscreenchange', () => {
  fullscreen.title = document.fullscreenElement ? '退出全屏' : '全屏'
  fullscreen.setAttribute('aria-label', fullscreen.title)
})

const ns = 'http://www.w3.org/2000/svg'
const waves = document.querySelector('#waves')
for (let i = 0; i < 32; i++) {
  const path = document.createElementNS(ns, 'path')
  const t = i / 31
  path.setAttribute('d', [
    'M', -70, 409 + 202 * t,
    'C', 263, 729 - 560 * t, 358, 312 + 268 * t, 720, 463 + 28 * t,
    'S', 1155, 145 + 458 * t, 1490, 472 + 72 * t,
  ].join(' '))
  waves.append(path)
}


function present(spec) {
  if (active === spec) return
  if (comparison.open) comparison.close()
  if (phone) disposePhone(phone,display)
  active = spec
  symbian.model(spec)
  number = ''
  screen = player.playing ? 'music' : 'home'
  display = makeLCD(spec)
  phone = spec.createPhone(display.map)
  studio.scene.add(phone.root)
  const title = [spec.brand, spec.model, spec.series].join(' ')
  document.title = title
  document.body.dataset.phone = spec.id
  setIcons(spec)
  canvas.setAttribute('aria-label', title + ' 交互式三维模型，拖动旋转，滚轮缩放')
  document.querySelector('h1').setAttribute('aria-label', title)
  document.querySelector('.brand').toggleAttribute('hidden', spec.brand !== 'Nokia')
  document.querySelector('#other-brand').textContent = spec.brand === 'Nokia' ? '' : spec.brand
  document.querySelector('#model').textContent = spec.model
  document.querySelector('.series').textContent = spec.series
  const keyboard = document.querySelector('#key-view')
  keyboard.querySelector('span').textContent = keyboard.title = spec.keyLabel ?? '键盘特写'
  keyboard.setAttribute('aria-label', keyboard.title)
  document.body.toggleAttribute('data-long', spec.brand.length + spec.model.length > 11)
  document.body.toggleAttribute('data-no-dial', !!spec.noDial)
  const lamp = document.querySelector('#key-light')
  lamp.hidden = lamp.previousElementSibling.hidden = spec.backlight === false
  lamp.querySelector('span').textContent = spec.lightLabel || '按键背光'
  document.querySelector('#detail-help').textContent = ['top','jack','adapter'].map(id => spec.views[id]?.label).filter(Boolean).join('、')
  document.querySelector('#slide-help').textContent = '按空格依次切换' + spec.states.map(s => s.label).join('、')
  document.querySelector('#feature-help').textContent = spec.hint ?? {
    '5300':'左侧有三枚红色音乐键，耳机特写中可装上转接头',
    '5700':'下半部旋转到音乐面后，三枚音乐键可控制播放',
    v3:'合上翻盖看外屏，展开后在键盘特写中切换蓝光',
    n95:'反向滑开进入横屏，点击背面的镜头盖可开合',
    w800i:'点击机身的相机键查看背面镜头，按 Walkman 键播放音乐',
    kg90:'滑开后红色触控键亮起，进入接口特写可见防尘盖翻开',
  }[spec.id]
  document.body.style.setProperty('--red', spec.accent)
  gallery.sync(spec.id)
  showStory(spec)
  document.querySelector('#swatches').replaceChildren()
  spec.finishes.forEach((finish, index) => {
    const button = document.createElement('button')
    button.style.setProperty('--color', finish.color)
    button.className = 'swatch'
    button.title = finish.name
    button.setAttribute('aria-label', finish.name)
    button.addEventListener('click', () => {
      document.querySelectorAll('.swatch').forEach(el => el.setAttribute('aria-pressed', el === button))
      document.querySelector('#finish-name').textContent = finish.name
      selectedFinish = finish
      phone.paint(finish)
      invalidate()
    })
    document.querySelector('#swatches').append(button)
    if (index === 0) button.click()
  })
  load(phone, spec)
}

function fromURL() {
  const id = new URL(location.href).searchParams.get('phone')
  present(collection.find(item => item.id === id) ?? collection[0])
}

function select(spec) {
  if (spec !== active) {
    const url = new URL(location.href)
    url.hash = ''
    if (spec.id === '5300') url.searchParams.delete('phone')
    else url.searchParams.set('phone', spec.id)
    history.pushState(null, '', url)
    present(spec)
  }
  canvas.focus({preventScroll:true})
}
window.addEventListener('popstate', fromURL)
fromURL()
