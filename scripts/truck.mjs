// Takes Tiny Tarmac's truck out of the game, for the home page's Tiny Tarmac section: node scripts/truck.mjs
// Needs ../games/tiny/tiny-tarmac beside this folder with its packages installed, Playwright's headless Chromium, and
// npm i --no-save playwright-core
// It runs the game, builds the truck, loaded with its five boxes, and saves it as source/models/truck.glb.
// The parts keep their names (body, wheel-0 to wheel-3) so that resources/js/tiny-tarmac.js can drive and sway it.
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const game = resolve(root, '../games/tiny/tiny-tarmac')
const url = 'http://127.0.0.1:5251/'
const server = spawn('node', ['node_modules/.bin/vite', '--port', '5251', '--strictPort', '--host', '127.0.0.1'], { cwd: game, stdio: 'ignore' })
const cache = join(homedir(), 'Library/Caches/ms-playwright')
const shell = readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)
const browser = await chromium.launch({ executablePath: join(cache, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })

try {
  for (let n = 0; !await fetch(url).catch(() => null); n++) { if (n > 50) throw new Error('the game did not start'); await new Promise(done => setTimeout(done, 200)) }
  const page = await browser.newPage()
  await page.goto(url)
  const bytes = await page.evaluate(async () => {
    const { Truck } = await import('/src/models.ts')
    const { Vehicle } = await import('/src/game/Vehicle.ts')
    const { GLTFExporter } = await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js')
    const truck = new Truck(), v = new Vehicle()
    truck.update(v, 1, 0, 5, 0)
    truck.root.position.set(0, 0, 0); truck.root.name = 'truck'; truck.body.name = 'body'
    truck.wheels.forEach((w, i) => { w.name = `wheel-${i}`; w.children[0].name = `tyre-${i}` })
    // Each box is made with both its cardboard and its wrapping paper; keep the cardboard.
    for (const box of truck.boxes) {
      const { start, count } = box.geometry.groups[0], from = box.geometry, g = new from.constructor()
      for (const [name, a] of Object.entries(from.attributes)) g.setAttribute(name, new a.constructor(a.array.slice(start * a.itemSize, (start + count) * a.itemSize), a.itemSize, a.normalized))
      box.geometry = g
    }
    const data = await new GLTFExporter().parseAsync(truck.root, { binary: true })
    return Array.from(new Uint8Array(data))
  })
  mkdirSync(join(root, 'source/models'), { recursive: true })
  writeFileSync(join(root, 'source/models/truck.glb'), Buffer.from(bytes))
  console.log(`truck: ${Math.round(bytes.length / 1024)} KB`)
} finally { await browser.close(); server.kill() }
