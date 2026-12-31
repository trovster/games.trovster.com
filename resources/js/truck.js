// What's between the groups of Tiny Tarmac games. The truck is before the Originals: a click sends it to the other end of the road, where it turns round, and the next brings it back.
// Before the Arcade is Night Sort's conveyor belt, with its parcels (source/models/parcels.glb, by scripts/parcels.mjs): a click runs it.
// It's on the race track before Flat Out too, without its boxes, behind a car from each of those games (source/models/flat-out.glb, by scripts/flat-out.mjs):
// a click sends them all over the finish line, off the screen, and back on from the other side.
// Before Tiny Tide are its red boat and tug, and before Tiny Turbulence is its plane, on one of its grass strips
// (source/models/boats.glb and plane.glb, by scripts/boats-and-plane.mjs): a click sends the boats off and back in the same way, and the plane takes off, and comes back to land.
// It is the truck from the game (source/models/truck.glb), drawn in 3D once it's nearly in view, and not at all without WebGL.
const calm = matchMedia('(prefers-reduced-motion: reduce)')

const view = 11.2 // metres from the top of the picture to the bottom
const lane = 2.4 // from the middle of the road to the middle of a lane, which is also how tight it turns round
const pitch = 55 * Math.PI / 180 // how high the camera looks down from; the road in css/games.css is drawn for this
const edge = lane + 4.6 // from the end of the road to the middle of the truck, when it stops there: room to turn round
const wheel = 0.52 // radius of a tyre
const steer = 0.6 // how far the front wheels turn, going round
const steps = [4.8, 4.8, 5.6, 5.6, 4.7] // on the race track, from the middle of one car to the next: Cheddar, Monty, Voltaire, Ingrid, Ferret and Crumpet
const ease = t => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2

/** An empty stage, lit and seen from above, as wide as the page: `fit` makes it so again, and returns how far the edge is from the middle. */
const build = async stage => {
  const [three, { GLTFLoader }] = await Promise.all([import('three'), import('three/addons/loaders/GLTFLoader.js')])
  const { DirectionalLight, HemisphereLight, Mesh, OrthographicCamera, PCFShadowMap, PlaneGeometry, Scene, ShadowMaterial, WebGLRenderer } = three
  const canvas = stage.querySelector('canvas')
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, view / 2, -view / 2, 1, 120)
  const sun = new DirectionalLight('#fff1d6', 2.6)
  const sky = new HemisphereLight('#ffffff', '#cfc3a8', 1.7)
  const ground = new Mesh(new PlaneGeometry(400, 60).rotateX(-Math.PI / 2), new ShadowMaterial({ opacity: 0.38 }))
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
  scene.add(sky, sun, sun.target, ground)

  return {
    three,
    scene,
    renderer,
    load: async url => (await new GLTFLoader().loadAsync(url)).scene,
    draw: () => renderer.render(scene, camera),
    fit: () => {
      const w = stage.clientWidth || 1, h = stage.clientHeight || 1, half = view * w / h / 2
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
      renderer.setSize(w, h, false)
      Object.assign(camera, { left: -half, right: half })
      camera.updateProjectionMatrix()
      Object.assign(sun.shadow.camera, { left: -half - 16, right: half + 16, top: half * 0.7 + 16, bottom: -half * 0.7 - 16, near: 1 - half / 2, far: 80 + half / 2 }) // the sun is to one side, so the ends of the road are nearer to it and further from it
      sun.shadow.camera.updateProjectionMatrix()
      return half
    }
  }
}

/**
 * Everything goes off the right of the screen, and once the last of it has gone, comes back on from the left to where it was. The last of it waits at `from`.
 * Each has its place, `x`, how long after the click it moves, `late`, how long it takes to the quickest's 1, `slow`, and `go`, which puts it somewhere.
 */
const lap = (all, from, half, draw, done) => {
  const off = half + 6.5, away = off - from, quickest = 500 + away * 9 // the edge of the screen, and room for the truck and its shadow
  const gone = Math.max(...all.map(({ late, slow }) => late + quickest * slow)), home = gone + Math.max(...all.map(({ late, slow }) => late + 900 * slow))
  const began = performance.now()

  const frame = now => {
    const time = now - began
    for (const { x, late, slow, go } of all) {
      const out = Math.max(0, Math.min(1, (time - late) / quickest / slow)), back = Math.max(0, Math.min(1, (time - gone - late) / 900 / slow))
      go(time < gone ? x + away * out ** 2 : x - (x + off) * (1 - back) ** 3, time < gone ? out : 1 - back, time)
    }
    draw()
    time < home ? requestAnimationFrame(frame) : done()
  }

  requestAnimationFrame(frame)
}

