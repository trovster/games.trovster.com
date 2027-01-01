// Takes the cars and the tracks out of Tiny Tarmac's Flat Out games, the strips, stages and arenas out of the ones that are Off the Circuit, and the tracks out of Two Wheels:
//   node scripts/flat-out.mjs cars                  one car from each game, as source/models/flat-out.glb, for resources/js/truck.js
//   node scripts/flat-out.mjs tracks [game] [id]    a picture of every track, as source/img/games/tiny-tarmac-<game>/track-<id>.webp, with smaller copies for its srcset, and its outline in the game's Markdown file
// Needs the games beside this folder, in ../games, with their packages installed, Playwright's headless Chromium, and
// npm i --no-save playwright-core
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
// In the order of the games on the page. `world` is the module and the class that builds a track's surroundings.
const GAMES = {
  'kerb-appeal': { car: 'cheddar', world: ['city/City', 'City'] },
  'open-wheels': { car: 'monty', world: ['world/World', 'World'] },
  'silent-running': { car: 'voltaire', world: ['city/City', 'City'] },
  'heavy-traffic': { car: 'ingrid', world: ['city/City', 'City'] },
  'mud-scramble': { car: 'ferret', world: ['venue/Venue', 'Venue'] },
  'loose-ends': { car: 'crumpet', world: ['world/World', 'World'] },
  // Off the Circuit, so their cars aren't on the race track.
  'beyond-the-map': { world: ['world/World', 'World'] },
  'quick-off-the-mark': { world: ['world/World', 'World'] },
  'crush-hour': { world: ['world/World', 'World'] },
  // Two Wheels, which have no car.
  'knee-down': { world: ['world/World', 'World'] },
  'big-air': { world: ['venue/Venue', 'Venue'] },
  'full-lock': { world: ['venue/Venue', 'Venue'] },
}
const FLAT_OUT = Object.fromEntries(Object.entries(GAMES).filter(([, { car }]) => car))
const cache = join(homedir(), 'Library/Caches/ms-playwright')
const shell = readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)
const browser = await chromium.launch({ executablePath: join(cache, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const servers = []

/** An empty page on a game's own server, which can import the game's code. */
const open = async game => {
  const port = 5260 + Object.keys(GAMES).indexOf(game), url = `http://127.0.0.1:${port}/`
  servers.push(spawn('node', ['node_modules/.bin/vite', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: resolve(root, `../games/tiny/tiny-tarmac-${game}`), stdio: 'ignore' }))
  for (let n = 0; !await fetch(url).catch(() => null); n++) { if (n > 100) throw new Error(`${game} did not start`); await new Promise(done => setTimeout(done, 200)) }
  const page = await browser.newPage()
  page.on('pageerror', error => console.error(game, error.message))
  await page.route(`${url}empty`, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }))
  await page.goto(`${url}empty`)
  await page.evaluate(async () => { // the same copy of three.js as the game has
    window.three = await import((await (await fetch('/src/game/Mood.ts')).text()).match(/"(\/node_modules\/\.vite\/deps\/three\.js[^"]*)"/)[1])
  })
  return page
}

// Runs in the page. Returns the car's parts as plain numbers: the parts of all six are put in one file afterwards.
const takeCar = async ({ id, truck }) => {
  const { AdditiveBlending, Color, Matrix4 } = window.three // a light under a car would be a black square here
  const { mergeVertices } = await import('/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js')
  const { GLTFExporter } = await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js')
  const { BufferAttribute, BufferGeometry, Group, Mesh, MeshStandardMaterial } = window.three
  const models = await import(truck ? '/src/trucks.ts' : '/src/cars.ts'), specs = await import(truck ? '/src/game/Truck.ts' : '/src/game/Car.ts')
  const def = (specs.CARS ?? specs.TRUCKS).find(c => c.id === id), Model = models.CarModel ?? models.TruckModel
  const from = new Model(def, def.colour, def.number)
  await document.fonts.ready
  const wheels = from.wheels.map(w => w.pivot ?? w), tyres = new Set(wheels.map(w => w.children[0])), car = new Group(), body = new Group()
  car.name = id; body.name = `${id}-body`; car.add(body)
  from.root.updateMatrixWorld(true)
  const tidy = (g, matrix) => { // only what a glTF file can hold, with the corners that match shared
    const out = new BufferGeometry(), take = (name, size) => { const a = g.attributes[name]; if (a) out.setAttribute(name, new BufferAttribute(Float32Array.from({ length: a.count * size }, (_, i) => a.getComponent(Math.floor(i / size), i % size)), size)) }
    take('position', 3); take('normal', 3); take('color', 3); take('uv', 2)
    out.applyMatrix4(matrix)
    // The cars are small on the page: corners go to the nearest 3 cm, which is about a pixel, and the triangles that leaves with no size are dropped.
    let step = 0
    const p = out.attributes.position, near = (a, by) => { for (let i = 0; i < a.array.length; i++) a.array[i] = Math.round(a.array[i] / by) * by }
    step = p.array.reduce((most, v) => Math.max(most, Math.abs(v) / 127), 0.03); near(p, step); near(out.attributes.normal, 0.25)
    const order = g.index ? [...g.index.array] : Array.from({ length: p.count }, (_, i) => i), kept = [], same = (a, b) => p.getX(a) === p.getX(b) && p.getY(a) === p.getY(b) && p.getZ(a) === p.getZ(b)
    for (let i = 0; i < order.length; i += 3) { const [a, b, c] = order.slice(i, i + 3); if (!same(a, b) && !same(b, c) && !same(a, c)) kept.push(a, b, c) }
    const merged = mergeVertices(out.setIndex(kept).toNonIndexed(), 1e-3), c = merged.attributes.color, n = merged.attributes.normal
    merged.normalizeNormals()
    merged.setAttribute('normal', new BufferAttribute(Int8Array.from(n.array, v => Math.round(v * 127)), 3, true))
    merged.setAttribute('position', new BufferAttribute(Int8Array.from(merged.attributes.position.array, v => Math.round(v / step)), 3)) // one byte each
    merged.userData.step = step
    if (c) merged.setAttribute('color', new BufferAttribute(Uint8Array.from(c.array, v => Math.round(Math.min(1, v) * 255)), 3, true))
    return merged
  }
  const look = m => new MeshStandardMaterial({ name: m.name, color: new Color(Math.min(1, m.color.r), Math.min(1, m.color.g), Math.min(1, m.color.b)), vertexColors: m.vertexColors, map: m.map ?? null, alphaTest: m.alphaTest, transparent: m.transparent, opacity: m.opacity, roughness: m.isMeshPhongMaterial ? 0.45 : 0.9, metalness: 0, side: m.side })
  const tyre = new Map() // one shape for each pair, or all four
  const add = (to, o, matrix, g = tidy(o.geometry, matrix)) => { const m = new Mesh(g, look(o.material)); m.scale.setScalar(g.userData.step); to.add(m); return m }
  const seen = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true }
  from.root.traverse(o => { if (o.isMesh && seen(o) && o.material.blending !== AdditiveBlending && !tyres.has(o) && ![...tyres].some(t => t.getObjectById(o.id)) && o.geometry.attributes.position.count) add(body, o, o.matrixWorld) })
  wheels.forEach((w, i) => {
    const pivot = new Group(), m = w.matrixWorld.elements
    pivot.position.set(m[12], m[13], m[14]); pivot.name = `${id}-wheel-${i}`
    const [o] = w.children
    if (!tyre.has(o.geometry)) tyre.set(o.geometry, tidy(o.geometry, new Matrix4()))
    add(pivot, o, null, tyre.get(o.geometry)).name = `${id}-tyre-${i}`
    car.add(pivot)
  })
  return Array.from(new Uint8Array(await new GLTFExporter().parseAsync(car, { binary: true })))
}

