// The truck between the driving games and the Arcade ones. A click sends it to the other end of the road, where it turns round, and the next brings it back.
// It's on the race track before Flat Out too, without its boxes, behind a car from each of those games (source/models/flat-out.glb, by scripts/flat-out.mjs):
// a click sends them all over the finish line, off the screen, and back on from the other side.
// It is the truck from the game (source/models/truck.glb), drawn in 3D once it's nearly in view, and not at all without WebGL.
const calm = matchMedia('(prefers-reduced-motion: reduce)')

const view = 11.2 // metres from the top of the picture to the bottom
const lane = 2.4 // from the middle of the road to the middle of a lane, which is also how tight it turns round
const pitch = 55 * Math.PI / 180 // how high the camera looks down from; the road in css/site.css is drawn for this
const edge = lane + 4.6 // from the end of the road to the middle of the truck, when it stops there: room to turn round
const wheel = 0.52 // radius of a tyre
const steer = 0.6 // how far the front wheels turn, going round
const steps = [5.7, 5.6, 4.7, 4.9, 4.8] // on the race track, from the middle of one car to the next: Cheddar, Ingrid, Ferret, Rod, Monty and Crumpet
const ease = t => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2

const start = async stage => {
  const race = stage.matches('.truck--race')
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

  if (race) body.children.slice(-5).forEach(box => { box.visible = false }) // its five boxes are the last things on it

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

  // The cars, in the order of the games, in two lanes like a starting grid.
  const cars = race ? (await new GLTFLoader().loadAsync(stage.dataset.cars)).scene.children[0].children.map((car, i) => ({
    car,
    z: i % 2 ? 1.25 : -1.25,
    tyres: car.children.slice(1).map(w => ({ tyre: w.children[0], radius: w.position.y })),
    late: [240, 330, 120, 170, 0, 60][i], // how long after the click each one moves, and how long it takes to get off the screen, to the quickest's 1: in each lane the ones in front are quicker, so that nobody drives through anybody
    slow: [1.08, 1.18, 1.04, 1.06, 1, 1.02][i]
  })) : []
  cars.forEach(({ car, z }) => {
    car.traverse(object => { object.castShadow = object.receiveShadow = object.isMesh })
    car.rotation.y = Math.PI / 2
    car.position.z = z
    scene.add(car)
  })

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

  // On the race track, it only goes one way, along the middle.
  const straight = x => ({ x, z: 0, yaw: Math.PI / 2, wheels: 0, curve: 0 })

  const place = (p, speed = 0) => {
    const lean = Math.min(0.2, speed * speed * p.curve * 0.012)
    truck.position.set(p.x, truck.position.y, p.z)
    truck.rotation.y = p.yaw
    body.rotation.z = -lean
    wheels.forEach((w, i) => { w.rotation.y = i > 1 ? -p.wheels : 0; tyres[i].rotation.x = spin })
    renderer.render(scene, camera)
  }

  // The cars wait in a line that ends just before the finish. The truck is behind them, where there's room for it.
  const line = half => {
    const w = stage.clientWidth, finish = half - (Math.max(24, w / 2 - 552) + 24) * view / stage.clientHeight // where css/games.css draws it
    const length = steps.reduce((a, b) => a + b), fit = Math.min(1, (finish + half - 6) / length), first = finish - 3 - length * fit
    truck.visible = first - x0 > 7.5
    cars.forEach((c, i) => { c.x = first + steps.slice(0, i).reduce((a, b) => a + b, 0) * fit; if (!moving) c.car.position.x = c.x })
  }

  const resize = () => {
    const w = stage.clientWidth || 1, h = stage.clientHeight || 1, half = view * w / h / 2
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    Object.assign(camera, { left: -half, right: half })
    camera.updateProjectionMatrix()
    Object.assign(sun.shadow.camera, { left: -half - 16, right: half + 16, top: 20, bottom: -20, near: 1, far: 80 })
    sun.shadow.camera.updateProjectionMatrix()
    x0 = -half + edge
    x1 = half - edge
    if (race) line(half)
    if (!moving) place(race ? straight(x0) : end ? { x: x1, z: lane, yaw: -Math.PI / 2, wheels: 0, curve: 0 } : { x: x0, z: -lane, yaw: Math.PI / 2, wheels: 0, curve: 0 })
  }

  // Drives `length` metres in `duration` milliseconds: `pace` is how far it has got, from 0 to 1, and `at` where that is.
  const drive = (length, duration, pace, at, done) => {
    const began = performance.now()
    let last = began
    let before = 0

    const frame = now => {
      const t = Math.min(1, (now - began) / duration), s = length * pace(t), seconds = Math.max(0.001, (now - last) / 1000)
      spin += (s - before) / wheel
      place(at(s), (s - before) / seconds)
      before = s
      last = now
      t < 1 ? requestAnimationFrame(frame) : done()
    }

    requestAnimationFrame(frame)
  }

  // Everything on the race track goes off one side of the screen, and once the last of it has gone, comes back on from the other to where it was.
  const lap = done => {
    const off = x1 + edge + 6.5, away = off - x0, quickest = 500 + away * 9 // the edge of the screen, and room for the truck and its shadow
    const all = [...cars, { car: truck, x: x0, late: 400, slow: 1.2, tyres: tyres.map(tyre => ({ tyre, radius: wheel })) }]
    const gone = Math.max(...all.map(({ late, slow }) => late + quickest * slow)), began = performance.now()

    const frame = now => {
      const time = now - began
      for (const { car, x, late, slow, tyres } of all) {
        const out = Math.max(0, Math.min(1, (time - late) / quickest / slow)), back = Math.max(0, Math.min(1, (time - gone - late) / 900 / slow))
        car.position.x = time < gone ? x + away * out ** 2 : x - (x + off) * (1 - back) ** 3
        for (const { tyre, radius } of tyres) tyre.rotation.x = car.position.x / radius
      }
      renderer.render(scene, camera)
      time < gone + 400 + 900 * 1.2 ? requestAnimationFrame(frame) : done()
    }

    requestAnimationFrame(frame)
  }

  const go = () => {
    if (moving) return
    moving = true
    stage.setAttribute('aria-busy', 'true')
    const finish = () => {
      moving = false
      stage.removeAttribute('aria-busy')
      if (!race) {
        end = !end
        stage.setAttribute('aria-label', end ? 'Send the truck back along the road' : 'Send the truck to the other end of the road')
      }
      resize()
    }

    if (calm.matches) {
      finish()
      return
    }

    if (race) {
      lap(finish)
      return
    }

    const dir = end ? -1 : 1, length = x1 - x0 + lane * Math.PI
    drive(length, 1400 + length * 55, ease, s => trip(s, dir, length), finish)
  }

  new ResizeObserver(resize).observe(stage)
  stage.addEventListener('click', go)
  resize()
  stage.classList.add('truck--ready')
}

document.querySelectorAll('.truck').forEach(stage => {
  new IntersectionObserver(([entry], observer) => {
    if (entry.isIntersecting) {
      observer.disconnect()
      start(stage).catch(() => stage.remove()) // no WebGL, or no truck: no road either
    }
  }, { rootMargin: '400px' }).observe(stage)
})