/** A click sets it off, unless it's already going, or less movement is wanted. */
const onClick = (stage, run, done) => {
  let moving = false
  stage.addEventListener('click', () => {
    if (moving || calm.matches) return
    moving = true
    stage.setAttribute('aria-busy', 'true')
    run(() => {
      moving = false
      stage.removeAttribute('aria-busy')
      done()
    })
  })
  return () => moving
}

/** Night Sort's belt. The parcels wait on it, and go once round: what leaves on the right comes back on the left. */
const belt = async stage => {
  const { three: { Mesh, MeshBasicMaterial, Shape, ShapeGeometry }, scene, load, draw, fit } = await build(stage)
  const kinds = (await load(stage.dataset.model)).children[0].children
  const apart = 6.2 // from one parcel to the next
  const step = 3.1 // and from one arrow to the next
  const chevron = new ShapeGeometry(new Shape([[-0.6, 1.1], [-0.1, 1.1], [0.6, 0], [-0.1, -1.1], [-0.6, -1.1], [0.1, 0]].map(([x, y]) => ({ x, y })))).rotateX(-Math.PI / 2)
  const paint = new MeshBasicMaterial({ color: '#5d5b6b' })
  let things = []
  let far = 0 // how far the belt has run
  let round = 0 // how long it is, with what's out of sight
  let moving = false

  const place = (lean = 0) => {
    for (const { mesh, x, tall } of things) {
      mesh.position.x = ((x + far) % round + round) % round - round / 2
      if (tall) mesh.rotation.z = lean
    }
    draw()
  }

  const resize = () => {
    const half = fit(), count = Math.ceil((half * 2 + 8) / apart / kinds.length) * kinds.length
    if (round !== count * apart) {
      things.forEach(({ mesh }) => scene.remove(mesh))
      round = count * apart
      things = Array.from({ length: count }, (_, i) => {
        const mesh = kinds[i % kinds.length].clone(), size = 2.1 + (i * 5 % 8) / 8 * 0.6 // hardly two the same
        mesh.scale.setScalar(size)
        mesh.rotation.y = ((i * 7 % 11) / 11 - 0.5) * 0.9
        mesh.rotation.order = 'ZYX'
        mesh.position.z = ((i * 3 % 7) / 7 - 0.5) * 1.6
        mesh.castShadow = mesh.receiveShadow = true
        return { mesh, x: i * apart + (i * 5 % 9) / 9 * 1.8, tall: true }
      })
      for (let x = 0; x < round; x += step) things.push({ mesh: new Mesh(chevron, paint), x })
      scene.add(...things.map(({ mesh }) => mesh))
    }
    place()
  }

  const go = () => {
    if (moving) return
    const from = far, length = 6 * apart
    if (calm.matches) {
      far += length
      place()
      return
    }

    moving = true
    stage.setAttribute('aria-busy', 'true')
    const began = performance.now(), duration = 3200
    const frame = now => {
      const t = Math.min(1, (now - began) / duration)
      far = from + length * (t - Math.sin(2 * Math.PI * t) / 2 / Math.PI) // smoothly up to speed, and down again
      place(Math.sin(2 * Math.PI * t) * 0.11) // they lean back as it starts, and forwards as it stops
      if (t < 1) {
        requestAnimationFrame(frame)
        return
      }

      moving = false
      stage.removeAttribute('aria-busy')
    }

    requestAnimationFrame(frame)
  }

  new ResizeObserver(resize).observe(stage)
  stage.addEventListener('click', go)
  resize()
  stage.classList.add('truck--ready')
}

/** Gives everything in a model a shadow. Some of its shapes have no underside, so both sides of them cast it. */
const solid = model => model.traverse(object => {
  if (object.isMesh) {
    object.castShadow = object.receiveShadow = true
    object.material.shadowSide = 2
  }
})

