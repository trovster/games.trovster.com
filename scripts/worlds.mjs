// Takes a picture of the world in each of Tiny Tarmac's originals and odd jobs, and in the Tiny Tides and the Tiny Turbulences:
//   node scripts/worlds.mjs [game…]    as source/img/games/<game>/world.webp, with smaller copies for its srcset, and its outline in the game's Markdown file
// A game with several worlds has them under Worlds (or Courses) instead, laid out like the Flat Out games' tracks: world-<name>.webp.
// Needs the games beside this folder, in ../games/tiny, with their packages installed, Playwright's headless Chromium, and
// npm i --no-save playwright-core
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
// `land` is the piece to cut out, as [west, north, east, south] in metres, `low` clears whatever is left above the ground along the edge, `bright` lights up a dark one, `edge` is the colour along the top of the cut, where the ground doesn't have one to take, and `way` is the colour of the course, where white wouldn't show up.
const GAMES = {
  'tiny-tarmac': { land: [-20, -20, 220, 160] },
  'tiny-tarmac-2': { land: [-350, -235, 350, 235] },
  'tiny-tarmac-3': { land: [-350, -235, 350, 235] },
  'tiny-tarmac-airport': { land: [-15, -15, 285, 185] },
  'tiny-tarmac-circus': { land: [-15, -15, 265, 185] },
  'tiny-tarmac-construction': { land: [-15, -15, 265, 205] },
  'tiny-tarmac-dinosaur-park': { land: [-15, -15, 285, 190] },
  'tiny-tarmac-escape': { worlds: [
    { name: 'city', level: 0, land: [-20, -20, 200, 160] },
    { name: 'desert', level: 2, land: [-20, -20, 280, 180], low: true },
    { name: 'forest', level: 4, land: [-20, -20, 300, 200], bright: 1.5 },
  ] },
  'tiny-tarmac-farm': { land: [-15, -15, 285, 185] },
  'tiny-tarmac-garbage': { land: [-11, -15, 241, 161] },
  'tiny-tarmac-harbour': { land: [-15, -15, 265, 200] },
  'tiny-tarmac-moon': { land: [-150, -110, 150, 110], edge: 0x9a958e },
  'tiny-tarmac-movie': { land: [-15, -15, 265, 185] },
  'tiny-tarmac-pizza': { land: [-15, -15, 445, 240], level: 1 },
  'tiny-tarmac-moving-house': { land: [-15, -15, 445, 240], level: 1 },
  'tiny-tarmac-ice-cream': { land: [-15, -15, 325, 240], level: 2 },
  'tiny-tarmac-fire': { land: [-15, -15, 315, 215], level: 1 },
  'tiny-tarmac-wedding': { land: [-15, -15, 275, 215], level: 1 },
  'tiny-tarmac-snow': { land: [-15, -15, 265, 205], edge: 0xe4e8f2 },
  'tiny-tide': { land: [16, 6, 422, 322] },
  'tiny-tide-2': { worlds: ['regatta', 'pots', 'skerry', 'choppy', 'night', 'ice'].map((name, level) => ({ name, level, land: [0, 0, 470, 340] })) },
  'tiny-tide-3': { land: [-4, -18, 512, 342] },
  'tiny-turbulence': { land: [0, 0, 760, 540], shapes: '/src/view/Shapes.ts' },
  'tiny-turbulence-2': { worlds: ['hedge', 'flapping', 'drifting', 'windy', 'stalling', 'climbing'].map((name, level) => ({ name, level, land: [0, 0, 800, 580], shapes: '/src/view/Shapes.ts', ...name === 'climbing' && { edge: 0xe4e8f2, way: 0x2b3a78 } })) },
}

