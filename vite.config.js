import { readFileSync } from 'node:fs'
import { localSymbian } from './tools/local-symbian.js'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Keep Three.js attribution with the single, portable file.
const license = readFileSync(new URL('./node_modules/three/LICENSE', import.meta.url), 'utf8')
// The EKA2L1 pthread build requires SharedArrayBuffer.
const headers = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
}
export default defineConfig({
  server: { headers },
  preview: { headers },
  plugins: [
    viteSingleFile(),
    { name: 'local-symbian', configureServer: localSymbian, configurePreviewServer: localSymbian },
    {
      name: 'three-license',
      apply: 'build',
      transformIndexHtml: html => html.replace('</html>', '<!--\n' + license + '\n-->\n</html>'),
    },
  ],
  build: { modulePreload: false },
})
