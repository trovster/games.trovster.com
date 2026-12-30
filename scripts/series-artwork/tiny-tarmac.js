// An afternoon in Tiny Tarmac's town, with all four kinds of game in it: the truck is about to meet a lamppost, the elephant and the giraffe from the circus are out for a walk, trucks from Night Sort are at the market for their parcels, and a car from every Flat Out game is racing down the street.
import { Mesh, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export default async () => {
  await document.fonts.add(new FontFace('Barlow', 'url(/tiny-tarmac/node_modules/@fontsource/barlow/files/barlow-latin-900-italic.woff2)', { weight: '900', style: 'italic' })).ready
  await document.fonts.load('italic 900 100px Barlow')
  const [{ Truck }, { Vehicle }, { Light }, { Scenery }, { lampposts }, { Lampposts }, { AnimalModel }, { Depot }, { truck: lorry }] = await Promise.all([
    'tiny-tarmac/src/models.ts', 'tiny-tarmac/src/game/Vehicle.ts', 'tiny-tarmac/src/game/Mood.ts', 'tiny-tarmac/src/town/Scenery.ts', 'tiny-tarmac/src/town/Town.ts', 'tiny-tarmac/src/game/Effects.ts',
    'tiny-tarmac-circus/src/models.ts', 'tiny-tarmac-night-sort/src/game/Depot.ts', 'tiny-tarmac-night-sort/src/models.ts'
  ].map(file => import(`/${file}`)))
  const canvas = document.body.appendChild(document.createElement('canvas'))
  canvas.style.cssText = 'display:block;width:100vw;height:100vh'
  const renderer = new WebGLRenderer({ canvas, antialias: true }), scene = new Scene(), light = new Light(scene, renderer), mood = light.set('morning')
  light.sun.intensity *= 1.2
  light.sky.intensity *= 1.45 // it's a small picture on a dark page
  renderer.setPixelRatio(devicePixelRatio)
  renderer.setSize(innerWidth, innerHeight, false)
  const scenery = new Scenery()
  scenery.mood(mood.leaves, 0)
  scene.add(scenery.root)

  /** Puts something down at (x, z), facing `yaw`. */
  const put = (root, x, z, yaw = 0, y = 0) => { root.position.set(x, y, z); root.rotation.y = yaw; root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true }); scene.add(root) }

  // The truck, with four of its boxes, too close to a lamppost.
  const truck = new Truck(), v = new Vehicle()
  v.reset(61.6, 90.5, 0.16)
  for (let i = 0; i < 30; i++) truck.update(v, 1, 1 / 60, 4, 0)
  truck.body.rotation.z = -0.16
  const lamps = new Lampposts(lampposts())
  lamps.mood(0)
  scene.add(truck.root, lamps.root)

  const elephant = new AnimalModel('elephant'), giraffe = new AnimalModel('giraffe')
  const walk = { state: 'loose', speed: 2, x: 0, z: 0, yaw: 0, age: 9, running: false }
  elephant.update({ ...walk, kind: 'elephant' }, null, 0, 1, 0.2); giraffe.update({ ...walk, kind: 'giraffe' }, null, 0, 1, 0.3)
  put(elephant.root, 74, 76, 1.2); put(giraffe.root, 81, 71.5, 0.7)

  // The boxes are made by the depot, which can keep the rest.
  const { boxes, material } = new Depot(new Scene(), renderer)
  const parcel = (i, x, z, turn, y = 0.1) => put(new Mesh(boxes[i], material), x, z, turn, y)
  put(lorry({ colour: 0x2f8fe0 }), 108, 72.5, 0.5, 0.05); put(lorry({ colour: 0x3fae5a }), 114, 70, 0.35, 0.05)
  parcel(0, 102, 74, 0.4); parcel(5, 104, 76.2, 0.9); parcel(10, 101.6, 76.6, 0.1); parcel(15, 101.9, 74.1, 0.7, 1.2)

  const cars = [...(await new GLTFLoader().loadAsync(new URL('../../source/models/flat-out.glb', import.meta.url).href)).scene.children[0].children]
  ;[[128.4, 96.5, 0.12], [131.8, 91.5, -0.04], [128.3, 87.6, 0.05], [131.8, 82, 0], [128.2, 79.5, 0], [131.6, 73.5, 0.03]].forEach(([x, z, yaw], i) => put(cars[i], x, z, yaw))

  const camera = new PerspectiveCamera(24, innerWidth / innerHeight, 5, 400), focus = new Vector3(95, 0, 87.5), pitch = 0.92, far = 96
  camera.position.set(focus.x, Math.sin(pitch) * far, focus.z + Math.cos(pitch) * far)
  camera.lookAt(focus)
  light.follow(focus, 60)
  await new Promise(done => setTimeout(done, 200)) // the lettering on the road
  renderer.render(scene, camera)
}