// Runs in the page, with the game open. Builds the world again with the game's own code, cuts a piece of the land out, and takes a picture from above.
const takeWorld = async ({ land: [x0, z0, x1, z1], edge, way: line = 0xffffff, sea, shapes, level = 0, low, bright = 1, sizes }) => {
  const [WIDTH, HEIGHT] = sizes.at(-1), THREE = await import((await (await fetch(shapes)).text()).match(/"(\/node_modules\/\.vite\/deps\/three\.js[^"]*)"/)[1])
  const { Batch, Grid } = await import(shapes), { game } = window
  const INSET = 7
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, SCALE = Math.max(1, hx / 140), DEEP = 15 * SCALE, R = 24 * SCALE
  const inside = (x, z, by = 0) => { const a = Math.max(0, Math.abs(x - cx) - hx + R), b = Math.max(0, Math.abs(z - cz) - hz + R); return Math.abs(x - cx) < hx - by && Math.abs(z - cz) < hz - by && Math.hypot(a, b) < R - by }

  // Whatever stands across the edge is left out whole, not cut in half. Each world makes its meshes from the ground up, so the first set is the ground.
  const { at, meshes } = Grid.prototype
  let ground = true
  Grid.prototype.at = function (x, z) {
    if (inside(x, z, INSET)) return at.call(this, x, z)
    return at.call(this.outside ??= new Grid(this.size), x, z)
  }
  Grid.prototype.meshes = function (...options) {
    const first = ground; ground = false
    return (first && this.outside ? [this, this.outside] : [this]).flatMap(grid => meshes.apply(grid, options))
  }
  if (!sea && game.world) Object.defineProperty(game, 'scenery', { get: () => game.world }) // what the Tiny Turbulences call it
  const before = game.scenery
  if (sea || game.race) { game.world.dispose(); game.world = undefined; if (game.ui.choice) game.ui.choice.course = level } // the racing games keep the course they have, and pick the next from the menu
  game.start(level)
  if (sea) game.scenery = game.world
  if (game.scenery === before) { // the first game only builds its town once
    const { Scenery } = await import('/src/town/Scenery.ts')
    before.root.removeFromParent(); game.scenery = new Scenery(); game.scene.add(game.scenery.root); game.mood(0)
  }
  Object.assign(Grid.prototype, { at, meshes })
  // Patches on top of the cliffs that were left out would float.
  if (low) for (const m of game.scenery.root.children) if (m.isMesh && !m.isInstancedMesh && !m.castShadow) {
    const p = m.geometry.attributes.position
    for (let i = 0; i < p.count; i += 3) if (p.getY(i) > 0.5 && !inside(p.getX(i), p.getZ(i), INSET - 5)) for (let k = i; k < i + 3; k++) p.setXYZ(k, 0, 0, 0)
  }
  await new Promise(done => setTimeout(done, 1200)) // the lettering, and the traffic on its way
  game.renderer.setAnimationLoop(null)

  const { scene, light } = game
  if (!light.current) { game.dawn = 1; game.brighten() } // the bins are emptied as it gets light: show the end of it
  const mood = light.current ?? light.set(game.id, 1)
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(WIDTH * 2, HEIGHT * 2, false)
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
  scene.background = null; scene.fog = null
  if (game.pointers) game.pointers.root.visible = false
  if (game.red) for (const o of [game.red.root, game.way, game.puffs.mesh, ...game.flocks.map(f => f.mesh), game.world.clouds.mesh, game.world.breeze.mesh]) o.visible = false // whatever is in the air over Tiny Turbulence, so that every strip can be seen
  if (game.planes) for (const o of [game.world.clouds.mesh, game.world.marks.breeze.mesh, game.puffs.mesh]) o.visible = false // and over Tiny Turbulence 2, whose planes are still on the grid
  scene.updateMatrixWorld(true)
  // Rain and snow would only be specks from up here.
  for (const o of [...scene.children, ...game.scenery.root.children]) if (o !== game.scenery.root && new THREE.Box3().setFromObject(o).max.y > 60) o.visible = false
  const matrix = new THREE.Matrix4(), spot = new THREE.Vector3(), none = new THREE.Matrix4().makeScale(0, 0, 0)
  scene.traverse(o => { if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, matrix); spot.setFromMatrixPosition(matrix).applyMatrix4(o.matrixWorld); if (!inside(spot.x, spot.z, 2)) o.setMatrixAt(i, none) } o.instanceMatrix.needsUpdate = true } })

  if (sea) game.scenery.root.traverse(o => { if (o.material?.depthTest === false) o.visible = false }) // the lighthouse's beam, which has straight edges from up here
  const track = game.race?.track
  if (track) { // the marks along the courses are too small to follow in a thumbnail
    const side = d => [...track.points, track.points[0]].map((_, i) => { const p = track.beside(i * track.step, d * track.half); return [p.x, p.z] })
    scene.add(new THREE.Mesh(new Batch().band(0xffffff, side(-1), side(1), 0.05).geometry(), new THREE.MeshBasicMaterial({ color: line, transparent: true, opacity: mood.glow > 0.5 ? 0.16 : 0.26, depthWrite: false })))
  }

  // Day or night, it has to show up on a dark page.
  if (mood.glow > 0.4) { light.sky.intensity *= 1.5 * bright; light.sun.intensity *= 1.5 * bright }

  // The edge: straight cuts, eight to a corner, and the sides of the land hanging from wherever the ground is.
  const corners = [], SIDES = 5
  for (const [sx, sz, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= SIDES; k++) { const a = (from + k / SIDES) * Math.PI / 2; corners.push([cx + sx * (hx - R) + Math.cos(a) * R, cz + sz * (hz - R) + Math.sin(a) * R]) }
  renderer.clippingPlanes = corners.map(([x, z], i) => { const [u, w] = corners[(i + 1) % corners.length], l = Math.hypot(u - x, w - z); return new THREE.Plane(new THREE.Vector3((z - w) / l, 0, (u - x) / l), -((z - w) * x + (u - x) * z) / l + 0.02) })
  // The sea has its own shader, which those cuts miss, so it gets the land's shape instead.
  const near = sea && game.scenery.water?.near // Tiny Tide 2's waves only go round the camera: take the flat sea under them, with their shadows over all of it
  if (near) { near.position.set(0, 0, 0); near.children[0].visible = false; near.updateMatrixWorld(true) }
  game.scenery.root.traverse(o => { if (o.isMesh && (o.material.isShaderMaterial || o.material.isShadowMaterial) && (o.parent === near || new THREE.Box3().setFromObject(o).max.x > x1)) o.geometry = new THREE.ShapeGeometry(new THREE.Shape(corners.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, o.getWorldPosition(spot).y, 0).applyMatrix4(o.matrixWorld.clone().invert()) })
  const back = sea ? new THREE.Color(mood.deep).lerp(new THREE.Color(mood.shallow), 0.35).multiplyScalar(1.6) : new THREE.Color(mood.back ?? mood.far), floor = []
  if (sea) game.scenery.root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.geometry.attributes.color?.itemSize === 3) floor.push(o) }) // the quays are with the buildings
  else floor.push(...game.scenery.root.children.filter(o => o.isMesh && !o.isInstancedMesh && o.visible))
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), rim = []
  corners.forEach(([x, z], i) => { const [u, w] = corners[(i + 1) % corners.length], n = Math.max(1, Math.ceil(Math.hypot(u - x, w - z) / 4)); for (let k = 0; k < n; k++) rim.push([x + (u - x) * k / n, z + (w - z) * k / n]) })
  const tops = rim.map(([x, z]) => {
    ray.set(new THREE.Vector3(cx + (x - cx) * 0.999, 80, cz + (z - cz) * 0.999), down)
    const hit = ray.intersectObjects(floor, false)[0], c = hit?.object.geometry.attributes.color
    if (sea && !(hit?.point.y > 0)) return { y: 0, colour: back, turf: 9 } // the water is deeper than the grass
    return { y: hit?.point.y ?? 0, colour: edge ? new THREE.Color(edge) : c ? new THREE.Color(c.getX(hit.face.a), c.getY(hit.face.a), c.getZ(hit.face.a)) : back.clone() }
  })
  const pos = [], col = [], soil = new THREE.Color(sea ? 0xf2c98a : 0x6b4a35), mean = tops.reduce((sum, t) => sum.add(t.colour), new THREE.Color(0, 0, 0)).multiplyScalar(1 / tops.length).lerp(soil, sea ? 1 : 0.6), deep = Math.min(...tops.map(t => t.y)) - DEEP
  rim.forEach(([x, z], i) => {
    const j = (i + 1) % rim.length, [u, w] = rim[j], quad = (a0, b0, a1, b1, c) => { pos.push(x, a0, z, u, b1, w, x, a1, z, x, a0, z, u, b0, w, u, b1, w); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b) }
    const a = tops[i].y, b = tops[j].y, turf = (tops[i].turf ?? 2.6) * SCALE
    quad(a, b, a - turf, b - turf, tops[i].colour); quad(a - turf, b - turf, deep, deep, mean)
  })
  const skirt = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  skirt.computeVertexNormals()
  scene.add(new THREE.Mesh(skirt, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })))

  // Sunlight over all of it.
  const reach = Math.hypot(hx, hz) + 10, { sun } = light
  sun.target.position.set(cx, 0, cz); sun.position.copy(sun.target.position).addScaledVector(light.from, 700)
  sun.shadow.map?.dispose(); sun.shadow.map = null
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 100, far: 1400 }); sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.setScalar(8192); sun.shadow.normalBias = 0.2

  // From the south, a little to one side.
  const turn = 0.14, pitch = 0.8, camera = new THREE.PerspectiveCamera(18, WIDTH / HEIGHT, 10, 6000), way = new THREE.Vector3(Math.sin(turn) * Math.cos(pitch), Math.sin(pitch), Math.cos(turn) * Math.cos(pitch)), aim = new THREE.Vector3(cx, 0, cz)
  const box = rim.flatMap(([x, z], i) => [[x, tops[i].y + 6, z], [x, deep, z]]).map(p => new THREE.Vector3(...p))
  let far = 1500
  for (let pass = 0; pass < 12; pass++) { // moves until it fills the picture
    camera.position.copy(aim).addScaledVector(way, far); camera.lookAt(aim); camera.updateMatrixWorld(true)
    const seen = box.map(p => p.clone().project(camera)), l = Math.min(...seen.map(p => p.x)), r = Math.max(...seen.map(p => p.x)), b = Math.min(...seen.map(p => p.y)), t = Math.max(...seen.map(p => p.y))
    const high = Math.tan(camera.fov * Math.PI / 360) * far
    aim.addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), (l + r) / 2 * high * camera.aspect).addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), (b + t) / 2 * high)
    far *= Math.max((r - l) / 2, (t - b) / 2) / 0.98
  }
  renderer.render(scene, camera)
  const picture = (width, height) => {
    const out = Object.assign(document.createElement('canvas'), { width, height }), pen = out.getContext('2d')
    pen.imageSmoothingQuality = 'high'; pen.drawImage(renderer.domElement, 0, 0, width, height)
    return out.toDataURL('image/webp', 0.84).split(',')[1]
  }
  const images = sizes.map(size => picture(...size))
  renderer.dispose(); renderer.forceContextLoss()

  // Round the outside of it, in whole per cent of the picture, so that the page knows where the mouse is over the land.
  const dots = rim.flatMap(([x, z], i) => [[x, tops[i].y, z], [x, deep, z]]).map(p => { const v = new THREE.Vector3(...p).project(camera); return [Math.round(50 + v.x * 50), Math.round(50 - v.y * 50)] }).sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = list => { const hull = []; for (const p of list) { while (hull.length > 1) { const [a, b] = hull.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; hull.pop() } hull.push(p) } return hull.slice(0, -1) }
  const outline = [...half(dots), ...half(dots.reverse())].map(([x, y]) => `${x}% ${y}%`).join(', ')
  return { images, outline }
}

