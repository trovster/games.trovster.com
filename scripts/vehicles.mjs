// Takes the vehicles out of the games where you choose one, for those games' pages:
//   node scripts/vehicles.mjs models [game] [id]                              each one's shape, as source/models/vehicles/<game>/<id>.glb
//   node scripts/vehicles.mjs pictures https://games.trovster.test [game]     once the site has them, the picture shown until each model loads, as source/img/games/<game>/vehicle-<id>.webp
// Needs the games beside this folder, in ../games, with their packages installed, Playwright's headless Chromium, ImageMagick, and
// npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer playwright-core
// The games make their vehicles in code, so this imports that code into an empty page, parks one of each, and saves what it's made of.
import { Document, Logger, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP, KHRMaterialsUnlit } from '@gltf-transform/extensions'
import { meshopt, simplify, weld } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { chromium } from 'playwright-core'
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const home = game => resolve(root, game.startsWith('tiny-') ? '../games/tiny' : '../games', game)

/** Tiny Tarmac's racers, the boats and the planes are all listed and built the same way, in their first colours. */
const tiny = (list, defs, file, model) => `await import('/src/style.css'); await document.fonts.load('italic 900 100px Barlow')
  const { ${defs} } = await import('/src/${list}.ts'), { ${model} } = await import('/src/${file}.ts')
  return ${defs}.map(d => { const m = new ${model}(d, d.colour, d.number); m.park?.(); return [d.id, m.root, d.colour] })`
const cars = tiny('game/Car', 'CARS', 'cars', 'CarModel'), bikes = tiny('game/Bike', 'BIKES', 'bikes', 'BikeModel')
/** Each game, and the code that returns its vehicles: an id, and the shape. They face +z, unless it says that they're `backwards`. */
const GAMES = {
  'tiny-tarmac-kerb-appeal': { code: cars },
  'tiny-tarmac-open-wheels': { code: cars },
  'tiny-tarmac-silent-running': { code: cars },
  'tiny-tarmac-heavy-traffic': { code: tiny('game/Truck', 'TRUCKS', 'trucks', 'TruckModel') },
  'tiny-tarmac-mud-scramble': { code: cars },
  'tiny-tarmac-loose-ends': { code: cars },
  'tiny-tarmac-beyond-the-map': { code: cars },
  'tiny-tarmac-quick-off-the-mark': { code: cars },
  'tiny-tarmac-crush-hour': { code: cars },
  'tiny-tarmac-knee-down': { code: bikes },
  'tiny-tarmac-big-air': { code: bikes, painted: true }, // pure white in its shapes is where the paint goes
  'tiny-tarmac-full-lock': { code: bikes },
  'tiny-tide-2': { floats: true, code: tiny('game/Boat', 'BOATS', 'game/Models', 'BoatModel') }, // the water is at 0
  'tiny-turbulence-2': { code: tiny('game/Plane', 'PLANES', 'view/Models', 'PlaneModel') },
  'tailhook': { backwards: true, code: `const { makeJet } = await import('/src/jet.ts'); return ['kestrel', 'manta', 'shrike'].map((id, i) => [id, makeJet(i).root])` },
  'rough-draft': {
    error: 0.001, // its lines are thin
    code: `await import('/src/style.css'); await document.fonts.load("italic 800 80px 'Barlow Condensed'")
      const { CARS, carModel } = await import('/src/game/Cars.ts'), { CAR } = await import('/src/sim/Vehicle.ts'), colours = { mini: 'red', impreza: 'yellow', quattro: 'orange', celica: 'green', peugeot: 'yellow', delta: 'red' }
      return Object.keys(CARS).map((model, i) => {
        const c = carModel({ model, colour: colours[model], number: String(i * 11 + 7).padStart(2, '0') })
        c.wheels.forEach((w, n) => w.position.set(n % 2 ? -CAR.halfTrack : CAR.halfTrack, CAR.wheelRadius - CAR.height, n < 2 ? CAR.front : CAR.rear))
        c.aerial.scale.y = 0.4 // or it would be as tall again as the car
        return [model, c.root]
      })`,
  },
  'hairpin-heroes': {
    backwards: true,
    stand: 'public/assets/models/brand/podium.glb', // from its garage
    code: `const { CarModel, loadCars } = await import('/src/game/CarModel.ts'); await loadCars()
      return [['street', '#fc281f'], ['rally', '#ffda15'], ['circuit', '#286aff']].map(([theme, hex]) => [theme, new CarModel(hex, theme).root])`,
  },
  'turbo-poly-rally': {
    babylon: true,
    code: `const { buildVehicle } = await import('/src/game/Vehicles.ts'), { Engine, Scene } = await import((await (await fetch('/src/game/Vehicles.ts')).text()).match(/"(\\/node_modules\\/\\.vite\\/deps\\/@babylonjs_core\\.js[^"]*)"/)[1])
      const scene = new Scene(new Engine(document.createElement('canvas')))
      return ['sports', 'pickup', 'bike', 'f1'].map(id => { const m = buildVehicle(scene, id); m.setBraking(false); return [id, m.root] })`,
  },
}

