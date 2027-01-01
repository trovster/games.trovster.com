// Draws Tiny Tarmac's press kit: node scripts/press-kit.mjs [name…]    as source/press-kit/tiny-tarmac/, with previews in source/img/tiny-tarmac/press-kit/
// The names are `logos`, and those in PICTURES. Without one, all of them.
// Add --draft=<folder> to look at the pictures at a quarter of the size, without saving them.
// Needs the games beside this folder, in ../games/tiny, with their packages installed, Playwright's headless Chromium, ImageMagick, uv, and
// npm i --no-save playwright-core
// The scenes are the games' own: each opens its game, drives the truck to the right spot, and takes a picture with a camera of its own.
import { chromium } from 'playwright-core'
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { lettering, plated } from './tiny-tarmac-logo.mjs'

const root = resolve(import.meta.dirname, '..'), models = join(root, 'source/models'), kitFolder = join(root, 'source/press-kit/tiny-tarmac'), previews = join(root, 'source/img/tiny-tarmac/press-kit')
const args = process.argv.slice(2), draft = args.find(arg => arg.startsWith('--draft='))?.slice(8), only = args.filter(arg => !arg.startsWith('--'))
// The size of each file, and how wide its preview is on the page. Tablets turn round, so their wallpaper is square.
const WALLPAPER = { desktop: [3840, 2160], tablet: [2752, 2752], phone: [1440, 3120] }, PREVIEWS = { desktop: [600, 1200], phone: [300, 600], artwork: [600, 1200], cutout: [600, 1200] }

/** Runs in the page once, with the game open: stops the game, and leaves `kit` to drive it by hand and take pictures. */
const prepare = async shapes => {
  const THREE = await import((await (await fetch(shapes)).text()).match(/"(\/node_modules\/\.vite\/deps\/three\.js[^"]*)"/)[1]), { game } = window
  await document.fonts.load('italic 900 100px Barlow')
  game.renderer.setAnimationLoop(null)
  game.wake = game.adapt = () => {}
  let clock = performance.now(), seed = 7
  Object.defineProperty(performance, 'now', { value: () => clock })
  Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
  const { draw } = game, frames = (n, done = () => false) => { game.draw = () => {}; for (let i = 0; i < n && !done(); i++) { clock += 1000 / 60; game.frame() } game.draw = draw; game.frame() }

  window.kit = {
    THREE,
    /** Starts a level, puts the loaded truck at [x, z, yaw], and drives for a while. `steer` is what the wheel does, by the second. Without a place, the game's own driver takes it from the start. With `load` it does both: the game's own driver fetches whatever the job is for that many seconds first. With `until`, it drives until that's true of the game before the seconds start. */
    async drive({ level = 0, load = 0, until, at, seconds, steer = () => 0, throttle = () => 1 }) {
      game.start(level)
      const run = game.run ?? game.shift ?? game.round, v = run.vehicle ?? run.boat ?? run.plane
      if (load || !at) game.bot = new (await import('/src/game/Bot.ts')).Bot(run)
      frames(Math.round(load * 60))
      if (until) { frames(60000, () => until(run)); if (!until(run)) throw new Error('It never happened') }
      if (at) {
        v.reset(...at)
        if (!load) { v.setBoxes(5); game.shown = 5 }
        let t = 0
        game.bot = { input: dt => { t += dt; return { steer: steer(t), throttle: throttle(t), brake: 0, handbrake: 0 } } }
      }
      frames(Math.round(seconds * 60))
      await new Promise(done => setTimeout(done, 300)) // the lettering on the road
      if (game.round) { game.mode = 'title'; frames(1) } // hides the rings to stop in, on the water and in the air
      game.pointers.root.visible = false
      return v
    },
    /** From above `focus`, looking down by `pitch` and round by `turn`, with `tall` metres from the top of the picture to the bottom. `place` is where the focus goes in the picture, from 0 to 1. */
    picture({ width, height, scene = game.scene, light = game.light, focus, pitch = 1.2, turn = 0, tall, fov = 20, place = [0.5, 0.5], sun = 1, sky = 1, clear }) {
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
      renderer.setSize(width, height, false)
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
      const camera = new THREE.PerspectiveCamera(fov, width / height), aim = new THREE.Vector3(...focus), far = tall / 2 / Math.tan(fov * Math.PI / 360)
      camera.near = far * 0.4; camera.far = far * 4 // close together, or the ground flickers through what's painted on it
      camera.position.set(aim.x + Math.sin(turn) * Math.cos(pitch) * far, aim.y + Math.sin(pitch) * far, aim.z + Math.cos(turn) * Math.cos(pitch) * far)
      camera.up.set(-Math.sin(turn), 0, -Math.cos(turn))
      camera.lookAt(aim)
      camera.setViewOffset(width, height, (0.5 - place[0]) * width, (0.5 - place[1]) * height, width, height)
      const reach = Math.hypot(width / height, 1) * tall * 0.75 / Math.max(0.6, Math.sin(pitch)) + 10, s = light.sun
      s.target.position.copy(aim); s.position.copy(aim).addScaledVector(light.from, 500)
      Object.assign(s.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 50, far: 1200 }); s.shadow.camera.updateProjectionMatrix()
      s.shadow.map?.dispose(); s.shadow.map = null; s.shadow.mapSize.setScalar(8192); s.shadow.normalBias = 0.1
      s.intensity *= sun; light.sky.intensity *= sky
      const back = scene.background
      if (clear) scene.background = null
      renderer.render(scene, camera)
      s.intensity /= sun; light.sky.intensity /= sky; scene.background = back
      const canvas = Object.assign(document.createElement('canvas'), { width, height }), pen = canvas.getContext('2d')
      pen.drawImage(renderer.domElement, 0, 0)
      renderer.dispose(); renderer.forceContextLoss()
      return pen
    },
    /** An empty scene in the light of one of Tiny Tarmac's shifts, for whatever a picture needs. The truck is only in it if `loaded` says so. */
    async stage(loaded) {
      const [{ Light }, { Truck, boxMesh }, { Vehicle }] = await Promise.all(['Mood', 'Vehicle'].map(file => import(`/src/game/${file}.ts`)).toSpliced(1, 0, import('/src/models.ts')))
      const scene = new THREE.Scene(), light = new Light(scene, game.renderer), truck = new Truck(), v = new Vehicle()
      light.set('morning')
      v.reset(0, 0, 0); v.setBoxes(5)
      for (let i = 0; i < 60; i++) truck.update(v, 1, 1 / 60, 5, 0)
      if (loaded) scene.add(truck.root)
      return { scene, light, truck, parcel(size, x, z, turn) { const box = boxMesh(size); box.position.set(x, 0.02, z); box.rotation.y = turn; scene.add(box) } }
    },
    /** A model from source/models, as { name: base64 }. */
    async model(data) {
      const { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js'), { MeshoptDecoder } = await import('/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js')
      const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer, '')
      scene.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true })
      return scene
    },
  }
}