const cache = join(homedir(), 'Library/Caches/ms-playwright')
const shell = readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)
const browser = await chromium.launch({ executablePath: join(cache, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const servers = [], names = Object.keys(GAMES), only = process.argv.slice(2), queue = only.length ? only : [...names]
if (queue.some(game => !GAMES[game])) throw new Error(`The games are ${names.join(', ')}`)

const take = async game => {
  const port = 5280 + names.indexOf(game), url = `http://127.0.0.1:${port}/`
  const server = spawn('node', ['node_modules/.bin/vite', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: resolve(root, '../games/tiny', game), stdio: 'ignore' })
  servers.push(server)
  for (let n = 0; !await fetch(url).catch(() => null); n++) { if (n > 100) throw new Error(`${game} did not start`); await new Promise(done => setTimeout(done, 200)) }
  const { worlds = [GAMES[game]] } = GAMES[game], about = join(root, `source/_games/${game}.md`)
  await Promise.all(worlds.map(async world => {
    const page = await browser.newPage({ viewport: { width: 640, height: 400 } })
    page.on('pageerror', error => console.error(game, error.message))
    await page.goto(url)
    await page.waitForFunction(() => window.game, null, { timeout: 60000 })
    await page.evaluate(() => document.fonts.ready.then(() => {}))
    const sizes = (world.name ? [400, 800, 1200, 1600] : [800, 1200, 2400]).map(width => [width, width * 0.6]), name = world.name ? `world-${world.name}` : 'world', path = join(root, `source/img/games/${game}/${name}`)
    const sea = game.startsWith('tiny-tide'), { images, outline } = await page.evaluate(takeWorld, { shapes: sea ? '/src/sea/Shapes.ts' : game === 'tiny-tarmac' ? '/src/town/Shapes.ts' : '/src/world/Shapes.ts', ...world, sizes, sea })
    const files = images.map(image => Buffer.from(image, 'base64'))
    files.forEach((file, i) => writeFileSync(`${path}${i < files.length - 1 ? `-${sizes[i][0]}` : ''}.webp`, file)) // the largest has no number
    writeFileSync(about, readFileSync(about, 'utf8').replace(new RegExp(`( *)(image: .*/${name}\\.webp\\n)( +outline: .*\\n)?`), `$1$2$1outline: "${outline}"\n`))
    console.log(`${game} ${name}: ${Math.round(files.at(-1).length / 1024)} KB`)
    await page.close()
  }))
  server.kill()
}
try {
  await Promise.all(Array.from({ length: 4 }, async () => { for (let game; (game = queue.shift());) await take(game) }))
} finally { await browser.close(); servers.forEach(s => s.kill()) }