/** Runs in the page: makes the vehicles, and says what they are. */
async function make(code) {
  window.vehicles = await new (Object.getPrototypeOf(async () => {}).constructor)(code)()
  return window.vehicles.map(([id]) => id)
}
/** Runs in the page: every visible shape of a vehicle, in one place, sorted by what it's made of. Colours go in the corners, so that few materials are needed. */
async function grab({ id, babylon, painted }) {
  const [, root, paint] = window.vehicles.find(v => v[0] === id), pictures = new Map(), short = a => a.map(n => Math.round(n * 1e4) / 1e4)
  const picture = async image => {
    if (!pictures.has(image)) {
      const small = Math.min(1, 512 / Math.max(image.width, image.height)), canvas = Object.assign(document.createElement('canvas'), { width: Math.round(image.width * small), height: Math.round(image.height * small) })
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height); pictures.set(image, canvas.toDataURL('image/webp', 0.9))
    }
    return pictures.get(image)
  }
  // Rough Draft's cars are drawn in ink, which its own renderer does. Here, the shading is a flat grey, and the lines are part of the shape.
  const pen = [0x1d, 0x1d, 0x1d].map(c => (c / 255) ** 2.2)
  const shade = (m, more) => {
    const { inkTone, inkFilled } = m.userData.ink, tone = Math.max(0, Math.min(1, inkTone.value + more)), base = m.map ? [1, 1, 1] : inkFilled.value ? m.color.toArray() : [0.92, 0.9, 0.82]
    return base.map((c, k) => ((c ** (1 / 2.2)) * (1 - tone) + (pen[k] ** (1 / 2.2)) * tone) ** 2.2)
  }
  const draw = (at, object, m) => {
    const to = at({ unlit: true, rough: 1, metal: 0, glow: [0, 0, 0], opacity: 1, double: false }, true), { position: p, normal: n, ink, inkEach } = object.geometry.attributes, { inkTone } = m.userData.ink
    const flip = object.matrixWorld.determinant() < 0, turn = object.matrixWorld.clone().invert().transpose(), V = object.position.constructor, edges = new Map(), wide = 0.009
    const put = (...points) => { for (const q of points) { to.index.push(to.at.length / 3); to.at.push(q.x, q.y, q.z); to.normal.push(0, 1, 0); to.color.push(...pen); to.uv.push(0, 0) } }
    for (let i = 0; i < p.count; i += 3) {
      if (inkTone.value + (ink?.getY(i) ?? 0) > 0.7) continue // black already
      const abc = [i, i + 1, i + 2].map(k => new V().fromBufferAttribute(p, k).applyMatrix4(object.matrixWorld)), face = new V().crossVectors(abc[1].clone().sub(abc[0]), abc[2].clone().sub(abc[0])).normalize()
      // Round the outside of each solid part: the same shape a little bigger, and inside out.
      if (!ink?.getX(i)) { const out = abc.map((q, k) => q.clone().addScaledVector(new V().fromBufferAttribute(n, i + k).transformDirection(turn), wide * 1.6)); put(...(flip ? out : out.reverse())) }
      const keys = abc.map(q => q.toArray().map(c => Math.round(c * 2000)).join())
      for (let k = 0; k < 3; k++) {
        const j = (k + 1) % 3
        if (keys[k] === keys[j]) continue
        const key = [keys[k], keys[j]].sort().join() + `|${ink?.getX(i)}|${inkEach?.getX(i)}`, edge = edges.get(key)
        if (edge) edge.faces.push(face); else edges.set(key, { a: abc[k], b: abc[j], faces: [face] })
      }
    }
    // Along the edges of the panels, and the sharp corners.
    for (const { a, b, faces } of edges.values()) {
      if (faces.length > 1 && faces[0].dot(faces[1]) > 0.6) continue
      const way = b.clone().sub(a).normalize(), across = new V().crossVectors(way, faces[0]).normalize(), up = faces[0]
      const ring = [0, 1, 2].map(k => across.clone().multiplyScalar(Math.cos(k * Math.PI * 2 / 3 - Math.PI / 6)).addScaledVector(up, Math.sin(k * Math.PI * 2 / 3 - Math.PI / 6)).multiplyScalar(wide))
      for (let k = 0; k < 3; k++) { const c = ring[k], d = ring[(k + 1) % 3], [e, f, g, h] = [a.clone().add(c), a.clone().add(d), b.clone().add(c), b.clone().add(d)]; put(e, g, f, f, g, h) }
    }
  }
  const groups = new Map(), at = (look, flat) => { const key = JSON.stringify({ ...look, flat }); if (!groups.has(key)) groups.set(key, { at: [], normal: [], color: [], uv: [], index: [] }); return groups.get(key) }
  /** `each` gives a corner's place, normal, colour and place on the picture. Facets are kept apart and saved without normals: a viewer then works them out, and their points can be shared. */
  const add = (look, count, index, each, flip) => {
    const corners = Array.from({ length: count }, (_, i) => each(i)), sides = [false, true].map(flat => ({ to: null, seen: new Map(), flat }))
    for (let n = 0; n < index.length; n += 3) {
      const abc = [index[n], index[n + (flip ? 2 : 1)], index[n + (flip ? 1 : 2)]], [a, b, c] = abc.map(i => corners[i].normal), same = o => Math.abs(a[0] - o[0]) + Math.abs(a[1] - o[1]) + Math.abs(a[2] - o[2]) < 1e-3
      const side = sides[same(b) && same(c) ? 1 : 0]
      side.to ??= at(look, side.flat)
      for (const i of abc) {
        if (!side.seen.has(i)) { side.seen.set(i, side.to.at.length / 3); for (const k of ['at', 'normal', 'color', 'uv']) side.to[k].push(...corners[i][k]) }
        side.to.index.push(side.seen.get(i))
      }
    }
  }
  if (babylon) {
    root.computeWorldMatrix(true)
    for (const mesh of root.getChildMeshes()) {
      if (!mesh.isVisible || !mesh.getTotalVertices() || mesh.material?.alpha === 0) continue
      const matrix = mesh.computeWorldMatrix(true).m, p = mesh.getVerticesData('position'), n = mesh.getVerticesData('normal'), c = mesh.getVerticesData('color'), m = mesh.material, base = m?.diffuseColor ?? { r: 1, g: 1, b: 1 }, glow = m?.emissiveColor ?? { r: 0, g: 0, b: 0 }
      const move = (a, i, w) => [0, 1, 2].map(k => a[i * 3] * matrix[k] + a[i * 3 + 1] * matrix[4 + k] + a[i * 3 + 2] * matrix[8 + k] + w * matrix[12 + k])
      // Its axes are left-handed, so left and right change places. Its colours are the ones on screen, not amounts of light.
      const line = v => Math.min(1, v) ** 2.2, wide = c && c.length / 4 === p.length / 3 ? 4 : 3
      add({ rough: 0.5, metal: 0, glow: [glow.r, glow.g, glow.b].map(v => line(v) * 0.6), opacity: m?.alpha ?? 1, double: m?.backFaceCulling === false }, p.length / 3, mesh.getIndices(), i => {
        const [x, y, z] = move(p, i, 1), [nx, ny, nz] = move(n, i, 0), long = Math.hypot(nx, ny, nz) || 1
        return { at: [-x, y, z], normal: [-nx / long, ny / long, nz / long], color: [base.r, base.g, base.b].map((v, k) => line(v * (c ? c[i * wide + k] : 1))), uv: [0, 0] }
      }, false)
    }
  } else {
    root.updateMatrixWorld(true)
    const jobs = [], visit = object => {
      if (!object.visible) return
      object.children.forEach(visit)
      if (object.isMesh && object.geometry.attributes.position.count) jobs.push(object)
    }
    visit(root)
    for (const object of jobs) {
      const g = object.geometry, { position, normal, uv, color } = g.attributes, all = Array.isArray(object.material) ? object.material : [object.material], matrix = object.matrixWorld, turn = matrix.clone().invert().transpose()
      if (object.isInstancedMesh) throw new Error(`${id}: copies are left out`)
      const parts = all.length > 1 ? g.groups.map(p => [p.start, p.count, all[p.materialIndex]]) : [[0, (g.index ?? position).count, all[0]]]
      for (const [start, long, m] of parts) {
        if (!m.visible || m.opacity === 0 || m.blending === 2) continue // 2 is light added to what's behind it, which would be a black patch here
        m.map?.updateMatrix?.()
        const look = {
          map: m.map ? await picture(m.map.image) : undefined, unlit: !!m.isMeshBasicMaterial, rough: m.roughness ?? (m.isMeshPhongMaterial ? 0.45 : 0.9), metal: (m.metalness ?? 0) * 0.4,
          glow: m.emissive ? m.emissive.toArray().map(c => Math.min(1, c * m.emissiveIntensity)) : [0, 0, 0], opacity: m.transparent ? m.opacity : 1, cut: m.alphaTest, double: m.side === 2,
        }
        const v = root.position.clone(), n = root.position.clone(), t = root.position.clone(), e = m.map?.matrix.elements, base = m.color.toArray(), coat = painted && paint !== undefined ? m.color.clone().setHex(paint).toArray() : null
        add(look, position.count, Array.from({ length: long }, (_, i) => g.index ? g.index.getX(start + i) : start + i), i => {
          v.fromBufferAttribute(position, i).applyMatrix4(matrix); n.fromBufferAttribute(normal, i).transformDirection(turn)
          if (m.polygonOffset || (m.userData.ink && m.map)) v.addScaledVector(n, 0.012) // lettering, which would be lost in what it's on
          let own = color && m.vertexColors ? [color.getX(i), color.getY(i), color.getZ(i)] : [1, 1, 1]
          if (coat && own.every(c => c > 0.9995)) own = coat
          if (m.userData.ink) own = shade(m, g.attributes.ink?.getY(i) ?? 0)
          t.set(uv?.getX(i) ?? 0, uv?.getY(i) ?? 0, 0)
          const place = e ? [e[0] * t.x + e[3] * t.y + e[6], e[1] * t.x + e[4] * t.y + e[7]] : [0, 0]
          return { at: v.toArray(), normal: n.toArray(), color: own.map((c, k) => Math.min(1, c * (m.userData.ink ? 1 : base[k]))), uv: m.map ? [place[0], m.map.flipY ? 1 - place[1] : place[1]] : [0, 0] }
        }, matrix.determinant() < 0)
        if (m.userData.ink) draw(at, object, m)
      }
    }
  }
  return [...groups].map(([key, g]) => ({ ...JSON.parse(key), at: short(g.at), normal: short(g.normal), color: short(g.color), uv: short(g.uv), index: g.index }))
}

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })

async function save(folder, name, groups, { backwards, floats, error = 0.002 }) {
  // It stands in the middle, on the ground or in the water, facing +z. `tall` and `wide` are how much room it needs, however it's turned.
  const points = groups.flatMap(g => g.at.length ? [g.at] : []), axis = (n, under = Infinity) => { let low = Infinity, high = -Infinity; for (const p of points) for (let i = n; i < p.length; i += 3) if (p[i - n + 1] <= under) { low = Math.min(low, p[i]); high = Math.max(high, p[i]) } return [low, high] }
  const [x, y, z] = [axis(0), axis(1), axis(2)], way = backwards ? [-1, 1, -1] : [1, 1, 1], ground = floats ? 0 : y[0], tall = y[1] - ground
  const feet = axis(0, y[0] + tall * 0.03), middle = [(feet[0] + feet[1]) / 2, ground, (z[0] + z[1]) / 2] // sideways, what's on the ground is in the middle, as bikes lean
  let wide = 0
  const doc = new Document().setLogger(new Logger(Logger.Verbosity.WARN)), buffer = doc.createBuffer(), mesh = doc.createMesh(name), unlit = doc.createExtension(KHRMaterialsUnlit), textures = new Map()
  const texture = map => {
    if (!textures.has(map)) { doc.createExtension(EXTTextureWebP).setRequired(true); textures.set(map, doc.createTexture().setMimeType('image/webp').setImage(new Uint8Array(Buffer.from(map.split(',')[1], 'base64')))) }
    return textures.get(map)
  }
  for (const g of groups) {
    const grain = Math.max(x[1] - x[0], tall, z[1] - z[0]) / 8000 // rounded, so that points which are only a hair apart become one
    for (let i = 0; i < g.at.length; i += 3) { for (let k = 0; k < 3; k++) g.at[i + k] = (g.at[i + k] - middle[k]) * way[k]; wide = Math.max(wide, Math.hypot(g.at[i], g.at[i + 2])) }
    // No name: see resources/js/characters-stage.js.
    const material = doc.createMaterial().setRoughnessFactor(g.rough).setMetallicFactor(g.metal).setEmissiveFactor(g.glow).setDoubleSided(g.double)
    if (g.opacity < 1) material.setAlphaMode('BLEND').setBaseColorFactor([1, 1, 1, g.opacity])
    else if (g.cut) material.setAlphaMode('MASK').setAlphaCutoff(g.cut)
    if (g.unlit) material.setExtension('KHR_materials_unlit', unlit.createUnlit())
    if (g.map) material.setBaseColorTexture(texture(g.map))
    const list = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer)
    const part = doc.createPrimitive().setMaterial(material).setIndices(list('SCALAR', new Uint32Array(g.index)))
      .setAttribute('POSITION', list('VEC3', new Float32Array(g.at.map(n => Math.round(n / grain) * grain)))).setAttribute('COLOR_0', list('VEC3', new Float32Array(g.color)))
    if (!g.flat) part.setAttribute('NORMAL', list('VEC3', new Float32Array(g.normal.map((n, i) => Math.round(n * way[i % 3] * 60) / 60))))
    if (g.map) part.setAttribute('TEXCOORD_0', list('VEC2', new Float32Array(g.uv.map(n => Math.round(n * 4e3) / 4e3))))
    mesh.addPrimitive(part)
  }
  doc.createScene().addChild(doc.createNode(name).setMesh(mesh)).setExtras({ tall: +tall.toFixed(3), wide: +wide.toFixed(3) })
  const before = groups.reduce((n, g) => n + g.index.length / 3, 0)
  await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0, error }), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 13, quantizeNormal: 8, quantizeColor: 10, quantizeTexcoord: 11 }))
  const file = await io.writeBinary(doc), after = mesh.listPrimitives().reduce((n, p) => n + p.getIndices().getCount() / 3, 0)
  await io.write(join(folder, `${name}.glb`), doc)
  console.log(`${basename(folder)} ${name}: ${mesh.listPrimitives().length} materials, ${textures.size} pictures, ${before} triangles down to ${after}, ${Math.round(file.length / 1024)} KB, ${tall.toFixed(1)} tall and ${wide.toFixed(1)} wide`)
}