// Runs in the page. Builds a track with the game's own code, cuts a piece of the land out round it, and takes a picture from above.
const takeTrack = async ({ world: [file, name], index, strip, open, arena }) => {
  const THREE = window.three
  const [{ Grid }, { Light }, module] = await Promise.all([import('/src/Shapes.ts'), import('/src/game/Mood.ts'), import(`/src/${file}.ts`), import('/src/style.css')])
  await document.fonts.load('italic 900 100px Barlow')
  const WIDTH = 1600, HEIGHT = 960, DEEP = 15, INSET = 7
  let track, def, points
  if (strip) {
    const { STRIPS } = await import('/src/game/Strips.ts')
    track = def = STRIPS[index]
    points = [[-34, -48], [34, def.length + 62]]
  } else if (open) { // all of the map, up to where the edge of it curls up
    const [{ Stage, EDGE }, { STAGES }] = await Promise.all([import('/src/game/Stage.ts'), import('/src/game/Stages.ts')]), r = EDGE - 1
    def = STAGES[index]; track = new Stage(def); points = [[-r, -r], [r, r]]
  } else if (arena) { // the wall, and the seats round it
    const [{ Arena }, { ARENAS }] = await Promise.all([import('/src/game/Arena.ts'), import('/src/game/Arenas.ts')]), [a, b] = ARENAS[index].half
    def = ARENAS[index]; track = new Arena(def); points = [[-a - 26, -b - 26], [a + 26, b + 26]]
  } else {
    const [{ Track }, { TRACKS }] = await Promise.all([import('/src/game/Track.ts'), import('/src/game/Tracks.ts')])
    def = TRACKS[index]; track = new Track(def)
    points = [track, track.other].flatMap(t => t?.points.map(p => [p.x, p.z]) ?? [])
  }

  // The piece of land: a rectangle with round corners.
  const room = strip || open || arena ? 0 : 27, xs = points.map(p => p[0]), zs = points.map(p => p[1])
  const x0 = Math.min(...xs) - room, x1 = Math.max(...xs) + room, z0 = Math.min(...zs) - room, z1 = Math.max(...zs) + room
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, R = strip ? 16 : open ? hx : 42
  const inside = (x, z, by = 0) => { const a = Math.max(0, Math.abs(x - cx) - hx + R), b = Math.max(0, Math.abs(z - cz) - hz + R); return Math.abs(x - cx) < hx - by && Math.abs(z - cz) < hz - by && Math.hypot(a, b) < R - by }

  // Whatever stands across the edge is left out whole, not cut in half. Each world makes its meshes from the ground up, so the first set is the ground.
  const { at, meshes } = Grid.prototype
  let ground = !arena // its ground isn't in a grid
  Grid.prototype.at = function (x, z, ...rest) {
    if (inside(x, z, INSET)) return at.call(this, x, z, ...rest)
    this.outside ??= new Grid(this.size)
    return at.call(this.outside, x, z, ...rest)
  }
  const floor = []
  Grid.prototype.meshes = function* (...options) {
    const first = ground; ground = false
    for (const grid of first && this.outside ? [this, this.outside] : [this]) for (const m of meshes.apply(grid, options)) { if (first) floor.push(m); yield m }
  }
  const work = module[name].build(track)
  let built
  for (;;) { const step = work.next(); if (step.done) { built = step.value; break } }
  Object.assign(Grid.prototype, { at, meshes })
  await new Promise(done => setTimeout(done, 300)) // the lettering on the road

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }), scene = new THREE.Scene(), light = new Light(scene, renderer), mood = light.set(def.light)
  renderer.setSize(WIDTH * 2, HEIGHT * 2, false)
  scene.background = null
  if (arena) { scene.fog = null; built.update(0, 0); floor.push(...built.root.children.slice(0, 2)) }
  if (open) { scene.fog = null; built.update(0, def.flags.map(() => false), new THREE.Vector3(0, 1e4, 0), true) }
  // World.mood in Open Wheels takes only the light, and Pine End has greener trees.
  if (built.mood.length === 1) built.mood(mood.glow); else built.mood(def.place === 'forest' ? 0x86a05c : mood.leaves, mood.glow)
  for (const pool of [built.pools ?? []].flat()) { pool.material.transparent = true; pool.material.opacity = 0.6 } // from this far up, the light under the lamps would hide the road
  scene.add(built.root)
  const matrix = new THREE.Matrix4(), spot = new THREE.Vector3(), none = new THREE.Matrix4().makeScale(0, 0, 0)
  built.root.traverse(o => { if (o.isInstancedMesh && o !== built.pools) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, matrix); spot.setFromMatrixPosition(matrix).applyMatrix4(o.matrixWorld); if (!inside(spot.x, spot.z, 1)) o.setMatrixAt(i, none) } })

  // Day or night, it has to show up on a dark page.
  if (mood.glow > 0.4) { light.sky.intensity *= 1.5; light.sun.intensity *= 1.5 }

  // The edge: straight cuts, eight to a corner, and the sides of the land hanging from wherever the ground is.
  const corners = [], SIDES = open ? 12 : 5
  for (const [sx, sz, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= SIDES; k++) { const a = (from + k / SIDES) * Math.PI / 2; corners.push([cx + sx * (hx - R) + Math.cos(a) * R, cz + sz * (hz - R) + Math.sin(a) * R]) }
  renderer.clippingPlanes = corners.map(([x, z], i) => { const [u, w] = corners[(i + 1) % corners.length], l = Math.hypot(u - x, w - z); return new THREE.Plane(new THREE.Vector3((z - w) / l, 0, (u - x) / l), -((z - w) * x + (u - x) * z) / l + 0.02) })
  const back = new THREE.Color(mood.back ?? mood.fog), look = open && (await import('/src/world/Props.ts')).LAND[def.look], soilOf = (x, z) => new THREE.Color(track.land(x, z) < 0 ? { water: 0x4f9fae, ice: 0xa9d3e8, lava: 0xff8a2a }[def.liquid] : look.ground[0])
  const base = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2, hz * 2).rotateX(-Math.PI / 2).translate(cx, 0, cz), new THREE.MeshLambertMaterial({ color: back }))
  base.receiveShadow = true
  scene.updateMatrixWorld(true)
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), rim = []
  corners.forEach(([x, z], i) => { const [u, w] = corners[(i + 1) % corners.length], n = Math.max(1, Math.ceil(Math.hypot(u - x, w - z) / 4)); for (let k = 0; k < n; k++) rim.push([x + (u - x) * k / n, z + (w - z) * k / n]) })
  const tops = rim.map(([x, z]) => {
    if (open) return { y: Math.max(0, track.land(x, z)), colour: soilOf(x, z) }
    ray.set(new THREE.Vector3(cx + (x - cx) * 0.999, 80, cz + (z - cz) * 0.999), down)
    const hit = ray.intersectObjects(floor, false)[0], c = hit && hit.object.geometry.attributes.color
    if (hit && !c) return { y: hit.point.y, colour: hit.object.material.color.clone() }
    return hit ? { y: hit.point.y, colour: new THREE.Color(c.getX(hit.face.a), c.getY(hit.face.a), c.getZ(hit.face.a)) } : { y: null, colour: back.clone() }
  })
  // Some places have no ground of their own, only a colour behind them. It goes under any water.
  const low = Math.min(-0.03, ...tops.filter(t => t.y !== null).map(t => t.y - 0.05))
  if (tops.some(t => t.y === null)) { base.position.y = low; scene.add(base) }
  for (const t of tops) t.y ??= low
  const pos = [], col = [], soil = new THREE.Color(0x6b4a35), mean = tops.reduce((sum, t) => sum.add(t.colour), new THREE.Color(0, 0, 0)).multiplyScalar(1 / tops.length).lerp(soil, 0.6)
  rim.forEach(([x, z], i) => {
    const j = (i + 1) % rim.length, [u, w] = rim[j], quad = (a0, b0, a1, b1, c) => { pos.push(x, a0, z, u, b1, w, x, a1, z, x, a0, z, u, b0, w, u, b1, w); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b) }
    const a = tops[i].y, b = tops[j].y, turf = 2.6
    quad(a, b, a - turf, b - turf, tops[i].colour); quad(a - turf, b - turf, -DEEP, -DEEP, mean)
  })
  const skirt = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  skirt.computeVertexNormals()
  scene.add(new THREE.Mesh(skirt, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })))

  // Sunlight over all of it.
  const reach = Math.hypot(hx, hz) + 10, { sun } = light
  sun.target.position.set(cx, 0, cz); sun.position.copy(sun.target.position).addScaledVector(light.from, 700)
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 100, far: 1400 }); sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.setScalar(8192); sun.shadow.normalBias = 0.2

  // From the south, a little to one side. A strip is so long that it goes from corner to corner.
  const turn = strip ? -1.02 : 0.14, pitch = strip ? 0.68 : 0.76, camera = new THREE.PerspectiveCamera(18, WIDTH / HEIGHT, 10, 6000), way = new THREE.Vector3(Math.sin(turn) * Math.cos(pitch), Math.sin(pitch), Math.cos(turn) * Math.cos(pitch)), aim = new THREE.Vector3(cx, 0, cz)
  const box = rim.flatMap(([x, z]) => [[x, 11, z], [x, -DEEP, z]]).map(p => new THREE.Vector3(...p))
  let far = 1500
  for (let pass = 0; pass < 12; pass++) { // moves until it fills the picture
    camera.position.copy(aim).addScaledVector(way, far); camera.lookAt(aim); camera.updateMatrixWorld(true)
    const seen = box.map(p => p.clone().project(camera)), l = Math.min(...seen.map(p => p.x)), r = Math.max(...seen.map(p => p.x)), b = Math.min(...seen.map(p => p.y)), t = Math.max(...seen.map(p => p.y))
    const high = Math.tan(camera.fov * Math.PI / 360) * far
    aim.addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), (l + r) / 2 * high * camera.aspect).addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), (b + t) / 2 * high)
    far *= Math.max((r - l) / 2, (t - b) / 2) / 0.97
  }
  renderer.render(scene, camera)
  const picture = (width, height) => {
    const out = Object.assign(document.createElement('canvas'), { width, height }), pen = out.getContext('2d')
    pen.imageSmoothingQuality = 'high'; pen.drawImage(renderer.domElement, 0, 0, width, height)
    return out.toDataURL('image/webp', 0.86).split(',')[1]
  }
  const images = Object.fromEntries([400, 800, 1200, WIDTH].map(width => [width === WIDTH ? '' : `-${width}`, picture(width, width * HEIGHT / WIDTH)]))
  renderer.dispose(); renderer.forceContextLoss()

  // Round the outside of it, in whole per cent of the picture, so that the page knows where the mouse is over the land.
  const dots = rim.flatMap(([x, z], i) => [[x, tops[i].y, z], [x, -DEEP, z]]).map(p => { const v = new THREE.Vector3(...p).project(camera); return [Math.round(50 + v.x * 50), Math.round(50 - v.y * 50)] }).sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = list => { const hull = []; for (const p of list) { while (hull.length > 1) { const [a, b] = hull.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; hull.pop() } hull.push(p) } return hull.slice(0, -1) }
  const outline = [...half(dots), ...half(dots.reverse())].map(([x, y]) => `${x}% ${y}%`).join(', ')
  return { id: def.id, name: def.name, images, outline }
}