/** Tiny Tide's red boat, and the tug from Tiny Tide 3 in front of it. */
const regatta = async stage => {
  const { three: { BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicMaterial, Plane, Vector3 }, scene, renderer, load, draw, fit } = await build(stage)
  const [red, tug] = (await load(stage.dataset.model)).children[0].children
  const shores = [-1, 1].map(side => new Plane(new Vector3(0, 0, side), 2.9)) // where css/games.css draws them
  renderer.clippingPlanes = [new Plane(new Vector3(0, 1, 0), 0)] // what's under the water doesn't show
  renderer.localClippingEnabled = true

  // The foam behind a boat, `wide` where it leaves the stern: a churned middle and two arms, which all fade.
  const foam = (wide, stern) => {
    const strips = [[0, 0.55, 0, 0.35, 0.5], [-0.85, 0.12, -1.9, 0.25, 0.8], [0.85, 0.12, 1.9, 0.25, 0.8]] // from the middle, and how wide, at each end, and how strong
    const corners = strips.flatMap(([x, w, u, v]) => [[x - w, 0], [x + w, 0], [u + v, -1], [x - w, 0], [u + v, -1], [u - v, -1]])
    const shape = new BufferGeometry()
    shape.setAttribute('position', new BufferAttribute(new Float32Array(corners.flatMap(([x, z]) => [x * wide, 0, z])), 3))
    shape.setAttribute('color', new BufferAttribute(new Float32Array(corners.flatMap(([, z], i) => [1, 1, 1, z ? 0 : strips[Math.floor(i / 6)][4]])), 4))
    const mesh = new Mesh(shape, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: 2, clippingPlanes: shores }))
    mesh.position.set(0, 0.06, stern)
    return mesh
  }

  // The one in front is quicker, so that they never meet.
  const boats = [
    { model: tug, size: 0.62, z: -0.4, late: 0, slow: 1.7, wake: foam(2.2, -5.2) },
    { model: red, size: 0.8, z: 0.4, late: 240, slow: 1.95, wake: foam(1.7, -4.4) }
  ].map(({ model, size, z, late, slow, wake }, i) => {
    const boat = new Group()
    boat.add(model, wake)
    boat.scale.setScalar(size)
    boat.rotation.y = Math.PI / 2
    boat.position.z = z
    solid(model)
    scene.add(boat)
    return {
      late, slow,
      // `speed` is from 0 to 1: the bow comes up with it, the boat rolls about, and the foam gets longer.
      go: (x, speed = 0, time = 0) => {
        const quick = Math.min(1, speed * 1.6)
        boat.position.x = x
        model.rotation.set(-0.09 * quick, 0, Math.sin(time / 170 + i * 2) * 0.05 * quick)
        wake.visible = quick > 0.01
        wake.scale.z = 0.01 + quick * 13
        wake.material.opacity = quick
      }
    }
  })

  const resize = () => {
    const half = fit(), last = -half + Math.min(edge, 3.9 + half * 0.08)
    boats[0].x = last + 10
    boats[1].x = last
    if (!moving()) {
      boats.forEach(({ go, x }) => go(x))
      draw()
    }
  }

  const moving = onClick(stage, done => lap(boats, boats[1].x, fit(), draw, done), () => resize())
  new ResizeObserver(resize).observe(stage)
  resize()
  stage.classList.add('truck--ready')
}

/** Tiny Turbulence's plane. It waits in the middle of the strip, takes off over the right of the screen, and comes back in from the left to land where it was. */
const flight = async stage => {
  const { three: { BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry }, scene, load, draw, fit } = await build(stage)
  const plane = (await load(stage.dataset.model)).children[0], prop = plane.getObjectByName('prop'), disc = plane.getObjectByName('disc')
  const tail = 0.147 // how far its nose points up with its tail on the grass, as in the game
  const high = 4.2 // as high as it gets before it's off the screen
  const smooth = (from, to, t) => { const s = Math.max(0, Math.min(1, (t - from) / (to - from))); return s * s * (3 - 2 * s) }
  const small = 0.5 // the plane and its strip, so that all of the strip fits
  const strip = new Group(), flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), block = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
  const [light, dark, white] = ['#b4d673', '#a2c763', '#fffdf2'].map(color => new MeshBasicMaterial({ color })), chalk = new MeshLambertMaterial({ color: '#fffdf2' })
  let half = 0

  // The strip is the game's, from its World.ts, in metres: mown in bands, with five bars at both ends, a dashed line down the middle and white blocks along the edges. Here it's as long as the page is wide.
  const mow = () => {
    const wide = 16, end = half / small - Math.min(8, 1 + half * 0.19), bands = Math.round(end / 4), blocks = Math.round(end / 5)
    const put = (shape, look, w, d, x, z, y = 0, h = 1) => { const mesh = new Mesh(shape, look); mesh.scale.set(w, h, d); mesh.position.set(x, y, z); strip.add(mesh); return mesh }
    strip.clear()
    for (let i = 0; i < bands; i++) put(flat, i % 2 ? light : dark, end * 2 / bands, wide, -end + (i + 0.5) * end * 2 / bands, 0)
    for (const side of [-1, 1]) {
      for (let i = -2; i <= 2; i++) put(flat, white, 5, 1.3, side * (end - 4), i * 2.7, 0.005)
      for (let i = 0; i <= blocks; i++) put(block, chalk, 2, 0.5, -end + i * end * 2 / blocks, side * (wide / 2 + 0.5), 0, 0.36).castShadow = true
    }
    for (let i = 0, x = 0; x + 2.5 < end - 11; x = ++i * 14) for (const side of i ? [-1, 1] : [1]) put(flat, white, 5, 0.5, side * x, 0, 0.005)
  }

  strip.scale.setScalar(small)
  scene.add(strip)
  plane.scale.setScalar(small)
  plane.rotation.order = 'YXZ'
  plane.rotation.y = Math.PI / 2
  solid(plane)
  disc.castShadow = false
  scene.add(plane)

  const place = (x, y, pitch, power = 0, roll = 0) => {
    plane.position.set(x, y, 0)
    plane.rotation.x = -pitch
    plane.rotation.z = roll
    disc.visible = power > 0.02
    disc.material.opacity = power * 0.26
    draw()
  }

  const fly = done => {
    const away = half + 7, out = 1300 + away * 36, wait = 500, began = performance.now()
    let last = began

    const frame = now => {
      const time = now - began, gone = Math.min(1, time / out), back = Math.max(0, Math.min(1, (time - out - wait) / out)), power = back ? 1 - smooth(0.8, 1, back) : smooth(0, 0.12, gone)
      prop.rotation.z += power * 34 * Math.min(0.05, (now - last) / 1000)
      last = now
      if (back) {
        // Down, nose up just before the grass, and the tail last.
        place(-away * (1 - back) ** 2, high * (1 - smooth(0, 0.6, back)), tail * smooth(0.36, 0.62, back) - 0.12 * smooth(0, 0.15, back) * (1 - smooth(0.25, 0.45, back)), power, Math.sin(back * 16) * 0.07 * (1 - smooth(0.4, 0.6, back)))
      } else {
        // The tail comes up first, and then the nose.
        place(away * gone ** 2, high * smooth(0.42, 1, gone), tail * (1 - smooth(0.12, 0.34, gone)) + 0.3 * smooth(0.36, 0.52, gone) * (1 - 0.5 * smooth(0.75, 1, gone)), power, Math.sin(gone * 14) * 0.05 * smooth(0.45, 0.7, gone))
      }
      time < out * 2 + wait ? requestAnimationFrame(frame) : done()
    }

    requestAnimationFrame(frame)
  }

  const resize = () => {
    half = fit()
    mow()
    if (!moving()) place(0, 0, tail)
  }

  const moving = onClick(stage, fly, () => resize())
  new ResizeObserver(resize).observe(stage)
  resize()
  stage.classList.add('truck--ready')
}

