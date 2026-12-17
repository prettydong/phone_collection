import { createRuntime } from './symbian-core.js'

const $ = id => document.getElementById(id)
const keyNames = {
  ArrowLeft:'LEFT', ArrowRight:'RIGHT', ArrowUp:'UP', ArrowDown:'DOWN',
  Enter:'OK', F1:'LSK', F2:'RSK', Backspace:'CLEAR', Delete:'CLEAR',
  m:'MENU', M:'MENU', F3:'CALL', F4:'END',
}
const actions = { play:'OK', next:'RIGHT', prev:'LEFT', stop:'RSK', exit:'END', clear:'CLEAR', home:'MENU' }
const digit = char => char === '*' ? 'STAR' : char === '#' ? 'HASH' : /^[0-9]$/.test(char) ? 'D' + char : null
const menuUid = 0x101f4cd2
const native = new Set(['n95', '7610', '5700', 'ngage'])

export function createSymbian(refresh) {
  const dialog = $('symbian-setup'), toggle = $('symbian'), status = $('emu-status')
  const device = $('emu-device'), app = $('emu-app')
  const held = new Map()
  let spec, runtime, source, title, devices = []
  const ready = window.crossOriginIsolated && typeof SharedArrayBuffer !== 'undefined'
  const message = (text, error = false) => {
    status.textContent = text
    status.toggleAttribute('data-error', error)
  }
  function model(value) {
    spec = value
    const kind = native.has(spec.id) ? '原机为 Symbian' : '跨机型演示'
    $('emu-model').textContent = spec.model + ' · ' + kind + ' · ' + spec.pixels.join(' × ')
    toggle.title = source ? '结束模拟 · ' + title + ' · ' + kind : runtime ? '取消启动 Symbian' : '启动 Symbian'
    toggle.setAttribute('aria-label', toggle.title)
    toggle.setAttribute('aria-pressed', !!runtime)
    $('symbian-options').hidden = !!runtime
  }
  function setup() {
    const custom = device.value === 'custom'
    $('emu-custom').hidden = !custom
    const sis = $('emu-sis').files.length > 0
    const qd = device.value === 'ngage'
    $('emu-remove').hidden = !sis
    $('emu-menu').hidden = custom || qd || sis
    $('emu-boot').hidden = qd || device.value === 'n95' || sis
    $('emu-boot').classList.toggle('primary', custom)
    $('emu-library').textContent = sis ? '安装并选择应用' : '打开应用列表'
    $('emu-library').classList.toggle('primary', qd || sis)
    message(!ready ? '请通过本机 Vite 服务打开。直接打开 HTML 或缺少跨源隔离时无法使用模拟器。'
      : qd && !sis ? '此固件没有列出内置应用。请添加兼容的 SIS 应用，或选择 5320 体验功能表。'
      : sis ? '应用将安装在本次会话的虚拟 E 盘。'
      : device.value === 'n95' ? '可直接打开功能表，部分中文可能显示为方框。'
      : custom ? '请选择同一台设备的固件文件。' : '使用本机固件，切换机身时继续运行。', !ready)
    $('emu-menu').disabled = $('emu-boot').disabled = !ready
    $('emu-library').disabled = !ready || (qd && !sis)
    if (qd) $('emu-sis').closest('details').open = true
  }
  function release(name) {
    if (!held.has(name)) return
    clearTimeout(held.get(name))
    held.delete(name)
    runtime?.key(name, false)
  }
  function releaseAll() {
    for (const name of held.keys()) release(name)
  }
  function press(name, tap = true) {
    if (!source || !name) return
    release(name)
    runtime.key(name, true)
    held.set(name, tap ? setTimeout(() => release(name), 95) : null)
  }
  function stop(error) {
    releaseAll()
    runtime?.dispose()
    runtime = source = null
    document.body.removeAttribute('data-emulating')
    $('emu-setup').hidden = false
    toggle.removeAttribute('aria-busy')
    $('emu-apps').hidden = true
    app.replaceChildren()
    model(spec)
    setup()
    if (error) {
      message(error.message || '启动失败，请尝试其他固件。', true)
      if (!dialog.open) dialog.showModal()
    }
    refresh()
  }
  function launch(uid) {
    $('emu-apps').hidden = true
    if (uid !== undefined) title += ' · ' + app.selectedOptions[0].textContent
    message('正在启动 ' + title + '…')
    try { runtime.launch(uid) } catch (error) { stop(error) }
  }
  async function start(mode) {
    const phone = mode === 'phone'
    if (!ready || runtime) return
    const selected = devices.find(item => item.id === device.value)
    const files = selected?.files ?? [$('emu-rom').files[0], $('emu-rpkg').files[0]].filter(Boolean)
    if (!selected && !$('emu-rom').files.length) return message('请先选择 ROM 文件。', true)
    title = selected?.id === '5320' ? 'Nokia 5320' : selected?.name ?? files[0].name
    $('emu-setup').hidden = true
    toggle.setAttribute('aria-busy', 'true')
    message('正在加载 EKA2L1…')
    const current = createRuntime(
      text => { if (runtime === current) message(text) },
      canvas => {
        if (!source) {
          source = canvas
          model(spec)
          document.body.dataset.emulating = device.value
          toggle.removeAttribute('aria-busy')
          dialog.close()
          $('stage').focus({preventScroll:true})
        }
        refresh(true)
      },
      error => { if (runtime === current) stop(error) }
    )
    runtime = current
    model(spec)
    try {
      const apps = await current.init({ files, phone, sis: $('emu-sis').files[0] })
      if (runtime !== current) return
      if (phone) return launch()
      if (!apps.length) throw new Error('未找到可启动的应用，请选择 SIS 或 SISX 文件。')
      for (const item of apps) {
        if (item.uid === menuUid) item.name = '功能表'
        else item.name = item.name.trim()
      }
      apps.sort((a,b) => a.sys - b.sys || a.name.localeCompare(b.name))
      for (const item of apps) app.add(new Option(item.name || '0x' + item.uid.toString(16), item.uid))
      if (mode === 'menu' && apps.some(item => item.uid === menuUid)) {
        app.value = String(menuUid)
        return launch(menuUid)
      }
      $('emu-apps').hidden = false
      if (!dialog.open) dialog.showModal()
      message(title + ' · ' + apps.length + ' 个应用')
    } catch (error) { if (runtime === current) stop(error) }
  }

  function closeSetup() {
    if (runtime) stop()
    dialog.close()
    $('stage').focus({preventScroll:true})
  }
  let discovery
  async function openSymbian(configure) {
    if (runtime) return closeSetup()
    discovery ??= discover()
    await discovery
    if (runtime || dialog.open) return
    if (configure || !ready || $('emu-menu').hidden) dialog.showModal()
    else start('menu')
  }
  toggle.onclick = () => openSymbian(false)
  $('symbian-options').onclick = () => {
    $('tips').hidePopover()
    openSymbian(true)
  }
  $('emu-close').onclick = closeSetup
  dialog.oncancel = e => { e.preventDefault(); closeSetup() }
  dialog.onkeydown = e => e.stopPropagation()
  $('emu-menu').onclick = () => start('menu')
  $('emu-boot').onclick = () => start('phone')
  $('emu-library').onclick = () => start('apps')
  $('emu-launch').onclick = () => launch(Number(app.value))
  device.onchange = $('emu-sis').onchange = setup
  $('emu-remove').onclick = () => {
    $('emu-sis').value = ''
    setup()
  }

  window.addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || e.metaKey || e.altKey || e.ctrlKey) return
    if (!source || (e.key === 'Enter' && e.target.closest('button'))) return
    const name = keyNames[e.key] || digit(e.key)
    if (!name) return
    if (!e.repeat) press(name, false)
    e.preventDefault()
    e.stopImmediatePropagation()
  }, true)
  window.addEventListener('keyup', e => release(keyNames[e.key] || digit(e.key)))
  window.addEventListener('blur', releaseAll)
  document.addEventListener('visibilitychange', releaseAll)

  async function discover() {
    setup()
    if (!ready || !['localhost','127.0.0.1','[::1]'].includes(location.hostname)) return
    try {
      const response = await fetch('/__symbian/devices.json')
      if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json')) return
      devices = await response.json()
      for (const item of devices) device.add(new Option(item.name, item.id), device.options.length - 1)
      if (!devices.length || runtime || $('emu-rom').files.length) return
      const param = new URLSearchParams(location.search).get('symbian')
      const requested = devices.find(d => d.id === param)
      device.value = requested?.id ?? devices[0].id
      setup()
    } catch { /* Static hosting still supports file import. */ }
  }
  return {
    model,
    get source() { return source },
    input(id) {
      if (!source) return false
      const name = id.startsWith('sym:') ? id.slice(4) : id.startsWith('key:') ? digit(id.slice(4)) : actions[id]
      if (name) press(name)
      return !!name || id.startsWith('key:')
    },
  }
}