// Each runs in the page of its game, and returns the picture as a canvas's pen. `kind` is the name of its size, and `files` are models it needs.
const TARMAC = { game: 'tiny-tarmac', shapes: '/src/town/Shapes.ts' }
/** One of the Odd Jobs, which are all made the same way. */
const job = name => ({ game: `tiny-tarmac-${name}`, shapes: '/src/world/Shapes.ts' })
const vehicles = ['crush-hour', 'full-lock', 'heavy-traffic', 'kerb-appeal', 'loose-ends', 'mud-scramble', 'open-wheels', 'quick-off-the-mark', 'silent-running', 'beyond-the-map', 'big-air', 'knee-down'].map(game => `tiny-tarmac-${game}`)
const PARK = { ...TARMAC, files: vehicles.flatMap(game => readdirSync(join(models, 'vehicles', game)).map(file => `vehicles/${game}/${file}`)).filter(file => !/nigel|red\.glb/.test(file)), draw: async ({ kind, width, height, files }) => {
    const { THREE } = kit, { Batch } = await import('/src/town/Shapes.ts'), { scene, light, truck } = await kit.stage(1), ground = new Batch(), any = (a, b) => a + Math.random() * (b - a)
    const BAY = 4, DEEP = 6.4, AISLE = 8.2, ROW = DEEP * 2 + AISLE, grey = by => new THREE.Color(0x4b4c57).multiplyScalar(by), LINE = 0xf3ead6
    ground.quad(grey(0.86), 260, 260, 0, 0)
    for (let i = 0; i < 700; i++) ground.quad(grey(any(0.76, 0.96)), any(1.5, 7), any(0.5, 2.2), any(-70, 70), any(-70, 70), 0.002 + i * 0.00001)
    const cars = await Promise.all(Object.values(files).map(kit.model)), spots = []
    for (let r = -4; r <= 4; r++) { // two rows of bays, back to back, on either side of each line, with the aisles in between
      const z = r * ROW + ROW / 2
      ground.quad(LINE, 160, 0.16, 0, z, 0.012)
      for (let b = -20; b <= 20; b++) { ground.quad(LINE, 0.16, DEEP * 2, b * BAY, z, 0.012); for (const side of [-1, 1]) spots.push([(b + 0.5) * BAY, z + side * DEEP / 2, side]) }
    }
    // Nearest first, so that each is in the picture once before any comes round again.
    spots.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))
    let deck = []
    for (const [x, z, side] of spots) {
      if (!deck.length) deck = [...cars].map(car => [Math.random(), car]).sort((a, b) => a[0] - b[0]).map(([, car]) => car)
      const car = deck.pop().clone(), box = new THREE.Box3().setFromObject(car), middle = box.getCenter(new THREE.Vector3()), stand = new THREE.Group()
      car.position.x -= middle.x; car.position.z -= middle.z; car.position.y -= box.min.y
      stand.add(car); stand.position.set(x + any(-0.2, 0.2), 0.02, z + any(-0.3, 0.3)); stand.rotation.y = (Math.random() < 0.7 ? side < 0 : side > 0) * Math.PI + any(-0.05, 0.05)
      scene.add(stand)
    }
    const floor = new THREE.Mesh(ground.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true })); floor.receiveShadow = true
    truck.root.position.set(0, truck.root.position.y, 0); truck.root.rotation.y = Math.PI / 2 - 0.06
    scene.add(floor)
    return kit.picture({ width, height, scene, light, focus: [0, 0, 0], pitch: 1.32, turn: 1, tall: { artwork: 34, desktop: 38, tablet: 46, phone: 62 }[kind], place: { artwork: [0.72, 0.52], desktop: [0.5, 0.52], tablet: [0.5, 0.52], phone: [0.5, 0.6] }[kind], fov: 14, sky: 1.2 })
  } }
