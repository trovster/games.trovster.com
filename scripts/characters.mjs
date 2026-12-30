// Takes the characters out of the Sewniverse games, for the home page to draw: node scripts/characters.mjs [name …]
// Needs the games' folders beside this one with their packages installed, Playwright's headless Chromium, cwebp and ImageMagick, and
// npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer playwright-core
// Then, once the site is built: node scripts/characters.mjs pictures https://games.trovster.test, for the pictures shown until the models load.
// And for Tiny Tarmac's Big Red, whose model is scripts/truck.mjs's: node scripts/characters.mjs pictures https://games.trovster.test/tiny-tarmac/
// The games make their characters in code, so this runs each game, makes one of each, and saves its shape as source/models/<name>.glb.
// A material's name says which fabric it is, how often it repeats, and how much its edges catch the light: resources/js/characters-stage.js reads it.
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt, simplify, weld } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { chromium } from 'playwright-core'
import { execFileSync, spawn } from 'node:child_process'
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const games = resolve(root, '../games')
const models = join(root, 'source/models')
const textures = join(root, 'source/img/fabrics')
const only = process.argv.slice(2)

const still = 'x: 0, y: 0, vx: 0, vy: 0, time: 0, calm: true'
const doll = id => `const { Doll } = await import('/src/view/Doll.ts'); const c = new Doll('${id}'); c.feel('open'); for (let i = 0; i < 120; i++) c.update({ ${still}, sway: 0, swinging: 0, bobble: 0, dt: 1 / 60 }); c.feel('open'); return c.root`
/** Each game, and the code that makes its characters and poses them. */
const characters = {
  'rocket-hop': {
    thimble: `const { Rocket } = await import('/src/view/Rocket.ts'); const c = new Rocket(); for (let i = 0; i < 120; i++) c.update({ lean: 0, burning: false, legs: true, power: 0, time: 0, dt: 1 / 60, wind: 0, calm: true }); c.feel('open'); return c.root`
  },
  'bobble-up': Object.fromEntries(['bob', 'denim', 'needle', 'pom', 'tuft', 'mitten', 'cross'].map(id => [id, doll(id)])),
  'cosmic-stitch': {
    scraps: `const { saucer } = await import('/src/view/Saucer.ts'); const c = saucer('none', false); c.userData.half.visible = c.userData.pins.visible = false; return c`
  },
  'patch-dash': {
    patch: `const { Puppy } = await import('/src/view/Puppy.ts'); const c = new Puppy(); for (let i = 0; i < 200; i++) c.update({ ${still}, face: 1, grounded: true, dashing: false, patched: true, sit: true, glad: false, mood: 'open', dt: 1 / 60 }); return c.root`,
    stitch: `const { Runaway } = await import('/src/view/Things.ts'); const c = new Runaway(); c.update(0, 0, 0, false, 0); return c.root`
  },
  'button-fling': {
    spool: `const { Spool } = await import('/src/view/Spool.ts'); const c = new Spool(); c.blink = 9; for (let i = 0; i < 120; i++) c.update({ angle: 24, pull: 0, winding: 0, mood: 'open', look: { x: 1.5, y: 2.5 }, time: 0, dt: 1 / 60, calm: true }); return c.root`
  }
}

