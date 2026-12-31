import {
  ACESFilmicToneMapping, Box3, CylinderGeometry, DirectionalLight, EquirectangularReflectionMapping, Group, HemisphereLight, Mesh, MeshStandardMaterial,
  NoColorSpace, PCFShadowMap, PerspectiveCamera, RepeatWrapping, SRGBColorSpace, Scene, SphereGeometry, TextureLoader, WebGLRenderer
} from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { blot, paint, stands } from './stands.js'

// How deep each fabric's weave looks, as in the games.
const depths = { felt: 0.9, cord: 1.2, knit: 1.3, hessian: 1.2, suede: 0.8, wood: 0.5 }
const planets = ['earth', 'mars', 'jupiter', 'venus']
const peg = 2.8

// One renderer draws them all, a character at a time, and each picture is copied to that character's own canvas.
// A browser only allows a few WebGL canvases on a page, and copies scroll with it.
export const createStage = ({ models, fabrics, stand: place }) => {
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
      material.toneMapped = false // Big Red and the other vehicles aren't made of anything: they keep the colours they have in their games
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

  // Everything fits in a circle one unit in radius, whichever way it's turned. What a vehicle stands on is a little wider.
  const load = async (name, hangs, colour) => {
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
      const size = place ? Math.min(stands[place].room / wide, 0.96 / tall) : 1 / Math.max(tall / 2, wide)
      const meshes = []
      model.traverse(object => object.isMesh && meshes.push(object))
      await Promise.all(meshes.map(dress))
      model.scale.setScalar(size)
      model.position.y = -(tall / 2 + ground) * size
      top = tall * size / 2
      turn.add(model)

      if (place) {
        const { x, z } = max.clone().sub(min)
        const { stand, still, y = -0.53 } = await stands[place].make({ gltf, models, colour, x: x * size, z: z * size })
        model.position.y = 0
        tilt.rotation.x = 0.27
        tilt.position.y = y
        turn.add(stand)

        if (still) {
          tilt.add(still)
        } else if (place !== 'road') {
          turn.add(blot(x * size * 1.3, z * size * 1.15, 0.004))
        }
      } else if (!hangs) {
        tilt.position.y = top - 0.98
        tilt.add(blot(wide * size * 1.9, wide * size * 1.3, -tall * size / 2 - 0.004))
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