/** Puts one glb for each car into a single file, side by side, so that the page only fetches one. */
const merge = async (page, files) => page.evaluate(async files => {
  const { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js'), { GLTFExporter } = await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js')
  const all = new window.three.Group()
  for (const bytes of files) all.add((await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, '')).scene.children[0])
  return Array.from(new Uint8Array(await new GLTFExporter().parseAsync(all, { binary: true })))
}, files)

try {
  const [what, only, id] = process.argv.slice(2)
  if (what === 'cars') {
    const pages = await Promise.all(Object.keys(FLAT_OUT).map(open))
    const files = await Promise.all(Object.entries(FLAT_OUT).map(([game, { car }], i) => pages[i].evaluate(takeCar, { id: car, truck: game === 'heavy-traffic' })))
    const bytes = await merge(pages[0], files)
    writeFileSync(join(root, 'source/models/flat-out.glb'), Buffer.from(bytes))
    console.log(`cars: ${files.map(f => Math.round(f.length / 1024)).join(' + ')}, together ${Math.round(bytes.length / 1024)} KB`)
  } else if (what === 'tracks') {
    await Promise.all(Object.entries(GAMES).filter(([game]) => !only || game === only).map(async ([game, { world }]) => {
      const page = await open(game), strip = game === 'quick-off-the-mark', whole = game === 'beyond-the-map', arena = game === 'crush-hour'
      const ids = await page.evaluate(async ([strip, whole, arena]) => (arena ? (await import('/src/game/Arenas.ts')).ARENAS : strip ? (await import('/src/game/Strips.ts')).STRIPS : whole ? (await import('/src/game/Stages.ts')).STAGES : (await import('/src/game/Tracks.ts')).TRACKS).map(t => t.id), [strip, whole, arena])
      for (const [index, each] of ids.entries()) {
        if (id && each !== id) continue
        const { name, images, outline } = await page.evaluate(takeTrack, { world, index, strip, open: whole, arena })
        const path = join(root, `source/img/games/tiny-tarmac-${game}/track-${each}`), about = join(root, `source/_games/tiny-tarmac-${game}.md`)
        for (const [size, image] of Object.entries(images)) writeFileSync(`${path}${size}.webp`, Buffer.from(image, 'base64'))
        writeFileSync(about, readFileSync(about, 'utf8').replace(new RegExp(`(/track-${each}\\.webp\\n)( +outline: .*\\n)?`), `$1      outline: "${outline}"\n`))
        console.log(`${game}: ${name}, ${Math.round(images[''].length * 0.75 / 1024)} KB`)
      }
    }))
  } else console.log('node scripts/flat-out.mjs cars | tracks [game] [id]')
} finally { await browser.close(); servers.forEach(s => s.kill()) }
