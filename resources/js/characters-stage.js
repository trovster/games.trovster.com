import {
  ACESFilmicToneMapping, Box3, CanvasTexture, CylinderGeometry, DirectionalLight, EquirectangularReflectionMapping, Group, HemisphereLight, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, NoColorSpace, PCFShadowMap, PerspectiveCamera, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Scene,
  SphereGeometry, TextureLoader, WebGLRenderer
} from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// How deep each fabric's weave looks, as in the games.
const depths = { felt: 0.9, cord: 1.2, knit: 1.3, hessian: 1.2, suede: 0.8, wood: 0.5 }
const planets = ['earth', 'mars', 'jupiter', 'venus']
const peg = 2.8

// One renderer draws them all, a character at a time, and each picture is copied to that character's own canvas.
// A browser only allows a few WebGL canvases on a page, and copies scroll with it.
export const createStage = ({ models, fabrics }) => {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true })
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap

  const scene = new Scene()
  const camera = new PerspectiveCamera(22, 1, 1, 20)
  const key = new DirectionalLight('#ffe7c0', 3.3)
  const fill = new HemisphereLight('#cfe4ea', '#6e6450', 1.5)
  camera.position.z = 6.3
  key.position.set(-2.6, 4, 4.2)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.normalBias = 0.012
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 1, far: 12 })
  scene.add(key, fill)

  const pictures = new TextureLoader()
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const weaves = new Map()

  const picture = async (name, colour = true) => {
    const texture = await pictures.loadAsync(`${fabrics}/${name}.webp`)
    texture.colorSpace = colour ? SRGBColorSpace : NoColorSpace
    texture.anisotropy = 4
    return texture
  }

  // Both pictures of a fabric, loaded once however many characters wear it.
  const weave = kind => {
    if (!weaves.has(kind)) {
      weaves.set(kind, Promise.all([picture(kind), picture(`${kind}_n`, false)]))
    }

    return weaves.get(kind)
  }

  // A soft rim of light, like the fibres on wool.
  const fluff = (material, amount) => {
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5);
        outgoingLight += (diffuseColor.rgb + 0.04) * rim * ${amount.toFixed(2)};
        #include <opaque_fragment>`)
    }
    material.customProgramCacheKey = () => `fluff${amount}`
  }

  const paint = (width, height, draw) => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    draw(canvas.getContext('2d'))

    return new CanvasTexture(canvas)
  }

  // Polished tin needs something to reflect: a workbench, with a lamp and a window.
  const bench = paint(256, 128, context => {
    const wall = context.createLinearGradient(0, 0, 0, 128)
    Object.entries({ 0: '#8fa3ae', 0.22: '#6d8794', 0.44: '#c8dbe3', 0.5: '#3d5a68', 0.56: '#1c303c', 0.8: '#35505e', 1: '#7e9dab' }).forEach(([at, colour]) => wall.addColorStop(at, colour))
    context.fillStyle = wall
    context.fillRect(0, 0, 256, 128)
    context.filter = 'blur(5px)'
    context.fillStyle = '#fff'
    context.fillRect(30, 26, 34, 22)
    context.fillRect(150, 34, 14, 26)
    context.fillRect(215, 20, 22, 16)
  })
  bench.mapping = EquirectangularReflectionMapping
  bench.colorSpace = SRGBColorSpace

  // The model says what it's made of in its materials' names: see scripts/characters.mjs.
  const dress = async mesh => {
    const { material } = mesh
    const [kind, tile, fuzz] = material.name.split('|')

    mesh.castShadow = !material.transparent
    mesh.receiveShadow = true

    if (!kind) {
      material.toneMapped = false // Big Red isn't made of anything: it keeps the colours it has in Tiny Tarmac
    } else if (kind === 'tin') {
      material.envMap = bench
      material.envMapIntensity = 1.1
    } else if (kind !== 'plain') {
      const [map, normalMap] = (await weave(kind)).map(texture => {
        const own = texture.clone()
        own.wrapS = own.wrapT = RepeatWrapping
        own.repeat.setScalar(Number(tile))

        return own
      })
      Object.assign(material, { map, normalMap })
      material.normalScale.setScalar(depths[kind])
    }

    if (Number(fuzz)) {
      fluff(material, Number(fuzz))
    }
  }

  const planet = async name => {
    const [map, normalMap, displacementMap, emissiveMap] = await Promise.all([
      picture(name), picture(`${name}_n`, false), picture(`${name}_h`, false), name === 'venus' ? picture('venus_e') : null
    ])
    const material = new MeshStandardMaterial({ map, normalMap, displacementMap, displacementScale: 0.068, roughness: 0.96 })

    if (emissiveMap) {
      material.emissive.set('#ffffff')
      Object.assign(material, { emissiveMap, emissiveIntensity: 1.05 })
    }

    fluff(material, 0.35)
    const globe = new Mesh(new SphereGeometry(0.88, 128, 64), material)
    globe.castShadow = globe.receiveShadow = true

    return globe
  }

  const thread = from => new Mesh(new CylinderGeometry(0.009, 0.009, 2, 6).translate(0, from + 1, 0), new MeshStandardMaterial({ color: '#a8997b', roughness: 0.9 }))

  const shadow = new MeshBasicMaterial({
    map: paint(128, 128, context => {
      const spread = context.createRadialGradient(64, 64, 0, 64, 64, 64)
      Object.entries({ 0: 0.45, 0.4: 0.26, 0.7: 0.08, 1: 0 }).forEach(([at, dark]) => spread.addColorStop(at, `rgb(0 0 0 / ${dark})`))
      context.fillStyle = spread
      context.fillRect(0, 0, 128, 128)
    }),
    transparent: true,
    depthWrite: false,
    toneMapped: false
  })

  // Everything fits in a circle one unit in radius, whichever way it's turned.
  const load = async (name, hangs) => {
    const hang = new Group()
    const tilt = new Group()
    const turn = new Group()
    let top = 0.86
    hang.add(tilt)
    tilt.add(turn)
    tilt.rotation.x = 0.16 // seen from a little above

    if (planets.includes(name)) {
      turn.add(await planet(name))
    } else {
      const { scene: model } = await gltf.loadAsync(`${models}/${name}.glb`)
      model.traverse(({ name, position }) => { if (name.startsWith('wheel-')) position.y += 0.245 }) // Big Red's, pressed up by the weight of five parcels, as in the game
      const { min, max } = new Box3().setFromObject(model)
      const { tall = max.y - min.y, wide = Math.hypot(max.x, max.z) } = model.userData
      const ground = 'tall' in model.userData ? 0 : min.y // the truck's middle is at its origin, and the characters stand on theirs
      const size = 1 / Math.max(tall / 2, wide)
      const meshes = []
      model.traverse(object => object.isMesh && meshes.push(object))
      await Promise.all(meshes.map(dress))
      model.scale.setScalar(size)
      model.position.y = -(tall / 2 + ground) * size
      top = tall * size / 2
      turn.add(model)

      if (!hangs) {
        tilt.position.y = top - 0.98
        const floor = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shadow)
        floor.scale.set(wide * size * 1.9, 1, wide * size * 1.3)
        floor.position.y = -tall * size / 2 - 0.004
        floor.renderOrder = -1
        tilt.add(floor)
      }
    }

    if (hangs) {
      tilt.add(thread(top))
    }

    // It swings from a peg, out of sight at the top of its thread.
    hang.position.y = peg
    tilt.position.y -= peg

    // Now, not on the first frame of its turn.
    await renderer.compileAsync(hang, camera, scene)

    return { hang, turn }
  }

  const draw = ({ hang, turn }, context, yaw, swing) => {
    const { width } = context.canvas

    if (renderer.domElement.width !== width) {
      renderer.setSize(width, width, false)
    }

    turn.rotation.y = yaw
    hang.rotation.z = swing
    scene.add(hang)
    renderer.render(scene, camera)
    scene.remove(hang)
    context.clearRect(0, 0, width, width)
    context.drawImage(renderer.domElement, 0, 0)
  }

  return { load, draw }
}
