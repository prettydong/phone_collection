// Keep device dumps outside both the Vite root and the distributable build.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const folder = join(homedir(), 'Library', 'Application Support', 'phone_collection', 'symbian')
const devices = [
  { id: '5320', name: 'Nokia 5320 XpressMusic', files: ['5320.rom', '5320.rpkg'] },
  { id: 'n95', name: 'Nokia N95', files: ['n95.rom', 'n95.rpkg'] },
  { id: 'ngage', name: 'N-Gage QD', files: ['ngage.rom'] },
]

export function localSymbian({ middlewares }) {
  middlewares.use('/__symbian', (req, res) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('Cache-Control', 'no-store')
    if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) ||
        !/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(req.headers.host) ||
        req.headers['sec-fetch-site'] !== 'same-origin' || req.method !== 'GET') {
      res.writeHead(403).end()
      return
    }
    const available = devices.filter(d => d.files.every(file => existsSync(join(folder, file))))
    if (req.url === '/devices.json') {
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(available))
      return
    }
    const file = available.flatMap(d => d.files).find(file => req.url === '/' + file)
    if (!file) return res.writeHead(404).end()
    const path = join(folder, file)
    res.setHeader('Content-Type', 'application/octet-stream')
    res.setHeader('Content-Length', statSync(path).size)
    createReadStream(path).on('error', () => res.destroy()).pipe(res)
  })
}