/** Runs in the game's page: every visible shape, in one place, sorted by what it's made of. */
async function grab(code) {
  const root = await new (Object.getPrototypeOf(async () => {}).constructor)(code)()
  const groups = new Map()
  root.updateMatrixWorld(true)
  const visit = object => {
    if (!object.visible) return
    object.children.forEach(visit)
    if (!object.isMesh) return
    const g = object.geometry, { position, normal, uv } = g.attributes, all = Array.isArray(object.material) ? object.material : [object.material]
    const count = object.isInstancedMesh ? object.count : 1, one = object.matrixWorld.clone()
    if (object.instanceColor) throw new Error('Instances with colours of their own are left out')
    const parts = all.length > 1 ? g.groups.map(p => [p.start, p.count, all[p.materialIndex]]) : [[0, (g.index ?? position).count, all[0]]]
    for (const [start, long, m] of parts) {
      if (!m.visible || m.opacity === 0) continue
      const kind = m.map?.source.data.src?.match(/([a-z]+)\.webp/)?.[1] ?? (m.envMap ? 'tin' : 'plain')
      if (m.map && kind === 'plain') throw new Error('A picture that isn\'t a fabric')
      const made = { kind, tile: m.map?.repeat.x ?? 1, fuzz: parseFloat(m.customProgramCacheKey().replace('craft', '')) || 0, color: m.color.toArray(), rough: m.roughness, metal: m.metalness, glow: m.emissive.toArray().map(c => c * m.emissiveIntensity), opacity: m.transparent ? m.opacity : 1, double: m.side === 2 }, v = root.position.clone()
      // Facets are kept apart and saved without normals: a viewer then works them out, and their points can be shared.
      const [smooth, flat] = [false, true].map(flat => { const key = JSON.stringify({ ...made, flat }); if (!groups.has(key)) groups.set(key, { at: [], normal: [], uv: [], index: [] }); return groups.get(key) })
      for (let i = 0; i < count; i++) {
        const matrix = one.clone()
        if (object.isInstancedMesh) { const each = one.clone(); object.getMatrixAt(i, each); matrix.multiply(each) }
        const flip = matrix.determinant() < 0, turn = matrix.clone().invert().transpose(), bases = [smooth, flat].map(to => to.at.length / 3)
        for (const to of [smooth, flat]) for (let n = 0; n < position.count; n++) {
          v.fromBufferAttribute(position, n).applyMatrix4(matrix); to.at.push(v.x, v.y, v.z)
          v.fromBufferAttribute(normal, n).transformDirection(turn); to.normal.push(v.x, v.y, v.z)
          to.uv.push(uv?.getX(n) ?? 0, uv?.getY(n) ?? 0)
        }
        for (let n = start; n < start + long; n += 3) {
          const [a, b, c] = [0, 1, 2].map(k => g.index ? g.index.getX(n + k) : n + k), same = k => Math.abs(normal.getX(a) - normal.getX(k)) + Math.abs(normal.getY(a) - normal.getY(k)) + Math.abs(normal.getZ(a) - normal.getZ(k)) < 1e-4
          const facet = same(b) && same(c), to = facet ? flat : smooth, base = bases[facet ? 1 : 0]
          to.index.push(base + a, base + (flip ? c : b), base + (flip ? b : c))
        }
      }
    }
  }
  visit(root)
  return [...groups].filter(([, g]) => g.index.length).map(([key, g]) => ({ ...JSON.parse(key), ...g }))
}

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })

async function save(name, groups) {
  // It stands in the middle, on the ground. `tall` and `wide` are how much room it needs, however it's turned.
  const axis = n => { let low = Infinity, high = -Infinity; for (const g of groups) for (let i = n; i < g.at.length; i += 3) { low = Math.min(low, g.at[i]); high = Math.max(high, g.at[i]) } return [low, high] }
  const [x, y, z] = [axis(0), axis(1), axis(2)], middle = [(x[0] + x[1]) / 2, y[0], (z[0] + z[1]) / 2]
  let wide = 0
  const doc = new Document(), buffer = doc.createBuffer(), mesh = doc.createMesh(name)
  for (const g of groups) {
    for (let i = 0; i < g.at.length; i += 3) { for (let k = 0; k < 3; k++) g.at[i + k] -= middle[k]; wide = Math.max(wide, Math.hypot(g.at[i], g.at[i + 2])) }
    const cloth = !['plain', 'tin'].includes(g.kind)
    let tile = g.tile
    if (cloth) {
      // From 0 to 1, so that they pack into fewer bytes. The fabric repeats more often to make up for it.
      const low = [0, 1].map(k => g.uv.reduce((m, u, i) => i % 2 === k ? Math.min(m, u) : m, Infinity)), high = [0, 1].map(k => g.uv.reduce((m, u, i) => i % 2 === k ? Math.max(m, u) : m, -Infinity)), long = Math.max(high[0] - low[0], high[1] - low[1]) || 1
      g.uv = g.uv.map((u, i) => (u - low[i % 2]) / long); tile *= long
    }
    const material = doc.createMaterial([g.kind, tile.toFixed(3), g.fuzz].join('|')).setBaseColorFactor([...g.color, g.opacity]).setRoughnessFactor(g.rough).setMetallicFactor(g.metal).setEmissiveFactor(g.glow.map(c => Math.min(1, c))).setDoubleSided(g.double).setAlphaMode(g.opacity < 1 ? 'BLEND' : 'OPAQUE')
    // Rounded, so that points which are only a hair apart become one.
    const list = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer)
    const part = doc.createPrimitive().setMaterial(material).setAttribute('POSITION', list('VEC3', new Float32Array(g.at.map(n => Math.round(n * 5e3) / 5e3)))).setIndices(list('SCALAR', new Uint32Array(g.index)))
    if (!g.flat) part.setAttribute('NORMAL', list('VEC3', new Float32Array(g.normal.map(n => Math.round(n * 60) / 60))))
    if (cloth) part.setAttribute('TEXCOORD_0', list('VEC2', new Float32Array(g.uv.map(n => Math.round(n * 4e3) / 4e3))))
    mesh.addPrimitive(part)
  }
  doc.createScene().addChild(doc.createNode(name).setMesh(mesh)).setExtras({ tall: +(y[1] - y[0]).toFixed(3), wide: +wide.toFixed(3) })
  const before = groups.reduce((n, g) => n + g.index.length / 3, 0)
  await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: before > 30000 ? 0.0025 : 0.0009 }), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 13, quantizeNormal: 8, quantizeTexcoord: 11 }))
  const file = await io.writeBinary(doc), after = mesh.listPrimitives().reduce((n, p) => n + p.getIndices().getCount() / 3, 0)
  await io.write(join(models, `${name}.glb`), doc)
  console.log(`${name}: ${mesh.listPrimitives().length} materials, ${before} triangles down to ${after}, ${Math.round(file.length / 1024)} KB`)
}

