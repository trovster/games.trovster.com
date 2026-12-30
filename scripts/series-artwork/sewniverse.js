// Earth from Rocket Hop, with its planets hanging in the sky, and someone from every other Sewniverse game: Bobble Up's Bob and Needle, Cosmic Stitch's Scraps, Patch Dash's Patch and Button Fling's Spool. Thimble is on the page itself.
import { Box3, DirectionalLight, HemisphereLight, LoadingManager, OrthographicCamera, Scene, WebGLRenderer } from 'three'

const fabrics = async game => {
  const { loadFabrics } = await import(`/${game}/src/view/Fabric.ts`)
  await new Promise((done, failed) => { loadFabrics(new LoadingManager(done, undefined, failed)) })
}

/** Thimble, for the page: with his boots down, or with them up and his engine lit. Both have the same frame, so one can take the other's place. */
const thimble = async burning => {
  await fabrics('rocket-hop')
  const { Rocket } = await import('/rocket-hop/src/view/Rocket.ts'), rocket = new Rocket()
  for (let i = 0; i < 120; i++) rocket.update({ lean: 0, burning, legs: !burning, power: burning ? 1 : 0, time: 0, dt: 1 / 60, wind: 0, calm: true })
  rocket.feel(burning ? 'happy' : 'open')
  rocket.root.rotation.y = -0.22
  const canvas = document.body.appendChild(document.createElement('canvas')), renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true })
  const scene = new Scene(), camera = new OrthographicCamera(-1.65, 1.65, 3.65, -1.5, 1, 40), sun = new DirectionalLight('#fff1d6', 3)
  renderer.setPixelRatio(2)
  renderer.setSize(330, 515)
  renderer.shadowMap.enabled = true
  sun.position.set(-4, 7, 9)
  sun.castShadow = true
  sun.shadow.normalBias = 0.03
  camera.position.set(0, 0.6, 20)
  camera.rotation.x = -0.03
  scene.add(new HemisphereLight('#dfeaff', '#6a5560', 1.5), sun, rocket.root)
  renderer.render(scene, camera)
}
export const pieces = { rocket: () => thimble(false), 'rocket-flying': () => thimble(true) }

export default async () => {
  await Promise.all(['rocket-hop', 'bobble-up', 'cosmic-stitch', 'patch-dash', 'button-fling'].map(fabrics))
  const [{ Stage }, { Land }, { LOOKS }, { World, PLANETS, ground }, { Globes }, { Doll }, { saucer }, { Puppy }, { Spool }] = await Promise.all([
    import('/rocket-hop/src/view/Stage.ts'), import('/rocket-hop/src/view/Land.ts'), import('/rocket-hop/src/view/Look.ts'), import('/rocket-hop/src/sim/World.ts'), import('/rocket-hop/src/view/Globes.ts'),
    import('/bobble-up/src/view/Doll.ts'), import('/cosmic-stitch/src/view/Saucer.ts'), import('/patch-dash/src/view/Puppy.ts'), import('/button-fling/src/view/Spool.ts')
  ])
  const canvas = document.body.appendChild(document.createElement('canvas'))
  canvas.style.cssText = 'display:block;width:100vw;height:100vh'
  const stage = new Stage(canvas), world = new World(PLANETS[0], 7), land = new Land(world, LOOKS.earth), { scene, camera } = stage
  world.between = () => [] // no pads
  const far = 38, x = 0, y = 0.6
  stage.resize(innerWidth, innerHeight)
  stage.dress(LOOKS.earth)
  scene.add(land.root)
  land.update(x, far, 1, 0, true)

  /** As tall as `tall`, with its feet at (x, y). */
  const put = (root, x, y, z, tall, turn = 0, lean = 0) => {
    const box = new Box3().setFromObject(root), size = tall / (box.max.y - box.min.y)
    root.scale.multiplyScalar(size)
    root.position.set(x, y - box.min.y * size, z)
    root.rotation.set(0, turn, lean)
    scene.add(root)
  }
  const still = { x: 0, y: 0, vx: 0, vy: 0, time: 0, calm: true, dt: 1 / 60 }
  const doll = (id, mood) => { const c = new Doll(id); c.feel(mood); for (let i = 0; i < 120; i++) c.update({ ...still, sway: 0, swinging: 0, bobble: 0 }); c.feel(mood); return c.root }
  const patch = new Puppy(), spool = new Spool()
  for (let i = 0; i < 200; i++) patch.update({ ...still, face: 1, grounded: true, dashing: false, patched: true, sit: true, glad: false, mood: 'open' })
  spool.blink = 9
  for (let i = 0; i < 120; i++) spool.update({ angle: 24, pull: 0, winding: 0, mood: 'open', look: { x: -1.5, y: 1.5 }, time: 0, dt: 1 / 60, calm: true })
  const scraps = saucer('reel', false)

  put(doll('bob', 'happy'), -14.2, ground(-14.2), 0, 5.6, 0.35)
  put(patch.root, -9.9, ground(-9.9), 1, 3.6, -0.3)
  put(spool.root, 10, ground(10), 0, 4.2, -0.3)
  put(doll('needle', 'open'), 14.8, ground(14.8), 0, 4.8, -0.35)
  put(scraps, -10.2, 4.6, -2, 3.4, 0.3, 0.1)

  // The planets, on their threads.
  const globes = await new Promise((done, failed) => { const manager = new LoadingManager(() => done(made), undefined, failed), made = new Globes(manager) })
  ;[[2, 13.2, 6, -4, 2.3], [1, 6.4, 8, -6, 1.1], [0, -6.6, 7.6, -5, 1.5]].forEach(([index, x, y, z, radius]) => {
    const globe = globes.balls[index]
    globe.scale.setScalar(radius / 5)
    globe.position.set(x, y, z)
    globe.children[0].rotation.y = index * 1.7
    globe.children[0].castShadow = false // they're far away
    scene.add(globe)
  })

  stage.sky.dark = 0.25
  stage.sky.rise = 0.3
  stage.shine(x, y, 60)
  camera.position.set(x, y + far * 0.05, far)
  camera.lookAt(x, y, 0)
  await stage.renderer.compileAsync(scene, camera)
  stage.render()
}
