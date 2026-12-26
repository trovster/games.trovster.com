// The truck above the Tiny Tarmac games. A click sends it to the other end of the road, where it turns round, and the next brings it back.
// It is the truck from the game (scripts/truck.mjs), drawn in 3D once it's nearly in view, and not at all without WebGL.
const stage = document.querySelector('.tarmac-truck')
const calm = matchMedia('(prefers-reduced-motion: reduce)')

const view = 11.2 // metres from the top of the picture to the bottom
const lane = 2.4 // from the middle of the road to the middle of a lane, which is also how tight it turns round
const pitch = 55 * Math.PI / 180 // how high the camera looks down from; the road in css/games.css is drawn for this
const edge = lane + 4.6 // from the end of the road to the middle of the truck, when it stops there: room to turn round
const wheel = 0.52 // radius of a tyre
const steer = 0.6 // how far the front wheels turn, going round
const ease = t => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2

const start = async () => {
  const [three, { GLTFLoader }] = await Promise.all([import('three'), import('three/addons/loaders/GLTFLoader.js')])
  const { Box3, DirectionalLight, HemisphereLight, Mesh, OrthographicCamera, PCFShadowMap, PlaneGeometry, Scene, ShadowMaterial, WebGLRenderer } = three
  const canvas = stage.querySelector('canvas')
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, view / 2, -view / 2, 1, 120)
  const sun = new DirectionalLight('#fff1d6', 2.6)
  const sky = new HemisphereLight('#ffffff', '#cfc3a8', 1.7)
  const ground = new Mesh(new PlaneGeometry(400, 60).rotateX(-Math.PI / 2), new ShadowMaterial({ opacity: 0.38 }))
  const gltf = await new GLTFLoader().loadAsync(stage.dataset.model)
  const truck = gltf.scene
  const body = truck.getObjectByName('body')
  const wheels = [0, 1, 2, 3].map(i => truck.getObjectByName(`wheel-${i}`))
  const tyres = wheels.map(w => w.children[0])

  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  camera.position.set(0, 60 * Math.sin(pitch), 60 * Math.cos(pitch))
  camera.lookAt(0, 0, 0)
  sun.position.set(-14, 22, 9)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.0005
  ground.position.y = 0.01
  ground.receiveShadow = true
  scene.add(sky, sun, sun.target, ground, truck)

  truck.traverse(object => { object.castShadow = object.isMesh })
  truck.position.y = -new Box3().setFromObject(truck).min.y // its tyres on the road

  let end = false // at the far end of the road
  let moving = false
  let spin = 0
  let x0 = 0
  let x1 = 0

  // Where the truck is, and which way it faces, `s` metres into a trip. It drives the length of its lane, then half way round a circle into the other.
  const trip = (s, dir, length) => {
    const along = length - lane * Math.PI
    if (s <= along) return { x: (dir > 0 ? x0 : x1) + dir * s, z: -dir * lane, yaw: dir * Math.PI / 2, wheels: 0, curve: 0 }
    const round = (s - along) / lane, rim = dir > 0 ? x1 : x0
    return { x: rim + dir * lane * Math.sin(round), z: -dir * lane * Math.cos(round), yaw: dir * Math.PI / 2 - round, wheels: steer * Math.min(1, 4 * Math.sin(round)), curve: 1 / lane }
  }

  const place = (p, speed = 0) => {
    const lean = Math.min(0.2, speed * speed * p.curve * 0.012)
    truck.position.set(p.x, truck.position.y, p.z)
    truck.rotation.y = p.yaw
    body.rotation.z = -lean
    wheels.forEach((w, i) => { w.rotation.y = i > 1 ? -p.wheels : 0; tyres[i].rotation.x = spin })
    renderer.render(scene, camera)
  }

  const resize = () => {
    const w = stage.clientWidth || 1, h = stage.clientHeight || 1, half = view * w / h / 2
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    Object.assign(camera, { left: -half, right: half })
    camera.updateProjectionMatrix()
    Object.assign(sun.shadow.camera, { left: -half - 8, right: half + 8, top: 20, bottom: -20, near: 1, far: 80 })
    sun.shadow.camera.updateProjectionMatrix()
    x0 = -half + edge
    x1 = half - edge
    if (!moving) place(end ? { x: x1, z: lane, yaw: -Math.PI / 2, wheels: 0, curve: 0 } : { x: x0, z: -lane, yaw: Math.PI / 2, wheels: 0, curve: 0 })
  }

  const go = () => {
    if (moving) return
    moving = true
    stage.setAttribute('aria-busy', 'true')
    const dir = end ? -1 : 1, length = x1 - x0 + lane * Math.PI, duration = 1400 + length * 55
    const finish = () => {
      end = !end
      moving = false
      stage.removeAttribute('aria-busy')
      stage.setAttribute('aria-label', end ? 'Send the truck back along the road' : 'Send the truck to the other end of the road')
      resize()
    }

    if (calm.matches) {
      finish()
      return
    }

    const began = performance.now()
    let last = began
    let before = 0

    const frame = now => {
      const t = Math.min(1, (now - began) / duration), s = length * ease(t), seconds = Math.max(0.001, (now - last) / 1000)
      spin += (s - before) / wheel
      place(trip(s, dir, length), (s - before) / seconds)
      before = s
      last = now
      t < 1 ? requestAnimationFrame(frame) : finish()
    }

    requestAnimationFrame(frame)
  }

  new ResizeObserver(resize).observe(stage)
  stage.addEventListener('click', go)
  resize()
  stage.classList.add('tarmac-truck--ready')
}

if (stage) {
  new IntersectionObserver(([entry], observer) => {
    if (entry.isIntersecting) {
      observer.disconnect()
      start().catch(() => stage.remove()) // no WebGL, or no truck: no road either
    }
  }, { rootMargin: '400px' }).observe(stage)
}
