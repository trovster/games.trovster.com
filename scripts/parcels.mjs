// Takes the parcels out of Tiny Tarmac: Night Sort, for the conveyor belt before the Arcade games: node scripts/parcels.mjs
// Needs ../games/tiny/tiny-tarmac-night-sort beside this folder with its packages installed, Playwright's headless Chromium, and
// npm i --no-save playwright-core
// It saves eight of the game's sixteen, two in each colour and two with each shape, as source/models/parcels.glb.
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..'), url = 'http://127.0.0.1:5252/'
const server = spawn('node', ['node_modules/.bin/vite', '--port', '5252', '--strictPort', '--host', '127.0.0.1'], { cwd: resolve(root, '../games/tiny/tiny-tarmac-night-sort'), stdio: 'ignore' })
const cache = join(homedir(), 'Library/Caches/ms-playwright')
const shell = readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)
const browser = await chromium.launch({ executablePath: join(cache, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })

try {
  for (let n = 0; !await fetch(url).catch(() => null); n++) { if (n > 50) throw new Error('the game did not start'); await new Promise(done => setTimeout(done, 200)) }
  const page = await browser.newPage()
  await page.route(`${url}empty`, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }))
  await page.goto(`${url}empty`)
  const bytes = await page.evaluate(async () => {
    const code = await (await fetch('/src/game/Depot.ts')).text()
    const { BufferAttribute, Group, Mesh, MeshStandardMaterial, Scene, WebGLRenderer } = await import(code.match(/"(\/node_modules\/\.vite\/deps\/three\.js[^"]*)"/)[1]) // the same copy as the game has
    const [{ Depot }, { mergeVertices }, { GLTFExporter }] = await Promise.all([import('/src/game/Depot.ts'), import('/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'), import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js')])
    const { boxes } = new Depot(new Scene(), new WebGLRenderer()), parcels = new Group(), look = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })
    for (const i of [0, 5, 10, 15, 3, 4, 9, 14]) { // the colour is i / 4, and the shape is what's left
      const g = mergeVertices(boxes[i])
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(name)) g.deleteAttribute(name)
      g.setAttribute('color', new BufferAttribute(Uint8Array.from(g.attributes.color.array, v => Math.round(Math.min(1, v) * 255)), g.attributes.color.itemSize, true))
      parcels.add(new Mesh(g, look))
    }
    return Array.from(new Uint8Array(await new GLTFExporter().parseAsync(parcels, { binary: true })))
  })
  writeFileSync(join(root, 'source/models/parcels.glb'), Buffer.from(bytes))
  console.log(`parcels: ${Math.round(bytes.length / 1024)} KB`)
} finally { await browser.close(); server.kill() }
