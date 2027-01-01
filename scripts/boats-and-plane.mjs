// Takes the boats out of the Tiny Tides and the plane out of Tiny Turbulence, for the dividers before their games: node scripts/boats-and-plane.mjs
// Needs the games beside this folder, in ../games/tiny, with their packages installed, Playwright's headless Chromium, and
// npm i --no-save playwright-core
// It saves the red boat and the tug, in that order, as source/models/boats.glb, and the plane, without its parcels, as source/models/plane.glb.
// The plane's propeller is named `prop`, and its blur `disc`, so that resources/js/truck.js can spin it.
import { chromium } from 'playwright-core'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createServer } from 'vite'

const root = resolve(import.meta.dirname, '..'), games = resolve(root, '../games/tiny'), work = mkdtempSync(join(tmpdir(), 'boats-and-plane-'))
const cache = join(homedir(), 'Library/Caches/ms-playwright')
const shell = readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)
// All the games at once, sharing one copy of three.js, as in series-artwork.mjs.
const server = await createServer({
  configFile: false, root: games, publicDir: false, cacheDir: join(work, 'vite'), logLevel: 'error',
  resolve: { alias: [{ find: /^three\/addons/, replacement: join(games, 'tiny-tide/node_modules/three/examples/jsm') }, { find: /^three$/, replacement: join(games, 'tiny-tide/node_modules/three/build/three.module.js') }] },
  optimizeDeps: { noDiscovery: true },
  server: { host: '127.0.0.1', port: 5271, hmr: false, watch: null }
})
const browser = await chromium.launch({ executablePath: join(cache, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })

// Runs in the page.
const take = async () => {
  const three = '/tiny-tide/node_modules/three/', [{ BufferAttribute, BufferGeometry, Group, MeshBasicMaterial, MeshStandardMaterial }, { mergeVertices }, { GLTFExporter }, { delivery, model }, { tug }, { RedPlane }] = await Promise.all([
    `${three}build/three.module.js`, `${three}examples/jsm/utils/BufferGeometryUtils.js`, `${three}examples/jsm/exporters/GLTFExporter.js`,
    '/tiny-tide/src/sea/Fleet.ts', '/tiny-tide-3/src/game/Ships.ts', '/tiny-turbulence/src/view/Fleet.ts'
  ].map(file => import(file)))

  /**
   * Only what shows and what a glTF file can hold. They are small on the page: corners go to the nearest 5 cm or so, which is less than a pixel, the triangles that leaves with no size are dropped,
   * and corners that match are shared. Without normals, the page draws them flat-shaded.
   */
  const shape = from => {
    const g = new BufferGeometry(), order = from.index?.array ?? Array.from({ length: from.attributes.position.count }, (_, i) => i), at = from.attributes.position, step = at.array.reduce((most, v) => Math.max(most, Math.abs(v) / 127), 0.05), kept = []
    const p = Array.from(at.array, v => Math.round(v / step)), same = (a, b) => [0, 1, 2].every(i => p[a * 3 + i] === p[b * 3 + i])
    for (let i = 0; i < order.length; i += 3) { const [a, b, c] = order.slice(i, i + 3); if (!same(a, b) && !same(b, c) && !same(a, c)) kept.push(a, b, c) }
    const take = (name, size, Type, by, normalized) => { const a = from.attributes[name]; if (a) g.setAttribute(name, new BufferAttribute(Type.from(kept.flatMap(i => Array.from({ length: size }, (_, k) => by(a.getComponent(i, k))))), size, normalized)) }
    take('position', 3, Int8Array, v => Math.round(v / step))
    take('color', 3, Uint8Array, v => Math.round(Math.min(1, v) * 255), true)
    return { g: mergeVertices(g), step }
  }
  const tidy = (root, name) => {
    const gone = []
    root.name = name
    root.traverse(o => {
      if (!o.visible) gone.push(o)
      if (!o.isMesh || !o.visible) return
      const { material: m } = o, { g, step } = shape(o.geometry)
      const look = { color: m.color, vertexColors: m.vertexColors, transparent: m.transparent, opacity: m.opacity, side: m.side }
      o.geometry = g
      o.scale.setScalar(step)
      o.material = m.isMeshBasicMaterial ? new MeshBasicMaterial(look) : new MeshStandardMaterial({ ...look, roughness: 0.9, metalness: 0 })
    })
    gone.forEach(o => o.removeFromParent())
    return root
  }
  const save = async root => Array.from(new Uint8Array(await new GLTFExporter().parseAsync(root, { binary: true })))

  const boats = new Group(), plane = new RedPlane()
  boats.add(tidy(model(delivery()), 'red'), tidy(model(tug()), 'tug'))
  Object.assign(plane.prop, { name: 'prop' }); Object.assign(plane.disc, { name: 'disc' })
  return { boats: await save(boats), plane: await save(tidy(plane.root, 'plane')) }
}

try {
  await server.listen()
  const url = server.resolvedUrls.local[0], page = await browser.newPage()
  page.on('pageerror', error => console.error(error.message))
  page.on('console', message => message.type() === 'error' && console.error(message.text()))
  await page.route(`${url}empty`, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }))
  await page.goto(`${url}empty`)
  for (const [name, bytes] of Object.entries(await page.evaluate(take))) {
    writeFileSync(join(root, `source/models/${name}.glb`), Buffer.from(bytes))
    console.log(`${name}: ${Math.round(bytes.length / 1024)} KB`)
  }
} finally {
  await browser.close()
  await server.close()
  rmSync(work, { recursive: true, force: true })
}