const [mode, ...rest] = process.argv.slice(2), cache = join(homedir(), 'Library/Caches/ms-playwright')
const shell = readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)
const browser = await chromium.launch({ executablePath: join(cache, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })

/** Four games at a time: more is too much for the local site. */
const inTurn = (queue, take) => Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await take(queue.shift()) }))

if (mode === 'pictures') {
  const [site, only] = rest, queue = Object.keys(GAMES).filter(g => !only || g === only)
  await inTurn(queue, async game => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2.3, reducedMotion: 'reduce', ignoreHTTPSErrors: true })
    await page.goto(new URL(`${game.replace(/^tiny-tarmac-/, 'tiny-tarmac/')}/`, site).href)
    for (const stage of await page.locator('[data-character]').all()) {
      await stage.scrollIntoViewIfNeeded()
      const [name, data] = await stage.evaluate(async e => { while (!('ready' in e.dataset)) await new Promise(requestAnimationFrame); return [e.dataset.character, e.querySelector('canvas').toDataURL()] })
      execFileSync('magick', ['-', '-resize', '560x560', '-quality', '82', '-define', 'webp:alpha-quality=85', join(root, `source/img/games/${game}/vehicle-${name}.webp`)], { input: Buffer.from(data.split(',')[1], 'base64') })
    }
    await page.close()
    console.log(game)
  })
} else if (mode === 'models') {
  const [wanted, only] = rest, queue = Object.entries(GAMES).map(([game, how], i) => ({ game, port: 5290 + i, ...how })).filter(({ game }) => !wanted || game === wanted)
  await inTurn(queue, async ({ game, port, code, backwards, floats, error, stand, ...how }) => {
    const url = `http://127.0.0.1:${port}/`, server = spawn('node', ['node_modules/.bin/vite', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: home(game), stdio: 'ignore' })
    try {
      for (let n = 0; !await fetch(url).catch(() => null); n++) { if (n > 100) throw new Error(`${game} did not start`); await new Promise(done => setTimeout(done, 200)) }
      const page = await browser.newPage(), folder = join(root, 'source/models/vehicles', game)
      page.on('pageerror', error => console.error(game, error.message))
      await page.route(`${url}empty`, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }))
      await page.goto(`${url}empty`)
      mkdirSync(folder, { recursive: true })
      for (const id of await page.evaluate(make, code)) if (!only || id === only) await save(folder, id, await page.evaluate(grab, { id, ...how }), { backwards, floats, error })
      if (stand) {
        const doc = await io.read(join(home(game), stand))
        await doc.transform(weld(), meshopt({ encoder: MeshoptEncoder, level: 'high' }))
        await io.write(join(folder, basename(stand)), doc)
      }
      await page.close()
    } finally { server.kill() }
  })
} else {
  console.error('Say models or pictures: see the top of this file.')
  process.exitCode = 1
}
await browser.close()
