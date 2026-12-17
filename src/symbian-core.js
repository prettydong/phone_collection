// One isolated Emscripten runtime per session. Disposing the frame releases
// the guest OS, workers and WebGL context without reloading the collection.
export function createRuntime(report, onFrame, onFailure) {
  const frame = document.createElement('iframe')
  frame.className = 'symbian-runtime'
  frame.title = 'EKA2L1 Web'
  frame.inert = true
  frame.allow = "camera 'none'; microphone 'none'; geolocation 'none'"
  const abort = new AbortController()
  const { signal } = abort
  let api, canvas, raf, timeout, handoff
  let started = false

  function dispose() {
    abort.abort()
    frame.contentWindow?.cancelAnimationFrame(raf)
    clearTimeout(timeout)
    clearTimeout(handoff)
    frame.remove()
  }

  async function init({ files, phone, sis }) {
    timeout = setTimeout(() => onFailure(new Error('内核加载超时，请检查本地服务。')), 45000)
    await new Promise((resolve, reject) => {
      frame.onload = resolve
      frame.onerror = reject
      frame.src = './eka2l1/frame.html'
      document.body.append(frame)
    })
    signal.throwIfAborted()
    api = frame.contentWindow.EKA2L1
    if (!api) throw new Error('未找到 EKA2L1，请检查 eka2l1 资源目录。')
    canvas = frame.contentDocument.querySelector('#canvas')
    frame.contentWindow.addEventListener('error', event => {
      if (!signal.aborted) onFailure(new Error(event.message || '模拟器异常停止'))
    })
    await api.boot({canvas, temporary: true, onProgress: pct => report('正在加载 EKA2L1 · ' + pct + '%')})
    clearTimeout(timeout)
    signal.throwIfAborted()
    api.applyPerfPrefs()

    if (phone && api.setPhoneBootMode(true) !== 0) throw new Error('无法启用系统启动模式。')

    async function read(source, label) {
      signal.throwIfAborted()
      if (typeof source !== 'string') return source
      report('正在读取 ' + label)
      const response = await fetch('/__symbian/' + source, {signal})
      if (!response.ok) throw new Error('本机固件不可用，请重新选择文件。')
      return response.blob()
    }
    const progress = label => (done, total) => {
      signal.throwIfAborted()
      report('正在载入 ' + label + ' · ' + Math.round(100 * done / total) + '%')
    }
    // Stream the Z drive into the guest FS in small batches, yielding between
    // chunks. Avoid holding a second RPKG in MEMFS during device activation.
    const [rom, rpkg] = files
    const stream = rpkg && api.canStreamRpkg()
    const target = stream
      ? await api.streamInstallRpkg(await read(rpkg, 'RPKG'), progress('RPKG'))
      : '/tmp/device.rom'
    await api.writeFileToVFS(await read(rom, 'ROM'), target, progress('ROM'))
    const packagePath = rpkg && !stream ? '/tmp/device.rpkg' : ''
    if (packagePath) await api.writeFileToVFS(await read(rpkg, 'RPKG'), packagePath, progress('RPKG'))
    report('正在初始化设备…')
    await new Promise(resolve => setTimeout(resolve, 40))
    signal.throwIfAborted()
    const result = api.initDevice(stream ? '' : target, packagePath)
    if (result !== 0) throw new Error('固件初始化失败 · ' + api.decodeInstallError(result))
    if (!stream) api.module.FS.unlink(target)
    if (packagePath) api.module.FS.unlink(packagePath)
    if (sis) {
      report('正在安装应用…')
      const path = '/tmp/app.' + (sis.name.toLowerCase().endsWith('.sisx') ? 'sisx' : 'sis')
      await api.writeFileToVFS(sis, path)
      signal.throwIfAborted()
      const code = api.installPackage(path)
      api.module.FS.unlink(path)
      if (code !== 0) throw new Error('应用安装失败 · ' + code)
    }
    api.setPaused(true)
    return api.appList().filter(app => !app.j2me)
  }

  function launch(uid) {
    const phone = uid === undefined
    const code = phone ? api.bootPhone() : api.launchApp(uid)
    if (code !== 0 && !(phone && code === 1)) {
      throw new Error(phone ? '系统启动失败，请改选内置应用。错误码 ' + code : '应用启动失败 · ' + code)
    }
    if (phone) {
      // Match the upstream player's delayed handoff from EStart to the shell.
      handoff = setTimeout(function finish() {
        if (api.finishPhoneStartup() === 1) handoff = setTimeout(finish, 500)
      }, 12000)
    }
    api.setPaused(false)
    // Register after SDL on the guest's animation clock. Parent RAF runs
    // before child RAF in Chromium, which would sample the previous image.
    const guest = frame.contentWindow
    const start = guest.performance.now()
    let lastFrame = 0, lastStatus = -Infinity
    function pump(now) {
      if (signal.aborted) return
      try {
        if (now - lastStatus >= 250) {
          lastStatus = now
          const exit = !phone && api.lastAppExit()
          if (exit) throw new Error('应用已退出 · ' + exit.category + ' ' + exit.reason)
          if (!started && now - start > 45000) throw new Error('未收到画面，请换一个应用或固件。')
        }
        const count = api.redrawCount()
        if (count && count !== lastFrame) {
          lastFrame = count
          started = true
          onFrame(canvas)
        }
        raf = guest.requestAnimationFrame(pump)
      } catch (error) { onFailure(error) }
    }
    raf = guest.requestAnimationFrame(pump)
  }

  function key(name, down) {
    if (started && !signal.aborted && Object.hasOwn(api.keys, name)) api.sendKey(api.keys[name], down)
  }
  return { init, launch, dispose, key }
}
