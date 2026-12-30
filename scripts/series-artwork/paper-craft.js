// The classroom from Crumple Zone, with the logo on its blackboard. Its ball is on the way to the bin, and Whoosh's plane, Lantern's lanterns, Drift's boat and Paper Zoo's crane and cat are round it.
import { NoToneMapping, PCFShadowMap, PerspectiveCamera, Scene, WebGLRenderer } from 'three'

export default async () => {
  const [{ RoomView, SKY }, { WindView }, { ZONES }, { BallView }, { PlaneView }, { LanternView }, { BoatView }, { AnimalView }] = await Promise.all([
    import('/crumple-zone/src/game/RoomView.ts'), import('/crumple-zone/src/game/WindView.ts'), import('/crumple-zone/src/sim/Zones.ts'), import('/crumple-zone/src/game/BallView.ts'),
    import('/whoosh/src/game/PlaneView.ts'), import('/lantern/src/game/LanternView.ts'), import('/drift/src/game/BoatView.ts'), import('/paper-zoo/src/game/AnimalView.ts')
  ])
  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.toneMapping = NoToneMapping
  renderer.setClearColor(SKY, 1)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.setPixelRatio(devicePixelRatio)
  renderer.setSize(innerWidth, innerHeight)
  document.body.append(renderer.domElement)

  const scene = new Scene(), camera = new PerspectiveCamera(46, 2, 0.05, 60)
  scene.add(new RoomView('classroom', false).root, new WindView(ZONES.classroom).root)

  /** Bigger than life, or they'd be lost in the room. `at` is metres into the room, up, and to the right. */
  const put = (root, at, turn, size) => {
    root.position.set(...at)
    root.rotation.set(...turn, 'YXZ')
    root.scale.multiplyScalar(size)
    scene.add(root)
  }

  const plane = new PlaneView('dart', 'red')
  plane.finish()
  put(plane.root, [0.3, 1.55, 0.92], [0.3, -2.35, -0.5], 2.1)

  const ball = new BallView()
  ball.setPaper('lined')
  ball.crumple(1)
  put(ball.root, [1.7, 1.02, -1.02], [0, 0, 0], 2.2)

  for (const [shape, paper, at, turn, size = 1] of [['barrel', 'orange', [1.85, 2.12, 2.2], -1.3], ['box', 'yellow', [2.25, 2.38, -1.4], -1.1], ['star', 'pink', [2.15, 2.2, 1.28], -1.25, 0.85]]) {
    const lantern = new LanternView(shape, paper)
    lantern.build(1)
    lantern.shine()
    put(lantern.root, at, [0, turn, 0], size)
  }

  const boat = new BoatView('classic', 'blue')
  boat.fold(1)
  boat.reflect()
  put(boat.root, [2.5, 0.765, 1.6], [0, 1.15, 0], 1.7)

  const crane = new AnimalView('crane', 'yellow')
  crane.pose({ fold: 1, crouch: 0, air: 1, flap: 0.4 })
  put(crane.root, [0.6, 1.36, -0.92], [0.5, -2.3, 0.1], 3.2)

  const cat = new AnimalView('cat', 'orange')
  cat.pose({ fold: 1, crouch: 0, air: 0 })
  put(cat.root, [2.05, 0.955, -2.34], [0, -0.5, 0], 3)

  camera.position.set(-1.15, 1.42, 0.05)
  camera.lookAt(1.6, 1.42, 0.05)
  renderer.render(scene, camera)
}