/** The truck close up, on the right, with room for the logo on the left. `angle` is how far round from its bonnet the camera is. */
const close = (drive, angle, pitch, more = {}) => `async ({ width, height }) => {
  const v = await kit.drive(${drive}), { x, y, z } = v.position
  game.puffs.mesh.visible = false
  return kit.picture({ width, height, focus: [x, y + 1.1, z], pitch: ${pitch}, turn: v.yaw + ${angle}, tall: 10.2, fov: 34, place: [0.715, 0.53], ...${JSON.stringify(more)} })
}`
/** Big Red on nothing at all. */
const cutout = (turn, pitch, tall) => `async ({ width, height }) => {
  const { scene, light } = await kit.stage(1)
  return kit.picture({ width, height, scene, light, clear: true, focus: [0, 1.7, 0], pitch: ${pitch}, turn: ${turn}, tall: ${tall}, fov: 12, sky: 1.35 })
}`
const PICTURES = {
  // Wallpapers.
  // The colours of the title screens, and the truck on a road across them.
  'big-red': { ...TARMAC, draw: async ({ kind, width, height }) => {
    const { THREE } = kit, { Batch } = await import('/src/town/Shapes.ts'), { scene, light, truck } = await kit.stage(1), road = new Batch()
    const wide = 8.4, long = 200
    road.quad(0x26272d, wide + 1.5, long, 0, 0, 0.01).quad(0xfff6e4, wide + 0.9, long, 0, 0, 0.02).quad(0x34353d, wide, long, 0, 0, 0.03)
    for (let z = -long / 2; z < long / 2; z += 5) road.quad(0xf3ead6, 0.3, 2.6, 0, z + 1.4, 0.04)
    const strip = new THREE.Mesh(road.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true })); strip.receiveShadow = true
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x8a4a00, opacity: 0.4 })); shade.receiveShadow = true
    truck.root.position.x = 2
    scene.add(strip, shade)
    const top = kit.picture({ width, height, scene, light, clear: true, focus: [2, 1.8, 0], pitch: 0.6, turn: { desktop: -0.78, tablet: -0.72, phone: -0.5 }[kind], tall: { desktop: 13, tablet: 16, phone: 24 }[kind], fov: 16, place: { desktop: [0.5, 0.52], tablet: [0.5, 0.55], phone: [0.5, 0.62] }[kind], sky: 1.3 })
    // The dots, which fade in from two corners.
    const pen = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d'), gap = Math.hypot(width, height) / 110, reach = Math.hypot(width, height) * 0.62
    pen.fillStyle = '#ffbe3d'; pen.fillRect(0, 0, width, height); pen.fillStyle = '#ed9428'
    for (let row = 0; row * gap / 2 < height + gap; row++) for (let x = row % 2 * gap / 2; x < width + gap; x += gap) {
      const y = row * gap / 2, r = gap * 0.36 * Math.max(0, 1 - Math.min(Math.hypot(x, y), Math.hypot(width - x, height - y)) / reach)
      if (r > gap * 0.03) { pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fill() }
    }
    pen.drawImage(top.canvas, 0, 0)
    return pen
  } },
  // Too late.
  'mind-the-lamppost': { ...TARMAC, draw: async ({ kind, width, height }) => {
    const { THREE } = kit, { Batch } = await import('/src/town/Shapes.ts'), { Lampposts } = await import('/src/game/Effects.ts'), { scene, light, parcel } = await kit.stage(0), ground = new Batch(), any = (a, b) => a + Math.random() * (b - a)
    const grey = by => new THREE.Color(0x4b4c57).multiplyScalar(by)
    ground.quad(grey(0.8), 120, 120, 0, 0)
    for (let i = 0; i < 420; i++) ground.quad(grey(any(0.7, 0.92)), any(1.5, 7), any(0.5, 2.2), any(-45, 45), any(-45, 45), 0.002 + i * 0.00002)
    const floor = new THREE.Mesh(ground.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true })); floor.receiveShadow = true
    scene.add(floor)
    /** Paint that has been driven over for years. */
    const paint = (text, size, x, z, colour = '#f3ead6') => {
      const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'), font = 'italic 900 900px Barlow'
      ctx.font = font; canvas.width = ctx.measureText(text).width + 120; canvas.height = 760
      ctx.font = font; ctx.fillStyle = colour; ctx.textBaseline = 'alphabetic'; ctx.fillText(text, 50, 700)
      ctx.globalCompositeOperation = 'destination-out'
      for (let i = 0; i < canvas.width / 3; i++) { ctx.globalAlpha = any(0.3, 1); ctx.fillRect(any(0, canvas.width), any(0, 760), any(8, 90), any(3, 16)) }
      const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size * canvas.width / canvas.height, size).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false }))
      mesh.position.set(x, 0.03, z); mesh.receiveShadow = true; mesh.renderOrder = 1
      scene.add(mesh)
    }
    paint('MIND THE', 2.5, -0.65, -2.7); paint('LAMPPOST', 2.5, 0, 0.1)
    const line = new Batch()
    for (let x = -60; x < 60; x += 4.4) line.quad(0xf3ead6, 2.4, 0.2, x, 3.1, 0.02).quad(0xf3ead6, 2.4, 0.2, x, -6, 0.02)
    // Two tyres' worth of second thoughts, and what came of them.
    const tall = kind === 'phone', way = t => tall ? [-9 + 13 * t ** 2, 34 - 24 * t] : [-34 + 41 * t, 9.4 - 9.6 * t ** 3 + Math.sin(t * 5) * 0.8]
    for (const off of [-1.25, 1.25]) for (let i = 1; i < 60; i++) {
      const [[a, b], [c, d]] = [(i - 1) / 59, i / 59].map(t => { const [x, z] = way(t), [u, w] = way(t + 0.01), l = Math.hypot(u - x, w - z); return [x - (w - z) / l * off, z + (u - x) / l * off] })
      const l = Math.hypot(c - a, d - b), u = (b - d) / l * 0.19, w = (c - a) / l * 0.19
      line.poly(0x17171c, [[a + u, b + w], [c + u, d + w], [c - u, d - w], [a - u, b - w]], { y: 0.035 })
    }
    const marks = new THREE.Mesh(line.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })); marks.receiveShadow = true; marks.renderOrder = 2
    const post = { x: 0, z: 0, r: 0.12, dx: 0.62, dz: -0.78, down: true, wobble: 0 }, lamps = new Lampposts([post]), fallen = new THREE.Group(), [px, pz] = tall ? [3.6, 9.4] : [8.9, 2]
    lamps.mood(0); for (let i = 0; i < 200; i++) lamps.update(1 / 60)
    fallen.add(lamps.root); fallen.scale.setScalar(1.35); fallen.position.set(px, 0.12, pz); fallen.rotation.y = tall ? 1.1 : 0
    // It still works.
    const glow = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }), ink = glow.getContext('2d'), fade = ink.createRadialGradient(256, 256, 0, 256, 256, 256)
    for (const [at, level] of [[0, 1], [0.12, 0.62], [0.35, 0.24], [0.65, 0.06], [1, 0]]) fade.addColorStop(at, `rgba(255, 178, 74, ${level})`)
    ink.fillStyle = fade; ink.fillRect(0, 0, 512, 512)
    const shine = new THREE.CanvasTexture(glow); shine.colorSpace = THREE.SRGBColorSpace
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shine, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: 0.8 })), head = new THREE.Vector3(0.62 * 5.4, 0, -0.78 * 5.4)
    fallen.updateMatrixWorld(); fallen.localToWorld(head); pool.position.set(head.x, 0.1, head.z); pool.renderOrder = 3
    parcel(1.6, ...tall ? [-3, 13.5] : [12.6, 4.2], 0.5)
    scene.add(marks, fallen, pool)
    light.from.set(-0.8, 0.5, -0.42).normalize()
    return kit.picture({ width, height, scene, light, focus: { desktop: [1.9, 0, -0.6], tablet: [2.4, 0, 0], phone: [0, 0, 0] }[kind], pitch: 1.5, turn: 0.16, tall: { desktop: 17, tablet: 26, phone: 38 }[kind], place: { desktop: [0.48, 0.5], tablet: [0.5, 0.52], phone: [0.5, 0.52] }[kind], sky: 1.1 })
  } },
  // Everything anybody has driven, and Big Red, who can't find a space.
  'full': PARK,
  // Straight through the sunflowers of Tiny Tarmac 3. Phones look along the field, and the rest across it.
  'the-shortcut': { game: 'tiny-tarmac-3', shapes: '/src/world/Shapes.ts', draw: async ({ kind, width, height }) => {
    await kit.drive({ level: 0, at: [30, -64, 1.75], seconds: 8.6, steer: t => Math.sin(t * 1.35) * 0.55 })
    return kit.picture({ width, height, focus: { desktop: [74, 0, -65], tablet: [72, 0, -64], phone: [85, 0, -64] }[kind], pitch: 1.4, turn: { desktop: 0.12, tablet: 0.12, phone: 0.1 - Math.PI / 2 }[kind], tall: { desktop: 32, tablet: 40, phone: 54 }[kind] })
  } },
  // A long way from anywhere, at the end of the day, in Tiny Tarmac 2.
  'the-long-way': { game: 'tiny-tarmac-2', shapes: '/src/world/Shapes.ts', draw: async ({ kind, width, height }) => {
    const { Batch } = await import('/src/world/Shapes.ts'), { poly } = Batch.prototype
    Batch.prototype.poly = function (colour, ...rest) { return colour === 0xffbe3d ? this : poly.call(this, colour, ...rest) } // without the rings to stop in
    const { x, z } = (await kit.drive({ level: 1, seconds: 26 })).position
    return kit.picture({ width, height, focus: [x, 0, z], pitch: 0.95, turn: 0.6, tall: { desktop: 58, tablet: 76, phone: 104 }[kind], place: { desktop: [0.36, 0.6], tablet: [0.42, 0.62], phone: [0.5, 0.66] }[kind] })
  } },
  // The last round of the night, in Tiny Tarmac.
  'night-shift': { ...TARMAC, draw: async ({ kind, width, height }) => {
    const { x, z } = (await kit.drive({ level: 2, at: [70, 101.75, Math.PI / 2], seconds: 2.4 })).position
    return kit.picture({ width, height, focus: [x + 6, 0, z], pitch: 1.3, turn: 0.4, tall: { desktop: 44, tablet: 60, phone: 80 }[kind], place: { desktop: [0.55, 0.52], tablet: [0.5, 0.55], phone: [0.5, 0.62] }[kind], sky: 1.3 })
  } },

  // One for each of the Odd Jobs. `kind` picks where the truck and the camera are, as the best of each place isn't the same shape as every screen.
  // Late luggage, for the last flight.
  'red-eye': { ...job('airport'), draw: async ({ kind, width, height }) => {
    await kit.drive({ level: 3, load: 40, at: [kind === 'phone' ? 86 : 104, 91, -Math.PI / 2], seconds: 1.6 })
    return kit.picture({ width, height, focus: { desktop: [66, 0, 74], tablet: [68, 0, 80], phone: [66, 0, 82] }[kind], pitch: 1.3, turn: 0.1, tall: { desktop: 54, tablet: 72, phone: 104 }[kind], sky: 1.1 })
  } },
  // Between the clown and the tent.
  'the-big-top': { ...job('circus'), draw: async ({ kind, width, height }) => {
    await kit.drive({ level: 1, load: 26, at: kind === 'phone' ? [104, 119, Math.PI / 2] : [82, 62, 0], seconds: 2.2 })
    return kit.picture({ width, height, focus: { desktop: [90, 0, 83], tablet: [104, 0, 86], phone: [124, 0, 96] }[kind], pitch: 1.4, tall: { desktop: 68, tablet: 90, phone: 106 }[kind] })
  } },
  // It says so on the road.
  'mind-the-hole': { ...job('construction'), draw: async ({ kind, width, height }) => {
    await kit.drive({ level: 0, load: 28, at: [kind === 'phone' ? 34 : 56, 68, Math.PI / 2], seconds: 1.4 })
    return kit.picture({ width, height, focus: { desktop: [52, 0, 79], tablet: [48, 0, 80], phone: [46, 0, 84] }[kind], pitch: 1.35, turn: 0.1, tall: { desktop: 54, tablet: 74, phone: 98 }[kind] })
  } },
  // Past the big one, on tiptoe, with its eggs.
  'dont-wake-the-big-one': { ...job('dinosaur-park'), draw: async ({ kind, width, height }) => {
    await kit.drive({ level: 0, load: 80, at: [124, 117.5, Math.PI / 2], seconds: 1.8 })
    return kit.picture({ width, height, focus: { desktop: [134, 0, 101], tablet: [134, 0, 100], phone: [134, 0, 98] }[kind], pitch: 1.3, turn: 0.1, tall: { desktop: 40, tablet: 52, phone: 74 }[kind] })
  } },
  // They won't move for a nudge.
  'herd-mentality': { ...job('farm'), draw: async ({ kind, width, height }) => {
    await kit.drive({ level: 0, load: 36, at: [99, 115, 0], seconds: 0.8 })
    return kit.picture({ width, height, focus: { desktop: [94, 0, 122], tablet: [95, 0, 121], phone: [97, 0, 119] }[kind], pitch: 1.35, turn: 0.1, tall: { desktop: 40, tablet: 54, phone: 76 }[kind] })
  } },
  // Paper, glass and tins, before anybody is up.
  'it-all-has-to-go-somewhere': { ...job('garbage'), draw: async ({ kind, width, height }) => {
    await kit.drive({ level: 0, load: 70, at: [138, 88, 0], seconds: 1.4 })
    return kit.picture({ width, height, focus: { desktop: [161, 0, 108], tablet: [161, 0, 104], phone: [160, 0, 92] }[kind], pitch: 1.4, tall: { desktop: 58, tablet: 76, phone: 124 }[kind], sky: 1.5 })
  } },
  // Over the bridge at sunset, with fish that won't keep.
  'red-sky': { ...job('harbour'), draw: async ({ kind, width, height }) => {
    await kit.drive({ level: 2, load: 24, at: [104, 119, Math.PI / 2], seconds: 1.8 })
    return kit.picture({ width, height, focus: { desktop: [118, 0, 120], tablet: [118, 0, 116], phone: [119, 0, 112] }[kind], pitch: 1.35, turn: 0.1, tall: { desktop: 60, tablet: 82, phone: 112 }[kind], sky: 1.2 })
  } },
  // Nobody has parked here before.
  'one-small-step': { ...job('moon'), draw: async ({ kind, width, height }) => {
    await kit.drive({ level: 1, seconds: 20 })
    return kit.picture({ width, height, focus: { desktop: [44, 0, 40], tablet: [48, 0, 38], phone: [56, 0, 32] }[kind], pitch: 1.3, turn: 0.1, tall: { desktop: 60, tablet: 82, phone: 110 }[kind] })
  } },
  // A delivery for the wrong planet.
  'quiet-on-set': { ...job('movie'), draw: async ({ kind, width, height }) => {
    await kit.drive({ level: 0, load: 50, at: [kind === 'phone' ? 127 : 112, 40, 1.4], seconds: 1.4 })
    return kit.picture({ width, height, focus: { desktop: [134, 0, 32], tablet: [136, 0, 36], phone: [139, 0, 38] }[kind], pitch: 1.3, turn: 0.1, tall: { desktop: 50, tablet: 66, phone: 88 }[kind] })
  } },
  // It's written on the ice.
  'no-skating': { ...job('snow'), draw: async ({ kind, width, height }) => {
    await kit.drive({ level: 1, load: 20, at: [180, 162, 1.9], seconds: 4.5, steer: t => t < 2.5 ? 0 : 1 })
    return kit.picture({ width, height, focus: { desktop: [200, 0, 156], tablet: [202, 0, 152], phone: [203, 0, 148] }[kind], pitch: 1.35, turn: 0.1, tall: { desktop: 58, tablet: 76, phone: 104 }[kind] })
  } },

  // Pizza for the whole quay, and it's getting cold.
  'hold-the-anchovies': { ...job('pizza'), draw: async ({ kind, width, height }) => {
    const { x, z } = (await kit.drive({ level: 3, until: run => run.vehicle.position.z > 196 && Math.abs(run.vehicle.forward.x) > 0.95, seconds: 1.5 })).position
    return kit.picture({ width, height, focus: [x, 0, z + 3], pitch: 1.35, turn: 0.1, tall: { desktop: 44, tablet: 58, phone: 82 }[kind] })
  } },
  // All of it, on the back of a truck.
  'detached': { ...job('moving-house'), draw: async ({ kind, width, height }) => {
    const { x, z } = (await kit.drive({ level: 3, until: run => run.towing && run.vehicle.position.z > 196 && run.vehicle.position.x > 124, seconds: 0 })).position
    return kit.picture({ width, height, focus: [x - 5, 0, z + 1], pitch: 1.3, turn: 0.1, tall: { desktop: 42, tablet: 56, phone: 80 }[kind] })
  } },
  // The queue at the beach.
  'cone-zone': { ...job('ice-cream'), draw: async ({ kind, width, height }) => {
    const { x, z } = (await kit.drive({ level: 2, until: run => run.sold > 1 && run.queue.length > 2 && run.vehicle.position.z > 150, seconds: 0.8 })).position
    return kit.picture({ width, height, focus: [x + 1, 0, z + 4], pitch: 1.35, turn: 0.1, tall: { desktop: 38, tablet: 52, phone: 74 }[kind] })
  } },
  // Bonfire Night, and somebody has overdone it.
  'hosepipe-ban': { ...job('fire'), draw: async ({ kind, width, height }) => {
    const { x, z } = (await kit.drive({ level: 3, until: run => run.spraying && run.target?.kind === 'bonfire' && run.target.heat < 40, seconds: 0 })).position, { target } = game.run
    return kit.picture({ width, height, focus: [(x + target.x) / 2, 0, (z + target.z) / 2], pitch: 1.3, turn: 0.1, tall: { desktop: 32, tablet: 42, phone: 58 }[kind], sky: 1.2 })
  } },
  // The bride, the guests, and the only thing they could find with wheels.
  'something-borrowed': { ...job('wedding'), draw: async ({ kind, width, height }) => {
    await kit.drive({ level: 3, until: run => run.stage === 1 && run.bride && run.convoy.chain.length >= 3 && run.goal?.kind === 'church' && Math.hypot(run.vehicle.position.x - run.goal.x, run.vehicle.position.z - run.goal.z) < 7, seconds: 0 })
    const { x, z } = game.run.goal
    for (const car of game.props.cars) for (const mark of car.marks) mark.visible = false // the rings round the guests, and how the bride feels about it
    game.props.face.visible = false
    return kit.picture({ width, height, focus: [x - (kind === 'phone' ? 12 : 4), 0, z - 8], pitch: 1.35, turn: 0.1, tall: { desktop: 58, tablet: 76, phone: 104 }[kind], sky: 1.3 })
  } },

  // And one for the sea and one for the sky.
  'mind-the-buoy': { game: 'tiny-tide', shapes: '/src/sea/Shapes.ts', draw: async ({ kind, width, height }) => {
    const { x, z } = await kit.drive({ level: 0, seconds: 63 })
    return kit.picture({ width, height, focus: { desktop: [x + 11, 0, z - 10], tablet: [x + 16, 0, z - 10], phone: [x + 15, 0, z - 14] }[kind], pitch: 1.2, turn: 0.15, tall: { desktop: 64, tablet: 84, phone: 132 }[kind] })
  } },
  'air-mail': { game: 'tiny-turbulence', shapes: '/src/view/Shapes.ts', draw: async ({ kind, width, height }) => {
    const { x, z } = await kit.drive({ level: 0, seconds: 68 })
    return kit.picture({ width, height, focus: [x, 0, z], pitch: 1.2, turn: 0.15, tall: { desktop: 90, tablet: 116, phone: 160 }[kind], place: { desktop: [0.46, 0.5], tablet: [0.45, 0.5], phone: [0.5, 0.55] }[kind] })
  } },

  // Key artwork: with the title card over the left of it, and without. `logo` is a key of LOGOS.
  'tiny-tarmac-series': { ...PARK, logo: 'tiny-tarmac-series' },
  'tiny-tarmac': { ...TARMAC, logo: 'tiny-tarmac', draw: close('{ level: 0, seconds: 82.6 }', -0.95, 0.56) },
  'tiny-tarmac-2': { game: 'tiny-tarmac-2', shapes: '/src/world/Shapes.ts', logo: 'tiny-tarmac-2', draw: close('{ level: 0, seconds: 6 }', -1.05, 0.56) },
  'tiny-tarmac-3': { game: 'tiny-tarmac-3', shapes: '/src/world/Shapes.ts', logo: 'tiny-tarmac-3', draw: close('{ level: 0, at: [60, -54, 1.9], seconds: 3.5 }', -1.05, 0.5) },

  // Big Red, to cut out and keep.
  'big-red-front': { ...TARMAC, cutout: true, draw: cutout(-0.72, 0.56, 7.8) },
  'big-red-side': { ...TARMAC, cutout: true, draw: cutout(-Math.PI / 2, 0.1, 6.6) },
  'big-red-back': { ...TARMAC, cutout: true, draw: cutout(-2.3, 0.56, 7.8) },
}