const start = async stage => {
  const race = stage.matches('.truck--race')
  const { three: { Box3 }, scene, load, draw, fit } = await build(stage)
  const truck = await load(stage.dataset.model)
  const body = truck.getObjectByName('body')
  const wheels = [0, 1, 2, 3].map(i => truck.getObjectByName(`wheel-${i}`))
  const tyres = wheels.map(w => w.children[0])

  if (race) body.children.slice(-5).forEach(box => { box.visible = false }) // its five boxes are the last things on it

  scene.add(truck)
  truck.traverse(object => { object.castShadow = object.isMesh })
  truck.position.y = -new Box3().setFromObject(truck).min.y // its tyres on the road

  // The cars, in the order of the games, in two lanes like a starting grid.
  const cars = race ? (await load(stage.dataset.cars)).children[0].children.map((car, i) => ({
    car,
    z: i % 2 ? 1.25 : -1.25,
    tyres: car.children.slice(1).map(w => ({ tyre: w.children[0], radius: w.position.y })),
    late: [240, 330, 120, 170, 0, 60][i], // in each lane the ones in front are quicker, so that nobody drives through anybody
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
    draw()
  }

  // The cars wait in a line that ends just before the finish. The truck is behind them, where there's room for it.
  const line = half => {
    const w = stage.clientWidth, finish = half - (Math.max(24, w / 2 - 552) + 24) * view / stage.clientHeight // where css/games.css draws it
    const length = steps.reduce((a, b) => a + b), fit = Math.min(1, (finish + half - 6) / length), first = finish - 3 - length * fit
    truck.visible = first - x0 > 7.5
    cars.forEach((c, i) => { c.x = first + steps.slice(0, i).reduce((a, b) => a + b, 0) * fit; if (!moving) c.car.position.x = c.x })
  }

  const resize = () => {
    const half = fit()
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
      const all = [...cars, { car: truck, x: x0, late: 400, slow: 1.2, tyres: tyres.map(tyre => ({ tyre, radius: wheel })) }]
      lap(all.map(({ car, tyres, ...rest }) => ({ ...rest, go: x => { car.position.x = x; for (const { tyre, radius } of tyres) tyre.rotation.x = x / radius } })), x0, x1 + edge, draw, finish)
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
      const set = stage.matches('.truck--belt') ? belt : stage.matches('.truck--boats') ? regatta : stage.matches('.truck--plane') ? flight : start
      observer.disconnect()
      set(stage).catch(() => stage.remove()) // no WebGL, or nothing to put on it: no road either
    }
  }, { rootMargin: '400px' }).observe(stage)
})