const cache = join(homedir(), 'Library/Caches/ms-playwright')
const shell = readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)
const browser = await chromium.launch({ executablePath: join(cache, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })

if (only[0] === 'pictures') {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2.3, reducedMotion: 'reduce', ignoreHTTPSErrors: true }), folder = join(root, 'source/img/characters')
  mkdirSync(folder, { recursive: true })
  await page.goto(only[1])
  for (const stage of await page.locator('[data-character]').all()) {
    await stage.scrollIntoViewIfNeeded()
    const [name, data] = await stage.evaluate(async e => { while (!('ready' in e.dataset)) await new Promise(requestAnimationFrame); return [e.dataset.character, e.querySelector('canvas').toDataURL()] })
    execFileSync('magick', ['-', '-resize', '560x560', '-quality', '82', '-define', 'webp:alpha-quality=85', join(folder, `${name}.webp`)], { input: Buffer.from(data.split(',')[1], 'base64') })
  }
  await browser.close()
  process.exit()
}

mkdirSync(models, { recursive: true }); mkdirSync(textures, { recursive: true })
await Promise.all(Object.entries(characters).map(async ([game, list], i) => {
  const wanted = Object.entries(list).filter(([name]) => !only.length || only.includes(name))
  if (!wanted.length) return
  const url = `http://127.0.0.1:${5241 + i}/`, server = spawn('node', ['node_modules/.bin/vite', '--port', String(5241 + i), '--strictPort', '--host', '127.0.0.1'], { cwd: join(games, game), stdio: 'ignore' })
  try {
    for (let n = 0; !await fetch(url).catch(() => null); n++) { if (n > 50) throw new Error(`${game} did not start`); await new Promise(done => setTimeout(done, 200)) }
    const page = await browser.newPage()
    await page.goto(url); await page.waitForFunction(() => window.game && document.querySelector('#splash.done'), null, { timeout: 40000 })
    for (const [name, code] of wanted) await save(name, await page.evaluate(grab, code))
  } finally { server.kill() }
}))
await browser.close()

if (!only.length) {
  for (const kind of ['felt', 'cord', 'knit', 'hessian', 'wood', 'suede']) for (const end of ['', '_n']) copyFileSync(join(games, 'rocket-hop/public/assets/textures', `${kind}${end}.webp`), join(textures, `${kind}${end}.webp`))
  for (const planet of ['earth', 'venus', 'mars', 'jupiter']) for (const [end, quality] of [['', 80], ['_n', 72], ['_h', 80], ...(planet === 'venus' ? [['_e', 72]] : [])]) {
    execFileSync('cwebp', ['-quiet', '-q', String(quality), '-m', '6', '-resize', '1024', '512', join(games, 'rocket-hop/public/assets/textures', `globe_${planet}${end}.webp`), '-o', join(textures, `${planet}${end}.webp`)])
  }
}