// Each game's own logo, without the space around it. They have a white edge, so they work on anything.
const from = async game => (await import(resolve(root, '../games/tiny', game, 'src/ui/logo.ts'))).LOGO
const LOGOS = {
  'tiny-tarmac-series': () => lettering,
  'tiny-tarmac': () => from('tiny-tarmac'),
  'tiny-tarmac-2': () => from('tiny-tarmac-2'),
  'tiny-tarmac-3': () => from('tiny-tarmac-3'),
  'tiny-tide': () => from('tiny-tide'),
  'tiny-turbulence': () => from('tiny-turbulence'),
}
const font = readFileSync(resolve(root, '../games/tiny/tiny-tarmac/node_modules/@fontsource/barlow/files/barlow-latin-900-italic.woff2')).toString('base64')
const FONT = `@font-face { font-family: Barlow; font-weight: 900; font-style: italic; src: url(data:font/woff2;base64,${font}) } * { margin: 0 }`
/** The yellow title card from the games' films, 1920 × 1080, with the logo on it. */
const card = logo => {
  const dots = [], slant = (l, t, r, b) => `<path fill="#26272d" d="M${l + (b - t) * 0.96} ${t}H${r}L${r - (b - t) * 0.96} ${b}H${l}z"/>`
  for (let row = 0; row <= 54; row++) for (let x = row % 2 * 10, y = row * 20; x <= 924 - y * 0.196; x += 20) {
    const r = 6.8 * Math.max(1 - y / 478 - x / 940, (y - 626) / 470 - x / 950)
    if (r > 0.7) dots.push(`<circle cx="${x}" cy="${y}" r="${r.toFixed(2)}"/>`)
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" style="position:absolute;inset:0">
    ${[[33, '#26272d'], [23, '#fff6e4'], [7, '#26272d'], [0, '#ffbe3d']].map(([by, colour]) => `<path fill="${colour}" d="M0 0H${936 + by}L${724 + by} 1080H0z"/>`).join('')}
    <g fill="#ed9428">${dots.join('')}</g>${[0, 1, 2].map(i => slant(580 + i * 81, -5, 744 + i * 81, 124) + slant(14 + i * 81, 953, 178 + i * 81, 1082)).join('')}
  </svg><img src="data:image/png;base64,${logo}" style="position:absolute;left:58px;top:530px;width:738px;translate:0 -50%">`
}

const names = ['logos', ...Object.keys(PICTURES)], queue = only.length ? only : [...names]
if (queue.some(name => !names.includes(name))) throw new Error(`The names are ${names.join(', ')}`)
const cache = join(homedir(), 'Library/Caches/ms-playwright')
const shell = readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)
const browser = await chromium.launch({ executablePath: join(cache, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const servers = {}
/** The game's address, once it's running. */
const serve = async game => {
  const { url } = servers[game] ??= (port => ({ url: `http://127.0.0.1:${port}/`, process: spawn('node', ['node_modules/.bin/vite', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: resolve(root, '../games/tiny', game), stdio: 'ignore' }) }))(5290 + Object.keys(servers).length)
  for (let n = 0; !await fetch(url).catch(() => null); n++) { if (n > 100) throw new Error(`${game} did not start`); await new Promise(done => setTimeout(done, 200)) }
  return url
}
let pictures = 0
const work = mkdtempSync(join(tmpdir(), 'press-kit-')), magick = (args, input) => {
  const file = join(work, `${pictures++}.png`)
  writeFileSync(file, input) // not down a pipe, which now and then gets stuck with one this big
  try { return execFileSync('magick', [file, ...args], { maxBuffer: 2 ** 28 }) } finally { rmSync(file) }
}
const save = (folder, file) => { mkdirSync(join(kitFolder, folder), { recursive: true }); return join(kitFolder, folder, file) }
/** Smaller copies for the page. */
const preview = (input, name, kind) => { for (const width of PREVIEWS[kind] ?? []) magick(['-resize', `${width}x`, '-quality', '80', '-strip', join(previews, `${name}-${width}.webp`)], input) }

/** A logo as a see-through PNG, 3000 pixels wide before the space around it is trimmed. */
const logoPicture = async svg => {
  const page = await browser.newPage({ viewport: { width: 3000, height: 2200 } })
  await page.setContent(`<style>${FONT} svg { display: block; width: 3000px }</style>${svg}`)
  await page.evaluate(() => document.fonts.ready)
  const png = await page.screenshot({ omitBackground: true })
  // A few can be the end of a gap between two letters' outlines.
  const holes = Number(magick(['-alpha', 'extract', '-threshold', '50%', '-bordercolor', 'black', '-border', '1', '-fill', 'white', '-draw', 'color 0,0 floodfill', '-format', '%[fx:round((1-mean)*w*h)]', 'info:'], png))
  if (holes > 10) throw new Error(`A logo has ${holes} see-through pixels inside it`)
  return { page, png, trimmed: magick(['-trim', '+repage', '-strip', 'png:-'], png) }
}
/** As a PNG, and as an SVG with its lettering turned into shapes, so that nobody needs the font. The PDF in between is what does that. */
const drawLogo = async name => {
  const { page, png, trimmed } = await logoPicture(await LOGOS[name]())
  writeFileSync(save('logos', `${name}.png`), trimmed)
  const [, w, h, x, y] = magick(['-format', '%@', 'info:'], png).toString().match(/(\d+)x(\d+)\+(\d+)\+(\d+)/).map(Number), pdf = join(work, `${name}.pdf`)
  await page.pdf({ path: pdf, width: '3000px', height: '2200px', printBackground: true })
  await page.close()
  // PDFs are measured in points, and there are three to every four pixels.
  execFileSync('uv', ['run', '--no-project', '--with', 'pymupdf==1.28.2', 'python', '-I', '-c', `
import re, sys, pymupdf
source, out, *box = sys.argv[1:]
svg = pymupdf.open(source)[0].get_svg_image(text_as_path=True)
x, y, w, h = (float(n) * 0.75 for n in box)
svg, found = re.subn(r'width="[^"]*" height="[^"]*" viewBox="[^"]*"', f'width="{w:g}" height="{h:g}" viewBox="{x:g} {y:g} {w:g} {h:g}"', svg, count=1)
assert found == 1 and '<text' not in svg
open(out, 'w').write(svg)`, pdf, save('logos', `${name}.svg`), ...[x, y, w, h].map(String)], { stdio: ['ignore', 'ignore', 'inherit'] })
}
/** A picture with the title card over the left of it, and an SVG on that. */
const withCard = async (picture, logo) => {
  const { page: spare, trimmed } = await logoPicture(logo)
  await spare.close()
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 })
  await page.setContent(`<style>${FONT}</style><img src="data:image/png;base64,${picture.toString('base64')}" style="display:block;width:1920px">${card(trimmed.toString('base64'))}`)
  await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())).then(() => {}))
  const png = await page.screenshot()
  await page.close()
  return png
}
const drawPicture = async (name, kind, size) => {
  const { game, shapes, draw, files = [], logo, cutout } = PICTURES[name], page = await browser.newPage({ viewport: { width: 640, height: 400 } })
  page.on('pageerror', error => console.error(name, error.message))
  page.on('console', message => message.type() === 'error' && !message.text().includes('navigator.vibrate') && console.error(name, message.text()))
  await page.goto(await serve(game))
  await page.waitForFunction(() => window.game, null, { timeout: 60000 })
  await page.evaluate(prepare, shapes)
  const [width, height] = draft ? size.map(n => n / 4) : size, given = Object.fromEntries(files.map(file => [file, readFileSync(join(models, file), 'base64')]))
  const picture = Buffer.from(await page.evaluate(`(${draw})(${JSON.stringify({ kind, width, height, files: given })}).then(pen => pen.canvas.toDataURL('image/png').split(',')[1])`), 'base64')
  await page.close()
  const finished = logo ? await withCard(picture, await LOGOS[logo]()) : cutout ? magick(['-trim', '+repage', '-strip', 'png:-'], picture) : picture
  if (draft) { mkdirSync(draft, { recursive: true }); writeFileSync(join(draft, `${name}-${kind}.png`), finished); return }
  const jpeg = (input, folder, file) => magick(['-background', '#26272d', '-flatten', '-sampling-factor', '4:4:4', '-quality', '88', '-strip', save(folder, `${file}.jpg`)], input)
  if (cutout) writeFileSync(save('big-red', `${name}.png`), finished)
  else if (logo) { jpeg(finished, 'artwork', `${name}-artwork`); jpeg(picture, 'artwork', `${name}-artwork-without-logo`) }
  else jpeg(finished, 'wallpapers', `tiny-tarmac-${name}-${kind}`)
  // The page's share image is the series' artwork, with the kit's own logo.
  if (name === 'tiny-tarmac-series') magick(['-resize', '1200x', '-gravity', 'center', '-crop', '1200x630+0+0', '+repage', '-quality', '86', '-strip', join(previews, 'og-image.jpg')], await withCard(picture, plated('PRESS KIT', 440)))
  preview(finished, logo || cutout ? name : `${name}-${kind}`, kind)
}

try {
  mkdirSync(previews, { recursive: true })
  await Promise.all(Array.from({ length: 2 }, async () => { for (let name; (name = queue.shift());) {
    if (name === 'logos') { if (!draft) await Promise.all(Object.keys(LOGOS).map(drawLogo)) }
    else {
      const { logo, cutout } = PICTURES[name], sizes = logo ? { artwork: [3840, 2160] } : cutout ? { cutout: [3600, 2700] } : WALLPAPER
      await Promise.all(Object.entries(sizes).map(([kind, size]) => drawPicture(name, kind, size)))
    }
    console.log(name)
  } }))
} finally { await browser.close(); Object.values(servers).forEach(server => server.process.kill()); rmSync(work, { recursive: true, force: true }) }
